/**
 * 利用規約・プライバシーポリシー・このアプリについて の本文を表示する部品
 * 版と制定日、前文、見出しと本文の組を、スクロールで並べる
 */

import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AppDocument } from '../Texts/Documents';
import { COLORS, SERIF } from '../Theme/Colors';

type Props = {
  document: AppDocument;
  scale: number;
  // 本文の下に置くもの（同意ボタンなど）
  footer?: ReactNode;
  // 本文の上に置く案内
  notice?: string;
};

export function DocumentView({ document, scale, footer, notice }: Props) {
  const s = scale;
  // 一番下まで読んだとき、画面下のナビゲーションバーに重ならないようにする
  const insets = useSafeAreaInsets();
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 22 * s, paddingBottom: 40 * s + insets.bottom }}>
      {notice && (
        <Text style={[styles.notice, { fontSize: 13 * s, lineHeight: 22 * s, marginBottom: 8 * s }]}>{notice}</Text>
      )}
      {document.version && (
        <Text style={[styles.meta, { fontSize: 11 * s, marginBottom: 8 * s }]}>
          第{document.version}版　{document.enactedAt} 制定
        </Text>
      )}
      {document.lead && (
        <Text style={[styles.body, { fontSize: 13 * s, lineHeight: 22 * s, marginBottom: 6 * s }]}>{document.lead}</Text>
      )}
      {document.sections.map(sec => (
        <View key={sec.heading} style={[styles.section, { paddingVertical: 12 * s }]}>
          <Text style={[styles.heading, { fontSize: 14 * s, marginBottom: 6 * s }]}>{sec.heading}</Text>
          <Text style={[styles.body, { fontSize: 13 * s, lineHeight: 22 * s }]}>{sec.body}</Text>
        </View>
      ))}
      {footer}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  notice: {
    color: COLORS.documentAccent,
    fontFamily: SERIF,
  },
  meta: {
    color: COLORS.textDim,
    fontFamily: SERIF,
    textAlign: 'right',
  },
  section: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: COLORS.divider,
  },
  heading: {
    color: COLORS.documentAccent,
    fontFamily: SERIF,
  },
  body: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
});
