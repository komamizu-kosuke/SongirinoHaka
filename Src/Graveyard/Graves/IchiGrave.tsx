/**
 * 壱（100万円以上1000万円未満）：艶のある黒御影の和型墓。卒塔婆と石の柵付き
 */

import { Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { GRAVE_LAYOUTS, LOWER_BASE, PLAQUE } from '../GraveyardLayout';
import { Censer, Plaque, Sheen, Stone, Vase, WaterBowl, type StoneColors } from './StoneParts';

const L = GRAVE_LAYOUTS.ichi;

const BLACK: StoneColors = { face: ['#3a3b42', '#18191d'], top: '#55575f', edge: '#0c0c0e' };
const POST: StoneColors = { face: ['#9a9a95', '#6c6c68'], top: '#b4b4af', edge: '#4c4c49' };

// 卒塔婆（墓の右うしろに5本。下は台に隠れる）
const SOTOBA = Array.from({ length: 5 }, (_, i) => {
  const x = 300 + i * 14;
  const top = 250 + i * 12;
  const w = 10;
  const bottom = 448;
  const path = Skia.Path.MakeFromSVGString(
    `M${x} ${bottom} L${x} ${top + 10} L${x + w / 2} ${top} L${x + w} ${top + 10} L${x + w} ${bottom} Z`,
  );
  return { x, top, w, path };
});

// 石の柵（墓の手前）
const FENCE_POSTS = Array.from({ length: 13 }, (_, i) => 10 + i * 30);

export function IchiGrave() {
  return (
    <Group>
      {/* 卒塔婆 */}
      {SOTOBA.map((s, i) => (
        <Group key={i}>
          {s.path && <Path path={s.path} color="#8f7a58" />}
          {[16, 28, 40].map(dy => (
            <Rect key={dy} x={s.x} y={s.top + dy} width={s.w} height={1.5} color="#5e4f38" />
          ))}
        </Group>
      ))}

      {/* 竿石（黒御影と艶） */}
      <Rect x={132} y={206} width={126} height={226}>
        <LinearGradient start={vec(132, 206)} end={vec(258, 432)} colors={['#3d3f46', '#1b1c20', '#26272c']} />
      </Rect>
      <Sheen box={{ x: 132, y: 206, width: 126, height: 226 }} opacity={0.22} />
      <Rect x={132} y={206} width={126} height={3} color="#5c5e66" />

      <Stone box={{ x: 76, y: 432, width: 238, height: 16 }} colors={BLACK} />
      <Plaque box={PLAQUE} colors={BLACK} inset="#ffffff08" />
      <Sheen box={PLAQUE} opacity={0.08} />
      <Stone box={LOWER_BASE} colors={BLACK} />

      {L.vases.map((v, i) => (
        <Vase key={i} box={v} colors={BLACK} />
      ))}
      <WaterBowl box={L.waterBowl} colors={BLACK} />
      <Censer box={L.censer} colors={BLACK} />

      {/* 石の柵 */}
      <Rect x={10} y={690} width={372} height={4} color="#7a7a75" />
      <Rect x={10} y={704} width={372} height={4} color="#6a6a66" />
      {FENCE_POSTS.map(x => (
        <Stone key={x} box={{ x, y: 682, width: 10, height: 32 }} colors={POST} />
      ))}
    </Group>
  );
}
