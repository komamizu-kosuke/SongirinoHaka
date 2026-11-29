/**
 * 墓地の動く部分（霧・煙）が使う時計（ミリ秒）。UIスレッドで進む
 *
 * Skia の useClock は、画面が裏に回っても毎フレーム進み続ける。
 * 墓を切り替えるたびに裏に残る画面が増えると、見えない画面のキャンバスまで描き直し続けて重くなり、
 * 画面が固まる原因になる。そのため、画面が表に出ているあいだだけ進む時計にする。
 * 止めたあとは、止めた時刻の続きから進む（霧や煙が飛ばない）
 */

import { useEffect } from 'react';
import { useIsFocused } from '@react-navigation/native';
import { useFrameCallback, useSharedValue, type SharedValue } from 'react-native-reanimated';

export function useSceneClock(): SharedValue<number> {
  const clock = useSharedValue(0);
  const isFocused = useIsFocused();

  const frame = useFrameCallback(info => {
    clock.value += info.timeSincePreviousFrame ?? 0;
  }, false);

  useEffect(() => {
    frame.setActive(isFocused);
    return () => frame.setActive(false);
  }, [frame, isFocused]);

  return clock;
}
