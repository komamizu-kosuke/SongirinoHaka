/**
 * 層3：墓本体（今は普通の墓だけ）
 * 墓石は明るいグレー1色で描き、時間帯の色合いは色フィルター（tintMatrix）で変える
 * 本番では、この中身を文字なしの墓石の画像1枚に差し替える
 */

import { memo } from 'react';
import {
  ColorMatrix,
  Group,
  LinearGradient,
  Oval,
  Paint,
  Rect,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';
import type { GraveyardPalette } from '../GraveyardAssets';
import { NORMAL_GRAVE } from '../GraveyardLayout';

type Box = { x: number; y: number; width: number; height: number };

// 石の段：正面と、上面の明るい縁
function Stone({ box, face, top }: { box: Box; face: string; top: string }) {
  return (
    <Group>
      <Rect x={box.x} y={box.y} width={box.width} height={box.height} color={face} />
      <Rect x={box.x} y={box.y} width={box.width} height={5} color={top} />
      <Rect x={box.x} y={box.y + box.height - 2} width={box.width} height={2} color="#6f6f6b" />
    </Group>
  );
}

type Props = {
  palette: GraveyardPalette;
};

function GraveLayerBase({ palette }: Props) {
  const g = NORMAL_GRAVE;
  return (
    <Group>
      {/* 地面に落ちる影（色フィルターの外） */}
      <Oval x={40} y={676} width={310} height={36} color="#000000" opacity={0.35} />

      <Group
        layer={
          <Paint>
            <ColorMatrix matrix={palette.tintMatrix} />
          </Paint>
        }
      >
        {/* 芝台・中台・上台 */}
        <Stone box={g.lowerBase} face="#9a9a95" top="#b6b6b1" />
        <Stone box={g.middleBase} face="#a6a6a1" top="#c0c0bb" />
        <Stone box={g.upperBase} face="#afafaa" top="#c8c8c3" />

        {/* 竿石：左から光が当たる */}
        <RoundedRect
          x={g.pillar.x}
          y={g.pillar.y}
          width={g.pillar.width}
          height={g.pillar.height}
          r={3}
        >
          <LinearGradient
            start={vec(g.pillar.x, 0)}
            end={vec(g.pillar.x + g.pillar.width, 0)}
            colors={['#cfcfca', '#b8b8b3', '#9d9d98']}
          />
        </RoundedRect>
        <Rect x={g.pillar.x} y={g.pillar.y} width={g.pillar.width} height={4} color="#dcdcd7" />

        {/* 花立て（左右） */}
        {[g.vaseLeft, g.vaseRight].map((v, i) => (
          <Group key={i}>
            <Rect x={v.x} y={v.y} width={v.width} height={v.height} color="#a3a39e" />
            <Rect x={v.x + 4} y={v.y} width={v.width - 8} height={4} color="#3a3a38" />
          </Group>
        ))}

        {/* 水鉢（水そのものは お供え の層） */}
        <Rect x={g.waterBowl.x} y={g.waterBowl.y} width={g.waterBowl.width} height={g.waterBowl.height} color="#94948f" />

        {/* 香炉 */}
        <Rect x={g.censer.x} y={g.censer.y} width={g.censer.width} height={g.censer.height} color="#8c8c87" />
        <Rect x={g.censer.x} y={g.censer.y} width={g.censer.width} height={6} color="#a9a9a4" />
        <Rect x={g.censer.x + 12} y={g.censer.y + 2} width={g.censer.width - 24} height={3} color="#3d3d3a" />
      </Group>
    </Group>
  );
}

export const GraveLayer = memo(GraveLayerBase);
