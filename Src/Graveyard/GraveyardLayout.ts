/**
 * 墓地の画面の配置（仮想の座標 390×844 での位置）
 * 墓格ごとに、墓石・刻字・お供えの位置と大きさを決める
 * 位置の目安は、画面イメージ（2_スマホ版の03・04、3_墓のグレード）から取った
 * 墓石・台・花立て・水鉢・香炉の大きさと位置は、デザインの版 grave-design-v1 のまま
 */

import type { GraveGrade } from '../Domain/GraveGrade';

// 地平線の高さ（遠くの墓や木はここに立つ）
export const HORIZON_Y = 540;

// 仮想の画面の外（横長・縦長の端末で余る部分）も塗るための、はみ出し幅
export const BLEED = 400;

/**
 * 刻む文字の最小の大きさ（仮想の座標）
 * 画面幅がいちばん狭い 360dp の端末では 360÷390 ≒ 0.92倍になり、12 は約 11dp で表示される
 * （Android の文字の決まりで、いちばん小さい説明用の文字が 11〜12 程度のため、これより小さくしない）
 */
export const MIN_ENGRAVE_FONT_SIZE = 12;

export type Box = { x: number; y: number; width: number; height: number };
export type Point = { x: number; y: number };

export type GraveLayout = {
  // 墓名の向きと、墓名を刻む範囲（縦書きの墓石の中央 / 和洋型は横書き）
  nameMode: 'vertical' | 'horizontal';
  nameBox: Box;
  // 墓名の文字の大きさの上限（短い名前はこの大きさ。長い名前は入るように小さくする）
  nameFontSize: number;
  // 和洋型（横書き）で、2行に分ける刻み方（案2）のときの「株之墓」などの行
  suffixLineBox?: Box;
  // 台に刻む2行（銘柄名・損切り額）の範囲と、文字の大きさの上限
  // splitLoss：幅の狭い墓誌では「損切り額」とその額を2行に分ける（途中で折り返さないように）
  plaqueText: Box & { nameFontSize: number; lossFontSize: number; splitLoss?: boolean };
  // 台の見出し（和洋型の「墓誌」）
  plaqueTitle?: Point;
  // 花立て（花はこの上に立つ）
  vases: Box[];
  waterBowl: Box;
  censer: Box;
  // 線香の先（煙の出る位置）
  incenseTip: Point;
  // 右上のお参り回数（右端のx、上端のy）
  visitCount: { right: number; top: number };
};

export const GRAVE_LAYOUTS: Record<GraveGrade, GraveLayout> = {
  // 普通の墓：和型の墓石、花立て、水鉢、香炉
  normal: {
    nameMode: 'vertical',
    nameBox: { x: 142, y: 296, width: 105, height: 172 },
    nameFontSize: 27,
    plaqueText: { x: 90, y: 500, width: 210, height: 74, nameFontSize: 17, lossFontSize: 16 },
    vases: [
      { x: 32, y: 571, width: 22, height: 44 },
      { x: 336, y: 571, width: 22, height: 44 },
    ],
    waterBowl: { x: 102, y: 638, width: 76, height: 22 },
    censer: { x: 214, y: 638, width: 60, height: 28 },
    incenseTip: { x: 244, y: 620 },
    visitCount: { right: 372, top: 236 },
  },
  // 壱：艶のある黒御影の和型墓。卒塔婆と石の柵付き
  ichi: {
    nameMode: 'vertical',
    nameBox: { x: 140, y: 256, width: 110, height: 212 },
    nameFontSize: 29,
    plaqueText: { x: 90, y: 500, width: 210, height: 74, nameFontSize: 17, lossFontSize: 16 },
    vases: [
      { x: 32, y: 571, width: 22, height: 44 },
      { x: 336, y: 571, width: 22, height: 44 },
    ],
    waterBowl: { x: 102, y: 638, width: 76, height: 22 },
    censer: { x: 214, y: 638, width: 60, height: 28 },
    incenseTip: { x: 244, y: 620 },
    visitCount: { right: 372, top: 222 },
  },
  // 弐：和洋型墓石。外柵、墓誌、植え込み付き
  ni: {
    nameMode: 'horizontal',
    nameBox: { x: 130, y: 362, width: 220, height: 58 },
    nameFontSize: 34,
    suffixLineBox: { x: 130, y: 418, width: 220, height: 34 },
    plaqueText: { x: 20, y: 448, width: 100, height: 120, nameFontSize: 14, lossFontSize: 13, splitLoss: true },
    plaqueTitle: { x: 68, y: 428 },
    vases: [
      { x: 122, y: 536, width: 20, height: 44 },
      { x: 348, y: 536, width: 20, height: 44 },
    ],
    waterBowl: { x: 250, y: 507, width: 54, height: 12 },
    censer: { x: 164, y: 558, width: 62, height: 26 },
    incenseTip: { x: 195, y: 542 },
    visitCount: { right: 372, top: 310 },
  },
  // 参：巨大な石碑。石灯籠、基壇と階段、長い柵付き
  san: {
    nameMode: 'vertical',
    nameBox: { x: 135, y: 228, width: 120, height: 234 },
    nameFontSize: 31,
    plaqueText: { x: 100, y: 498, width: 190, height: 66, nameFontSize: 16, lossFontSize: 15 },
    vases: [
      { x: 50, y: 541, width: 18, height: 30 },
      { x: 322, y: 541, width: 18, height: 30 },
    ],
    waterBowl: { x: 146, y: 596, width: 44, height: 10 },
    censer: { x: 200, y: 586, width: 46, height: 21 },
    incenseTip: { x: 223, y: 572 },
    visitCount: { right: 380, top: 212 },
  },
};

// 墓の無い画面（初期画面）の「空き区画」の位置
export const EMPTY_PLOT: Box = { x: 30, y: 662, width: 330, height: 30 };
