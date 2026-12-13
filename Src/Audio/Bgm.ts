/**
 * BGM（墓地の画面で流す、寺の鐘）
 * - 一定のリズムで「ゴーン……（余韻）……　　ゴーン……」と、BELL_INTERVAL_SEC（10秒）おきに鐘を鳴らす
 *   1回の鐘は BELL_DECAY_SEC（7秒）かけて消え、次の鐘までに静かな間ができる
 * - 音源ファイル（bgm_kane.mp3 / bgm_okyo.mp3）がある間はそれをループ再生、無い間は鐘の音を合成する
 * - 音量は BGM_VOLUME。最初の1回の鐘だけ、2秒かけてフェードインする。墓地の画面を開いて1秒後に最初の鐘を鳴らす
 * - 画面ごとの音量は BgmRules.ts で決める（このアプリについて・利用規約などでは止める。墓を建てる画面とサイドバーでは流す）
 * - お鈴が鳴る間（5秒）は、音量を下げる（BELL_DUCK_RATIO 倍）
 * - 鐘を鳴らすたびにスマホの音量を読み、小さいときは「チーン」の高いお鈴に切り替える（BellMix.ts）
 * - アプリが裏に回ったら止め、戻ったら再開する
 * - 電話の着信など、ほかのアプリが音を使うときは止める（Android のオーディオフォーカスに従う）
 */

import { AppState } from 'react-native';
import { AudioManager, type AudioBuffer, type AudioBufferSourceNode, type GainNode } from 'react-native-audio-api';
import { SOUND_FILES } from '../Assets/Sounds/SoundFiles';
import { DEV_TOOLS_ENABLED } from '../Config/DevTools';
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
import { peakOf, renderBellHighSamples, renderBellSamples } from './BellDesign';
import { bellLayerGains, readSystemVolume } from './BellMix';
import { bgmLevelForRoute, bgmTargetVolume, type BgmState } from './BgmRules';

const state: BgmState = {
  enabled: true,
  appActive: true,
  interrupted: false,
  level: 'off',
  ducked: false,
};

let routeName: string | undefined;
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
let bellHighBuffer: AudioBuffer | null = null;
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

// 高い響きの層の音を用意する（一度作ったら使い回す）
function getBellHighBuffer(): AudioBuffer | null {
  if (bellHighBuffer) {
    return bellHighBuffer;
  }
  const audio = getAudio();
  if (!audio) {
    return null;
  }
  const rate = audio.ctx.sampleRate;
  const samples = renderBellHighSamples(rate, BELL_BASE_HZ, BELL_DECAY_SEC);
  const buffer = audio.ctx.createBuffer(1, samples.length, rate);
  buffer.copyToChannel(samples, 0);
  bellHighBuffer = buffer;
  return buffer;
}

// 開発用ツールがオンの間だけ（Src/Config/DevTools.ts）、鳴らした時刻と、そのときの音量の最大値を Metro のコンソールに出す
function logStrike(at: number, delaySec: number, systemVolume: number, high: number) {
  if (!(__DEV__ && DEV_TOOLS_ENABLED)) {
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
      `（スマホの音量 ${Math.round(systemVolume * 100)}%・${high > 0 ? 'チーン' : 'ゴーン'}）` +
      (peak > BGM_MAX_PEAK ? ' ※上限を超えています' : ''),
  );
}

// 流しているBGM
// stop(fadeSec)：次の鐘を取り消し、fadeSec 秒で音量が 0 になってから、鳴っている鐘も止めて片付ける
type Playing = { stop: (fadeSec: number) => void };

