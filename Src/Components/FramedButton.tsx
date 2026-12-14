/**
 * 金色の枠のボタン（画面イメージの「墓を作成する」「お参りをする」など）
 * 押せないときは、暗い枠と薄い文字にする
 * 押すと、短く暗い音を鳴らす（TapPressable）
 */

import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from './AppText';
import { TapPressable, type TapSound } from './TapPressable';
import { COLORS, SERIF } from '../Theme/Colors';

type Props = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  scale: number;
  style?: StyleProp<ViewStyle>;
  // 文字の大きさ（仮想の座標での大きさ）
  fontSize?: number;
  // 色合い（gold：通常 / danger：墓じまいなど / muted：控えめ）
  tone?: 'gold' | 'danger' | 'muted';
  // 押したときの音（normal：通常 / heavy：少し重い音）
  tapSound?: TapSound;
  // 音を鳴らさない（このあとお鈴が鳴るボタンなど）
  silent?: boolean;
};

export function FramedButton({
  label,
  onPress,
  disabled = false,
  scale,
  style,
  fontSize = 16,
  tone = 'gold',
  tapSound = 'normal',
  silent = false,
}: Props) {
  return (
    <TapPressable
      tapSound={tapSound}
      silent={silent}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { paddingVertical: 15 * scale },
        tone === 'danger' && styles.dangerFrame,
        tone === 'muted' && styles.mutedFrame,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            fontSize: fontSize * scale,
            letterSpacing: fontSize * 0.45 * scale,
            // 文字の間隔は最後の文字の後ろにも付き、文字が左に寄って見えるため、左にも同じだけ空けて中央にそろえる
            paddingLeft: fontSize * 0.45 * scale,
            textAlign: 'center',
          },
          tone === 'danger' && styles.dangerLabel,
          tone === 'muted' && styles.mutedLabel,
          disabled && styles.labelDisabled,
        ]}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </Text>
    </TapPressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.buttonBorder,
    backgroundColor: COLORS.buttonFill,
  },
  pressed: {
    backgroundColor: COLORS.buttonPressedFill,
  },
  disabled: {
    borderColor: COLORS.buttonDisabledBorder,
    backgroundColor: COLORS.buttonDisabledFill,
  },
  label: {
    color: COLORS.goldBright,
    fontFamily: SERIF,
  },
  dangerFrame: {
    borderColor: COLORS.buttonDangerBorder,
  },
  mutedFrame: {
    borderColor: COLORS.buttonMutedBorder,
  },
  dangerLabel: {
    color: COLORS.dangerSoft,
  },
  mutedLabel: {
    color: COLORS.textDim,
  },
  labelDisabled: {
    color: COLORS.textFaint,
  },
});
