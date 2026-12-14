/**
 * お鈴の余韻・供養の進み具合のバー（「お鈴の余韻 ───── 3 / 5秒」）
 * お参り（画面4）と供養で使う
 * message を渡すと、バーの代わりに同じ場所へその文字を出す（まわりの位置は動かさない）
 */

import { Animated, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { COLORS, SERIF } from '../Theme/Colors';
import { Text } from './AppText';

type Props = {
  label: string;
  // 0〜1
  progress: Animated.Value;
  seconds: number;
  totalSeconds: number;
  scale: number;
  message?: string;
  style?: StyleProp<ViewStyle>;
};

export function RitualProgressBar({ label, progress, seconds, totalSeconds, scale, message, style }: Props) {
  return (
    <View style={[styles.row, style]}>
      {message !== undefined ? (
        <Text style={[styles.message, { fontSize: 11.5 * scale }]}>{message}</Text>
      ) : (
        <>
          <Text style={[styles.label, { fontSize: 11 * scale }]}>{label}</Text>
          <View style={[styles.track, { height: 3 * scale, marginHorizontal: 10 * scale }]}>
            <Animated.View style={[styles.fill, { transform: [{ scaleX: progress }] }]} />
          </View>
          <Text style={[styles.label, { fontSize: 11 * scale }]}>
            {seconds} / {totalSeconds}秒
          </Text>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: COLORS.textDim,
    fontFamily: SERIF,
  },
  message: {
    flex: 1,
    color: COLORS.gold,
    fontFamily: SERIF,
    textAlign: 'center',
  },
  track: {
    flex: 1,
    backgroundColor: COLORS.ritualTrack,
    overflow: 'hidden',
  },
  fill: {
    width: '100%',
    height: '100%',
    // 左端を起点に伸ばす
    transformOrigin: 'left center',
    backgroundColor: COLORS.ritualFill,
  },
});
