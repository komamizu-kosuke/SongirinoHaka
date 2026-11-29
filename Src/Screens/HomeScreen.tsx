/**
 * 画面7 再訪時の初期画面（墓が1基以上のとき）
 * 損切り額が最大の墓（同額なら建立日が古い方）を表示する
 * 「おかえりなさい。チャートを開く前に、まずは手を合わせましょう。」、損切り額の順位、前回のお参り日時、連続日数
 * 「お参りする」を押すと、お参りの画面を開いてすぐにお参り（線香・お鈴・合掌）を始める
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../Components/AppHeader';
import { FramedButton } from '../Components/FramedButton';
import { GraveRecordButton, GraveRecordPanel } from '../Components/GraveRecord';

import { getGraveService } from '../Data/AppData';
import type { FeaturedGraveInfo } from '../Data/GraveService';
import { formatDateTime, formatLossShort } from '../Domain/Format';
import { GraveyardCanvas } from '../Graveyard/GraveyardCanvas';
import { toGraveScene } from '../Graveyard/GraveScene';
import { useTimeOfDay } from '../Graveyard/TimeOfDay';
import { resetToEntry } from '../Navigation/NavigationRef';
import type { MainStackParamList } from '../Navigation/Types';
import { useCurrentGraveStore } from '../Store/CurrentGraveStore';
import { useDataVersionStore } from '../Store/DataVersionStore';
import { COLORS, SERIF } from '../Theme/Colors';
import { toScreenX, toScreenY, useViewport } from '../Theme/Viewport';

type Nav = NativeStackNavigationProp<MainStackParamList, 'Home'>;

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const viewport = useViewport();
  const { timeOfDay } = useTimeOfDay();
  const version = useDataVersionStore(st => st.version);
  const setCurrent = useCurrentGraveStore(st => st.setGraveId);
  const [info, setInfo] = useState<FeaturedGraveInfo | null>(null);
  const [tick, setTick] = useState(0);
  const s = viewport.scale;
  const [recordOpen, setRecordOpen] = useState(false);

  useFocusEffect(useCallback(() => setTick(t => t + 1), []));

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const service = await getGraveService();
        // 連続日数は、お参りの記録と同じく端末の時刻で数える
        const result = await service.getFeaturedGraveInfo(new Date());
        if (!alive) {
          return;
        }
        if (!result) {
          // 墓が無くなっていたら、起動時と同じ振り分けへ（画面1）
          resetToEntry();
          return;
        }
        setInfo(result);
        // 裏に残っているとき（ほかの墓でお参りしてデータが変わったときなど）は、
        // サイドバーの「今表示している墓」を書き換えない
        if (navigation.isFocused()) {
          setCurrent(result.grave.id);
        }
      } catch {
        // 読み込めないときは、表示を変えない
      }
    })();
    return () => {
      alive = false;
    };
  }, [version, tick, setCurrent, navigation]);

  const scene = useMemo(() => (info ? toGraveScene(info.grave, info.visit.count) : null), [info]);
  // 「お参りする」で、お参りの画面を開いてすぐに始める
  const goVisit = () => info && navigation.navigate('Visit', { graveId: info.grave.id, autoStart: true });

  const lastVisit = info?.visit.lastVisitAt;

  return (
    <View style={styles.root}>
      <GraveyardCanvas viewport={viewport} timeOfDay={timeOfDay} scene={scene} />

      <AppHeader viewport={viewport} />

      {info && (
        <>
          {/* 上から順に：あいさつ → 順位と連続日数 → 前回のお参り（墓の上に重ならないよう、まとめて流し込む） */}
          <View style={[styles.top, { left: toScreenX(viewport, 22), top: toScreenY(viewport, 100), width: 346 * s }]}>
            <View style={[styles.panel, { paddingVertical: 8 * s, paddingHorizontal: 10 * s }]}>
              <Text style={[styles.welcome, { fontSize: 14.5 * s, letterSpacing: 5 * s }]}>おかえりなさい。</Text>
              <Text style={[styles.sub, { fontSize: 11 * s, marginTop: 3 * s }]}>
                チャートを開く前に、まずは手を合わせましょう。
              </Text>
            </View>

            <View style={[styles.chipRow, { marginTop: 6 * s }]}>
              <View style={[styles.chip, { paddingVertical: 3 * s, paddingHorizontal: 7 * s }]}>
                <Text style={[styles.chipText, { fontSize: 10.5 * s }]}>
                  損切り額最大 <Text style={styles.loss}>{formatLossShort(info.grave.lossManYen)}</Text>（{info.total}基中{info.rank}位）
                </Text>
              </View>
              <View style={[styles.chip, { paddingVertical: 3 * s, paddingHorizontal: 7 * s }]}>
                <Text style={[styles.chipText, { fontSize: 10.5 * s }]}>
                  {info.streakDays > 0 ? `${info.streakDays}日連続お参り中` : '連続お参り 0日'}
                </Text>
              </View>
            </View>

            <Text style={[styles.last, { fontSize: 10 * s, marginTop: 4 * s }]}>
              {lastVisit ? `前回のお参り　${formatDateTime(lastVisit)}` : 'この墓には、まだお参りしていません'}
            </Text>
          </View>
          <FramedButton
            label="お参りする"
            scale={s}
            onPress={goVisit}
            style={[styles.bottomButton, { left: toScreenX(viewport, 24), width: 342 * s, top: toScreenY(viewport, 760) }]}
          />
        </>
      )}

      {/* 墓誌を見る（墓の下、お参りするボタンの上） */}
      {info && (
        <>
          <GraveRecordButton
            onPress={() => setRecordOpen(true)}
            scale={s}
            left={toScreenX(viewport, 115)}
            top={toScreenY(viewport, 708)}
            width={160 * s}
          />
          <GraveRecordPanel
            visible={recordOpen}
            onClose={() => setRecordOpen(false)}
            grave={info.grave}
            visit={info.visit}
            scale={s}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  top: {
    position: 'absolute',
  },
  panel: {
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: '#4a4436',
  },
  welcome: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  sub: {
    color: COLORS.textDim,
    fontFamily: SERIF,
  },
  last: {
    alignSelf: 'flex-end',
    color: COLORS.gold,
    fontFamily: SERIF,
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowRadius: 3,
  },
  chipRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chip: {
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: '#4a4436',
  },
  chipText: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  loss: {
    color: COLORS.danger,
  },
  bottomButton: {
    position: 'absolute',
  },
});
