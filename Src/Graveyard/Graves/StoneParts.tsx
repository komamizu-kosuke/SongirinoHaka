/**
 * 墓石を描くための共通の部品（石の段、花立て、水鉢、香炉）
 * 墓格ごとの墓石（Graves フォルダの各ファイル）から使う
 */

import {
  Group,
  LinearGradient,
  Rect,
  RoundedRect,
  vec,
} from '@shopify/react-native-skia';
import type { Box } from '../GraveyardLayout';

export type StoneColors = {
  // 正面の色（左上から右下へのグラデーション）
  face: [string, string];
  // 上面の明るい縁
  top: string;
  // 下の暗い縁
  edge: string;
};

// 石の段：正面のグラデーション、上面の明るい縁、下の暗い縁
export function Stone({ box, colors, r = 0 }: { box: Box; colors: StoneColors; r?: number }) {
  return (
    <Group>
      <RoundedRect x={box.x} y={box.y} width={box.width} height={box.height} r={r}>
        <LinearGradient
          start={vec(box.x, box.y)}
          end={vec(box.x + box.width, box.y + box.height)}
          colors={colors.face}
        />
      </RoundedRect>
      <Rect x={box.x + r} y={box.y} width={box.width - r * 2} height={Math.min(4, box.height / 4)} color={colors.top} />
      <Rect x={box.x} y={box.y + box.height - 2} width={box.width} height={2} color={colors.edge} />
    </Group>
  );
}

// 磨いた石の艶（斜めの光の帯）。黒御影などに重ねる
export function Sheen({ box, opacity = 0.18 }: { box: Box; opacity?: number }) {
  return (
    <Rect x={box.x} y={box.y} width={box.width} height={box.height} opacity={opacity}>
      <LinearGradient
        start={vec(box.x, box.y)}
        end={vec(box.x + box.width, box.y + box.height * 0.6)}
        colors={['#ffffff00', '#ffffff00', '#ffffffaa', '#ffffff00', '#ffffff00']}
        positions={[0, 0.38, 0.47, 0.56, 1]}
      />
    </Rect>
  );
}

// 台（墓誌）：銘柄・死因などを刻む横長の石。内側を少し沈めて、刻む面に見せる
export function Plaque({ box, colors, inset }: { box: Box; colors: StoneColors; inset: string }) {
  return (
    <Group>
      <Stone box={box} colors={colors} />
      <Rect x={box.x + 6} y={box.y + 5} width={box.width - 12} height={box.height - 10} color={inset} />
    </Group>
  );
}

// 花立て（上に黒い穴）
export function Vase({ box, colors }: { box: Box; colors: StoneColors }) {
  return (
    <Group>
      <Stone box={box} colors={colors} />
      <Rect x={box.x + 4} y={box.y} width={box.width - 8} height={4} color="#1a1a1a" />
    </Group>
  );
}

// 水鉢（水そのものは お供え の層）
export function WaterBowl({ box, colors }: { box: Box; colors: StoneColors }) {
  return <Stone box={box} colors={colors} r={3} />;
}

// 香炉（線香を立てるくぼみ付き）
export function Censer({ box, colors }: { box: Box; colors: StoneColors }) {
  return (
    <Group>
      <Stone box={box} colors={colors} r={4} />
      <Rect x={box.x + 8} y={box.y + 2} width={box.width - 16} height={4} color="#141414" />
    </Group>
  );
}
