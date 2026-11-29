/**
 * 普通の墓（50万円未満）：和型の墓石、花立て、水鉢、香炉
 * 石は明るいグレーで描き、時間帯の色合いは色フィルターで変える（GraveLayer がかける）
 */

import { Group, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { GRAVE_LAYOUTS } from '../GraveyardLayout';
import { Censer, Stone, Vase, WaterBowl, type StoneColors } from './StoneParts';

const L = GRAVE_LAYOUTS.normal;

const GREY: StoneColors = { face: ['#b9b9b4', '#93938e'], top: '#cfcfca', edge: '#6f6f6b' };
const GREY_DARK: StoneColors = { face: ['#a7a7a2', '#86867f'], top: '#c2c2bd', edge: '#626260' };

export function NormalGrave() {
  return (
    <Group>
      {/* 竿石：左から光が当たる */}
      <Rect x={142} y={286} width={105} height={189} dither>
        <LinearGradient start={vec(142, 0)} end={vec(247, 0)} colors={['#d2d2cd', '#b9b9b4', '#9c9c97']} />
      </Rect>
      <Rect x={142} y={286} width={105} height={4} color="#dfdfda" />

      {/* 上台・刻字の台・中台・芝台 */}
      <Stone box={{ x: 107, y: 475, width: 175, height: 15 }} colors={GREY} />
      <Stone box={{ x: 76, y: 490, width: 238, height: 93 }} colors={GREY} />
      <Rect x={81} y={495} width={228} height={83} color="#00000014" />
      <Stone box={{ x: 56, y: 583, width: 278, height: 32 }} colors={GREY_DARK} />
      <Stone box={{ x: 20, y: 615, width: 350, height: 23 }} colors={GREY_DARK} />

      {L.vases.map((v, i) => (
        <Vase key={i} box={v} colors={GREY} />
      ))}
      <WaterBowl box={L.waterBowl} colors={GREY_DARK} />
      <Censer box={L.censer} colors={GREY_DARK} />
    </Group>
  );
}
