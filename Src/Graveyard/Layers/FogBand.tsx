/**
 * 霧の帯：半透明のもやを、ゆっくり横に流す
 * 同じ模様を3つ並べ、模様1つ分ずれたら元に戻すことで、切れ目なく流れ続ける
 * 本番では、模様の部分を半透明の霧の画像に差し替える
 */

import { memo } from 'react';
import {
  Blur,
  Group,
  Oval,
  Paint,
} from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import { useDerivedValue } from 'react-native-reanimated';

// 模様1つ分の幅（仮想の座標）
const PATTERN_WIDTH = 600;

// 模様の中のもやの形
const PUFFS = [
  { x: 0, dy: 0, width: 250, height: 44 },
  { x: 170, dy: 16, width: 210, height: 32 },
  { x: 330, dy: -8, width: 280, height: 50 },
  { x: 480, dy: 10, width: 190, height: 36 },
];

type Props = {
  clock: SharedValue<number>;
  // 帯の上端
  y: number;
  // 流れる速さ（1秒あたりの移動量）
  speed: number;
  color: string;
  opacity: number;
  // 帯ごとに模様をずらす量
  phase?: number;
};

function FogBandBase({ clock, y, speed, color, opacity, phase = 0 }: Props) {
  // UIスレッドで位置を計算する
  const transform = useDerivedValue(() => {
    const moved = ((clock.value / 1000) * speed + phase) % PATTERN_WIDTH;
    return [{ translateX: -moved }];
  });

  return (
    <Group
      transform={transform}
      opacity={opacity}
      layer={
        <Paint>
          <Blur blur={14} />
        </Paint>
      }
    >
      {[-PATTERN_WIDTH, 0, PATTERN_WIDTH].map(base =>
        PUFFS.map((p, i) => (
          <Oval
            key={`${base}-${i}`}
            x={base + p.x}
            y={y + p.dy}
            width={p.width}
            height={p.height}
            color={color}
          />
        )),
      )}
    </Group>
  );
}

export const FogBand = memo(FogBandBase);
