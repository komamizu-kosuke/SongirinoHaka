/**
 * BGM（墓地の画面で流す、寺の鐘）
 * - 一定のリズムで「ゴーン……（余韻）……　　ゴーン……」と、BELL_INTERVAL_SEC（10秒）おきに鐘を鳴らす
 *   1回の鐘は BELL_DECAY_SEC（7秒）かけて消え、次の鐘までに静かな間ができる
 * - 音源ファイル（bgm_kane.mp3 / bgm_okyo.mp3）がある間はそれをループ再生、無い間は鐘の音を合成する
 * - 音量は最大の30%。最初の1回の鐘だけ、2秒かけてフェードインする。墓地の画面を開いて1秒後に最初の鐘を鳴らす
 * - 画面ごとの音量は BgmRules.ts で決める（入力画面などでは止める。サイドバーを開いたときは次の鐘を止め、鳴っている余韻は鳴らし切る）
 * - お鈴が鳴る間（5秒）は、音量を半分に下げる
 * - アプリが裏に回ったら止め、戻ったら再開する
 * - 電話の着信など、ほかのアプリが音を使うときは止める（Android のオーディオフォーカスに従う）
 */

import { AppState } from 'react-native';
import { AudioManager, type AudioBuffer, type AudioBufferSourceNode } from 'react-native-audio-api';
import { SOUND_FILES } from '../Assets/Sounds/SoundFiles';
import {
  BELL_BASE_HZ,
  BELL_DECAY_SEC,
  BELL_DUCK_MS,
  BELL_INTERVAL_SEC,
  BELL_LOOKAHEAD_SEC,
  BELL_SCHEDULE_MS,
  BGM_CHANGE_SEC,
  BGM_FADE_IN_SEC,
  BGM_FADE_OUT_SEC,
  BGM_KIND,
  BGM_MAX_PEAK,
  FIRST_BELL_DELAY_SEC,
  type BgmLevel,
} from '../Config/Sound';
import { getSettings } from '../Data/AppData';
import { getAudio, loadSound, resumeAudio, suspendAudio } from './AudioEngine';
import { peakOf, renderBellSamples } from './BellDesign';
import { bgmLevelForRoute, bgmTargetVolume, type BgmState } from './BgmRules';

const state: BgmState = {
  enabled: true,
  appActive: true,
  interrupted: false,
  level: 'off',
  ducked: false,
};

let routeName: string | undefined;
let sidebarOpen = false;
let started = false;

// 流しているかどうかと、止めるための処理
let playing: Playing | null = null;
let stopTimer: ReturnType<typeof setTimeout> | null = null;
let duckTimer: ReturnType<typeof setTimeout> | null = null;
// オーディオフォーカスを持っているか
let hasFocus = false;

// 音量のつまみを、今の値から target まで seconds 秒で動かす
function rampTo(target: number, seconds: number) {
  const audio = getAudio();
  if (!audio) {
    return;
  }
  const g = audio.bgmBus.gain;
  const now = audio.ctx.currentTime;
  if (seconds <= 0) {
    g.cancelScheduledValues(now);
    g.setValueAtTime(target, now);
    return;
  }
  // 今の音量のところで止めて、そこから動かす（フェードの途中でも音が飛ばない）
  g.cancelAndHoldAtTime(now);
  g.linearRampToValueAtTime(target, now + seconds);
}

function setFocus(want: boolean) {
  if (want === hasFocus) {
    return;
  }
  hasFocus = want;
  try {
    AudioManager.observeAudioInterruptions(want ? 'gain' : false);
  } catch {
    // フォーカスを扱えない環境では何もしない
  }
}

// ---- 合成した寺の鐘（音源ファイルが無い間の代用） ----
// 鐘1回分の音は、最初に1回だけ作っておき（BellDesign.ts）、それを一定の間隔で鳴らし直す
// 鳴らす時刻は、JavaScript のタイマーではなく音声エンジンの時計（ctx.currentTime）で少し先に予約する
// （JavaScript の処理が詰まっても、音が途切れたりずれたりしないように）

