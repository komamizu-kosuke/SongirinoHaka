/**
 * お鈴の音（仮）：react-native-audio-api で、減衰する金属的な音を合成する
 * 本番の音源を用意するまでの仮の音
 * 鳴らすときは、必ず Se.ts の playSe('bell') を通す（効果音のオン／オフはそこで確かめる）
 */

import { RIN_VOLUME } from '../Config/Sound';
import type { AudioParts } from './AudioEngine';

// お鈴の倍音（周波数と、強さ、消えるまでの秒数）。強さの合計は 0.56。鳴らすときは RIN_VOLUME をかける
export const RIN_PARTIALS = [
  { freq: 880, gain: 0.32, decay: 5.0 },
  { freq: 2392, gain: 0.14, decay: 3.2 },
  { freq: 4405, gain: 0.07, decay: 1.8 },
  { freq: 6800, gain: 0.03, decay: 0.9 },
];

// お鈴を1回鳴らす（Se.ts からだけ呼ぶ）
export function renderBell(audio: AudioParts): void {
  const { ctx, seBus } = audio;
  const now = ctx.currentTime;
  for (const p of RIN_PARTIALS) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.freq, now);
    // ほんの少しずらした音を混ぜると、うなり（揺らぎ）が出る
    osc.detune.setValueAtTime(p.freq > 1000 ? 6 : 0, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(p.gain * RIN_VOLUME, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
    osc.connect(gain);
    gain.connect(seBus);
    osc.start(now);
    osc.stop(now + p.decay + 0.05);
  }
}
