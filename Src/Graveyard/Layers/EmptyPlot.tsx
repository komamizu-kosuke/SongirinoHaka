/**
 * 層3（墓が無いとき）：空き区画（まだ墓の建っていない石の区画）
 */

import { memo } from 'react';
import { ColorMatrix, Group, LinearGradient, Paint, Rect, vec } from '@shopify/react-native-skia';
import type { GraveyardPalette } from '../GraveyardAssets';
import { EMPTY_PLOT as P } from '../GraveyardLayout';

function EmptyPlotBase({ palette }: { palette: GraveyardPalette }) {
  return (
    <Group
      layer={
        <Paint>
          <ColorMatrix matrix={palette.tintMatrix} />
        </Paint>
      }
    >
      <Rect x={P.x} y={P.y} width={P.width} height={P.height} dither>
        <LinearGradient start={vec(0, P.y)} end={vec(0, P.y + P.height)} colors={['#6e6e6a', '#3e3e3b']} />
      </Rect>
      <Rect x={P.x} y={P.y} width={P.width} height={2} color="#8a8a85" />
      <Rect x={P.x + 8} y={P.y + 6} width={P.width - 16} height={P.height - 12} color="#00000040" />
    </Group>
  );
}

export const EmptyPlot = memo(EmptyPlotBase);
