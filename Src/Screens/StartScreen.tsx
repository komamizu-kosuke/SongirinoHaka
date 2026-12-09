/**
 * 画面1 初期画面（墓が0基のとき）
 * 「損切りして二度と触りたくない銘柄を登録しよう。」
 * - 墓を建てる → 画面2
 * - お墓参りをする：墓が無いときは押せない（※まだ墓が建てられていません）
 *   ※ 画面7（再訪時の初期画面）を作るまでは、墓があれば損額が最大の墓のお参りへ進む
 */

import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../Components/AppHeader';
import { FramedButton } from '../Components/FramedButton';
import { getGraveService } from '../Data/AppData';
import { MAX_GRAVES } from '../Domain/GraveRules';
import { GraveyardCanvas } from '../Graveyard/GraveyardCanvas';
import { EMPTY_PLOT } from '../Graveyard/GraveyardLayout';
import { useTimeOfDay } from '../Graveyard/TimeOfDay';
import type { MainStackParamList } from '../Navigation/Types';
import { useDataVersionStore } from '../Store/DataVersionStore';
import { COLORS, SERIF } from '../Theme/Colors';
import { toScreenX, toScreenY, useViewport } from '../Theme/Viewport';

type Nav = NativeStackNavigationProp<MainStackParamList, 'Start'>;

type Summary = { count: number; featuredId: string | null };

export function StartScreen() {
  const navigation = useNavigation<Nav>();
  const viewport = useViewport();
  const { timeOfDay } = useTimeOfDay();
  const version = useDataVersionStore(s => s.version);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [tick, setTick] = useState(0);
  const s = viewport.scale;

  useFocusEffect(useCallback(() => setTick(t => t + 1), []));

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const service = await getGraveService();
        const graves = await service.listGraves();
        if (alive) {
          setSummary({ count: graves.length, featuredId: graves[0]?.id ?? null });
        }
      } catch {
        if (alive) {
          setSummary({ count: 0, featuredId: null });
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [version, tick]);

  const count = summary?.count ?? 0;
  const canBuild = summary !== null && count < MAX_GRAVES;
  const canVisit = summary !== null && summary.featuredId !== null;

  const panel = { x: 24, y: 232, width: 342, height: 350 };

  return (
    <View style={styles.root}>
      <GraveyardCanvas viewport={viewport} timeOfDay={timeOfDay} scene={null} showEmptyPlot />
      <AppHeader viewport={viewport} />

      <View
        style={[
          styles.panel,
          {
            left: toScreenX(viewport, panel.x),
            top: toScreenY(viewport, panel.y),
            width: panel.width * s,
            minHeight: panel.height * s,
            paddingHorizontal: 22 * s,
            paddingVertical: 34 * s,
          },
        ]}
      >
        <Text style={[styles.message, { fontSize: 14 * s, lineHeight: 28 * s }]}>
          {'損切りして\n二度と触りたくない銘柄を\n登録しよう。'}
        </Text>

        <FramedButton
          label="墓を建てる"
          scale={s}
          disabled={!canBuild}
          onPress={() => navigation.navigate('GraveCreate')}
          style={{ marginTop: 30 * s }}
        />
        {summary !== null && !canBuild && (
          <Text style={[styles.note, { fontSize: 10.5 * s, marginTop: 8 * s }]}>
            ※ 墓は{MAX_GRAVES}基までです。墓じまいをしてから建ててください
          </Text>
        )}

        <FramedButton
          label="お墓参りをする"
          scale={s}
          disabled={!canVisit}
          onPress={() => summary?.featuredId && navigation.navigate('Visit', { graveId: summary.featuredId })}
          style={{ marginTop: 14 * s }}
        />
        {summary !== null && !canVisit && (
          <Text style={[styles.note, { fontSize: 10.5 * s, marginTop: 8 * s }]}>※ まだ墓が建てられていません</Text>
        )}
      </View>

      <Text
        style={[
          styles.plotLabel,
          { top: toScreenY(viewport, EMPTY_PLOT.y - 24), fontSize: 11 * s, letterSpacing: 6 * s },
        ]}
      >
        ― 空き区画 ―
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  panel: {
    position: 'absolute',
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
  },
  message: {
    color: COLORS.text,
    fontFamily: SERIF,
    textAlign: 'center',
  },
  note: {
    color: COLORS.textDim,
    textAlign: 'center',
  },
  plotLabel: {
    position: 'absolute',
    left: 0,
    right: 0,
    textAlign: 'center',
    color: COLORS.textFaint,
    fontFamily: SERIF,
  },
});
