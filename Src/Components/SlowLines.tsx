/**
 * 文を1行ずつゆっくり浮かび上がらせる（墓じまいの確認文など）
 * - はじめに少し間をとり、そのあと1行ずつ（lineMs ごとに）表示する。空の行は間として扱う
 * - 全部の行の場所は最初から取っておくので、表示の途中で下のボタンが動かない
 * - 文が変わったら、最初からやり直す。全部出たら onDone を呼ぶ
 */

import { useEffect, useMemo, useRef } from 'react';
import { Animated, StyleSheet, View, type StyleProp, type TextStyle } from 'react-native';
import { AnimatedText } from './AppText';

type Props = {
  text: string;
  style?: StyleProp<TextStyle>;
  // 空の行の高さ
  blankHeight: number;
  // 表示を始める前の間（ミリ秒）
  pauseMs?: number;
  // 1行あたりの時間（ミリ秒）
  lineMs?: number;
  onDone?: () => void;
};

export function SlowLines({ text, style, blankHeight, pauseMs = 700, lineMs = 600, onDone }: Props) {
  const lines = useMemo(() => text.split('\n'), [text]);
  const opacities = useMemo(() => lines.map(() => new Animated.Value(0)), [lines]);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;

  useEffect(() => {
    const steps: Animated.CompositeAnimation[] = [Animated.delay(pauseMs)];
    lines.forEach((line, i) => {
      if (line.trim() === '') {
        return;
      }
      steps.push(
        Animated.parallel([
          Animated.timing(opacities[i], { toValue: 1, duration: lineMs * 0.9, useNativeDriver: true }),
          Animated.delay(lineMs),
        ]),
      );
    });
    const anim = Animated.sequence(steps);
    anim.start(({ finished }) => {
      if (finished) {
        onDoneRef.current?.();
      }
    });
    return () => anim.stop();
  }, [lines, opacities, pauseMs, lineMs]);

  return (
    <View accessible accessibilityLabel={text}>
      {lines.map((line, i) =>
        line.trim() === '' ? (
          <View key={i} style={{ height: blankHeight }} />
        ) : (
          <AnimatedText key={i} style={[style, styles.line, { opacity: opacities[i] }]}>
            {line}
          </AnimatedText>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    textAlign: 'center',
  },
});
