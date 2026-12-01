/**
 * BGM（墓地の画面で流す、暗い雰囲気の音）
 * - 音源：読経（bgm_okyo.mp3）か寺の鐘（bgm_kane.mp3）を、Src/Config/Sound.ts の BGM_KIND で切り替える
 *   音源ファイルが無い間は、低い鐘の音を合成して8〜12秒おきに鳴らす（読経は合成しない）
 * - 流し始めは2秒でフェードイン、止めるときは1秒でフェードアウト
 * - 画面ごとの音量は BgmRules.ts で決める（入力画面などでは止め、サイドバーではさらに小さく）
 * - お鈴が鳴る間（5秒）は、音量を半分に下げる
 * - アプリが裏に回ったら止め、戻ったら再開する
 * - 電話の着信など、ほかのアプリが音を使うときは止める（Android のオーディオフォーカスに従う）
 */

import { AppState } from 'react-native';
import { AudioManager, type AudioBufferSourceNode } from 'react-native-audio-api';
import { SOUND_FILES } from '../Assets/Sounds/SoundFiles';
import {
  BELL_DUCK_MS,
  BGM_CHANGE_SEC,
  BGM_FADE_IN_SEC,
  BGM_FADE_OUT_SEC,
  BGM_KIND,
  SYNTH_BELL_INTERVAL_SEC,
  type BgmLevel,
} from '../Config/Sound';
import { getSettings } from '../Data/AppData';
import { getAudio, loadSound, resumeAudio, suspendAudio } from './AudioEngine';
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
let playing: { stop: () => void } | null = null;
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

// ---- 合成した鐘の音（音源ファイルが無い間の代用） ----

// 鐘の倍音（基音に対する比、強さ、消えるまでの秒数、うなりの幅（Hz））
const BELL_BASE_HZ = 98;
const BELL_PARTIALS = [
  { ratio: 0.5, gain: 0.22, decay: 11, beat: 0.6 },
  { ratio: 1, gain: 0.32, decay: 9, beat: 1.3 },
  { ratio: 2.0, gain: 0.1, decay: 6, beat: 1.8 },
  { ratio: 2.76, gain: 0.08, decay: 4.5, beat: 2.2 },
  { ratio: 4.07, gain: 0.035, decay: 2.8, beat: 0 },
];

function strikeSynthBell() {
  const audio = getAudio();
  if (!audio) {
    return;
  }
  const { ctx, bgmBus } = audio;
  const now = ctx.currentTime;
  for (const p of BELL_PARTIALS) {
    const freq = BELL_BASE_HZ * p.ratio;
    // 少しずらした2つの音を重ねて、うなり（ゴーン…ウォンウォン）を出す
    for (const shift of p.beat > 0 ? [0, p.beat] : [0]) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq + shift, now);
      const peak = p.beat > 0 ? p.gain / 2 : p.gain;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(peak, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(gain);
      gain.connect(bgmBus);
      osc.start(now);
      osc.stop(now + p.decay + 0.1);
    }
  }
}

function startSynthBell(): { stop: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let active = true;
  const next = () => {
    if (!active) {
      return;
    }
    strikeSynthBell();
    const { min, max } = SYNTH_BELL_INTERVAL_SEC;
    timer = setTimeout(next, (min + Math.random() * (max - min)) * 1000);
  };
  // フェードインの途中で最初の1回を鳴らす
  timer = setTimeout(next, 400);
  return {
    stop: () => {
      active = false;
      if (timer) {
        clearTimeout(timer);
      }
    },
  };
}

// ---- 音源ファイルのループ再生 ----

function startFileLoop(source: number): { stop: () => void } {
  let node: AudioBufferSourceNode | null = null;
  let synth: { stop: () => void } | null = null;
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

function startSource(): { stop: () => void } {
  // 読経のファイルが無いときは、鐘（ファイルが無ければ合成）にする
  const file = BGM_KIND === 'okyo' ? SOUND_FILES.bgmOkyo ?? SOUND_FILES.bgmKane : SOUND_FILES.bgmKane;
  return file !== null ? startFileLoop(file) : startSynthBell();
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
      rampTo(0, 0);
      playing = startSource();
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
  if (!playing || stopTimer) {
    return;
  }
  rampTo(0, fadeOutSec);
  stopTimer = setTimeout(() => {
    stopTimer = null;
    playing?.stop();
    playing = null;
  }, fadeOutSec * 1000 + 50);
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
