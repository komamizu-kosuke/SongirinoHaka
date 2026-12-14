/**
 * 画面5 サイドバー（墓地案内）
 * - 一番上に、すべての墓の損額の合計（合計損切り額）
 * - 墓の一覧（○/100基、損額の大きい順。墓名と損額）。選ぶとその墓のお参りへ
 * - 新規の墓を建設（100基あるときは押せない）、墓じまいをする
 * - BGM・効果音（ボタンの音とお鈴）のオン／オフ（利用規約の上）
 * - 開いている間は、BGMをさらに小さくする
 * - 利用規約、このアプリについて、プライバシーポリシー、アプリを終了（確認してから閉じる）
 */

import { useCallback, useEffect, useState } from 'react';
import { BackHandler, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import type { DrawerContentComponentProps } from '@react-navigation/drawer';
import { useDrawerStatus } from '@react-navigation/drawer';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { setBgmEnabled } from '../Audio/Bgm';
import { ConfirmDialog } from '../Components/ConfirmDialog';
import { FramedButton } from '../Components/FramedButton';
import { TapPressable } from '../Components/TapPressable';
import { ToggleSwitch } from '../Components/ToggleSwitch';
import { GraveListItem } from '../Components/GraveListItem';
import { getGraveService, getSettings } from '../Data/AppData';
import type { Grave } from '../Domain/Grave';
import { formatLoss } from '../Domain/Format';
import { MAX_GRAVES, totalLossManYen } from '../Domain/GraveRules';
import { openGraveFromSidebar } from '../Navigation/NavigationRef';
import { useCurrentGraveStore } from '../Store/CurrentGraveStore';
import { useDataVersionStore } from '../Store/DataVersionStore';
import { COLORS, SERIF } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';

export function Sidebar({ navigation }: DrawerContentComponentProps) {
  const insets = useSafeAreaInsets();
  const { scale } = useViewport();
  const s = Math.min(scale, 1.1);
  const status = useDrawerStatus();
  const version = useDataVersionStore(st => st.version);
  const currentId = useCurrentGraveStore(st => st.graveId);
  const [graves, setGraves] = useState<Grave[] | null>(null);
  const [bgm, setBgm] = useState(() => getSettings().getBgmEnabled());
  const [se, setSe] = useState(() => getSettings().getSeEnabled());

  // サイドバーを開いたときと、データが変わったときに読み直す
  useEffect(() => {
    if (status !== 'open') {
      return;
    }
    let alive = true;
    getGraveService()
      .then(sv => sv.listGraves())
      .then(list => alive && setGraves(list))
      .catch(() => alive && setGraves([]));
    setBgm(getSettings().getBgmEnabled());
    setSe(getSettings().getSeEnabled());
    return () => {
      alive = false;
    };
  }, [status, version]);

  const goMain = useCallback(
    (screen: 'GraveCreate' | 'CloseGrave' | 'About' | 'Terms' | 'PrivacyPolicy', params?: object) => {
      navigation.closeDrawer();
      navigation.navigate('Main', { screen, params });
    },
    [navigation],
  );

  // 切り替えの音は、ボタン部品（TapPressable）が playSe で鳴らす（設定はその時点の値を読む）
  const onToggleBgm = (value: boolean) => {
    setBgm(value);
    setBgmEnabled(value);
  };

  const onToggleSe = (value: boolean) => {
    setSe(value);
    getSettings().setSeEnabled(value);
  };

  // アプリを終了する前に確認する
  const [exitOpen, setExitOpen] = useState(false);
  const confirmExit = () => setExitOpen(true);

  const count = graves?.length ?? 0;
  const canBuild = graves !== null && count < MAX_GRAVES;

  return (
    <View style={[styles.root, { paddingTop: insets.top + 20 * s, paddingBottom: insets.bottom + 16 * s }]}>
      <View style={styles.headerRow}>
        <Text style={[styles.title, { fontSize: 18 * s, letterSpacing: 6 * s }]}>墓地案内</Text>
        <TapPressable silent accessibilityRole="button" accessibilityLabel="サイドバーを閉じる" hitSlop={12} onPress={() => navigation.closeDrawer()}>
          <Text style={[styles.close, { fontSize: 22 * s }]}>×</Text>
        </TapPressable>
      </View>

      {/* 合計損切り額（すべての墓の損額の合計） */}
      <View style={[styles.totalBox, { marginTop: 16 * s, paddingVertical: 10 * s, paddingHorizontal: 12 * s }]}>
        <Text style={[styles.sub, { fontSize: 12 * s, letterSpacing: 1.5 * s, marginRight: 10 * s }]}>合計損切り額</Text>
        <Text
          style={[styles.total, { fontSize: 18 * s }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          accessibilityLabel={`合計損切り額 ${graves === null ? '読み込み中' : formatLoss(totalLossManYen(graves))}`}
        >
          {graves === null ? '—' : count === 0 ? '0円' : formatLoss(totalLossManYen(graves))}
        </Text>
      </View>

      <View style={[styles.subRow, { marginTop: 16 * s, marginBottom: 8 * s }]}>
        <Text style={[styles.sub, { fontSize: 12 * s, letterSpacing: 1.5 * s }]}>お参りする墓を選択</Text>
        <Text style={[styles.sub, { fontSize: 12 * s }]}>
          {count} / {MAX_GRAVES}
        </Text>
      </View>

      <ScrollView style={[styles.list, { maxHeight: 340 * s }]} contentContainerStyle={styles.listContent}>
        {graves !== null && graves.length === 0 && (
          <Text style={[styles.empty, { fontSize: 12 * s, padding: 14 * s }]}>まだ墓が建てられていません</Text>
        )}
        {graves?.map(g => (
          <GraveListItem
            key={g.id}
            grave={g}
            selected={g.id === currentId}
            scale={s}
            onPress={() => {
              navigation.closeDrawer();
              openGraveFromSidebar(g.id);
            }}
          />
        ))}
      </ScrollView>

      <FramedButton
        label="＋ 新規の墓を建設"
        scale={s}
        fontSize={14}
        disabled={!canBuild}
        onPress={() => goMain('GraveCreate')}
        style={{ marginTop: 16 * s }}
      />
      {graves !== null && !canBuild && (
        <Text style={[styles.note, { fontSize: 11 * s, marginTop: 6 * s }]}>
          墓は{MAX_GRAVES}基までです。墓じまいをしてから建ててください
        </Text>
      )}
      <FramedButton
        label="墓じまいをする"
        scale={s}
        fontSize={14}
        disabled={count === 0}
        onPress={() => goMain('CloseGrave')}
        tone="danger"
        style={{ marginTop: 10 * s }}
      />

      <View style={styles.flex} />

      <View style={[styles.rule, { marginBottom: 10 * s }]} />
      {[
        { label: 'BGM', value: bgm, onChange: onToggleBgm },
        { label: '効果音', value: se, onChange: onToggleSe },
      ].map(row => (
        <View key={row.label} style={[styles.soundRow, { marginBottom: 2 * s }]}>
          <Text style={[styles.link, { fontSize: 13 * s }]}>
            {row.label}　{row.value ? 'あり' : 'なし'}
          </Text>
          <ToggleSwitch accessibilityLabel={row.label} value={row.value} onChange={row.onChange} scale={s} />
        </View>
      ))}
      <TapPressable accessibilityRole="link" onPress={() => goMain('Terms', { mode: 'read' })} hitSlop={6}>
        <Text style={[styles.link, { fontSize: 13 * s, paddingVertical: 8 * s }]}>利用規約</Text>
      </TapPressable>
      <TapPressable accessibilityRole="link" onPress={() => goMain('About')} hitSlop={6}>
        <Text style={[styles.link, { fontSize: 13 * s, paddingVertical: 8 * s }]}>このアプリについて</Text>
      </TapPressable>
      <TapPressable accessibilityRole="link" onPress={() => goMain('PrivacyPolicy')} hitSlop={6}>
        <Text style={[styles.link, { fontSize: 13 * s, paddingVertical: 8 * s }]}>プライバシーポリシー</Text>
      </TapPressable>
      <FramedButton
        label="アプリを終了"
        scale={s}
        fontSize={13}
        onPress={confirmExit}
        tone="muted"
        style={{ marginTop: 10 * s }}
      />
      <ConfirmDialog
        visible={exitOpen}
        title="アプリを終了しますか？"
        cancelLabel="やめておく"
        confirmLabel="終了する"
        onCancel={() => setExitOpen(false)}
        onConfirm={() => {
          setExitOpen(false);
          BackHandler.exitApp();
        }}
        scale={s}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: COLORS.background,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  close: {
    color: COLORS.textDim,
  },
  subRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sub: {
    color: COLORS.textDim,
    fontFamily: SERIF,
  },
  totalBox: {
    // 「合計損切り額」と金額を同じ行に並べる
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.listBorder,
  },
  total: {
    flex: 1,
    color: COLORS.danger,
    fontFamily: SERIF,
    textAlign: 'right',
  },
  list: {
    flexGrow: 0,
    borderWidth: 1,
    borderColor: COLORS.listBorder,
  },
  listContent: {
    flexGrow: 0,
  },
  empty: {
    color: COLORS.textFaint,
    textAlign: 'center',
  },
  note: {
    color: COLORS.textDim,
    textAlign: 'center',
  },
  flex: {
    flex: 1,
  },
  rule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: COLORS.panelBorder,
  },
  soundRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  link: {
    color: COLORS.textDim,
    fontFamily: SERIF,
  },
});
