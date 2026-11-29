/**
 * 普通の墓（100万円未満）：和型の墓石、花立て、水鉢、香炉
 * 石は明るいグレーで描き、時間帯の色合いは色フィルターで変える（GraveLayer がかける）
 * 竿石の下に、横幅いっぱいの台（墓誌）を置き、銘柄・死因などを刻む
 */

import { Group, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { GRAVE_LAYOUTS, LOWER_BASE, PLAQUE } from '../GraveyardLayout';
import { Censer, Plaque, Stone, Vase, WaterBowl, type StoneColors } from './StoneParts';

const L = GRAVE_LAYOUTS.normal;

const GREY: StoneColors = { face: ['#b9b9b4', '#93938e'], top: '#cfcfca', edge: '#6f6f6b' };
const GREY_DARK: StoneColors = { face: ['#a7a7a2', '#86867f'], top: '#c2c2bd', edge: '#626260' };

export function NormalGrave() {
  return (
    <Group>
      {/* 竿石：左から光が当たる */}
      <Rect x={135} y={216} width={120} height={216}>
        <LinearGradient start={vec(135, 0)} end={vec(255, 0)} colors={['#d2d2cd', '#b9b9b4', '#9c9c97']} />
      </Rect>
      <Rect x={135} y={216} width={120} height={4} color="#dfdfda" />

      {/* 上台・台（墓誌）・下の段 */}
      <Stone box={{ x: 78, y: 432, width: 234, height: 16 }} colors={GREY} />
      <Plaque box={PLAQUE} colors={GREY} inset="#00000014" />
      <Stone box={LOWER_BASE} colors={GREY_DARK} />

      {L.vases.map((v, i) => (
        <Vase key={i} box={v} colors={GREY} />
      ))}
      <WaterBowl box={L.waterBowl} colors={GREY_DARK} />
      <Censer box={L.censer} colors={GREY_DARK} />
    </Group>
  );
}
