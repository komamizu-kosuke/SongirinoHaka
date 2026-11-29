/**
 * 層3：墓本体（墓格4種）
 * 墓石は時間帯に関係ない色で描き、時間帯の色合いは色フィルター（tintMatrix）で変える
 * 重い場合は、墓格ごとの部品（Graves フォルダ）を文字なしの画像1枚に差し替えられる
 */

import { memo } from 'react';
import { ColorMatrix, Group, Oval, Paint } from '@shopify/react-native-skia';
import type { GraveGrade } from '../../Domain/GraveGrade';
import type { GraveyardPalette } from '../GraveyardAssets';
import { IchiGrave } from '../Graves/IchiGrave';
import { NiGrave } from '../Graves/NiGrave';
import { NormalGrave } from '../Graves/NormalGrave';
import { SanGrave, SanGraveLights } from '../Graves/SanGrave';

const BODIES: Record<GraveGrade, () => React.JSX.Element> = {
  normal: NormalGrave,
  ichi: IchiGrave,
  ni: NiGrave,
  san: SanGrave,
};

type Props = {
  palette: GraveyardPalette;
  grade: GraveGrade;
};

function GraveLayerBase({ palette, grade }: Props) {
  const Body = BODIES[grade];
  return (
    <Group>
      {/* 地面に落ちる影（色フィルターの外） */}
      <Oval x={-10} y={622} width={410} height={50} color="#000000" opacity={0.35} />

      <Group
        layer={
          <Paint>
            <ColorMatrix matrix={palette.tintMatrix} />
          </Paint>
        }
      >
        <Body />
      </Group>

      {grade === 'san' && <SanGraveLights color={palette.lanternColor} />}
    </Group>
  );
}

export const GraveLayer = memo(GraveLayerBase);
