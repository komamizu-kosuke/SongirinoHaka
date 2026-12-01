/**
 * アプリ共通のボタン部品：押したときに、短く暗い音を鳴らす（Src/Audio/TapSound.ts）
 * 押せるものは、Pressable の代わりにこれを使う（画面ごとに音を鳴らす処理を書かない）
 * - tapSound="none"：音を鳴らさない（お鈴が鳴るお参りのボタンなど）
 * - tapSound="heavy"：少し重い音（「墓をしまう」）
 * 文字入力やスクロールでは鳴らない（このボタン部品を通らないため）
 */

import { Pressable, type GestureResponderEvent, type PressableProps } from 'react-native';
import { playTap, type TapKind } from '../Audio/TapSound';

export type TapSound = TapKind | 'none';

type Props = PressableProps & { tapSound?: TapSound };

export function TapPressable({ tapSound = 'normal', onPress, ...rest }: Props) {
  const handlePress = (e: GestureResponderEvent) => {
    if (tapSound !== 'none') {
      playTap(tapSound);
    }
    onPress?.(e);
  };
  return <Pressable {...rest} onPress={onPress ? handlePress : undefined} />;
}
