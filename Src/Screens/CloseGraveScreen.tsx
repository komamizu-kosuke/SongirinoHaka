/**
 * 画面6-1 墓じまい選択
 * 前の画面の上に重ね、下からシートを出して墓を選ぶ
 * 確認文（Src/Texts/CloseGraveText.ts）を、間をとってから1行ずつ（0.6秒ごとに）表示 →「やめておく」「墓をしまう」
 * →念押し「本当に墓じまいしますか？」→「やめておく」「墓じまいする」
 * - 誤って押しにくいよう、「やめておく」を上に置いて目立たせる。演出の途中でも「やめておく」はすぐ押せる
 * - 「墓をしまう」は、確認文が出きってから押せる
 * →10秒の供養（MemorialScreen）。墓とお参りログの削除は、供養が終わってから行う
 */

import { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { TapPressable } from '../Components/TapPressable';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FramedButton } from '../Components/FramedButton';
import { GraveListItem } from '../Components/GraveListItem';
import { SlowLines } from '../Components/SlowLines';
import { getGraveService } from '../Data/AppData';
import type { Grave } from '../Domain/Grave';
import { fullGraveName } from '../Domain/GraveKind';
import type { MainStackParamList } from '../Navigation/Types';
import { closeGraveConfirmText } from '../Texts/CloseGraveText';
import { useCurrentGraveStore } from '../Store/CurrentGraveStore';
import { COLORS, SERIF } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';

type Nav = NativeStackNavigationProp<MainStackParamList, 'CloseGrave'>;

export function CloseGraveScreen() {
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const { scale } = useViewport();
  const s = Math.min(scale, 1.1);
  const currentId = useCurrentGraveStore(st => st.graveId);
  const [graves, setGraves] = useState<Grave[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [step, setStep] = useState<'select' | 'confirm'>('select');
  // 確認文を出しきった墓の id（出しきるまで「墓をしまう」は押せない）
  const [shownId, setShownId] = useState<string | null>(null);
  const slide = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(slide, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [slide]);

  useEffect(() => {
    let alive = true;
    getGraveService()
      .then(sv => sv.listGraves())
      .then(list => {
        if (!alive) {
          return;
        }
        setGraves(list);
        // 今表示している墓があれば、はじめから選んでおく
        if (currentId && list.some(g => g.id === currentId)) {
          setSelectedId(currentId);
        }
      })
      .catch(() => alive && setGraves([]));
    return () => {
      alive = false;
    };
  }, [currentId]);

  const selected = graves?.find(g => g.id === selectedId) ?? null;

  // 「墓をしまう」→ 念押しの確認 →「墓じまいする」→ 10秒の供養（削除は供養が終わってから）
  const onConfirm = () => {
    if (!selected) {
      return;
    }
    navigation.replace('Memorial', { graveId: selected.id });
  };

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [500, 0] });

  return (
    <View style={styles.root}>
      {/* 後ろの画面を暗くする。触ると閉じる */}
      <TapPressable accessibilityLabel="閉じる" style={StyleSheet.absoluteFill} onPress={() => navigation.goBack()}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.dim, { opacity: slide }]} />
      </TapPressable>

      <Animated.View
        style={[
          styles.sheet,
          {
            paddingHorizontal: 20 * s,
            paddingTop: 10 * s,
            paddingBottom: insets.bottom + 18 * s,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={[styles.handle, { marginBottom: 14 * s }]} />
        <Text style={[styles.title, { fontSize: 18 * s, letterSpacing: 8 * s }]}>墓じまい</Text>

        {step === 'select' ? (
          <>
            <Text style={[styles.sub, { fontSize: 12 * s, marginTop: 6 * s, marginBottom: 12 * s }]}>
              墓をしまう銘柄を選んでください
            </Text>

            <ScrollView style={[styles.list, { maxHeight: 190 * s }]}>
              {graves?.map(g => (
                <GraveListItem key={g.id} grave={g} selected={g.id === selectedId} scale={s} onPress={() => setSelectedId(g.id)} />
              ))}
            </ScrollView>

            <View style={[styles.confirmBox, { marginTop: 14 * s, minHeight: 140 * s }]}>
              {selected ? (
                <SlowLines
                  key={selected.id}
                  text={closeGraveConfirmText(fullGraveName(selected.graveName, selected.kind))}
                  style={[styles.confirm, { fontSize: 13 * s, lineHeight: 21 * s }]}
                  blankHeight={9 * s}
                  onDone={() => setShownId(selected.id)}
                />
              ) : (
                <Text style={[styles.confirm, { fontSize: 13 * s, lineHeight: 22 * s }]}>墓を選んでください</Text>
              )}
            </View>

            {/* 誤って押しにくいよう、「やめておく」を上に置いて目立たせる */}
            <FramedButton label="やめておく" scale={s} onPress={() => navigation.goBack()} style={{ marginTop: 14 * s }} />
            <FramedButton
              label="墓をしまう"
              scale={s}
              fontSize={14}
              tone="danger"
              tapSound="heavy"
              disabled={!selected || shownId !== selected.id}
              onPress={() => setStep('confirm')}
              style={[styles.minor, { marginTop: 12 * s }]}
            />
          </>
        ) : (
          <>
            {/* 念押しの確認 */}
            <Text style={[styles.ask, { fontSize: 17 * s, marginTop: 22 * s, letterSpacing: 2 * s }]}>
              本当に墓じまいしますか？
            </Text>
            <Text style={[styles.confirm, { fontSize: 12.5 * s, lineHeight: 21 * s, marginTop: 12 * s }]}>
              {`「${selected ? fullGraveName(selected.graveName, selected.kind) : ''}」とお参りの記録は、\n10秒の供養のあとに消え、元に戻せません。`}
            </Text>
            <FramedButton label="やめておく" scale={s} onPress={() => setStep('select')} style={{ marginTop: 22 * s }} />
            <FramedButton
              label="墓じまいする"
              scale={s}
              fontSize={14}
              tone="danger"
              onPress={onConfirm}
              style={[styles.minor, { marginTop: 12 * s }]}
            />
          </>
        )}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  dim: {
    backgroundColor: COLORS.overlay,
  },
  sheet: {
    backgroundColor: COLORS.sheetBackground,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderTopWidth: 1,
    borderColor: COLORS.sheetBorder,
  },
  handle: {
    alignSelf: 'center',
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: COLORS.sheetHandle,
  },
  title: {
    color: COLORS.dangerSoft,
    fontFamily: SERIF,
    textAlign: 'center',
  },
  sub: {
    color: COLORS.textDim,
    fontFamily: SERIF,
    textAlign: 'center',
  },
  list: {
    flexGrow: 0,
    borderWidth: 1,
    borderColor: COLORS.listBorder,
  },
  confirm: {
    color: COLORS.text,
    fontFamily: SERIF,
    textAlign: 'center',
  },
  confirmBox: {
    justifyContent: 'center',
  },
  // 進む側のボタン（墓をしまう・墓じまいする）は、少し小さく幅も狭くして、「やめておく」より目立たなくする
  minor: {
    alignSelf: 'center',
    width: '78%',
  },
  ask: {
    color: COLORS.closeGraveAsk,
    fontFamily: SERIF,
    textAlign: 'center',
  },
});
