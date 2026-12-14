/**
 * 入力画面の部品：見出し、入力欄、数字の欄、選択ボタン、欄の下の説明
 */

import { createContext, useContext, useState } from 'react';
import { StyleSheet, View, type StyleProp, type TextInputProps, type TextStyle } from 'react-native';
import { COLORS, SERIF } from '../Theme/Colors';
import { Text, TextInput } from './AppText';
import { TapPressable } from './TapPressable';

// 入力欄が選ばれたときに、その欄をキーボードの上に見える位置までスクロールする処理
export const FocusVisibleContext = createContext<() => void>(() => undefined);

export function Label({ text, scale }: { text: string; scale: number }) {
  return (
    <Text style={[styles.label, { fontSize: 13.5 * scale, marginTop: 14 * scale, marginBottom: 6 * scale, letterSpacing: 2 * scale }]}>
      {text}
    </Text>
  );
}

export function Input({ scale, style, ...props }: TextInputProps & { scale: number }) {
  const [focused, setFocused] = useState(false);
  const ensureFocusedVisible = useContext(FocusVisibleContext);
  return (
    <TextInput
      placeholderTextColor={COLORS.textFaint}
      {...props}
      onFocus={e => {
        setFocused(true);
        // キーボードが出たままほかの欄を選んだときも、その欄が見えるようにする
        ensureFocusedVisible();
        props.onFocus?.(e);
      }}
      onBlur={e => {
        setFocused(false);
        props.onBlur?.(e);
      }}
      style={[
        styles.input,
        { fontSize: 14.5 * scale, paddingHorizontal: 12 * scale, paddingVertical: 9 * scale },
        focused && styles.inputFocused,
        style,
      ]}
    />
  );
}

// 数字だけを残す（全角の数字は半角にする）
function digitsOnly(text: string, maxLength: number): string {
  return text
    .replace(/[０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[^0-9]/g, '')
    .slice(0, maxLength);
}

type NumberInputProps = {
  scale: number;
  value: string;
  onChangeNumber: (digits: string) => void;
  // 入れられる桁数
  maxDigits: number;
  // 仮想の座標での幅
  width: number;
  // 欄の右に出す単位（年・月・万円など）
  unit: string;
  placeholder?: string;
  accessibilityLabel?: string;
  style?: StyleProp<TextStyle>;
};

// 数字の欄と、その右の単位
export function NumberInput({ scale, value, onChangeNumber, maxDigits, width, unit, style, ...props }: NumberInputProps) {
  return (
    <>
      <Input
        {...props}
        scale={scale}
        value={value}
        onChangeText={t => onChangeNumber(digitsOnly(t, maxDigits))}
        keyboardType="number-pad"
        maxLength={maxDigits}
        style={[styles.numberBox, style, { width: width * scale }]}
      />
      <Text style={[styles.unit, { fontSize: 14 * scale, marginHorizontal: 8 * scale }]}>{unit}</Text>
    </>
  );
}

type Choice<T extends string> = { value: T; label: string; accessibilityLabel?: string };

// 横に並べた選択ボタン（1つだけ選ぶ）
export function ChoiceTabs<T extends string>({
  choices,
  selected,
  onSelect,
  scale,
}: {
  choices: readonly Choice<T>[];
  selected: T;
  onSelect: (value: T) => void;
  scale: number;
}) {
  return (
    <View style={styles.row}>
      {choices.map((choice, i) => (
        <TapPressable
          // タブ（選択ボタン）では音を鳴らさない
          silent
          key={choice.value}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === choice.value }}
          accessibilityLabel={choice.accessibilityLabel}
          onPress={() => onSelect(choice.value)}
          style={[
            styles.tab,
            { paddingVertical: 10 * scale, marginRight: i === choices.length - 1 ? 0 : 6 * scale },
            selected === choice.value && styles.tabSelected,
          ]}
        >
          <Text style={[styles.tabText, { fontSize: 12.5 * scale }, selected === choice.value && styles.tabTextSelected]}>
            {choice.label}
          </Text>
        </TapPressable>
      ))}
    </View>
  );
}

// 欄の下の説明。error があるときは、説明の代わりに出す。right は文字数など
export function Hint({ scale, left, right, error }: { scale: number; left?: string; right?: string; error?: string }) {
  return (
    <View style={[styles.row, { marginTop: 4 * scale }]}>
      <Text style={[error ? styles.error : styles.hint, styles.flex, { fontSize: 10.5 * scale }]}>{error ?? left}</Text>
      {right && <Text style={[styles.hint, { fontSize: 10.5 * scale, marginLeft: 8 * scale }]}>{right}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
  },
  flex: {
    flex: 1,
  },
  label: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  input: {
    color: COLORS.text,
    fontFamily: SERIF,
    backgroundColor: COLORS.inputBackground,
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
  },
  inputFocused: {
    borderColor: COLORS.inputBorderFocused,
  },
  numberBox: {
    textAlign: 'right',
  },
  unit: {
    color: COLORS.text,
    fontFamily: SERIF,
    alignSelf: 'center',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.inputBorder,
    backgroundColor: COLORS.inputBackground,
  },
  tabSelected: {
    borderColor: COLORS.gold,
    backgroundColor: COLORS.selectedFill,
  },
  tabText: {
    color: COLORS.textDim,
    fontFamily: SERIF,
  },
  tabTextSelected: {
    color: COLORS.goldBright,
  },
  hint: {
    color: COLORS.textDim,
  },
  error: {
    color: COLORS.danger,
  },
});
