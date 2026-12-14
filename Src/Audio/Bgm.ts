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
 * このファイルは、いつ流していつ止めるか、音量をいくつにするかだけを決める
 * 音のもと（音源ファイルか鐘か）は BgmSource.ts、鐘を鳴らす処理は SynthBell.ts
 */

import { AppState } from 'react-native';
import { AudioManager } from 'react-native-audio-api';
import {
  BELL_DUCK_MS,
  BGM_CHANGE_SEC,
  BGM_FADE_IN_SEC,
  BGM_FADE_OUT_SEC,
  type BgmLevel,
} from '../Config/Sound';
import { getSettings } from '../Data/AppData';
import { getAudio, resumeAudio, suspendAudio } from './AudioEngine';
import { bgmLevelForRoute, bgmTargetVolume, type BgmState } from './BgmRules';
import { startBgmSource } from './BgmSource';
import { prepareBell, type PlayingBgm } from './SynthBell';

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
let playing: PlayingBgm | null = null;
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

// ---- 今の状態に合わせて、流す・音量を変える・止める ----

function apply(fadeOutSec = BGM_FADE_OUT_SEC) {
  const target = bgmTargetVolume(state);
  if (target > 0) {
    setFocus(true);
    if (!getAudio()) {
      return;
    }
    if (!playing) {
      // 音の処理が止まったままにならないよう、流し始める前に必ず再開させる
      resumeAudio();
      playing = startBgmSource(() => bgmTargetVolume(state));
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
      prepareBell();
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
