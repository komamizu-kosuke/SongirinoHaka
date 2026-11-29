/**
 * 層5：お供え（花、水、線香）
 * 位置は墓格ごとの配置（GraveyardLayout）から取る。墓本体と同じ色フィルターで、時間帯の色合いに合わせる
 * 花の揺れ（スプライト）は手順9で入れる
 */

import { memo } from 'react';
import { Circle, ColorMatrix, Group, Line, Oval, Paint, Rect, vec } from '@shopify/react-native-skia';
import type { GraveGrade } from '../../Domain/GraveGrade';
import type { GraveyardPalette } from '../GraveyardAssets';
import { GRAVE_LAYOUTS } from '../GraveyardLayout';

// 花束1つ分（花立ての上端の中心からの位置）。菊を白・黄・赤紫で
const BLOSSOMS = [
  { dx: -10, dy: -40, r: 8, petal: '#ece8dc', heart: '#b49a3a' },
  { dx: 2, dy: -52, r: 8.5, petal: '#d9b23e', heart: '#8a6a1e' },
  { dx: 12, dy: -38, r: 7.5, petal: '#b2486a', heart: '#6e2238' },
  { dx: -3, dy: -30, r: 7, petal: '#ece8dc', heart: '#b49a3a' },
  { dx: 8, dy: -26, r: 6.5, petal: '#ece8dc', heart: '#b49a3a' },
];
const LEAVES = [
  { dx: -16, dy: -18, w: 13, h: 6 },
  { dx: 5, dy: -14, w: 13, h: 6 },
];

type Props = {
  palette: GraveyardPalette;
  grade: GraveGrade;
};

function OfferingLayerBase({ palette, grade }: Props) {
  const L = GRAVE_LAYOUTS[grade];
  // 小さい花立て（巨大石碑）は花束も小さくする
  const scale = L.vases[0].height < 36 ? 0.8 : 1;

  return (
    <Group
      layer={
        <Paint>
          <ColorMatrix matrix={palette.tintMatrix} />
        </Paint>
      }
    >
      {/* 花 */}
      {L.vases.map((v, i) => {
        const cx = v.x + v.width / 2;
        const top = v.y + 2;
        return (
          <Group key={i} transform={[{ translateX: cx }, { translateY: top }, { scale }]}>
            {BLOSSOMS.map((b, j) => (
              <Line key={`s${j}`} p1={vec(b.dx * 0.2, 0)} p2={vec(b.dx, b.dy)} color="#3f5a2e" strokeWidth={1.6} />
            ))}
            {LEAVES.map((l, j) => (
              <Oval key={`l${j}`} x={l.dx} y={l.dy} width={l.w} height={l.h} color="#4f6d38" />
            ))}
            {BLOSSOMS.map((b, j) => (
              <Group key={`b${j}`}>
                <Circle cx={b.dx} cy={b.dy} r={b.r} color={b.petal} />
                <Circle cx={b.dx} cy={b.dy} r={b.r * 0.62} color={b.petal} opacity={0.6} style="stroke" strokeWidth={1} />
                <Circle cx={b.dx} cy={b.dy} r={b.r * 0.32} color={b.heart} />
              </Group>
            ))}
          </Group>
        );
      })}

      {/* 水鉢の水 */}
      <Rect x={L.waterBowl.x + 5} y={L.waterBowl.y + 1} width={L.waterBowl.width - 10} height={4} color="#5d7f8e" />
      <Rect x={L.waterBowl.x + 9} y={L.waterBowl.y + 1.5} width={L.waterBowl.width * 0.3} height={1.2} color="#cfe3ea" />

      {/* 線香（香炉に立てた3本） */}
      {[-5, 0, 5].map((dx, i) => (
        <Line
          key={i}
          p1={vec(L.incenseTip.x + dx * 1.6, L.censer.y + 3)}
          p2={vec(L.incenseTip.x + dx, L.incenseTip.y)}
          color="#56703f"
          strokeWidth={1.6}
        />
      ))}
    </Group>
  );
}

export const OfferingLayer = memo(OfferingLayerBase);
