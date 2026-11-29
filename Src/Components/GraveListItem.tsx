/**
 * 墓の一覧の1行（サイドバーと墓じまい選択で使う）
 * 「墓格の小さな札（普・壱・弐・参）　墓名　−80万」。選んでいる墓は左に金色の線を付ける
 * 「壱・弐・参」の番号は墓格と紛らわしいため付けない（手順1で決めたとおり）
 */

import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Grave } from '../Domain/Grave';
import { fullGraveName } from '../Domain/GraveKind';
import { getGraveGrade, type GraveGrade } from '../Domain/GraveGrade';
import { formatLossShort } from '../Domain/Format';
import { COLORS, SERIF } from '../Theme/Colors';

export const GRADE_SHORT_LABEL: Record<GraveGrade, string> = {
  normal: '普',
  ichi: '壱',
  ni: '弐',
  san: '参',
};

type Props = {
  grave: Grave;
  selected: boolean;
  onPress: () => void;
  scale: number;
};

export function GraveListItem({ grave, selected, onPress, scale }: Props) {
  const grade = getGraveGrade(grave.lossManYen);
  return (
    <Pressable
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
      <View style={[styles.tag, { width: 22 * scale, height: 22 * scale, marginRight: 10 * scale }]}>
        <Text style={[styles.tagText, { fontSize: 11 * scale }]}>{GRADE_SHORT_LABEL[grade]}</Text>
      </View>
      <Text style={[styles.name, { fontSize: 14.5 * scale }]} numberOfLines={1}>
        {fullGraveName(grave.graveName, grave.kind)}
      </Text>
      <Text style={[styles.loss, { fontSize: 12 * scale, marginLeft: 8 * scale }]}>
        {formatLossShort(grave.lossManYen)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2a2823',
  },
  selected: {
    backgroundColor: '#1b1813',
  },
  pressed: {
    backgroundColor: '#211d16',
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
  tag: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.goldDim,
  },
  tagText: {
    color: COLORS.gold,
    fontFamily: SERIF,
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