let bellBuffer: AudioBuffer | null = null;
let bellPeak = 0;

// 鐘1回分の音を用意する（一度作ったら使い回す）
function getBellBuffer(): AudioBuffer | null {
  if (bellBuffer) {
    return bellBuffer;
  }
  const audio = getAudio();
  if (!audio) {
    return null;
  }
  const rate = audio.ctx.sampleRate;
  const samples = renderBellSamples(rate, BELL_BASE_HZ, BELL_DECAY_SEC);
  bellPeak = peakOf(samples);
  const buffer = audio.ctx.createBuffer(1, samples.length, rate);
  buffer.copyToChannel(samples, 0);
  bellBuffer = buffer;
  return buffer;
}

// 開発中だけ、鳴らした時刻と、そのときの音量の最大値を Metro のコンソールに出す
function logStrike(at: number, delaySec: number) {
  if (!__DEV__) {
    return;
  }
  const time = new Date(Date.now() + delaySec * 1000);
  const hh = String(time.getHours()).padStart(2, '0');
  const mm = String(time.getMinutes()).padStart(2, '0');
  const ss = String(time.getSeconds()).padStart(2, '0');
  const ms = String(time.getMilliseconds()).padStart(3, '0');
  // 鐘の波形の最大値 × BGMの音量（つまみの今の目標値）。ダッキング中は下がる
  const peak = bellPeak * bgmTargetVolume(state);
  console.log(
    `[BGM] 鐘 ${hh}:${mm}:${ss}.${ms}（音声の時計 ${at.toFixed(2)}秒）最大音量 ${peak.toFixed(3)} / 上限 ${BGM_MAX_PEAK}` +
      (peak > BGM_MAX_PEAK ? ' ※上限を超えています' : ''),
  );
}

// 流しているBGM
// - stop(fadeSec)：次の鐘を取り消す。fadeSec が null なら、鳴っている余韻はそのまま鳴らし切る。
//   数値なら、その秒数で音量が 0 になってから、鳴っている鐘も止めて片付ける
// - canRingOut：余韻をそのまま鳴らし切れるか（合成の鐘だけ）
type Playing = { stop: (fadeSec: number | null) => void; canRingOut: boolean };

// 最後に鐘を鳴らした時刻（音声の時計、秒）
let lastStrikeAt = -Infinity;
// サイドバーを開いて、次の鐘を止め、今の余韻だけを鳴らし切っている間
let ringingOut = false;

// 鐘を一定の間隔で鳴らし続ける（最初の1回は firstDelaySec 後）
function startSynthBell(firstDelaySec: number = FIRST_BELL_DELAY_SEC): Playing {
  const audio = getAudio();
  const buffer = getBellBuffer();
  if (!audio || !buffer) {
    return { stop: () => undefined, canRingOut: false };
  }
  const { ctx, bgmBus } = audio;
  const length = buffer.duration;
  // 予約した鐘（鳴らす時刻つき）。鳴り終わったものは片付ける
  let sources: { node: AudioBufferSourceNode; at: number }[] = [];
  let nextAt = ctx.currentTime + firstDelaySec;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let active = true;

  const release = (node: AudioBufferSourceNode) => {
    try {
      node.stop();
    } catch {
      // 止まっていれば何もしない
    }
    try {
      node.disconnect();
    } catch {
      // つながっていなければ何もしない
    }
  };

  const schedule = () => {
    if (!active) {
      return;
    }
    const now = ctx.currentTime;
    // 鳴り終わった鐘を片付ける
    sources = sources.filter(s => {
      if (s.at + length + 0.1 < now) {
        release(s.node);
        return false;
      }
      return true;
    });
    // 処理が詰まって予約が遅れたときは、過ぎた分は鳴らさず、少し先から鳴らし直す
    if (nextAt < now + 0.05) {
      nextAt = now + 0.1;
    }
    // 少し先（BELL_LOOKAHEAD_SEC）までの鐘を予約する
    while (nextAt < now + BELL_LOOKAHEAD_SEC) {
      const node = ctx.createBufferSource();
      node.buffer = buffer;
      node.connect(bgmBus);
      node.start(nextAt);
      sources.push({ node, at: nextAt });
      lastStrikeAt = nextAt;
      logStrike(nextAt, nextAt - now);
      nextAt += BELL_INTERVAL_SEC;
    }
    timer = setTimeout(schedule, BELL_SCHEDULE_MS);
  };
  schedule();

  return {
    canRingOut: true,
    stop: fadeSec => {
      active = false;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      const now = ctx.currentTime;
      // まだ鳴っていない（予約しただけの）鐘は取り消す
      const ringing = sources.filter(s => {
        if (s.at > now) {
          release(s.node);
          return false;
        }
        return true;
      });
      lastStrikeAt = ringing.length > 0 ? ringing[ringing.length - 1].at : -Infinity;
      sources = [];
      if (fadeSec === null) {
        // 余韻は鳴らし切る（鳴り終われば自然に止まる。片付けは、鳴り終わる時刻に行う）
        for (const s of ringing) {
          setTimeout(() => release(s.node), Math.max(0, (s.at + length - now) * 1000) + 200);
        }
        return;
      }
      // 音量が 0 になってから止めて片付ける
      setTimeout(() => ringing.forEach(s => release(s.node)), fadeSec * 1000 + 100);
    },
  };
}

