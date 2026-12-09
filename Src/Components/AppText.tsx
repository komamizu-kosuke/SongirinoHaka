/**
 * アプリの中で使う文字と入力欄（react-native の Text・TextInput の代わり）
 *
 * スマホの設定で文字の大きさを上げても、アプリの中の文字は MAX_FONT_SCALE 倍までしか大きくしない
 * （墓の画面は絵と文字の位置を決めて描いているため、それ以上大きくすると重なったり切れたりする）
 * 文字を大きくしたい人のために、まったく大きくならないようにはせず、少しだけ大きくなるようにする
 * 1か所だけ別の上限にしたいときは、maxFontSizeMultiplier を渡す
 */

import type { ComponentProps } from 'react';
import { Animated, Text as RNText, TextInput as RNTextInput } from 'react-native';

export const MAX_FONT_SCALE = 1.2;

export function Text(props: ComponentProps<typeof RNText>) {
  return <RNText maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}

export function TextInput(props: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}

// 動きを付ける文字（Animated.Text の代わり）
export function AnimatedText(props: ComponentProps<typeof Animated.Text>) {
  return <Animated.Text maxFontSizeMultiplier={MAX_FONT_SCALE} {...props} />;
}
