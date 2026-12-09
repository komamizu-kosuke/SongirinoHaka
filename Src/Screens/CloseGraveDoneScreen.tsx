/**
 * 画面6-2 墓じまい完了
 * 更地にして「お疲れさまでした。早速（銘柄）にエントリーをしてみましょう。」と残りの墓の数を表示
 * （この文言は皮肉の演出。利用規約とこのアプリについてに明記している）
 * 「墓地へ戻る」で起動時と同じ振り分け（0基なら画面1、1基以上なら画面7）
 */

import { BackHandler, StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { useFocusEffect, useRoute, type RouteProp } from '@react-navigation/native';
import { useCallback } from 'react';
import { AppHeader } from '../Components/AppHeader';
import { FramedButton } from '../Components/FramedButton';
import { MAX_GRAVES } from '../Domain/GraveRules';
import { GraveyardCanvas } from '../Graveyard/GraveyardCanvas';
import { EMPTY_PLOT } from '../Graveyard/GraveyardLayout';
import { useTimeOfDay } from '../Graveyard/TimeOfDay';
import { resetToEntry } from '../Navigation/NavigationRef';
import type { MainStackParamList } from '../Navigation/Types';
import { COLORS, SERIF } from '../Theme/Colors';
import { toScreenX, toScreenY, useViewport } from '../Theme/Viewport';

export function CloseGraveDoneScreen() {
  const route = useRoute<RouteProp<MainStackParamList, 'CloseGraveDone'>>();
  const { productName, remaining } = route.params;
  const viewport = useViewport();
  const { timeOfDay } = useTimeOfDay();
  const s = viewport.scale;

  // 端末の「戻る」でも墓地へ戻る（しまった墓の画面には戻らない）
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        resetToEntry();
        return true;
      });
      return () => sub.remove();
    }, []),
  );

  return (
    <View style={styles.root}>
      <GraveyardCanvas viewport={viewport} timeOfDay={timeOfDay} scene={null} showEmptyPlot />
      <AppHeader viewport={viewport} />

      <View
        style={[
          styles.panel,
          {
            left: toScreenX(viewport, 24),
            top: toScreenY(viewport, 220),
            width: 342 * s,
            paddingHorizontal: 22 * s,
            paddingVertical: 30 * s,
          },
        ]}
      >
        <Text style={[styles.title, { fontSize: 19 * s, letterSpacing: 8 * s }]}>お疲れさまでした。</Text>
        <Text style={[styles.body, { fontSize: 14 * s, lineHeight: 30 * s, marginTop: 20 * s }]}>
          早速 <Text style={styles.product}>{productName}</Text> に{'\n'}エントリーをしてみましょう。
        </Text>
        <Text style={[styles.remaining, { fontSize: 11 * s, marginTop: 16 * s }]}>
          （残りの墓　{remaining} / {MAX_GRAVES}）
        </Text>
        <FramedButton
          label="墓地へ戻る"
          scale={s}
          tone="muted"
          onPress={() => resetToEntry()}
          // 文字に対して枠が窮屈にならないよう、幅を決めて広げる
          style={{ marginTop: 22 * s, width: 220 * s }}
        />
      </View>

      <Text
        style={[styles.plotLabel, { top: toScreenY(viewport, EMPTY_PLOT.y - 24), fontSize: 11 * s, letterSpacing: 8 * s }]}
      >
        ― 更地 ―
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
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
  },
  title: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  body: {
    color: COLORS.textDim,
    fontFamily: SERIF,
    textAlign: 'center',
  },
  product: {
    color: COLORS.goldBright,
  },
  remaining: {
    color: COLORS.textFaint,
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
