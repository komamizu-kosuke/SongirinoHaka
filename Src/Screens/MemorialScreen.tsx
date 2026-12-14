/**
 * 墓じまいの前の供養（10秒）
 * 「供養しています。合掌してください。」、線香の煙、お鈴の音、10秒の進み具合のバー
 * - 10秒の供養が終わって「完了」になったときだけ、墓とお参りログを1つのトランザクションで削除し、6-2へ進む
 * - 途中で画面を離れた・アプリを離れたときは、削除しない（供養をやめて待機に戻る）
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../Components/AppHeader';
import { FramedButton } from '../Components/FramedButton';
import { GraveMissing } from '../Components/GraveMissing';
import { RitualProgressBar } from '../Components/RitualProgressBar';
import { getGraveService } from '../Data/AppData';
import { MEMORIAL_DURATION_MS, MemorialFlow, type MemorialPhase } from '../Domain/MemorialFlow';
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

type Nav = NativeStackNavigationProp<MainStackParamList, 'Memorial'>;

export function MemorialScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<MainStackParamList, 'Memorial'>>();
  const { graveId } = route.params;
  const viewport = useViewport();
  const { timeOfDay } = useTimeOfDay();
  const { state } = useGrave(graveId);
  const bump = useDataVersionStore(st => st.bump);
  const s = viewport.scale;

  const [phase, setPhase] = useState<MemorialPhase>('idle');
  const [interrupted, setInterrupted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const alive = useRef(true);
  // 供養の進み具合（バーと秒数）
  const { progress, seconds, totalSeconds, ringBell, finish, resetSeconds, reset } = useRitualProgress(
    MEMORIAL_DURATION_MS,
    phase === 'memorial',
  );
  // 削除に使う墓の情報（完了の時点で使う）
  const graveRef = useRef<{ productName: string } | null>(null);
  if (state.status === 'ready') {
    graveRef.current = { productName: state.grave.productName };
  }

  const flowRef = useRef<MemorialFlow | null>(null);
  if (!flowRef.current) {
    flowRef.current = new MemorialFlow({
      onPhase: p => setPhase(p),
      onStart: ringBell,
      onComplete: () => {
        finish();
        // 供養が終わったときだけ、墓とお参りログを削除する
        (async () => {
          try {
            const service = await getGraveService();
            const ok = await service.closeGrave(graveId);
            const remaining = (await service.listGraves()).length;
            if (!alive.current) {
              return;
            }
            bump();
            if (!ok) {
              setError('墓が見つかりませんでした');
              return;
            }
            navigation.replace('CloseGraveDone', {
              productName: graveRef.current?.productName ?? '',
              remaining,
            });
          } catch {
            if (alive.current) {
              setError('墓じまいできませんでした。もう一度お試しください');
            }
          }
        })();
      },
    });
  }
  const flow = flowRef.current;

  const begin = useCallback(() => {
    setInterrupted(false);
    setError(null);
    resetSeconds();
    flow.start();
  }, [flow, resetSeconds]);

  // 途中でやめる（削除しない）
  const cancel = useCallback(() => {
    if (flow.isRunning()) {
      flow.cancel();
      reset();
      setInterrupted(true);
    }
  }, [flow, reset]);

  // 墓を読み込んだら、すぐに供養を始める（1回だけ）
  const begun = useRef(false);
  useEffect(() => {
    if (!begun.current && state.status === 'ready') {
      begun.current = true;
      begin();
    }
  }, [state.status, begin]);

  // 画面を離れたら、供養をやめる（削除しない）
  useFocusEffect(useCallback(() => cancel, [cancel]));

  // アプリを離れたら、供養をやめる（削除しない）
  useCancelOnAppLeave(cancel);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      flow.cancel();
    };
  }, [flow]);

  const scene = useMemo(
    () => (state.status === 'ready' ? toGraveScene(state.grave, state.visit.count) : null),
    [state],
  );

  return (
    <View style={styles.root}>
      <GraveyardCanvas viewport={viewport} timeOfDay={timeOfDay} scene={scene} incenseLit={phase !== 'idle'} />
      {/* 供養中は、サイドバーを開けない */}
      <AppHeader viewport={viewport} menuDisabled={phase === 'memorial'} />

      {scene && (
        <View style={[styles.panel, { left: toScreenX(viewport, 40), top: toScreenY(viewport, 110), width: 310 * s, padding: 12 * s }]}>
          <Text style={[styles.title, { fontSize: 16 * s, letterSpacing: 4 * s }]}>
            {interrupted ? '供養を中断しました' : phase === 'done' ? '供養が終わりました' : '供養しています'}
          </Text>
          <Text style={[styles.body, { fontSize: 12.5 * s, marginTop: 6 * s, lineHeight: 20 * s }]}>
            {interrupted ? '墓はしまっていません。' : '合掌してください。'}
          </Text>
        </View>
      )}

      {scene && (
        <View style={[styles.bottom, { left: toScreenX(viewport, 24), width: 342 * s, top: toScreenY(viewport, 716) }]}>
          {error && <Text style={[styles.error, { fontSize: 12 * s, marginBottom: 6 * s }]}>{error}</Text>}
          {interrupted ? (
            <View style={styles.row}>
              <FramedButton label="もう一度供養する" scale={s} silent tone="danger" fontSize={14} onPress={begin} style={styles.half} />
              <View style={{ width: 10 * s }} />
              <FramedButton label="やめておく" scale={s} tone="muted" fontSize={14} onPress={() => navigation.goBack()} style={styles.half} />
            </View>
          ) : (
            <FramedButton label="供養中…" scale={s} tone="muted" disabled onPress={() => undefined} />
          )}

          <RitualProgressBar
            label="供養"
            progress={progress}
            seconds={seconds}
            totalSeconds={totalSeconds}
            scale={s}
            style={{ marginTop: 12 * s }}
          />
        </View>
      )}

      {(state.status === 'missing' || state.status === 'error') && phase !== 'done' && (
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
  panel: {
    position: 'absolute',
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: COLORS.memorialBorder,
  },
  title: {
    color: COLORS.ritualText,
    fontFamily: SERIF,
  },
  body: {
    color: COLORS.text,
    fontFamily: SERIF,
    textAlign: 'center',
  },
  bottom: {
    position: 'absolute',
  },
  row: {
    flexDirection: 'row',
  },
  half: {
    flex: 1,
  },
  error: {
    color: COLORS.danger,
    textAlign: 'center',
  },
});