// ---- 音源ファイルのループ再生 ----

function startFileLoop(source: number): Playing {
  let node: AudioBufferSourceNode | null = null;
  let synth: Playing | null = null;
  let active = true;
  loadSound(source).then(buffer => {
    const audio = getAudio();
    if (!active || !audio) {
      return;
    }
    if (!buffer) {
      // 読めなかったときは、合成した鐘の音で代用する
      synth = startSynthBell();
      return;
    }
    node = audio.ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.connect(audio.bgmBus);
    node.start();
  });
  return {
    // ループ再生の音源は途中で止めるしかないので、余韻は鳴らし切れない（フェードアウトする）
    canRingOut: false,
    stop: fadeSec => {
      active = false;
      const current = node;
      // 音量が 0 になってから止める（途中で切って「プツッ」と鳴らないように）
      setTimeout(() => {
        try {
          current?.stop();
          current?.disconnect();
        } catch {
          // 止まっていれば何もしない
        }
      }, (fadeSec ?? 0) * 1000 + 100);
      synth?.stop(fadeSec);
    },
  };
}

function startSource(firstDelaySec?: number): Playing {
  // 読経のファイルが無いときは、鐘（ファイルが無ければ合成）にする
  const file = BGM_KIND === 'okyo' ? SOUND_FILES.bgmOkyo ?? SOUND_FILES.bgmKane : SOUND_FILES.bgmKane;
  return file !== null ? startFileLoop(file) : startSynthBell(firstDelaySec);
}

// サイドバーを開いただけで止めるとき（ほかに止める理由が無いとき）は、余韻を鳴らし切る
function canLetRingOut(): boolean {
  return sidebarOpen && state.enabled && state.appActive && !state.interrupted;
}

// ---- 今の状態に合わせて、流す・音量を変える・止める ----

