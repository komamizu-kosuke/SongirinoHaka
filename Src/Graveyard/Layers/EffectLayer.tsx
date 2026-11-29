/**
 * 層6：演出（今は線香の火と煙だけ）
 * 線香は「線香を焚く」で火が付き（lit）、そこから煙が昇り始める
 * 煙はパーティクルで描く。粒ごとの位置・大きさ・濃さは、時計の共有値からUIスレッドで計算する
 * お鈴の波紋、合掌の文字、回数の＋1は手順9で入れる
 */

import { memo, useEffect } from 'react';
import {
  Blur,
  Circle,
  Group,
  Paint,
} from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue, useSharedValue } from 'react-native-reanimated';
import type { GraveyardPalette } from '../GraveyardAssets';
import type { GraveGrade } from '../../Domain/GraveGrade';
import { GRAVE_LAYOUTS } from '../GraveyardLayout';

// ---- 煙の調整用の定数（速さを変えるときは SMOKE_SPEED だけを変える） ----
// 煙の速さの倍率（1 = 最初の試作の速さ）。0.5 から、さらに0.8倍にして 0.4
const SMOKE_SPEED = 0.4;
// 煙が昇る高さ（速さを変えても、この高さまで昇ってから消える）
const RISE = 250;
// 速さ1のときに、1粒が昇りきって消えるまでの時間（ミリ秒）
const BASE_LIFE_MS = 4200;
// 1粒の表示時間。速さを半分にすると2倍の長さになり、同じ高さまで届く
const LIFE_MS = BASE_LIFE_MS / SMOKE_SPEED;
// 煙の粒の数。粒どうしの縦の間隔は RISE ÷ 粒の数 で決まり、速さに関係しないので、
// 速さを変えても濃さは変わらない
const PARTICLE_COUNT = 16;
// 左右のゆらぎは、昇った割合（0〜1）に合わせて揺らすので、昇る速さに合わせて自然に遅くなる

type ParticleProps = {
  clock: SharedValue<number>;
  // 火を付けた時刻（時計の値）。付いていなければ無限大
  litAt: SharedValue<number>;
  index: number;
  originX: number;
  originY: number;
  color: string;
};

// 煙の1粒
function SmokeParticle({ clock, litAt, index, originX, originY, color }: ParticleProps) {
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
    // 火を付ける前に出たはずの粒は描かない（火を付けた所から、煙が昇り始める）
    const born = clock.value - p * LIFE_MS;
    if (born < litAt.value) {
      return 0;
    }
    return fadeIn * (1 - p) * (1 - p);
  });

  return <Circle cx={cx} cy={cy} r={r} color={color} opacity={opacity} />;
}

type Props = {
  palette: GraveyardPalette;
  clock: SharedValue<number>;
  grade: GraveGrade;
  // 線香に火が付いているか
  lit: boolean;
};

function EffectLayerBase({ palette, clock, grade, lit }: Props) {
  const tip = GRAVE_LAYOUTS[grade].incenseTip;
  const litAt = useSharedValue(Number.POSITIVE_INFINITY);

  useEffect(() => {
    litAt.value = lit ? clock.value : Number.POSITIVE_INFINITY;
  }, [lit, clock, litAt]);

  // 線香の火が少しゆらぐ（火が付いていなければ見せない）
  const emberOpacity = useDerivedValue(() =>
    clock.value >= litAt.value ? 0.75 + Math.sin(clock.value / 180) * 0.2 : 0,
  );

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
            litAt={litAt}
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
