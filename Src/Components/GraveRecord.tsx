/**
 * 墓誌（墓の詳しい情報）
 * - GraveRecordButton：墓の下（お参りするボタンの上）に置く「墓誌を見る」ボタン
 * - GraveRecordPanel：押すと墓の前に出るパネル
 *   形は、画面中央のカード・上に見出し・右上に×・カードの外を押しても閉じる
 *   色は、どの時間帯でも暗い色の操作パネル
 * 死因（25文字）・遺言（60文字）が最大でも切れないよう、値は折り返し、カードの中はスクロールできる
 */

import { Modal, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from './AppText';
import { TapPressable } from './TapPressable';
import type { Grave } from '../Domain/Grave';
import { formatCutDate } from '../Domain/CutDate';
import { formatDateTime, formatLoss } from '../Domain/Format';
import { fullGraveName, GRAVE_KIND_LABEL } from '../Domain/GraveKind';
import { formatHoldingPeriod } from '../Domain/HoldingPeriod';
import type { VisitSummary } from '../Data/GraveRepository';
import { COLORS, SERIF } from '../Theme/Colors';

type ButtonProps = {
  onPress: () => void;
  scale: number;
  left: number;
  top: number;
  width: number;
};

export function GraveRecordButton({ onPress, scale, left, top, width }: ButtonProps) {
  return (
    <TapPressable
      accessibilityRole="button"
      accessibilityLabel="墓誌を見る"
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { left, top, width, paddingVertical: 7 * scale },
        pressed && styles.buttonPressed,
      ]}
    >
      <Text style={[styles.buttonText, { fontSize: 13 * scale, letterSpacing: 4 * scale }]}>墓誌を見る</Text>
    </TapPressable>
  );
}

type PanelProps = {
  visible: boolean;
  onClose: () => void;
  grave: Grave;
  visit: VisitSummary;
  scale: number;
};

export function GraveRecordPanel({ visible, onClose, grave, visit, scale }: PanelProps) {
  const s = Math.min(scale, 1.1);
  const product = grave.securityCode ? `${grave.securityCode}　${grave.productName}` : grave.productName;
  const rows: [string, string, boolean?][] = [
    ['墓名', fullGraveName(grave.graveName, grave.kind)],
    ['銘柄・商品名', product],
    ['種類', GRAVE_KIND_LABEL[grave.kind]],
    ['死因', grave.causeOfDeath],
    ['保有期間', formatHoldingPeriod(grave.holdingMonths)],
    ['損額', formatLoss(grave.lossManYen), true],
    ['遺言', grave.will ? `「${grave.will}」` : '—'],
    ['損切り日', formatCutDate(grave.cutDate)],
    ['お参り回数', `${visit.count}回`],
    ['前回のお参り', visit.lastVisitAt ? formatDateTime(visit.lastVisitAt) : 'まだありません'],
  ];

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        {/* カードの外を押すと閉じる */}
        <TapPressable silent accessibilityLabel="墓誌を閉じる" style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.card}>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20 * s }}>
            <Text style={[styles.title, { fontSize: 18 * s, letterSpacing: 8 * s, marginBottom: 14 * s }]}>墓誌</Text>
            {rows.map(([label, value, accent]) => (
              <View key={label} style={[styles.row, { paddingVertical: 8 * s }]}>
                <Text style={[styles.label, { fontSize: 12 * s, width: 92 * s }]}>{label}</Text>
                <Text style={[styles.value, { fontSize: 14 * s, lineHeight: 21 * s }, accent && styles.accent]}>
                  {value}
                </Text>
              </View>
            ))}
          </ScrollView>
          <TapPressable
            // 墓誌を閉じるときは音を鳴らさない
            silent
            accessibilityRole="button"
            accessibilityLabel="閉じる"
            onPress={onClose}
            hitSlop={10}
            style={styles.closeButton}
          >
            <Text style={[styles.closeText, { fontSize: 18 * s }]}>✕</Text>
          </TapPressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#5a5140',
    backgroundColor: 'rgba(9, 9, 11, 0.85)',
  },
  buttonPressed: {
    backgroundColor: '#1c1913',
  },
  buttonText: {
    color: COLORS.gold,
    fontFamily: SERIF,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#0d0d10',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.panelBorder,
    width: '90%',
    maxWidth: 400,
    maxHeight: '80%',
    overflow: 'hidden',
    elevation: 10,
  },
  title: {
    color: COLORS.goldBright,
    fontFamily: SERIF,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#2e2b25',
  },
  label: {
    color: COLORS.gold,
    fontFamily: SERIF,
    paddingTop: 2,
  },
  value: {
    flex: 1,
    color: COLORS.text,
    fontFamily: SERIF,
  },
  accent: {
    color: COLORS.danger,
  },
  closeButton: {
    position: 'absolute',
    top: 8,
    right: 12,
    padding: 4,
  },
  closeText: {
    color: COLORS.textDim,
    fontWeight: '700',
  },
});