function apply(fadeOutSec = BGM_FADE_OUT_SEC) {
  const target = bgmTargetVolume(state);
  if (target > 0) {
    if (stopTimer) {
      clearTimeout(stopTimer);
      stopTimer = null;
    }
    setFocus(true);
    if (!getAudio()) {
      return;
    }
    if (!playing) {
      // 音の処理が止まったままにならないよう、流し始める前に必ず再開させる
      resumeAudio();
      const now = getAudio()?.ctx.currentTime ?? 0;
      const tailLeft = ringingOut && now - lastStrikeAt < BELL_DECAY_SEC;
      ringingOut = false;
      if (tailLeft) {
        // サイドバーを閉じたとき、前の鐘の余韻がまだ鳴っていれば、そのまま続けて10秒おきのリズムを保つ
        const delay = Math.max(FIRST_BELL_DELAY_SEC, lastStrikeAt + BELL_INTERVAL_SEC - now);
        playing = startSource(delay);
        rampTo(target, BGM_CHANGE_SEC);
      } else {
        playing = startSource();
        // 最初の1回の鐘だけ、フェードインする
        // （今の音量から上げる。前の鐘のフェードアウトの途中でも、いきなり 0 にして「プツッ」と鳴らさない）
        rampTo(target, BGM_FADE_IN_SEC);
      }
    } else {
      rampTo(target, BGM_CHANGE_SEC);
    }
    return;
  }
  // 着信などで止めたときは、終わったことを知るためにフォーカスを持ったままにする
  if (!state.interrupted) {
    setFocus(false);
  }
  if (!playing) {
    // 余韻を鳴らし切っている途中で、ほかの理由（BGMオフ・別の画面など）で止めるときはフェードアウトする
    if (ringingOut && !canLetRingOut()) {
      ringingOut = false;
      rampTo(0, fadeOutSec);
    }
    return;
  }
  // 次の鐘はもう鳴らさない
  const current = playing;
  playing = null;
  if (current.canRingOut && canLetRingOut()) {
    // サイドバーを開いたときは、鳴っている余韻をそのまま鳴らし切る（音量を下げない）
    current.stop(null);
    ringingOut = true;
    return;
  }
  // それ以外（入力画面へ移る・BGMオフ・アプリが裏に回るなど）は、余韻をフェードアウトさせ、音量が 0 になってから止める
  current.stop(fadeOutSec);
  ringingOut = false;
  rampTo(0, fadeOutSec);
}

function updateLevel() {
  const level: BgmLevel = bgmLevelForRoute(routeName, sidebarOpen);
  if (level !== state.level) {
    state.level = level;
    apply();
  }
}

// 今の画面（ルートの名前）を知らせる
export function setBgmRoute(name: string | undefined): void {
  routeName = name;
  updateLevel();
}

// サイドバーが開いているかを知らせる
export function setBgmSidebarOpen(open: boolean): void {
  sidebarOpen = open;
  updateLevel();
}

// BGMのオン／オフ（設定に保存する）
export function setBgmEnabled(enabled: boolean): void {
  getSettings().setBgmEnabled(enabled);
  state.enabled = enabled;
  apply();
}

// お鈴が鳴る間、BGMを下げる
export function duckBgm(ms: number = BELL_DUCK_MS): void {
  state.ducked = true;
  apply();
  if (duckTimer) {
    clearTimeout(duckTimer);
  }
  duckTimer = setTimeout(() => {
    duckTimer = null;
    state.ducked = false;
    apply();
  }, ms);
}

/**
 * アプリの起動時に1回だけ呼ぶ
 * 設定を読み、アプリの前面・裏の切り替えと、ほかのアプリの音（オーディオフォーカス）を見張る
 */
export function startBgmService(): () => void {
  if (started) {
    return () => undefined;
  }
  started = true;
  state.enabled = getSettings().getBgmEnabled();
  // 鐘1回分の音を、起動時に1回だけ作っておく（最初の鐘を鳴らすときに計算しないように）
  setTimeout(() => {
    try {
      getBellBuffer();
    } catch {
      // 作れなくても、鳴らすときにもう一度試す
    }
  }, 0);

  const appSub = AppState.addEventListener('change', st => {
    const active = st === 'active';
    if (active === state.appActive) {
      return;
    }
    state.appActive = active;
    if (active) {
      // 戻ってきたら、着信などの中断も終わったものとして再開する
      state.interrupted = false;
      resumeAudio();
      apply();
    } else {
      // 裏に回ったら、すぐに止める
      apply(0.05);
      suspendAudio();
    }
  });

  let focusSub: { remove: () => void } | undefined;
  try {
    focusSub = AudioManager.addSystemEventListener('interruption', e => {
      state.interrupted = e.type === 'began';
      apply();
    });
  } catch {
    // 見張れない環境では何もしない
  }

  apply();
  return () => {
    appSub.remove();
    focusSub?.remove();
    playing?.stop(0);
    playing = null;
    started = false;
  };
}
