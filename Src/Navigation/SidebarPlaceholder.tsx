/**
 * サイドバーの枠（中身は手順8の後半で作る）
 */

import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SERIF } from '../Theme/Colors';

export function SidebarPlaceholder() {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.root, { paddingTop: insets.top + 28 }]}>
      <Text style={styles.title}>墓 地 案 内</Text>
      <View style={styles.rule} />
      <Text style={styles.note}>墓の一覧などは、このあと作ります。</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 24,
    backgroundColor: COLORS.background,
  },
  title: {
    color: COLORS.gold,
    fontFamily: SERIF,
    fontSize: 18,
    letterSpacing: 4,
  },
  rule: {
    height: 1,
    backgroundColor: COLORS.panelBorder,
    marginVertical: 16,
  },
  note: {
    color: COLORS.textDim,
    fontFamily: SERIF,
    fontSize: 13,
    lineHeight: 20,
  },
});
