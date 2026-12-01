/**
 * このアプリについて
 * 目的、誓いと供養の意味、使い方、墓に記す名前、自己責任、データ、広告、開発者への問い合わせ、ほかのアプリ
 * - 本文は Src/Texts/About.json。**文字** は太字、{名前} はメールアドレス・URL・日付の差し込み
 * - メールアドレスとURLは Src/Config/Links.ts の値。空の間は「作成中」と出し、押しても何もしない
 * - 一番下に、内蔵の銘柄一覧の日付を小さく出す
 */

import { useMemo } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { playTap } from '../Audio/TapSound';
import { DocumentHeader } from '../Components/DocumentHeader';
import { aboutInserts } from '../Texts/AboutInserts';
import { ABOUT } from '../Texts/Documents';
import { parseBody, parseLine, type Segment } from '../Texts/RichText';
import { COLORS, SERIF } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';

// 墓地の夜に合わせた、青みのある暗い背景
const NIGHT_BACKGROUND = '#07080d';

// メールアプリ・ブラウザで開く（開けなくても何もしない）
function openLink(url: string) {
  playTap();
  Linking.openURL(url).catch(() => undefined);
}

function renderSegment(seg: Segment, key: number) {
  switch (seg.kind) {
    case 'bold':
      return (
        <Text key={key} style={styles.bold}>
          {seg.text}
        </Text>
      );
    case 'insert':
      if (!seg.url) {
        return (
          <Text key={key} style={styles.pending}>
            {seg.label}
          </Text>
        );
      }
      return (
        <Text key={key} accessibilityRole="link" style={styles.link} onPress={() => openLink(seg.url as string)}>
          {seg.label}
        </Text>
      );
    default:
      return seg.text;
  }
}

export function AboutScreen() {
  const navigation = useNavigation();
  const { scale } = useViewport();
  const s = Math.min(scale, 1.1);
  const inserts = useMemo(() => aboutInserts(), []);
  const sections = useMemo(
    () => ABOUT.sections.map(sec => ({ heading: sec.heading, lines: parseBody(sec.body, inserts) })),
    [inserts],
  );
  const footnote = useMemo(() => parseLine(ABOUT.footnote, inserts), [inserts]);

  return (
    <View style={styles.root}>
      <DocumentHeader title={ABOUT.title} scale={s} onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22 * s, paddingBottom: 40 * s }}>
        {sections.map(sec => (
          <View key={sec.heading} style={[styles.section, { paddingVertical: 14 * s }]}>
            <Text style={[styles.heading, { fontSize: 14.5 * s, marginBottom: 8 * s }]}>{sec.heading}</Text>
            <Text style={[styles.body, { fontSize: 13 * s, lineHeight: 22 * s }]}>
              {sec.lines.map((line, i) => (
                <Text key={i}>
                  {i > 0 ? '\n' : ''}
                  {line.map(renderSegment)}
                </Text>
              ))}
            </Text>
          </View>
        ))}
        <Text style={[styles.note, { fontSize: 10.5 * s, marginTop: 18 * s, lineHeight: 17 * s }]}>
          {footnote.map(renderSegment)}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: NIGHT_BACKGROUND,
  },
  section: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#25242a',
  },
  heading: {
    color: COLORS.gold,
    fontFamily: SERIF,
  },
  body: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  bold: {
    color: COLORS.goldBright,
    fontWeight: '700',
  },
  link: {
    color: COLORS.goldBright,
    textDecorationLine: 'underline',
  },
  pending: {
    color: COLORS.textFaint,
  },
  note: {
    color: COLORS.textDim,
    fontFamily: SERIF,
  },
});
