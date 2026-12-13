/**
 * 効果音を鳴らす、ただ1つの入口（playSe）
 * - 鳴らすたびに、その時点の設定（seEnabled）を読む。オフなら何もしない（起動時の値を使い回さない）
 * - お鈴も効果音に含める。お鈴が鳴る間は、BGMの音量を下げる
 * - 連打しても、同じ音は0.1秒の間に1回だけ
 * 音を直接鳴らす関数（renderTap・renderBell）は、このファイル以外から呼ばない
 */

import { DEV_TOOLS_ENABLED } from '../Config/DevTools';
import { getSettings } from '../Data/AppData';
import { getAudio } from './AudioEngine';
import { renderBell } from './BellSound';
import { duckBgm } from './Bgm';
import { renderTap } from './TapSound';
import { createThrottle } from './Throttle';

export type SeKind = 'tap' | 'tapHeavy' | 'bell';

const throttle = createThrottle(100);

export function playSe(kind: SeKind): void {
  try {
    // 鳴らすたびに、今の設定を読む
    if (!getSettings().getSeEnabled()) {
      return;
    }
    if (!throttle(kind)) {
      return;
    }
    if (kind === 'bell') {
      duckBgm();
    }
    const audio = getAudio();
    if (!audio) {
      return;
    }
    if (kind === 'bell') {
      renderBell(audio);
    } else {
      renderTap(audio, kind === 'tapHeavy' ? 'heavy' : 'normal');
    }
  } catch (e) {
    if (__DEV__ && DEV_TOOLS_ENABLED) {
      console.warn('効果音を鳴らせませんでした', e);
    }
  }
}
