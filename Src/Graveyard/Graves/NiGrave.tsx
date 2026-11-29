/**
 * 弐（1000万円以上1億円未満）：和洋型墓石。外柵、植え込み付き
 * 横長の洋型の墓石の下に、横幅いっぱいの台（墓誌）を置く
 */

import { Group, LinearGradient, Oval, RoundedRect, vec } from '@shopify/react-native-skia';
import { GRAVE_LAYOUTS, LOWER_BASE, PLAQUE } from '../GraveyardLayout';
import { Censer, Plaque, Sheen, Stone, Vase, WaterBowl, type StoneColors } from './StoneParts';

const L = GRAVE_LAYOUTS.ni;

const GRANITE: StoneColors = { face: ['#6a7080', '#3f434d'], top: '#868c9a', edge: '#2a2d33' };
const GRANITE_DARK: StoneColors = { face: ['#545966', '#30333a'], top: '#717684', edge: '#1f2126' };

export function NiGrave() {
  return (
    <Group>
      {/* 植え込み（左右のうしろ） */}
      <Oval x={-6} y={372} width={78} height={84} color="#26331f" />
      <Oval x={10} y={352} width={52} height={50} color="#2f3e27" />
      <Oval x={318} y={372} width={78} height={84} color="#26331f" />
      <Oval x={328} y={352} width={52} height={50} color="#2f3e27" />

      {/* 横長の墓石（洋型） */}
      <RoundedRect x={78} y={300} width={234} height={108} r={16}>
        <LinearGradient start={vec(78, 300)} end={vec(312, 408)} colors={['#7a8090', '#4a4e59', '#5d6270']} />
      </RoundedRect>
      <Sheen box={{ x: 78, y: 300, width: 234, height: 108 }} opacity={0.2} />

      {/* 台（2段）・台（墓誌）・下の段 */}
      <Stone box={{ x: 90, y: 408, width: 210, height: 16 }} colors={GRANITE} />
      <Stone box={{ x: 46, y: 424, width: 298, height: 24 }} colors={GRANITE_DARK} />
      <Plaque box={PLAQUE} colors={GRANITE} inset="#00000018" />
      <Stone box={LOWER_BASE} colors={GRANITE_DARK} />

      {L.vases.map((v, i) => (
        <Vase key={i} box={v} colors={GRANITE} />
      ))}
      <WaterBowl box={L.waterBowl} colors={GRANITE} />
      <Censer box={L.censer} colors={GRANITE_DARK} />

      {/* 外柵（手前の左右の石垣） */}
      <Stone box={{ x: 0, y: 654, width: 110, height: 36 }} colors={GRANITE} />
      <Stone box={{ x: 280, y: 654, width: 110, height: 36 }} colors={GRANITE} />
    </Group>
  );
}
