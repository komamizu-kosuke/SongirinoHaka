/**
 * 層1：空（時間帯ごとの空、太陽・月・星）
 * 動かない層。時間帯が変わったときだけ描き直す
 */

import { memo } from 'react';
import {
  Blur,
  Circle,
  Group,
  LinearGradient,
  Points,
  Rect,
  vec,
} from '@shopify/react-native-skia';
import type { GraveyardPalette } from '../GraveyardAssets';
import { BLEED, HORIZON_Y } from '../GraveyardLayout';
import { VIRTUAL_WIDTH } from '../../Theme/Viewport';

// 星の位置（毎回同じ並びになるよう、決まった計算で作る）
const STARS = Array.from({ length: 46 }, (_, i) => ({
  x: ((i * 97 + 31) % 410) - 10,
  y: ((i * 53 + 17) % 380) + 10,
}));

type Props = {
  palette: GraveyardPalette;
};

function SkyLayerBase({ palette }: Props) {
  return (
    <Group>
      {/* 空のグラデーション（画面の外の余りも同じ色で塗る） */}
      <Rect
        x={-BLEED}
        y={-BLEED}
        width={VIRTUAL_WIDTH + BLEED * 2}
        height={HORIZON_Y + BLEED}
        dither
      >
        <LinearGradient
          start={vec(0, 0)}
          end={vec(0, HORIZON_Y)}
          colors={palette.skyColors}
          positions={palette.skyPositions}
        />
      </Rect>

      {palette.celestial === 'sun' && (
        <Group>
          <Circle cx={308} cy={150} r={58} color={palette.celestialGlow} opacity={0.22}>
            <Blur blur={18} />
          </Circle>
          <Circle cx={308} cy={150} r={22} color={palette.celestialColor} />
        </Group>
      )}

      {palette.celestial === 'sunset' && (
        <Group>
          <Circle cx={104} cy={HORIZON_Y - 6} r={110} color={palette.celestialGlow} opacity={0.3}>
            <Blur blur={30} />
          </Circle>
          <Circle cx={104} cy={HORIZON_Y - 6} r={38} color={palette.celestialColor} />
        </Group>
      )}

      {palette.celestial === 'moon' && (
        <Group>
          {/* 星（またたきは手順9で入れる） */}
          <Points
            points={STARS.map(s => vec(s.x, s.y))}
            mode="points"
            color={palette.starColor}
            strokeWidth={1.6}
            strokeCap="round"
            opacity={0.75}
          />
          <Circle cx={300} cy={138} r={46} color={palette.celestialGlow} opacity={0.12}>
            <Blur blur={16} />
          </Circle>
          {/* 三日月：丸から、ずらした丸をくり抜く */}
          <Group layer>
            <Circle cx={300} cy={138} r={22} color={palette.celestialColor} />
            <Circle cx={311} cy={131} r={19} color="#000000" blendMode="dstOut" />
          </Group>
        </Group>
      )}
    </Group>
  );
}

export const SkyLayer = memo(SkyLayerBase);
