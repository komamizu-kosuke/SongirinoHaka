/**
 * お鈴の音（仮）：react-native-audio-api で、減衰する金属的な音を合成して鳴らす
 * 本番の音源を用意するまでの仮の音
 * - お鈴は「効果音」に含める（効果音がオフなら鳴らさない）
 * - 鳴っている間（5秒）は、BGMの音量を半分に下げる
 * マナーモードの判定は、手順10で確かめる
 */

import { getSettings } from '../Data/AppData';
import { getAudio } from './AudioEngine';
import { duckBgm } from './Bgm';

// お鈴の倍音（周波数と、強さ、消えるまでの秒数）
const PARTIALS = [
  { freq: 880, gain: 0.32, decay: 5.0 },
  { freq: 2392, gain: 0.14, decay: 3.2 },
  { freq: 4405, gain: 0.07, decay: 1.8 },
  { freq: 6800, gain: 0.03, decay: 0.9 },
];

// お鈴を1回鳴らす。効果音がオフのときや、音が出せないときは何もしない（お参りは続ける）
export function playBell(): void {
  if (!getSettings().getSeEnabled()) {
    return;
  }
  duckBgm();
  const audio = getAudio();
  if (!audio) {
    return;
  }
  try {
    const { ctx, seBus } = audio;
    const now = ctx.currentTime;
    for (const p of PARTIALS) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(p.freq, now);
      // ほんの少しずらした音を混ぜると、うなり（揺らぎ）が出る
      osc.detune.setValueAtTime(p.freq > 1000 ? 6 : 0, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(p.gain, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);
      osc.connect(gain);
      gain.connect(seBus);
      osc.start(now);
      osc.stop(now + p.decay + 0.05);
    }
  } catch (e) {
    if (__DEV__) {
      console.warn('お鈴の音を鳴らせませんでした', e);
    }
  }
}
