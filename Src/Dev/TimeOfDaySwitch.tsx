/**
 * 開発時だけ表示する、時間帯の手動切り替えボタン
 * 「自動」を選ぶと、端末の時刻で決まる本来の動きに戻る
 */

import { StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { TapPressable } from '../Components/TapPressable';
import {
  TIME_OF_DAY_LABEL,
  TIME_OF_DAY_LIST,
  type TimeOfDay,
} from '../Graveyard/TimeOfDay';
import { useTimeOfDayStore } from '../Store/TimeOfDayStore';

type Props = {
  scale: number;
};

const OPTIONS: { key: TimeOfDay | null; label: string }[] = [
  { key: null, label: '自動' },
  ...TIME_OF_DAY_LIST.map(t => ({ key: t, label: TIME_OF_DAY_LABEL[t] })),
];

export function TimeOfDaySwitch({ scale }: Props) {
  // 選択中の値も、変更も、時間帯の状態（ストア）を直接使う
  const value = useTimeOfDayStore(s => s.override);
  const onChange = useTimeOfDayStore(s => s.setOverride);
  return (
    <View style={styles.row}>
      <Text style={[styles.caption, { fontSize: 10 * scale }]}>開発用</Text>
      {OPTIONS.map(o => {
        const selected = o.key === value;
        return (
          <TapPressable
            key={o.label}
            onPress={() => onChange(o.key)}
            style={[
              styles.button,
              selected && styles.buttonSelected,
              { paddingHorizontal: 10 * scale, paddingVertical: 6 * scale },
            ]}
          >
            <Text style={[styles.label, selected && styles.labelSelected, { fontSize: 12 * scale }]}>
              {o.label}
            </Text>
          </TapPressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderRadius: 6,
    backgroundColor: 'rgba(10,10,12,0.85)',
    borderWidth: 1,
    borderColor: '#3a352a',
  },
  caption: {
    color: '#8a8270',
    marginRight: 2,
  },
  button: {
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#4a4436',
  },
  buttonSelected: {
    backgroundColor: '#c9b78a',
    borderColor: '#c9b78a',
  },
  label: {
    color: '#c9b78a',
    fontFamily: 'serif',
  },
  labelSelected: {
    color: '#0a0a0c',
  },
});
