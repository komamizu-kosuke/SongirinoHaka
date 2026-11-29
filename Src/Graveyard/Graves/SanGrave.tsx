/**
 * 参（1億円以上）：巨大な石碑。石灯籠、基壇、長い柵付き
 * 石灯籠の灯りは色フィルターをかけずに光らせたいので、SanGraveLights に分けている
 */

import { Blur, Circle, Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { GRAVE_LAYOUTS, LOWER_BASE, PLAQUE } from '../GraveyardLayout';
import { Censer, Plaque, Sheen, Stone, Vase, WaterBowl, type StoneColors } from './StoneParts';

const L = GRAVE_LAYOUTS.san;

const BLACK: StoneColors = { face: ['#3a3b41', '#17181b'], top: '#55565d', edge: '#0b0b0d' };
const LANTERN: StoneColors = { face: ['#8e8e88', '#5e5e5a'], top: '#a9a9a3', edge: '#3f3f3c' };

// 上が丸い石碑と、内側の縁取り
const STELE = Skia.Path.MakeFromSVGString('M115 432 L115 270 A80 80 0 0 1 275 270 L275 432 Z');
const STELE_INNER = Skia.Path.MakeFromSVGString('M124 424 L124 272 A71 71 0 0 1 266 272 L266 424 Z');

// 石灯籠の中心のx（左右）
const LANTERN_X = [48, 342];
const ROOFS = LANTERN_X.map(cx => Skia.Path.MakeFromSVGString(`M${cx - 26} 352 L${cx} 334 L${cx + 26} 352 Z`));

// 長い柵の柱
const FENCE_POSTS = Array.from({ length: 16 }, (_, i) => i * 25.6);

export function SanGrave() {
  return (
    <Group>
      {/* 石碑 */}
      {STELE && (
        <Path path={STELE}>
          <LinearGradient start={vec(115, 190)} end={vec(275, 432)} colors={['#44464d', '#1a1b1f', '#2a2b30']} />
        </Path>
      )}
      {/* 艶は石碑の形の中だけに付ける */}
      {STELE && (
        <Group clip={STELE}>
          <Sheen box={{ x: 115, y: 190, width: 160, height: 242 }} opacity={0.18} />
        </Group>
      )}
      {STELE_INNER && <Path path={STELE_INNER} style="stroke" strokeWidth={1.2} color="#7a6740" />}

      {/* 石灯籠（台の上、石碑の左右） */}
      {LANTERN_X.map((cx, i) => (
        <Group key={cx}>
          <Stone box={{ x: cx - 7, y: 380, width: 14, height: 68 }} colors={LANTERN} />
          <Stone box={{ x: cx - 16, y: 351, width: 32, height: 30 }} colors={LANTERN} />
          <Rect x={cx - 10} y={356} width={20} height={19} color="#2a2216" />
          {ROOFS[i] && <Path path={ROOFS[i]!} color="#7d7d78" />}
          <Rect x={cx - 3} y={326} width={6} height={9} color="#7d7d78" />
        </Group>
      ))}

      {/* 基壇・台（墓誌）・下の段 */}
      <Stone box={{ x: 84, y: 432, width: 222, height: 16 }} colors={BLACK} />
      <Plaque box={PLAQUE} colors={BLACK} inset="#ffffff08" />
      <Sheen box={PLAQUE} opacity={0.08} />
      <Stone box={LOWER_BASE} colors={BLACK} />

      {L.vases.map((v, i) => (
        <Vase key={i} box={v} colors={BLACK} />
      ))}
      <WaterBowl box={L.waterBowl} colors={BLACK} />
      <Censer box={L.censer} colors={BLACK} />

      {/* 長い柵 */}
      <Rect x={0} y={690} width={390} height={4} color="#6d6d68" />
      <Rect x={0} y={704} width={390} height={4} color="#5d5d59" />
      {FENCE_POSTS.map(x => (
        <Stone key={x} box={{ x, y: 682, width: 8, height: 32 }} colors={LANTERN} />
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
          <Circle cx={cx} cy={366} r={22} color={color} opacity={0.35}>
            <Blur blur={8} />
          </Circle>
          <Rect x={cx - 9} y={357} width={18} height={17} color={color} opacity={0.9} />
        </Group>
      ))}
    </Group>
  );
}
