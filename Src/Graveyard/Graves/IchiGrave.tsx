/**
 * 壱（50万円以上500万円未満）：艶のある黒御影の和型墓。卒塔婆と石の柵付き
 */

import { Group, LinearGradient, Path, Rect, Skia, vec } from '@shopify/react-native-skia';
import { GRAVE_LAYOUTS } from '../GraveyardLayout';
import { Censer, Sheen, Stone, Vase, WaterBowl, type StoneColors } from './StoneParts';

const L = GRAVE_LAYOUTS.ichi;

const BLACK: StoneColors = { face: ['#3a3b42', '#18191d'], top: '#55575f', edge: '#0c0c0e' };
const POST: StoneColors = { face: ['#9a9a95', '#6c6c68'], top: '#b4b4af', edge: '#4c4c49' };

// 卒塔婆（墓の右うしろに5本）
const SOTOBA = Array.from({ length: 5 }, (_, i) => {
  const x = 262 + i * 16;
  const top = 300 + i * 12;
  const w = 12;
  const bottom = 583;
  const path = Skia.Path.MakeFromSVGString(
    `M${x} ${bottom} L${x} ${top + 12} L${x + w / 2} ${top} L${x + w} ${top + 12} L${x + w} ${bottom} Z`,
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
          {/* 五輪の刻み */}
          {[18, 30, 42].map(dy => (
            <Rect key={dy} x={s.x} y={s.top + dy} width={s.w} height={1.5} color="#5e4f38" />
          ))}
        </Group>
      ))}

      {/* 竿石（黒御影と艶） */}
      <Rect x={140} y={250} width={110} height={225} dither>
        <LinearGradient start={vec(140, 250)} end={vec(250, 475)} colors={['#3d3f46', '#1b1c20', '#26272c']} />
      </Rect>
      <Sheen box={{ x: 140, y: 250, width: 110, height: 225 }} opacity={0.22} />
      <Rect x={140} y={250} width={110} height={3} color="#5c5e66" />

      <Stone box={{ x: 104, y: 475, width: 182, height: 15 }} colors={BLACK} />
      <Stone box={{ x: 76, y: 490, width: 238, height: 93 }} colors={BLACK} />
      <Sheen box={{ x: 76, y: 490, width: 238, height: 93 }} opacity={0.12} />
      <Stone box={{ x: 56, y: 583, width: 278, height: 32 }} colors={BLACK} />
      <Stone box={{ x: 20, y: 615, width: 350, height: 23 }} colors={BLACK} />

      {L.vases.map((v, i) => (
        <Vase key={i} box={v} colors={BLACK} />
      ))}
      <WaterBowl box={L.waterBowl} colors={BLACK} />
      <Censer box={L.censer} colors={BLACK} />

      {/* 石の柵 */}
      <Rect x={10} y={676} width={372} height={4} color="#7a7a75" />
      <Rect x={10} y={692} width={372} height={4} color="#6a6a66" />
      {FENCE_POSTS.map(x => (
        <Stone key={x} box={{ x, y: 668, width: 10, height: 34 }} colors={POST} />
      ))}
    </Group>
  );
}
