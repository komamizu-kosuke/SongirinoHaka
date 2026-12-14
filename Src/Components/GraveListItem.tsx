/**
 * 墓の一覧の1行（サイドバーと墓じまい選択で使う）
 * 「墓名　−80万」。選んでいる墓は左に金色の線を付ける
 * 「壱・弐・参」の番号は墓格と紛らわしいため付けない
 */

import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { TapPressable } from './TapPressable';
import type { Grave } from '../Domain/Grave';
import { fullGraveName } from '../Domain/GraveKind';
import { formatLossShort } from '../Domain/Format';
import { COLORS, SERIF } from '../Theme/Colors';

type Props = {
  grave: Grave;
  selected: boolean;
  onPress: () => void;
  scale: number;
};

export function GraveListItem({ grave, selected, onPress, scale }: Props) {
  return (
    <TapPressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${fullGraveName(grave.graveName, grave.kind)}、損額${formatLossShort(grave.lossManYen)}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { paddingVertical: 12 * scale, paddingHorizontal: 12 * scale },
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
    >
      <View style={[styles.marker, selected && styles.markerOn]} />
      <Text style={[styles.name, { fontSize: 14.5 * scale }]} numberOfLines={1}>
        {fullGraveName(grave.graveName, grave.kind)}
      </Text>
      <Text style={[styles.loss, { fontSize: 12 * scale, marginLeft: 8 * scale }]}>
        {formatLossShort(grave.lossManYen)}
      </Text>
    </TapPressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.listBorder,
  },
  selected: {
    backgroundColor: COLORS.listSelectedFill,
  },
  pressed: {
    backgroundColor: COLORS.listPressedFill,
  },
  marker: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 2,
  },
  markerOn: {
    backgroundColor: COLORS.gold,
  },
  name: {
    flex: 1,
    color: COLORS.text,
    fontFamily: SERIF,
  },
  loss: {
    color: COLORS.danger,
  },
});
