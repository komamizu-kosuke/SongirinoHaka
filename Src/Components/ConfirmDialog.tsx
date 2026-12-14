/**
 * 確認のダイアログ（「アプリを終了しますか？」など）
 * 端末の確認ダイアログ（Alert）は、ボタンを押すと Android のタッチ音が鳴り、効果音の設定で止められないため、
 * 共通のボタン部品で作る
 */

import { Modal, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { COLORS, SERIF } from '../Theme/Colors';
import { FramedButton } from './FramedButton';
import { TapPressable } from './TapPressable';

type Props = {
  visible: boolean;
  title: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  scale: number;
};

export function ConfirmDialog({ visible, title, cancelLabel, confirmLabel, onCancel, onConfirm, scale }: Props) {
  const s = scale;
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <TapPressable silent accessibilityLabel={cancelLabel} style={StyleSheet.absoluteFill} onPress={onCancel} />
        <View style={[styles.card, { padding: 22 * s }]}>
          <Text style={[styles.title, { fontSize: 15 * s, marginBottom: 18 * s }]}>{title}</Text>
          <FramedButton label={cancelLabel} scale={s} fontSize={14} onPress={onCancel} />
          <FramedButton
            label={confirmLabel}
            scale={s}
            fontSize={13}
            tone="danger"
            onPress={onConfirm}
            style={{ marginTop: 10 * s }}
          />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.overlay,
  },
  card: {
    width: '78%',
    backgroundColor: COLORS.sheetBackground,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
  },
  title: {
    color: COLORS.text,
    fontFamily: SERIF,
    textAlign: 'center',
  },
});
