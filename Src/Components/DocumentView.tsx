/**
 * 利用規約・このアプリについて の本文を表示する部品
 * 見出しと本文の組を、暗いパネルの中にスクロールで並べる
 */

import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { DocumentSection } from '../Texts/Terms';
import { COLORS, SERIF } from '../Theme/Colors';

type Props = {
  sections: DocumentSection[];
  scale: number;
  // 本文の下に置くもの（同意ボタンなど）
  footer?: ReactNode;
  // 本文の上に置く説明
  lead?: string;
};

export function DocumentView({ sections, scale, footer, lead }: Props) {
  const s = scale;
  return (
    <ScrollView contentContainerStyle={{ paddingHorizontal: 22 * s, paddingBottom: 40 * s }}>
      {lead && <Text style={[styles.lead, { fontSize: 13 * s, lineHeight: 22 * s, marginBottom: 10 * s }]}>{lead}</Text>}
      {sections.map(sec => (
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
  lead: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  section: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2e2b25',
  },
  heading: {
    color: COLORS.gold,
    fontFamily: SERIF,
  },
  body: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
});
