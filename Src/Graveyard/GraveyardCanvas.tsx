/**
 * 墓地の画面全体（層1〜6）を、1つのSkiaキャンバスで描く
 * 中身は仮想の座標（390×844）で組み、実際の画面に拡大縮小する
 * 墓が無いとき（scene が null）は、墓の代わりに空き区画を描く（showEmptyPlot のとき）
 */

import { StyleSheet } from 'react-native';
import { Canvas, Group } from '@shopify/react-native-skia';
import type { Viewport } from '../Theme/Viewport';
import { useGraveyardAssets } from './GraveyardAssets';
import type { GraveScene } from './GraveScene';
import type { TimeOfDay } from './TimeOfDay';
import { useSceneClock } from './UseSceneClock';
import { SkyLayer } from './Layers/SkyLayer';
import { FarLayer } from './Layers/FarLayer';
import { GraveLayer } from './Layers/GraveLayer';
import { EmptyPlot } from './Layers/EmptyPlot';
import { InscriptionLayer } from './Layers/InscriptionLayer';
import { OfferingLayer } from './Layers/OfferingLayer';
import { EffectLayer } from './Layers/EffectLayer';

type Props = {
  viewport: Viewport;
  timeOfDay: TimeOfDay;
  scene: GraveScene | null;
  // 線香に火が付いているか（お参りの画面で使う）
  incenseLit?: boolean;
  showEmptyPlot?: boolean;
  // 「参拝 N回」の位置（右端と上端、仮想座標）。再訪時の画面で、上の表示にそろえるときに使う
  visitCountPos?: { right: number; top: number };
};

export function GraveyardCanvas({ viewport, timeOfDay, scene, incenseLit = false, showEmptyPlot = false, visitCountPos }: Props) {
  const palette = useGraveyardAssets(timeOfDay);
  // 動く部分（霧・煙）が使う時計。画面が表に出ているあいだだけ進む
  const clock = useSceneClock();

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
        {scene ? (
          <>
            {/* 3 墓本体 */}
            <GraveLayer palette={palette} grade={scene.grade} />
            {/* 4 刻字 */}
            <InscriptionLayer palette={palette} scene={scene} visitCountPos={visitCountPos} />
            {/* 5 お供え */}
            <OfferingLayer palette={palette} grade={scene.grade} />
            {/* 6 演出 */}
            <EffectLayer palette={palette} clock={clock} grade={scene.grade} lit={incenseLit} />
          </>
        ) : (
          showEmptyPlot && <EmptyPlot palette={palette} />
        )}
      </Group>
    </Canvas>
  );
}
