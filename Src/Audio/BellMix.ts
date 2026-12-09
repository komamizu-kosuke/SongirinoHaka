/**
 * スマホの音量に合わせて、寺の鐘の音を「ゴーン」と「チーン」で切り替える
 *
 * 低い音は、スマホの音量を下げると先に聞こえなくなる。そこで、音量が小さいときは、高いお鈴のような「チーン」を鳴らす
 * - スマホの音量が CHIME_SWITCH_VOLUME 以上：「ゴーン」の寺の鐘だけ
 * - それより下：「チーン」の高いお鈴だけ
 * 2つの音は混ぜない（混ぜると、鐘とお鈴が同時に聞こえて不自然になる）。どちらも波形の最大値は 1 なので、割れない
 * スマホの音量は読むだけで、変えない
 */

import { AudioManager } from 'react-native-audio-api';
import { CHIME_SWITCH_VOLUME } from '../Config/Sound';

export type BellLayerGains = {
  // 「ゴーン」の寺の鐘（200〜1000Hz）の音量の倍率
  low: number;
  // 「チーン」の高いお鈴（約1040Hz）の音量の倍率
  high: number;
};

// スマホの音量（0〜1）から、どちらの音を鳴らすかを決める。読めない値のときは「ゴーン」
export function bellLayerGains(systemVolume: number): BellLayerGains {
  if (!Number.isFinite(systemVolume) || systemVolume >= CHIME_SWITCH_VOLUME) {
    return { low: 1, high: 0 };
  }
  return { low: 0, high: 1 };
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
