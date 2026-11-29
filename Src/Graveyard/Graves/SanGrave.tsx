/**
 * 参（1000万円以上）：巨大な石碑。石灯籠、基壇と階段、長い柵付き
 * 石灯籠の灯りは色フィルターをかけずに光らせたいので、SanGraveLights に分けている
 */

import { Blur, Circle, Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { GRAVE_LAYOUTS } from '../GraveyardLayout';
import { Censer, Sheen, Stone, Vase, WaterBowl, type StoneColors } from './StoneParts';

const L = GRAVE_LAYOUTS.san;

const BLACK: StoneColors = { face: ['#3a3b41', '#17181b'], top: '#55565d', edge: '#0b0b0d' };
const LANTERN: StoneColors = { face: ['#8e8e88', '#5e5e5a'], top: '#a9a9a3', edge: '#3f3f3c' };

// 上が丸い石碑と、内側の縁取り
const STELE = Skia.Path.MakeFromSVGString('M115 475 L115 270 A80 80 0 0 1 275 270 L275 475 Z');
const STELE_INNER = Skia.Path.MakeFromSVGString('M124 466 L124 272 A71 71 0 0 1 266 272 L266 466 Z');

// 石灯籠の中心のx（左右）
const LANTERN_X = [30, 360];
const lanternRoof = (cx: number) =>
  Skia.Path.MakeFromSVGString(`M${cx - 24} 508 L${cx} 490 L${cx + 24} 508 Z`);
const ROOFS = LANTERN_X.map(lanternRoof);

// 長い柵の柱
const FENCE_POSTS = Array.from({ length: 16 }, (_, i) => i * 25.6);

export function SanGrave() {
  return (
    <Group>
      {/* 石碑 */}
      {STELE && (
        <Path path={STELE} dither>
          <LinearGradient start={vec(115, 190)} end={vec(275, 475)} colors={['#44464d', '#1a1b1f', '#2a2b30']} />
        </Path>
      )}
      {/* 艶は石碑の形の中だけに付ける */}
      {STELE && (
        <Group clip={STELE}>
          <Sheen box={{ x: 115, y: 190, width: 160, height: 285 }} opacity={0.18} />
        </Group>
      )}
      {STELE_INNER && <Path path={STELE_INNER} style="stroke" strokeWidth={1.2} color="#7a6740" />}

      {/* 台と、刻字の台 */}
      <Stone box={{ x: 100, y: 475, width: 190, height: 16 }} colors={BLACK} />
      <Stone box={{ x: 70, y: 491, width: 250, height: 80 }} colors={BLACK} />
      <Sheen box={{ x: 70, y: 491, width: 250, height: 80 }} opacity={0.1} />

      {/* 基壇と階段 */}
      <Stone box={{ x: 55, y: 571, width: 280, height: 20 }} colors={BLACK} />
      <Stone box={{ x: 35, y: 591, width: 320, height: 16 }} colors={BLACK} />
      <Stone box={{ x: 15, y: 607, width: 360, height: 16 }} colors={BLACK} />
      <Stone box={{ x: 0, y: 623, width: 390, height: 16 }} colors={BLACK} />

      {/* 石灯籠 */}
      {LANTERN_X.map((cx, i) => (
        <Group key={cx}>
          <Stone box={{ x: cx - 6, y: 535, width: 12, height: 88 }} colors={LANTERN} />
          <Stone box={{ x: cx - 15, y: 507, width: 30, height: 30 }} colors={LANTERN} />
          <Rect x={cx - 9} y={512} width={18} height={18} color="#2a2216" />
          {ROOFS[i] && <Path path={ROOFS[i]!} color="#7d7d78" />}
          <Rect x={cx - 3} y={483} width={6} height={8} color="#7d7d78" />
          <Stone box={{ x: cx - 16, y: 615, width: 32, height: 8 }} colors={LANTERN} />
        </Group>
      ))}

      {L.vases.map((v, i) => (
        <Vase key={i} box={v} colors={BLACK} />
      ))}
      <WaterBowl box={L.waterBowl} colors={BLACK} />
      <Censer box={L.censer} colors={BLACK} />

      {/* 長い柵 */}
      <Rect x={0} y={647} width={390} height={4} color="#6d6d68" />
      <Rect x={0} y={661} width={390} height={4} color="#5d5d59" />
      {FENCE_POSTS.map(x => (
        <Stone key={x} box={{ x, y: 639, width: 8, height: 32 }} colors={LANTERN} />
      ))}
    </Group>
  );
}

// 石灯籠の灯り（色フィルターの外で描く）
export function SanGraveLights({ color }: { color: string }) {
  return (
    <Group>
      {LANTERN_X.map(cx => (
        <Group key={cx}>
          <Circle cx={cx} cy={521} r={20} color={color} opacity={0.35}>
            <Blur blur={8} />
          </Circle>
          <Rect x={cx - 8} y={513} width={16} height={16} color={color} opacity={0.9} />
        </Group>
      ))}
    </Group>
  );
}
