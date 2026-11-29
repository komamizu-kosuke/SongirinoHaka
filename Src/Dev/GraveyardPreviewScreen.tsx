/**
 * 手順6の描画の試作用の画面（手順8で本番の画面に置き換える）
 * 墓地のキャンバスに、右上の時間帯と時刻、開発時だけの時間帯切り替えを重ねる
 */

import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GraveyardCanvas } from '../Graveyard/GraveyardCanvas';
import {
  formatClock,
  TIME_OF_DAY_LABEL,
  useTimeOfDay,
} from '../Graveyard/TimeOfDay';
import { useViewport } from '../Theme/Viewport';
import { TimeOfDaySwitch } from './TimeOfDaySwitch';

// 仮の墓
const SAMPLE_GRAVE_NAME = '架空ＨＤ之墓';
const SAMPLE_VISIT_COUNT = 12;

export function GraveyardPreviewScreen() {
  const insets = useSafeAreaInsets();
  const viewport = useViewport();
  const { now, timeOfDay } = useTimeOfDay();
  const s = viewport.scale;

  return (
    <View style={styles.root}>
      <GraveyardCanvas
        viewport={viewport}
        timeOfDay={timeOfDay}
        graveName={SAMPLE_GRAVE_NAME}
        visitCount={SAMPLE_VISIT_COUNT}
      />

      {/* 右上：時間帯と時刻（例：夜 22:14） */}
      <Text
        style={[
          styles.clock,
          { top: insets.top + 14 * s, right: 18 * s, fontSize: 14 * s },
        ]}
      >
        {`${TIME_OF_DAY_LABEL[timeOfDay]} ${formatClock(now)}`}
      </Text>

      {__DEV__ && (
        <View style={[styles.devSwitch, { bottom: insets.bottom + 16 * s }]}>
          <TimeOfDaySwitch scale={s} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0a0a0c',
  },
  clock: {
    position: 'absolute',
    color: '#d8cfb8',
    fontFamily: 'serif',
    letterSpacing: 1,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 3,
  },
  devSwitch: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
});
