/**
 * ライセンス（このアプリについて の一番下のボタンから開く）
 * 使っているオープンソースソフトウェアの、表示が必須の著作権表示とライセンスの文だけを並べる
 * - 内容は Src/Texts/Licenses.json（Tools/CreateLicenses.js で作る）
 * - 文章が長いので、見えている所だけを作る（FlatList）
 */

import { FlatList, StyleSheet, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text } from '../Components/AppText';
import { DocumentHeader } from '../Components/DocumentHeader';
import { LICENSES, licenseBlocks, type LicenseBlock } from '../Texts/LicenseDocument';
import { COLORS, SERIF } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';

const BLOCKS = licenseBlocks(LICENSES);

function renderBlock(block: LicenseBlock, s: number) {
  switch (block.kind) {
    case 'line':
      return <View style={[styles.line, { marginVertical: 14 * s }]} />;
    case 'heading':
      return <Text style={[styles.heading, { fontSize: 14.5 * s, marginBottom: 8 * s }]}>{block.text}</Text>;
    default:
      return <Text style={[styles.original, { fontSize: 11 * s, lineHeight: 17 * s, marginBottom: 14 * s }]}>{block.text}</Text>;
  }
}

export function LicensesScreen() {
  const navigation = useNavigation();
  const { scale } = useViewport();
  const s = Math.min(scale, 1.1);
  const insets = useSafeAreaInsets();
  return (
    <View style={styles.root}>
      <DocumentHeader title={LICENSES.title} scale={s} onBack={() => navigation.goBack()} />
      {/* 一番下まで読んだとき、画面下のナビゲーションバーに重ならないようにする */}
      <FlatList
        data={BLOCKS}
        keyExtractor={(_, index) => String(index)}
        renderItem={({ item }) => renderBlock(item, s)}
        contentContainerStyle={{ paddingHorizontal: 22 * s, paddingTop: 8 * s, paddingBottom: 40 * s + insets.bottom }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  line: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.divider,
  },
  heading: {
    color: COLORS.documentAccent,
    fontFamily: SERIF,
  },
  original: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
});
