/**
 * 層5：お供え（花、水、線香）
 * 墓本体と同じ色フィルターで、時間帯の色合いに合わせる
 * 花の揺れ（スプライト）は手順9で入れる
 */

import { memo } from 'react';
import {
  Circle,
  ColorMatrix,
  Group,
  Line,
  Oval,
  Paint,
  Rect,
  vec,
} from '@shopify/react-native-skia';
import type { GraveyardPalette } from '../GraveyardAssets';
import { NORMAL_GRAVE } from '../GraveyardLayout';

// 花束1つ分（花立ての中心のxを基準にした位置）
const BOUQUET = {
  stems: [
    { dx: -8, top: 556 },
    { dx: 0, top: 546 },
    { dx: 8, top: 558 },
  ],
  leaves: [
    { dx: -14, y: 578, w: 12, h: 6 },
    { dx: 4, y: 570, w: 12, h: 6 },
  ],
  blossoms: [
    { dx: -9, y: 554, r: 7, color: '#e9e5d8' },
    { dx: 0, y: 543, r: 7.5, color: '#d9b94a' },
    { dx: 9, y: 556, r: 6.5, color: '#7b5b8e' },
    { dx: -3, y: 562, r: 5, color: '#e9e5d8' },
  ],
};

type Props = {
  palette: GraveyardPalette;
};

function OfferingLayerBase({ palette }: Props) {
  const g = NORMAL_GRAVE;
  const vaseCenters = [
    g.vaseLeft.x + g.vaseLeft.width / 2,
    g.vaseRight.x + g.vaseRight.width / 2,
  ];

  return (
    <Group
      layer={
        <Paint>
          <ColorMatrix matrix={palette.tintMatrix} />
        </Paint>
      }
    >
      {/* 花 */}
      {vaseCenters.map((cx, i) => (
        <Group key={i}>
          {BOUQUET.stems.map((s, j) => (
            <Line key={`s${j}`} p1={vec(cx + s.dx * 0.4, g.vaseLeft.y + 2)} p2={vec(cx + s.dx, s.top)} color="#3f5a2e" strokeWidth={2} />
          ))}
          {BOUQUET.leaves.map((l, j) => (
            <Oval key={`l${j}`} x={cx + l.dx} y={l.y} width={l.w} height={l.h} color="#4f6d38" />
          ))}
          {BOUQUET.blossoms.map((b, j) => (
            <Circle key={`b${j}`} cx={cx + b.dx} cy={b.y} r={b.r} color={b.color} />
          ))}
        </Group>
      ))}

      {/* 水鉢の水 */}
      <Rect x={g.waterBowl.x + 5} y={g.waterBowl.y + 1} width={g.waterBowl.width - 10} height={5} color="#5d7f8e" />
      <Rect x={g.waterBowl.x + 9} y={g.waterBowl.y + 2} width={14} height={1.2} color="#cfe3ea" />

      {/* 線香（香炉に立てた3本） */}
      {[-5, 0, 5].map((dx, i) => (
        <Line
          key={i}
          p1={vec(g.incenseTip.x + dx * 1.6, g.censer.y + 3)}
          p2={vec(g.incenseTip.x + dx, g.incenseTip.y)}
          color="#56703f"
          strokeWidth={1.6}
        />
      ))}
    </Group>
  );
}

export const OfferingLayer = memo(OfferingLayerBase);
