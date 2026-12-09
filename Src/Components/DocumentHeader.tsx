/**
 * 文書の画面（利用規約・このアプリについて）の上部：戻る「‹」と題名
 */

import { StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { TapPressable } from './TapPressable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SERIF } from '../Theme/Colors';

type Props = {
  title: string;
  scale: number;
  // 戻る（無いときは「‹」を出さない）
  onBack?: () => void;
};

export function DocumentHeader({ title, scale, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const s = scale;
  return (
    <View style={[styles.row, { paddingTop: insets.top + 18 * s, paddingBottom: 14 * s }]}>
      {onBack && (
        <TapPressable accessibilityRole="button" accessibilityLabel="戻る" hitSlop={12} onPress={onBack} style={styles.back}>
          <Text style={[styles.backText, { fontSize: 24 * s }]}>‹</Text>
        </TapPressable>
      )}
      <Text style={[styles.title, { fontSize: 18 * s, letterSpacing: 6 * s }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.panelBorder,
    marginBottom: 6,
  },
  back: {
    position: 'absolute',
    left: 18,
    bottom: 10,
    paddingHorizontal: 8,
  },
  backText: {
    color: COLORS.text,
  },
  title: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
});
