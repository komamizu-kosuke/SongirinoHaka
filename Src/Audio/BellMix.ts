/**
 * スマホの音量に合わせて、寺の鐘の2つの層（今の鐘・高い響き）を混ぜる量を決める
 *
 * 低い音は、スマホの音量を下げると先に聞こえなくなる。そこで、音量が小さいときだけ、高いお鈴のような響き（「チーン」）を混ぜる
 * - スマホの音量が HIGH_LAYER_START_VOLUME 以上：今の鐘だけ
 * - HIGH_LAYER_FULL_VOLUME 以下：高い響きをいっぱい（HIGH_LAYER_MAX_GAIN）に混ぜる
 * - その間：音量に合わせて少しずつ混ぜる（音量ボタンを押しても、音が急に切り替わらない）
 * 2つの層の波形の最大値はどちらも 1 なので、low + high を 1 以下にすれば、重ねても割れない
 * スマホの音量は読むだけで、変えない
 */

import { AudioManager } from 'react-native-audio-api';
import { HIGH_LAYER_FULL_VOLUME, HIGH_LAYER_MAX_GAIN, HIGH_LAYER_START_VOLUME } from '../Config/Sound';

export type BellLayerGains = {
  // 今の鐘（200〜1000Hz）の音量の倍率
  low: number;
  // 高い響き（約1300Hz のお鈴のような音）の音量の倍率
  high: number;
};

// スマホの音量（0〜1）から、2つの層の音量の倍率を決める
export function bellLayerGains(systemVolume: number): BellLayerGains {
  const v = Number.isFinite(systemVolume) ? Math.min(1, Math.max(0, systemVolume)) : 1;
  const span = HIGH_LAYER_START_VOLUME - HIGH_LAYER_FULL_VOLUME;
  const amount = Math.min(1, Math.max(0, (HIGH_LAYER_START_VOLUME - v) / span));
  const high = HIGH_LAYER_MAX_GAIN * amount;
  return { low: 1 - high, high };
}

// スマホの音量（メディアの音量、0〜1）を読む。読めないときは 1（今の鐘だけ）とする
export function readSystemVolume(): number {
  try {
    const v = AudioManager.getSystemVolume();
    return Number.isFinite(v) ? v : 1;
  } catch {
    return 1;
  }
}
