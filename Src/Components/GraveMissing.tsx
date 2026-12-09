/**
 * 墓が見つからない・読み込めないときの表示（墓じまい後に戻ってきたときなど）
 */

import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { COLORS, SERIF } from '../Theme/Colors';
import { FramedButton } from './FramedButton';

type Props = {
  message: string;
  scale: number;
  onBack: () => void;
};

export function GraveMissing({ message, scale, onBack }: Props) {
  return (
    <View style={[styles.box, { padding: 24 * scale }]}>
      <Text style={[styles.text, { fontSize: 14 * scale, marginBottom: 20 * scale }]}>{message}</Text>
      <FramedButton label="初期画面へ戻る" scale={scale} onPress={onBack} fontSize={14} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '40%',
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
  },
  text: {
    color: COLORS.text,
    fontFamily: SERIF,
    textAlign: 'center',
  },
});
