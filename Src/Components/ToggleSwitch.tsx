/**
 * オン／オフの切り替え（BGM・効果音）
 * 端末の Switch は、押したときに Android のタッチ音が鳴ることがあるため、共通のボタン部品（TapPressable）で作る
 */

import { StyleSheet, View } from 'react-native';
import { COLORS } from '../Theme/Colors';
import { TapPressable } from './TapPressable';

type Props = {
  value: boolean;
  onChange: (value: boolean) => void;
  accessibilityLabel: string;
  scale: number;
};

export function ToggleSwitch({ value, onChange, accessibilityLabel, scale }: Props) {
  const w = 44 * scale;
  const h = 24 * scale;
  const knob = 18 * scale;
  return (
    <TapPressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value }}
      hitSlop={8}
      onPress={() => onChange(!value)}
      style={[styles.track, { width: w, height: h, borderRadius: h / 2 }, value && styles.trackOn]}
    >
      <View
        style={[
          styles.knob,
          {
            width: knob,
            height: knob,
            borderRadius: knob / 2,
            left: value ? w - knob - 3 * scale : 3 * scale,
            top: (h - knob) / 2 - 1,
          },
          value && styles.knobOn,
        ]}
      />
    </TapPressable>
  );
}

const styles = StyleSheet.create({
  track: {
    backgroundColor: COLORS.toggleTrack,
    borderWidth: 1,
    borderColor: COLORS.toggleBorder,
  },
  trackOn: {
    backgroundColor: COLORS.toggleTrackOn,
    borderColor: COLORS.toggleBorderOn,
  },
  knob: {
    position: 'absolute',
    backgroundColor: COLORS.toggleKnob,
  },
  knobOn: {
    backgroundColor: COLORS.gold,
  },
});
