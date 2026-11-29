/**
 * 層2：遠景（ほかの墓、枯れ木、地面、霧）
 * 地面・墓・木は動かない。霧だけが共有値で横に流れる
 */

import { memo } from 'react';
import {
  Group,
  LinearGradient,
  Path,
  Rect,
  RoundedRect,
  Skia,
  vec,
} from '@shopify/react-native-skia';
import type { SharedValue } from 'react-native-reanimated';
import type { GraveyardPalette } from '../GraveyardAssets';
import { BLEED, HORIZON_Y } from '../GraveyardLayout';
import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from '../../Theme/Viewport';
import { FogBand } from './FogBand';

// 遠くの墓（奥の列と手前の列）
const FAR_GRAVES = [
  // 奥の列：小さく、地平線のすぐ下
  ...Array.from({ length: 13 }, (_, i) => {
    const h = 16 + ((i * 7) % 4) * 4;
    return { x: -6 + i * 31 + ((i * 13) % 9), y: HORIZON_Y + 14 - h, width: 10 + ((i * 5) % 3) * 2, height: h, opacity: 0.6 };
  }),
  // 手前の列：左右の端に、少し大きく
  { x: 8, y: HORIZON_Y + 22, width: 22, height: 40, opacity: 0.9 },
  { x: 42, y: HORIZON_Y + 30, width: 18, height: 34, opacity: 0.9 },
  { x: 322, y: HORIZON_Y + 24, width: 22, height: 42, opacity: 0.9 },
  { x: 356, y: HORIZON_Y + 34, width: 18, height: 32, opacity: 0.9 },
];

// 枯れ木（左奥）
const TREE_PATH = Skia.Path.MakeFromSVGString(
  'M44 492 L46 380 L30 330 M46 380 L64 336 L82 318 M64 336 L60 300 M30 330 L14 312 M30 330 L34 296 M46 420 L22 400',
);

type Props = {
  palette: GraveyardPalette;
  clock: SharedValue<number>;
};

function FarLayerBase({ palette, clock }: Props) {
  return (
    <Group>
      {/* 地面（空と1だけ重ねて、地平線に細い線が出ないようにする。重なった部分は空と同じ色） */}
      <Rect
        x={-BLEED}
        y={HORIZON_Y - 1}
        width={VIRTUAL_WIDTH + BLEED * 2}
        height={VIRTUAL_HEIGHT - HORIZON_Y + BLEED + 1}
        dither
      >
        <LinearGradient
          start={vec(0, HORIZON_Y)}
          end={vec(0, VIRTUAL_HEIGHT)}
          colors={palette.groundColors}
        />
      </Rect>

      {/* 奥の霧（墓より奥を流れる） */}
      <FogBand
        clock={clock}
        y={HORIZON_Y - 18}
        speed={7}
        color={palette.fogColor}
        opacity={palette.fogOpacity}
      />

      {/* ほかの墓 */}
      {FAR_GRAVES.map((g, i) => (
        <RoundedRect
          key={i}
          x={g.x}
          y={g.y}
          width={g.width}
          height={g.height}
          r={2}
          color={palette.farGraveColor}
          opacity={g.opacity}
        />
      ))}

      {/* 枯れ木 */}
      {TREE_PATH && (
        <Path
          // 木の根元（y=492）を地平線に合わせる
          transform={[{ translateY: HORIZON_Y - 470 }]}
          path={TREE_PATH}
          style="stroke"
          strokeWidth={4}
          strokeCap="round"
          strokeJoin="round"
          color={palette.treeColor}
        />
      )}

      {/* 手前の霧（地面を這う） */}
      <FogBand
        clock={clock}
        y={HORIZON_Y + 46}
        speed={13}
        color={palette.fogColor}
        opacity={palette.fogOpacity * 0.9}
        phase={230}
      />
    </Group>
  );
}

export const FarLayer = memo(FarLayerBase);
