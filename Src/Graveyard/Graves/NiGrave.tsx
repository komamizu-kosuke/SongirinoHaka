/**
 * 弐（500万円以上1000万円未満）：和洋型墓石。外柵、墓誌、植え込み付き
 */

import { Group, LinearGradient, Oval, Path, Rect, RoundedRect, Skia, vec } from '@shopify/react-native-skia';
import { GRAVE_LAYOUTS } from '../GraveyardLayout';
import { Censer, Sheen, Stone, Vase, WaterBowl, type StoneColors } from './StoneParts';

const L = GRAVE_LAYOUTS.ni;

const GRANITE: StoneColors = { face: ['#6a7080', '#3f434d'], top: '#868c9a', edge: '#2a2d33' };
const GRANITE_DARK: StoneColors = { face: ['#545966', '#30333a'], top: '#717684', edge: '#1f2126' };

// 墓誌（左に少し斜めに立てた石板）
const EPITAPH = Skia.Path.MakeFromSVGString('M12 420 L124 428 L124 578 L12 574 Z');

export function NiGrave() {
  return (
    <Group>
      {/* 植え込み */}
      <Oval x={316} y={468} width={74} height={58} color="#26331f" />
      <Oval x={334} y={456} width={50} height={40} color="#2f3e27" />
      <Oval x={92} y={476} width={46} height={42} color="#26331f" />

      {/* 横長の墓石（洋型） */}
      <RoundedRect x={118} y={350} width={244} height={112} r={16} dither>
        <LinearGradient start={vec(118, 350)} end={vec(362, 462)} colors={['#7a8090', '#4a4e59', '#5d6270']} />
      </RoundedRect>
      <Sheen box={{ x: 118, y: 350, width: 244, height: 112 }} opacity={0.2} />

      {/* 台（2段）。下の段は基礎として外柵の高さまで伸ばし、宙に浮かないようにする（下端は外柵と階段に隠れる） */}
      <Stone box={{ x: 140, y: 462, width: 200, height: 22 }} colors={GRANITE} />
      <Stone box={{ x: 110, y: 484, width: 260, height: 112 }} colors={GRANITE_DARK} />

      {/* 墓誌 */}
      {EPITAPH && (
        <Path path={EPITAPH} dither>
          <LinearGradient start={vec(12, 420)} end={vec(124, 578)} colors={['#727888', '#454954']} />
        </Path>
      )}
      <Stone box={{ x: 6, y: 572, width: 124, height: 10 }} colors={GRANITE_DARK} />

      {/* 外柵（左右の石垣と、中央の階段）と土台 */}
      <Stone box={{ x: 6, y: 580, width: 150, height: 40 }} colors={GRANITE} />
      <Stone box={{ x: 234, y: 580, width: 150, height: 40 }} colors={GRANITE} />
      <Stone box={{ x: 156, y: 596, width: 78, height: 10 }} colors={GRANITE_DARK} />
      <Stone box={{ x: 156, y: 606, width: 78, height: 14 }} colors={GRANITE_DARK} />
      <Stone box={{ x: 0, y: 620, width: 390, height: 24 }} colors={GRANITE_DARK} />

      {L.vases.map((v, i) => (
        <Vase key={i} box={v} colors={GRANITE} />
      ))}
      <WaterBowl box={L.waterBowl} colors={GRANITE} />
      {/* 香炉台：香炉の下から階段の上段までを支える石の台（香炉が宙に浮かないようにする） */}
      <Stone
        box={{ x: L.censer.x + 6, y: L.censer.y + L.censer.height - 2, width: L.censer.width - 12, height: 596 - (L.censer.y + L.censer.height) + 2 }}
        colors={GRANITE}
      />
      <Censer box={L.censer} colors={GRANITE_DARK} />
      <Rect x={0} y={644} width={390} height={2} color="#00000055" />
    </Group>
  );
}