// 鐘を一定の間隔で鳴らし続ける（最初の1回は firstDelaySec 後）
function startSynthBell(firstDelaySec: number = FIRST_BELL_DELAY_SEC): Playing {
  const audio = getAudio();
  const buffer = getBellBuffer();
  const highBuffer = getBellHighBuffer();
  if (!audio || !buffer) {
    return { stop: () => undefined };
  }
  const { ctx, bgmBus } = audio;
  const length = buffer.duration;
  // 予約した鐘（鳴らす時刻つき）。鳴り終わったものは片付ける
  // 1回の鐘は、今の鐘と高い響きの層の2つの音と、それぞれの音量のつまみでできている
  type Node = AudioBufferSourceNode | GainNode;
  let sources: { nodes: Node[]; at: number }[] = [];
  let nextAt = ctx.currentTime + firstDelaySec;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let active = true;

  const release = (nodes: Node[]) => {
    for (const node of nodes) {
      if ('stop' in node) {
        try {
          node.stop();
        } catch {
          // 止まっていれば何もしない
        }
      }
      try {
        node.disconnect();
      } catch {
        // つながっていなければ何もしない
      }
    }
  };

  // 1つの層を鳴らす（音 → 音量のつまみ → BGMの出口）
  const playLayer = (layer: AudioBuffer, gain: number, at: number): Node[] => {
    const node = ctx.createBufferSource();
    node.buffer = layer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    node.connect(g);
    g.connect(bgmBus);
    node.start(at);
    return [node, g];
  };

  const schedule = () => {
    if (!active) {
      return;
    }
    const now = ctx.currentTime;
    // 鳴り終わった鐘を片付ける
    sources = sources.filter(s => {
      if (s.at + length + 0.1 < now) {
        release(s.nodes);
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
      // 鳴らすたびにスマホの音量を読み、小さいときは「チーン」、それ以外は「ゴーン」を鳴らす
      const systemVolume = readSystemVolume();
      const mix = bellLayerGains(highBuffer ? systemVolume : 1);
      const nodes: Node[] = [];
      if (mix.low > 0) {
        nodes.push(...playLayer(buffer, mix.low, nextAt));
      }
      if (highBuffer && mix.high > 0) {
        nodes.push(...playLayer(highBuffer, mix.high, nextAt));
      }
      sources.push({ nodes, at: nextAt });
      logStrike(nextAt, nextAt - now, systemVolume, mix.high);
      nextAt += BELL_INTERVAL_SEC;
    }
    timer = setTimeout(schedule, BELL_SCHEDULE_MS);
  };
  schedule();

  return {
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
          release(s.nodes);
          return false;
        }
        return true;
      });
      sources = [];
      // 音量が 0 になってから止めて片付ける
      setTimeout(() => ringing.forEach(s => release(s.nodes)), fadeSec * 1000 + 100);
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
      }, fadeSec * 1000 + 100);
      synth?.stop(fadeSec);
    },
  };
}

function startSource(firstDelaySec?: number): Playing {
  // 読経のファイルが無いときは、鐘（ファイルが無ければ合成）にする
  const file = BGM_KIND === 'okyo' ? SOUND_FILES.bgmOkyo ?? SOUND_FILES.bgmKane : SOUND_FILES.bgmKane;
  return file !== null ? startFileLoop(file) : startSynthBell(firstDelaySec);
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
      playing = startSource();
      // 最初の1回の鐘だけ、フェードインする
      // （今の音量から上げる。前の鐘のフェードアウトの途中でも、いきなり 0 にして「プツッ」と鳴らさない）
      rampTo(target, BGM_FADE_IN_SEC);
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
    return;
  }
  // 次の鐘はもう鳴らさない。鳴っている余韻はフェードアウトさせ、音量が 0 になってから止める
  // （このアプリについてへ移る・BGMオフ・アプリが裏に回るなど）
  playing.stop(fadeOutSec);
  playing = null;
  rampTo(0, fadeOutSec);
}

function updateLevel() {
  const level: BgmLevel = bgmLevelForRoute(routeName);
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
  // 「アプリを終了」や端末の戻るで閉じたあとも、JavaScript の値は残ることがある
  // 前回の「裏にある」「中断中」の記録を引き継がず、今の状態から始める
  state.appActive = AppState.currentState !== 'background';
  state.interrupted = false;
  if (state.appActive) {
    // 閉じたときに止めた音の処理を再開する（BGMがオフでも、お鈴とボタンの音のために必要）
    resumeAudio();
  }
  // 鐘1回分の音を、起動時に1回だけ作っておく（最初の鐘を鳴らすときに計算しないように）
  setTimeout(() => {
    try {
      getBellBuffer();
      getBellHighBuffer();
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
    // 前回の画面の記録も消す（開き直したとき、画面が決まる前に鐘を流し始めないように）
    routeName = undefined;
    state.level = 'off';
    started = false;
  };
}
