/**
 * 画面3 墓が建つ
 * 「墓が建ちました」と墓格を表示。墓石に墓名、台に入力情報。花と水はお供え済み。右上にお参り回数（建立直後は0回）
 * 墓が建つときの演出（約3秒・飛ばせる）は手順9で入れる
 */

import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../Components/AppText';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { AppHeader } from '../Components/AppHeader';
import { FramedButton } from '../Components/FramedButton';
import { GraveMissing } from '../Components/GraveMissing';
import { GraveRecordButton, GraveRecordPanel } from '../Components/GraveRecord';

import { GRAVE_GRADE_LABEL, getGraveGrade, type GraveGrade } from '../Domain/GraveGrade';
import { GraveyardCanvas } from '../Graveyard/GraveyardCanvas';
import { toGraveScene } from '../Graveyard/GraveScene';
import { useTimeOfDay } from '../Graveyard/TimeOfDay';
import { useGrave } from '../Hooks/UseGrave';
import { resetToEntry } from '../Navigation/NavigationRef';
import type { MainStackParamList } from '../Navigation/Types';
import { COLORS, SERIF } from '../Theme/Colors';
import { toScreenX, toScreenY, useViewport } from '../Theme/Viewport';

type Nav = NativeStackNavigationProp<MainStackParamList, 'GraveBuilt'>;

// 墓格の説明（墓格の名前と損額の範囲）
const GRADE_RANGE: Record<GraveGrade, string> = {
  normal: '〜50万',
  ichi: '50万〜500万',
  ni: '500万〜1000万',
  san: '1000万〜',
};

export function GraveBuiltScreen() {
  const navigation = useNavigation<Nav>();
  const route = useRoute<RouteProp<MainStackParamList, 'GraveBuilt'>>();
  const { graveId } = route.params;
  const viewport = useViewport();
  const { timeOfDay } = useTimeOfDay();
  const { state } = useGrave(graveId);
  const s = viewport.scale;
  const [recordOpen, setRecordOpen] = useState(false);

  const scene = useMemo(
    () => (state.status === 'ready' ? toGraveScene(state.grave, state.visit.count) : null),
    [state],
  );
  const grade = state.status === 'ready' ? getGraveGrade(state.grave.lossManYen) : null;

  const bannerLeft = toScreenX(viewport, 60);
  const bannerWidth = 270 * s;

  return (
    <View style={styles.root}>
      <GraveyardCanvas viewport={viewport} timeOfDay={timeOfDay} scene={scene} />
      <AppHeader viewport={viewport} />

      {grade && (
        <View style={[styles.bannerArea, { top: toScreenY(viewport, 112), left: bannerLeft, width: bannerWidth }]}>
          <View style={[styles.banner, { paddingVertical: 9 * s, width: 166 * s }]}>
            <Text style={[styles.bannerText, { fontSize: 15 * s, letterSpacing: 5 * s }]}>墓が建ちました</Text>
          </View>
          <View style={[styles.gradeTag, { marginTop: 8 * s, paddingVertical: 6 * s, paddingHorizontal: 14 * s }]}>
            <Text style={[styles.gradeText, { fontSize: 11.5 * s }]}>
              墓格：{GRAVE_GRADE_LABEL[grade]}（{GRADE_RANGE[grade]}）
            </Text>
          </View>
        </View>
      )}

      {state.status === 'ready' && (
        <FramedButton
          label="お参りをする"
          scale={s}
          // 押すとすぐにお鈴が鳴るので、ボタンの音は鳴らさない
          silent
          onPress={() => navigation.replace('Visit', { graveId, autoStart: true })}
          style={[
            styles.bottomButton,
            { left: toScreenX(viewport, 24), width: 342 * s, top: toScreenY(viewport, 756) },
          ]}
        />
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
  bannerArea: {
    position: 'absolute',
    alignItems: 'center',
  },
  banner: {
    alignItems: 'center',
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: '#5a5140',
  },
  bannerText: {
    color: COLORS.text,
    fontFamily: SERIF,
  },
  gradeTag: {
    backgroundColor: COLORS.panel,
    borderWidth: 1,
    borderColor: '#5a5140',
  },
  gradeText: {
    color: COLORS.gold,
    fontFamily: SERIF,
  },
  bottomButton: {
    position: 'absolute',
  },
});
