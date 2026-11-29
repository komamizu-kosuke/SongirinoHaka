/**
 * このアプリについて
 * 目的、通信しないこと、データは端末内だけ、投資助言ではないこと、内蔵の銘柄一覧の日付
 */

import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { DocumentHeader } from '../Components/DocumentHeader';
import { DocumentView } from '../Components/DocumentView';
import { getStockListUpdatedAt } from '../Data/StockListRepository';
import { ABOUT_SECTIONS } from '../Texts/Terms';
import { COLORS, SERIF } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';

export function AboutScreen() {
  const navigation = useNavigation();
  const { scale } = useViewport();
  const s = Math.min(scale, 1.1);

  return (
    <View style={styles.root}>
      <DocumentHeader title="このアプリについて" scale={s} onBack={() => navigation.goBack()} />
      <DocumentView
        sections={ABOUT_SECTIONS}
        scale={s}
        footer={
          <Text style={[styles.note, { fontSize: 11.5 * s, marginTop: 16 * s, lineHeight: 19 * s }]}>
            {`銘柄一覧：東証の上場銘柄をもとにアプリに内蔵（${getStockListUpdatedAt()} 時点）。\n更新はアプリのバージョンアップのときに行います。`}
          </Text>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  note: {
    color: COLORS.textDim,
    fontFamily: SERIF,
  },
});
