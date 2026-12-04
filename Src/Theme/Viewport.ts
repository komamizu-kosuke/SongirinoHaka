/**
 * 仮想の座標（幅390×高さ844）と、実際の画面への拡大縮小
 * 墓地のキャンバスと画面部品は、ここで求めた同じ拡大率を使う
 */

import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// 墓地の画面を組むときの仮想の大きさ
export const VIRTUAL_WIDTH = 390;
export const VIRTUAL_HEIGHT = 844;

export type Viewport = {
  // 実際の画面の大きさ（dp）
  screenWidth: number;
  screenHeight: number;
  // 仮想の座標 → 実際の画面 の拡大率
  scale: number;
  // 仮想の画面の左上が、実際の画面のどこに来るか（dp）
  offsetX: number;
  offsetY: number;
};

/**
 * 画面の大きさから拡大率と位置を求める
 * reserveBottom：将来の広告などのために、画面の下に空けておく高さ（dp）。今は0
 */
export function computeViewport(
  screenWidth: number,
  screenHeight: number,
  reserveBottom = 0,
): Viewport {
  const usableHeight = Math.max(1, screenHeight - reserveBottom);
  const scale = Math.min(
    screenWidth / VIRTUAL_WIDTH,
    usableHeight / VIRTUAL_HEIGHT,
  );
  return {
    screenWidth,
    screenHeight,
    scale,
    offsetX: (screenWidth - VIRTUAL_WIDTH * scale) / 2,
    offsetY: (usableHeight - VIRTUAL_HEIGHT * scale) / 2,
  };
}

// 仮想の座標を、実際の画面の位置（dp）に直す。画面部品をキャンバスの絵に合わせて置くときに使う
export function toScreenX(v: Viewport, x: number): number {
  return v.offsetX + x * v.scale;
}
export function toScreenY(v: Viewport, y: number): number {
  return v.offsetY + y * v.scale;
}

/**
 * 今の画面の大きさに合わせた拡大率を返す
 * 画面の端まで表示する設定（edge-to-edge）では、画面の大きさに画面下のナビゲーションバー
 * （3つのボタン、またはジェスチャーの横線）の部分も含まれるため、その高さを下に空けて、
 * 仮想の画面（ボタンや余韻のバー）がナビゲーションバーと重ならないようにする
 * （墓地の絵は、空けた部分にもはみ出して描く）
 */
export function useViewport(reserveBottom = 0): Viewport {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  return computeViewport(width, height, reserveBottom + insets.bottom);
}
