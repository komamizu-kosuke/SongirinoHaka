/**
 * アプリ共通のボタン部品：押したときに、短く暗い音を鳴らす（Src/Audio/Se.ts の playSe）
 * 押せるものは、Pressable の代わりにこれを使う（画面ごとに音を鳴らす処理を書かない）
 * - silent：音を鳴らさない（タブ・お参りをする・墓誌を閉じる・サイドバーの開閉など）
 * - tapSound="heavy"：少し重い音（「墓をしまう」）
 * - Android が押したときに自動で鳴らす「ポ」という音（タッチ音）は、いつも止める
 *   （効果音の設定と関係なく鳴ってしまうため。アプリの音は playSe だけで鳴らす）
 * 文字入力やスクロールでは鳴らない（このボタン部品を通らないため）
 */

import { Pressable, type GestureResponderEvent, type PressableProps } from 'react-native';
import { playSe } from '../Audio/Se';

export type TapSound = 'normal' | 'heavy';

export type TapPressableProps = PressableProps & {
  // 音を鳴らさない
  silent?: boolean;
  tapSound?: TapSound;
};

export function TapPressable({ silent = false, tapSound = 'normal', onPress, ...rest }: TapPressableProps) {
  const handlePress = (e: GestureResponderEvent) => {
    // 先に押したときの処理をしてから鳴らす（効果音をオフにするボタンでは、オフにした直後の設定で鳴らさない）
    onPress?.(e);
    if (!silent) {
      playSe(tapSound === 'heavy' ? 'tapHeavy' : 'tap');
    }
  };
  return <Pressable {...rest} android_disableSound onPress={onPress ? handlePress : undefined} />;
}
