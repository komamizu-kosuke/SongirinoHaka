/**
 * 音を鳴らす土台（react-native-audio-api の AudioContext をアプリで1つだけ持つ）
 * - BGM用と効果音用の2つの音量のつまみ（GainNode）を用意し、それぞれ出力につなぐ
 * - 音源ファイルの読み込み（一度読んだら覚えておく）
 * 音が出せない端末や状況では null を返し、呼ぶ側は何もしない（アプリは落ちない）
 */

import { AudioContext, decodeAudioData, type AudioBuffer, type GainNode } from 'react-native-audio-api';
import type { SoundSource } from '../Assets/Sounds/SoundFiles';
import { DEV_TOOLS_ENABLED } from '../Config/DevTools';

export type AudioParts = { ctx: AudioContext; bgmBus: GainNode; seBus: GainNode };

let parts: AudioParts | null = null;
let failed = false;

export function getAudio(): AudioParts | null {
  if (parts || failed) {
    return parts;
  }
  try {
    const ctx = new AudioContext();
    const bgmBus = ctx.createGain();
    const seBus = ctx.createGain();
    bgmBus.gain.value = 0;
    seBus.gain.value = 1;
    bgmBus.connect(ctx.destination);
    seBus.connect(ctx.destination);
    parts = { ctx, bgmBus, seBus };
  } catch (e) {
    failed = true;
    if (__DEV__ && DEV_TOOLS_ENABLED) {
      console.warn('音を出す準備ができませんでした', e);
    }
  }
  return parts;
}

// アプリが裏に回ったときに、音の処理を止める／戻ったときに再開する
export function suspendAudio(): void {
  parts?.ctx.suspend().catch(() => undefined);
}

export function resumeAudio(): void {
  parts?.ctx.resume().catch(() => undefined);
}

const decoded = new Map<number, Promise<AudioBuffer | null>>();

// 音源ファイルを読み込む。ファイルが無い（null）・読めないときは null
export function loadSound(source: SoundSource): Promise<AudioBuffer | null> {
  if (source === null || !getAudio()) {
    return Promise.resolve(null);
  }
  let p = decoded.get(source);
  if (!p) {
    p = decodeAudioData(source).catch(e => {
      if (__DEV__ && DEV_TOOLS_ENABLED) {
        console.warn('音源ファイルを読み込めませんでした', e);
      }
      return null;
    });
    decoded.set(source, p);
  }
  return p;
}
