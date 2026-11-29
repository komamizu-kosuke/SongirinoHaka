/**
 * 墓地の画面の配置（仮想の座標 390×844 での位置）
 * 墓格ごとに、墓石・刻字・お供えの位置と大きさを決める
 * 位置の目安は、画面イメージ（2_スマホ版の03・04、3_墓のグレード）から取った
 */

import type { GraveGrade } from '../Domain/GraveGrade';

// 地平線の高さ（遠くの墓や木はここに立つ）
export const HORIZON_Y = 540;

// 仮想の画面の外（横長・縦長の端末で余る部分）も塗るための、はみ出し幅
export const BLEED = 400;

export type Box = { x: number; y: number; width: number; height: number };
export type Point = { x: number; y: number };

export type GraveLayout = {
  // 墓名の向きと、墓名を刻む範囲
  nameMode: 'vertical' | 'horizontal';
  nameBox: Box;
  // 墓名の文字の大きさ（入りきらないときは小さくする）
  nameFontSize: number;
  // 横書きの墓名の下に入れる「証券コード 銘柄名」（和洋型のみ）
  subLineBox?: Box;
  // 台に刻む情報（銘柄・死因・保有期間・損額・遺言）の範囲
  plaqueText: Box & { labelWidth: number; fontSize: number; minFontSize: number };
  // 刻む情報の見出し（和洋型の「墓誌」）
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
    plaqueText: { x: 86, y: 497, width: 218, height: 80, labelWidth: 46, fontSize: 9.5, minFontSize: 6 },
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
    plaqueText: { x: 86, y: 497, width: 218, height: 80, labelWidth: 46, fontSize: 9.5, minFontSize: 6 },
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
    subLineBox: { x: 130, y: 428, width: 220, height: 14 },
    plaqueText: { x: 20, y: 446, width: 96, height: 124, labelWidth: 30, fontSize: 8.5, minFontSize: 5.5 },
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
    plaqueText: { x: 98, y: 497, width: 196, height: 68, labelWidth: 42, fontSize: 9, minFontSize: 5.5 },
    vases: [
      { x: 50, y: 541, width: 18, height: 30 },
      { x: 322, y: 541, width: 18, height: 30 },
    ],
    waterBowl: { x: 146, y: 596, width: 44, height: 10 },
    censer: { x: 200, y: 586, width: 46, height: 21 },
    incenseTip: { x: 223, y: 572 },
    visitCount: { right: 380, top: 178 },
  },
};

// 墓の無い画面（初期画面）の「空き区画」の位置
export const EMPTY_PLOT: Box = { x: 30, y: 662, width: 330, height: 30 };
