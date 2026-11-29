/**
 * 墓地の画面全体（層1〜6）を、1つのSkiaキャンバスで描く
 * 中身は仮想の座標（390×844）で組み、実際の画面に拡大縮小する
 */

import { StyleSheet } from 'react-native';
import { Canvas, Group, useClock } from '@shopify/react-native-skia';
import type { Viewport } from '../Theme/Viewport';
import { useGraveyardAssets } from './GraveyardAssets';
import type { TimeOfDay } from './TimeOfDay';
import { SkyLayer } from './Layers/SkyLayer';
import { FarLayer } from './Layers/FarLayer';
import { GraveLayer } from './Layers/GraveLayer';
import { InscriptionLayer } from './Layers/InscriptionLayer';
import { OfferingLayer } from './Layers/OfferingLayer';
import { EffectLayer } from './Layers/EffectLayer';

type Props = {
  viewport: Viewport;
  timeOfDay: TimeOfDay;
  graveName: string;
  visitCount: number;
};

export function GraveyardCanvas({ viewport, timeOfDay, graveName, visitCount }: Props) {
  const palette = useGraveyardAssets(timeOfDay);
  // 動く部分（霧・煙）が使う時計。UIスレッドで進む
  const clock = useClock();

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group
        transform={[
          { translateX: viewport.offsetX },
          { translateY: viewport.offsetY },
          { scale: viewport.scale },
        ]}
      >
        {/* 1 空 */}
        <SkyLayer palette={palette} />
        {/* 2 遠景（霧を含む） */}
        <FarLayer palette={palette} clock={clock} />
        {/* 3 墓本体 */}
        <GraveLayer palette={palette} />
        {/* 4 刻字 */}
        <InscriptionLayer palette={palette} graveName={graveName} visitCount={visitCount} />
        {/* 5 お供え */}
        <OfferingLayer palette={palette} />
        {/* 6 演出 */}
        <EffectLayer palette={palette} clock={clock} />
      </Group>
    </Canvas>
  );
}
