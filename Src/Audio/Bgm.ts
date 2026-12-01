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
import { AudioManager, type AudioBufferSourceNode } from 'react-native-audio-api';
import { SOUND_FILES } from '../Assets/Sounds/SoundFiles';
import {
  BELL_BASE_HZ,
  BELL_DECAY_SEC,
  BELL_DUCK_MS,
  BELL_INTERVAL_SEC,
  BGM_CHANGE_SEC,
  BGM_FADE_IN_SEC,
  BGM_FADE_OUT_SEC,
  BGM_KIND,
  FIRST_BELL_DELAY_SEC,
  type BgmLevel,
} from '../Config/Sound';
import { getSettings } from '../Data/AppData';
import { getAudio, loadSound, resumeAudio, suspendAudio } from './AudioEngine';
import { bellPartials, STRIKE_BOOST, STRIKE_SEC, TAIL_LEVEL, TAIL_RELEASE_SEC } from './BellDesign';
import { bgmLevelForRoute, bgmTargetVolume, type BgmState } from './BgmRules';
import { getNoiseBuffer } from './Noise';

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

const PARTIALS = bellPartials(BELL_BASE_HZ, BELL_DECAY_SEC);

function strikeSynthBell() {
  const audio = getAudio();
  if (!audio) {
    return;
  }
  const { ctx, bgmBus } = audio;
  const now = ctx.currentTime;
  for (const p of PARTIALS) {
    // 少しずらした2つの音を重ねて、ゆっくりした「うなり」を出す
    const shifts = p.beat > 0 ? [0, p.beat] : [0];
    for (const shift of shifts) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq + shift, now);
      const peak = p.gain / shifts.length;
      // 打った瞬間はごく短く強く、そこから指数関数的に消していく
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak * STRIKE_BOOST, now + 0.004);
      gain.gain.exponentialRampToValueAtTime(peak, now + STRIKE_SEC);
      gain.gain.exponentialRampToValueAtTime(peak * TAIL_LEVEL, now + p.decay);
      gain.gain.linearRampToValueAtTime(0, now + p.decay + TAIL_RELEASE_SEC);
      osc.connect(gain);
      gain.connect(bgmBus);
      osc.start(now);
      osc.stop(now + p.decay + TAIL_RELEASE_SEC + 0.05);
    }
  }
  // 撞木（しゅもく）が当たった瞬間の、短い打撃音
  const hit = ctx.createBufferSource();
  hit.buffer = getNoiseBuffer(audio);
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.setValueAtTime(600, now);
  const hitGain = ctx.createGain();
  hitGain.gain.setValueAtTime(0.0001, now);
  hitGain.gain.linearRampToValueAtTime(0.35, now + 0.003);
  hitGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
  hit.connect(band);
  band.connect(hitGain);
  hitGain.connect(bgmBus);
  hit.start(now);
  hit.stop(now + 0.08);
}

// 流しているBGM。canRingOut：止めるときに、鳴っている余韻をそのまま鳴らし切れるか（合成の鐘だけ）
type Playing = { stop: () => void; canRingOut: boolean };

// 最後に鐘を打った時刻（ミリ秒）
let lastStrikeAt = 0;
// サイドバーを開いて、次の鐘を止め、今の余韻だけを鳴らし切っている間
let ringingOut = false;

// 鐘を一定の間隔で鳴らし続ける（最初の1回は firstDelayMs 後）
function startSynthBell(firstDelayMs: number = FIRST_BELL_DELAY_SEC * 1000): Playing {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let active = true;
  const next = () => {
    if (!active) {
      return;
    }
    strikeSynthBell();
    lastStrikeAt = Date.now();
    timer = setTimeout(next, BELL_INTERVAL_SEC * 1000);
  };
  timer = setTimeout(next, firstDelayMs);
  return {
    canRingOut: true,
    stop: () => {
      active = false;
      if (timer) {
        clearTimeout(timer);
      }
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
    stop: () => {
      active = false;
      try {
        node?.stop();
      } catch {
        // 止まっていれば何もしない
      }
      synth?.stop();
    },
  };
}

function startSource(firstDelayMs?: number): Playing {
  // 読経のファイルが無いときは、鐘（ファイルが無ければ合成）にする
  const file = BGM_KIND === 'okyo' ? SOUND_FILES.bgmOkyo ?? SOUND_FILES.bgmKane : SOUND_FILES.bgmKane;
  return file !== null ? startFileLoop(file) : startSynthBell(firstDelayMs);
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
      const now = Date.now();
      const tailLeft = ringingOut && now - lastStrikeAt < BELL_DECAY_SEC * 1000;
      ringingOut = false;
      if (tailLeft) {
        // サイドバーを閉じたとき、前の鐘の余韻がまだ鳴っていれば、そのまま続けて10秒おきのリズムを保つ
        const delay = Math.max(FIRST_BELL_DELAY_SEC * 1000, lastStrikeAt + BELL_INTERVAL_SEC * 1000 - now);
        playing = startSource(delay);
        rampTo(target, BGM_CHANGE_SEC);
      } else {
        rampTo(0, 0);
        playing = startSource();
        // 最初の1回の鐘だけ、フェードインする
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
  const canRing = playing.canRingOut;
  playing.stop();
  playing = null;
  if (canRing && canLetRingOut()) {
    // サイドバーを開いたときは、鳴っている余韻をそのまま鳴らし切る（音量を下げない）
    ringingOut = true;
    return;
  }
  // それ以外（入力画面へ移る・BGMオフ・アプリが裏に回るなど）は、余韻をフェードアウトさせる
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
    playing?.stop();
    playing = null;
    started = false;
  };
}
