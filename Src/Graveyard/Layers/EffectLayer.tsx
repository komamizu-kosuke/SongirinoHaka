/**
 * 層6：演出（今は線香の火と煙だけ）
 * 煙はパーティクルで描く。粒ごとの位置・大きさ・濃さは、時計の共有値からUIスレッドで計算する
 * お鈴の波紋、合掌の文字、回数の＋1は手順9で入れる
 */

import { memo } from 'react';
import {
  Blur,
  Circle,
  Group,
  Paint,
} from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';
import type { GraveyardPalette } from '../GraveyardAssets';
import { NORMAL_GRAVE } from '../GraveyardLayout';

// 煙の粒の数と、1粒が消えるまでの時間（ミリ秒）
const PARTICLE_COUNT = 16;
const LIFE_MS = 4200;
// 煙が昇る高さ
const RISE = 250;

type ParticleProps = {
  clock: SharedValue<number>;
  index: number;
  originX: number;
  originY: number;
  color: string;
};

// 煙の1粒
function SmokeParticle({ clock, index, originX, originY, color }: ParticleProps) {
  // 粒ごとに出るタイミングをずらす
  const offset = (index * LIFE_MS) / PARTICLE_COUNT;
  const seed = index * 1.7;

  // 0（出た直後）〜1（消える直前）
  const progress = useDerivedValue(() => ((clock.value + offset) % LIFE_MS) / LIFE_MS);

  const cx = useDerivedValue(() => {
    const p = progress.value;
    // 昇るほど大きく揺れ、少し右へ流れる
    return originX + Math.sin(p * 5.5 + seed) * (2 + p * 16) + p * 14;
  });
  const cy = useDerivedValue(() => originY - progress.value * RISE);
  const r = useDerivedValue(() => 2.5 + progress.value * 15);
  const opacity = useDerivedValue(() => {
    const p = progress.value;
    // 出始めはすっと現れ、昇るにつれて薄くなる
    const fadeIn = Math.min(1, p / 0.08);
    return fadeIn * (1 - p) * (1 - p);
  });

  return <Circle cx={cx} cy={cy} r={r} color={color} opacity={opacity} />;
}

type Props = {
  palette: GraveyardPalette;
  clock: SharedValue<number>;
};

function EffectLayerBase({ palette, clock }: Props) {
  const tip = NORMAL_GRAVE.incenseTip;

  // 線香の火が少しゆらぐ
  const emberOpacity = useDerivedValue(() => 0.75 + Math.sin(clock.value / 180) * 0.2);

  return (
    <Group>
      {/* 線香の火 */}
      <Group opacity={emberOpacity}>
        {[-5, 0, 5].map((dx, i) => (
          <Circle key={i} cx={tip.x + dx} cy={tip.y} r={1.8} color={palette.emberColor} />
        ))}
        <Circle cx={tip.x} cy={tip.y} r={7} color={palette.emberColor} opacity={0.35}>
          <Blur blur={4} />
        </Circle>
      </Group>

      {/* 煙：粒をまとめてぼかす */}
      <Group
        opacity={palette.smokeOpacity}
        layer={
          <Paint>
            <Blur blur={5} />
          </Paint>
        }
      >
        {Array.from({ length: PARTICLE_COUNT }, (_, i) => (
          <SmokeParticle
            key={i}
            clock={clock}
            index={i}
            originX={tip.x}
            originY={tip.y - 2}
            color={palette.smokeColor}
          />
        ))}
      </Group>
    </Group>
  );
}

export const EffectLayer = memo(EffectLayerBase);
