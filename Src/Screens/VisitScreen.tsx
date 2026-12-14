/**
 * 画面4 お参り
 * 「お参りする」→ 点火 → お鈴（音・振動、5秒の余韻のバー）→ 合掌 → 完了
 * - 「完了」になったときだけ、お参りログを記録し、右上のお参り回数が＋1される
 * - 合掌の途中で画面を離れた・アプリを離れたときは、記録せずに待機に戻る
 * - 「水を替える」ボタンは作らない（水は飾りとして固定）
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../Components/AppHeader';
import { FramedButton } from '../Components/FramedButton';
import { GraveMissing } from '../Components/GraveMissing';
import { GraveRecordButton, GraveRecordPanel } from '../Components/GraveRecord';
import { RitualProgressBar } from '../Components/RitualProgressBar';
import { getGraveService } from '../Data/AppData';
import { VISIT_TIMING, VisitFlow, type VisitPhase } from '../Domain/VisitFlow';
import { GraveyardCanvas } from '../Graveyard/GraveyardCanvas';
import { toGraveScene } from '../Graveyard/GraveScene';
import { useTimeOfDay } from '../Graveyard/TimeOfDay';
import { useGrave } from '../Hooks/UseGrave';
import { useCancelOnAppLeave, useRitualProgress } from '../Hooks/UseRitualProgress';
import { resetToEntry } from '../Navigation/NavigationRef';
import type { MainStackParamList } from '../Navigation/Types';
import { useDataVersionStore } from '../Store/DataVersionStore';
import { COLORS, SERIF } from '../Theme/Colors';
import { toScreenX, toScreenY, useViewport } from '../Theme/Viewport';

type Nav = NativeStackNavigationProp<MainStackParamList, 'Visit'>;

export function VisitScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<MainStackParamList, 'Visit'>>();
  const { graveId } = route.params;
  // お参りを記録するときは、いま表示している墓の id を使う（画面が使い回されても、前の墓に記録しない）
  const graveIdRef = useRef(graveId);
  graveIdRef.current = graveId;
  const viewport = useViewport();
  const { timeOfDay } = useTimeOfDay();
  const { state } = useGrave(graveId);
  const bump = useDataVersionStore(st => st.bump);
  const s = viewport.scale;
  const [recordOpen, setRecordOpen] = useState(false);

  const [phase, setPhase] = useState<VisitPhase>('idle');
  const [lit, setLit] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const gasshoOpacity = useRef(new Animated.Value(0)).current;
  const alive = useRef(true);

  const showChime = phase === 'bell' || phase === 'gassho';
  // お鈴の余韻（バーと秒数）
  const { progress, seconds, totalSeconds, ringBell, finish, resetSeconds, reset } = useRitualProgress(
    VISIT_TIMING.afterglowMs,
    showChime,
  );

  // お参りの流れ（画面ごとに1つ）
  const flowRef = useRef<VisitFlow | null>(null);
  if (!flowRef.current) {
    flowRef.current = new VisitFlow({
      onPhase: p => setPhase(p),
      onBell: ringBell,
      onComplete: () => {
        finish();
        // 「完了」になったときだけ記録する
        (async () => {
          try {
            const service = await getGraveService();
            const log = await service.recordVisit(graveIdRef.current, new Date());
            if (alive.current) {
              setSaveError(log === null);
              bump();
            }
          } catch {
            if (alive.current) {
              setSaveError(true);
            }
          }
        })();
      },
    });
  }
  const flow = flowRef.current;

  // 途中でやめる（記録しない）。表示も待機に戻す
  const cancel = useCallback(() => {
    if (flow.isRunning()) {
      flow.cancel();
      reset();
    }
  }, [flow, reset]);

  // 画面を離れたら、途中のお参りはやめる（記録しない）。お鈴の余韻のバーも0に戻す（ほかの墓から戻ってきたときに0から始まる）
  useFocusEffect(
    useCallback(
      () => () => {
        cancel();
        reset();
      },
      [cancel, reset],
    ),
  );

  // お参りする墓が変わったら、お鈴の余韻のバーを0に戻す
  const shownGraveId = useRef(graveId);
  useEffect(() => {
    if (shownGraveId.current !== graveId) {
      shownGraveId.current = graveId;
      cancel();
      reset();
      setSaveError(false);
    }
  }, [graveId, cancel, reset]);

  // アプリを離れたら、途中のお参りはやめる（記録しない）
  useCancelOnAppLeave(cancel);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      flow.cancel();
    };
  }, [flow]);

  // 合掌の文字を、合掌のあいだだけ浮かび上がらせる
  useEffect(() => {
    Animated.timing(gasshoOpacity, {
      toValue: phase === 'gassho' ? 1 : 0,
      duration: phase === 'gassho' ? 700 : 900,
      useNativeDriver: true,
    }).start();
  }, [phase, gasshoOpacity]);

  const onIgnite = () => {
    setSaveError(false);
    resetSeconds();
    if (flow.start()) {
      setLit(true);
    }
  };

  // 画面7・画面3の「お参りする」から来たときは、墓を読み込んだらすぐに始める（1回だけ）
  const autoStart = route.params.autoStart === true;
  const autoStarted = useRef(false);
  useEffect(() => {
    if (autoStart && !autoStarted.current && state.status === 'ready') {
      autoStarted.current = true;
      // 戻ってきたときに、もう一度始まらないようにする
      navigation.setParams({ autoStart: false });
      onIgnite();
    }
  });

  const scene = useMemo(
    () => (state.status === 'ready' ? toGraveScene(state.grave, state.visit.count) : null),
    [state],
  );

  const running = phase === 'ignite' || showChime;

  return (
    <View style={styles.root}>
      <GraveyardCanvas viewport={viewport} timeOfDay={timeOfDay} scene={scene} incenseLit={lit} />
      {/* お参り中は、サイドバーを開けない（ほかの墓へ移れない） */}
      <AppHeader viewport={viewport} menuDisabled={running} />

      {/* 合掌（縦書き） */}
      <Animated.View
        pointerEvents="none"
        style={[styles.gassho, { left: toScreenX(viewport, 26), top: toScreenY(viewport, 186), opacity: gasshoOpacity }]}
      >
        {['合', '掌'].map(ch => (
          <Text key={ch} style={[styles.gasshoText, { fontSize: 38 * s, lineHeight: 52 * s }]}>
            {ch}
          </Text>
        ))}
      </Animated.View>

      {/* お鈴の音 */}
      {showChime && (
        <Text
          pointerEvents="none"
          style={[styles.chime, { right: toScreenX(viewport, 22), top: toScreenY(viewport, 160), fontSize: 22 * s }]}
        >
          チーン…
        </Text>
      )}

      {scene && (
        // 余韻のバーの下に、画面の下の端（ナビゲーションバーの上）との余裕を残すよう、少し上に置く
        <View style={[styles.bottom, { left: toScreenX(viewport, 24), width: 342 * s, top: toScreenY(viewport, 752) }]}>
          <FramedButton label={running ? 'お参り中…' : 'お参りする'} scale={s} silent disabled={running} onPress={onIgnite} />

          {/* 余韻のバー。お参りを記録できなかったときは、同じ場所にそのことを出す（ボタンの位置は動かさない） */}
          <RitualProgressBar
            label="お鈴の余韻"
            progress={progress}
            seconds={seconds}
            totalSeconds={totalSeconds}
            scale={s}
            message={phase === 'done' && saveError ? 'お参りを記録できませんでした' : undefined}
            style={{ marginTop: 10 * s, height: 16 * s }}
          />
        </View>
      )}

      {/* 墓誌を見る（墓の下、お参りするボタンの上） */}
      {state.status === 'ready' && (
        <>
          <GraveRecordButton
            onPress={() => setRecordOpen(true)}
            scale={s}
            left={toScreenX(viewport, 115)}
            top={toScreenY(viewport, 708)}
            width={160 * s}
          />
          <GraveRecordPanel
            visible={recordOpen}
            onClose={() => setRecordOpen(false)}
            grave={state.grave}
            visit={state.visit}
            scale={s}
          />
        </>
      )}

      {(state.status === 'missing' || state.status === 'error') && (
        <GraveMissing
          message={state.status === 'missing' ? '墓が見つかりません。' : '墓を読み込めませんでした。'}
          scale={s}
          onBack={() => resetToEntry()}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  gassho: {
    position: 'absolute',
    alignItems: 'center',
  },
  gasshoText: {
    color: '#e6d3a3',
    fontFamily: SERIF,
    textShadowColor: 'rgba(255, 214, 140, 0.55)',
    textShadowRadius: 14,
  },
  chime: {
    position: 'absolute',
    color: '#d8d0bc',
    fontFamily: SERIF,
    fontStyle: 'italic',
    letterSpacing: 2,
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
  },
  bottom: {
    position: 'absolute',
  },
});
