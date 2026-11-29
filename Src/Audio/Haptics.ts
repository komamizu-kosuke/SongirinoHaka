/**
 * お鈴に合わせた振動（React Native 標準の Vibration）
 *
 * Android で振動させるには、AndroidManifest.xml に VIBRATE の許可が必要。
 * 許可を入れるまでは VIBRATION_ENABLED を false にして、振動させない
 * （許可なしで呼ぶと、アプリが落ちるおそれがあるため）。
 */

import { Vibration } from 'react-native';

export const VIBRATION_ENABLED = false;

export function vibrateBell(): void {
  if (!VIBRATION_ENABLED) {
    return;
  }
  try {
    Vibration.vibrate(60);
  } catch {
    // 振動できない端末では何もしない
  }
}
