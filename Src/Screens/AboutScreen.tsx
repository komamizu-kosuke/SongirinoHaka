/**
 * このアプリについて
 * 目的、誓いと供養の意味、使い方、墓に記す名前、自己責任、データ、広告、開発者への問い合わせ
 * - 本文は Src/Texts/About.json。**文字** は太字、{名前} はメールアドレス・日付の差し込み
 * - メールアドレスは Src/Config/Links.ts の値。空の間は「作成中」と出し、押しても何もしない
 * - 本文の下に、内蔵の銘柄一覧の日付を小さく出す
 * - 一番下に、「ライセンス」の画面を開くボタンを置く
 */

import { useMemo } from 'react';
import { Linking, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DocumentHeader } from '../Components/DocumentHeader';
import { FramedButton } from '../Components/FramedButton';
import type { MainStackParamList } from '../Navigation/Types';
import { TapPressable } from '../Components/TapPressable';
import { aboutInserts } from '../Texts/AboutInserts';
import { ABOUT } from '../Texts/Documents';
import { LICENSES } from '../Texts/LicenseDocument';
import { parseBody, parseLine, type Segment } from '../Texts/RichText';
import { COLORS, SERIF } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';

// 墓地の夜に合わせた、青みのある暗い背景
const NIGHT_BACKGROUND = '#07080d';

// メールアプリ・ブラウザで開く（開けなくても何もしない）
function openLink(url: string) {
  Linking.openURL(url).catch(() => undefined);
}

// 文字の中に置く部分（太字・押せない差し込み・ふつうの文字）
function renderInline(seg: Segment, key: number) {
  switch (seg.kind) {
    case 'bold':
      return (
        <Text key={key} style={styles.bold}>
          {seg.text}
        </Text>
      );
    case 'insert':
      return (
        <Text key={key} style={seg.url ? styles.link : styles.pending}>
          {seg.label}
        </Text>
      );
    default:
      return seg.text;
  }
}

const hasLink = (line: Segment[]) => line.some(seg => seg.kind === 'insert' && seg.url);

/**
 * 本文の行を並べる
 * 押せるリンクがある行は、リンクを共通のボタン部品（TapPressable）にする
 * （文字に onPress を付けると、Android のタッチ音が効果音の設定と関係なく鳴るため）
 */
function renderLines(lines: Segment[][], textStyle: object) {
  const blocks: { link: boolean; lines: Segment[][] }[] = [];
  for (const line of lines) {
    const link = hasLink(line);
    const last = blocks[blocks.length - 1];
    if (!link && last && !last.link) {
      last.lines.push(line);
    } else {
      blocks.push({ link, lines: [line] });
    }
  }
  return blocks.map((block, b) => {
    if (!block.link) {
      return (
        <Text key={b} style={textStyle}>
          {block.lines.map((line, i) => (
            <Text key={i}>
              {i > 0 ? '\n' : ''}
              {line.map(renderInline)}
            </Text>
          ))}
        </Text>
      );
    }
    return (
      <View key={b} style={styles.linkRow}>
        {block.lines[0].map((seg, i) =>
          seg.kind === 'insert' && seg.url ? (
            <TapPressable key={i} accessibilityRole="link" onPress={() => openLink(seg.url as string)} hitSlop={6}>
              <Text style={[textStyle, styles.link]}>{seg.label}</Text>
            </TapPressable>
          ) : (
            <Text key={i} style={textStyle}>
              {renderInline(seg, i)}
            </Text>
          ),
        )}
      </View>
    );
  });
}

export function AboutScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const { scale } = useViewport();
  const s = Math.min(scale, 1.1);
  const insets = useSafeAreaInsets();
  const inserts = useMemo(() => aboutInserts(), []);
  const sections = useMemo(
    () => ABOUT.sections.map(sec => ({ heading: sec.heading, lines: parseBody(sec.body, inserts) })),
    [inserts],
  );
  const footnote = useMemo(() => parseLine(ABOUT.footnote, inserts), [inserts]);

  return (
    <View style={styles.root}>
      <DocumentHeader title={ABOUT.title} scale={s} onBack={() => navigation.goBack()} />
      {/* 一番下まで読んだとき、画面下のナビゲーションバーに重ならないようにする */}
      <ScrollView contentContainerStyle={{ paddingHorizontal: 22 * s, paddingBottom: 40 * s + insets.bottom }}>
        {sections.map(sec => (
          <View key={sec.heading} style={[styles.section, { paddingVertical: 14 * s }]}>
            <Text style={[styles.heading, { fontSize: 14.5 * s, marginBottom: 8 * s }]}>{sec.heading}</Text>
            {renderLines(sec.lines, [styles.body, { fontSize: 13 * s, lineHeight: 22 * s }])}
          </View>
        ))}
        <View style={{ marginTop: 18 * s }}>
          {renderLines([footnote], [styles.note, { fontSize: 10.5 * s, lineHeight: 17 * s }])}
        </View>
        <FramedButton
          label={LICENSES.title}
          scale={s}
          fontSize={14}
          onPress={() => navigation.navigate('Licenses')}
          style={{ marginTop: 22 * s }}
        />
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
    color: COLORS.documentAccent,
    fontFamily: SERIF,
  },
  body: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  linkRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
  },
  bold: {
    color: COLORS.documentAccent,
    fontWeight: '700',
  },
  link: {
    color: COLORS.documentAccent,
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
