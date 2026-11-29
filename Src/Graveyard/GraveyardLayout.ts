/**
 * 墓地の画面の配置（仮想の座標 390×844 での位置）
 * 墓格ごとに、墓石・刻字・お供えの位置と大きさを決める
 *
 * 台に刻む情報（墓誌：銘柄・死因・保有期間・損額・遺言）の文字の大きさ
 * - 最小は仮想の座標で 12。画面幅がいちばん狭い 360dp の端末では 360÷390 ≒ 0.92倍になり、約 11dp で表示される
 *   （Android の文字の決まりで、いちばん小さい説明用の文字が 11〜12 程度のため、これより小さくしない）
 * - 最大の文字数（銘柄40・死因25・遺言60）でも、最小の大きさで折り返して入るよう、台をどの墓格でも横幅いっぱいに取る
 */

import type { GraveGrade } from '../Domain/GraveGrade';

// 地平線の高さ（遠くの墓や木はここに立つ）
export const HORIZON_Y = 540;

// 仮想の画面の外（横長・縦長の端末で余る部分）も塗るための、はみ出し幅
export const BLEED = 400;

// 台に刻む文字の大きさ（仮想の座標）。最小は 12（360dp の端末で約 11dp）
export const PLAQUE_FONT_SIZE = 13.5;
export const PLAQUE_MIN_FONT_SIZE = 12;

export type Box = { x: number; y: number; width: number; height: number };
export type Point = { x: number; y: number };

export type GraveLayout = {
  // 墓名の向きと、墓名を刻む範囲
  nameMode: 'vertical' | 'horizontal';
  nameBox: Box;
  // 墓名の文字の大きさ（入りきらないときは小さくする）
  nameFontSize: number;
  // 台（墓誌）の石と、刻む文字の範囲
  plaque: Box;
  plaqueText: Box & { labelWidth: number; fontSize: number; minFontSize: number };
  // 花立て（花はこの上に立つ）
  vases: Box[];
  waterBowl: Box;
  censer: Box;
  // 線香の先（煙の出る位置）
  incenseTip: Point;
  // 右上のお参り回数（右端のx、上端のy）
  visitCount: { right: number; top: number };
};

// どの墓格でも共通の、台（墓誌）とその下の段・水鉢・香炉
export const PLAQUE: Box = { x: 18, y: 448, width: 354, height: 176 };
const PLAQUE_TEXT = {
  x: 30,
  y: 455,
  width: 332,
  height: 164,
  labelWidth: 52,
  fontSize: PLAQUE_FONT_SIZE,
  minFontSize: PLAQUE_MIN_FONT_SIZE,
};
export const LOWER_BASE: Box = { x: 8, y: 624, width: 374, height: 28 };
const WATER_BOWL: Box = { x: 118, y: 654, width: 64, height: 18 };
const CENSER: Box = { x: 206, y: 652, width: 58, height: 26 };
const INCENSE_TIP: Point = { x: 235, y: 636 };

export const GRAVE_LAYOUTS: Record<GraveGrade, GraveLayout> = {
  // 普通の墓：和型の墓石、花立て、水鉢、香炉
  normal: {
    nameMode: 'vertical',
    nameBox: { x: 135, y: 222, width: 120, height: 204 },
    nameFontSize: 28,
    plaque: PLAQUE,
    plaqueText: PLAQUE_TEXT,
    vases: [
      { x: 88, y: 390, width: 20, height: 42 },
      { x: 282, y: 390, width: 20, height: 42 },
    ],
    waterBowl: WATER_BOWL,
    censer: CENSER,
    incenseTip: INCENSE_TIP,
    visitCount: { right: 376, top: 214 },
  },
  // 壱：艶のある黒御影の和型墓。卒塔婆と石の柵付き
  ichi: {
    nameMode: 'vertical',
    nameBox: { x: 132, y: 212, width: 126, height: 214 },
    nameFontSize: 30,
    plaque: PLAQUE,
    plaqueText: PLAQUE_TEXT,
    vases: [
      { x: 88, y: 390, width: 20, height: 42 },
      { x: 270, y: 390, width: 20, height: 42 },
    ],
    waterBowl: WATER_BOWL,
    censer: CENSER,
    incenseTip: INCENSE_TIP,
    visitCount: { right: 376, top: 206 },
  },
  // 弐：和洋型墓石。外柵、植え込み付き
  ni: {
    nameMode: 'horizontal',
    nameBox: { x: 92, y: 316, width: 206, height: 76 },
    nameFontSize: 34,
    plaque: PLAQUE,
    plaqueText: PLAQUE_TEXT,
    vases: [
      { x: 56, y: 382, width: 20, height: 42 },
      { x: 314, y: 382, width: 20, height: 42 },
    ],
    waterBowl: WATER_BOWL,
    censer: CENSER,
    incenseTip: INCENSE_TIP,
    visitCount: { right: 376, top: 262 },
  },
  // 参：巨大な石碑。石灯籠、基壇、長い柵付き
  san: {
    nameMode: 'vertical',
    nameBox: { x: 135, y: 230, width: 120, height: 196 },
    nameFontSize: 31,
    plaque: PLAQUE,
    plaqueText: PLAQUE_TEXT,
    vases: [
      { x: 92, y: 396, width: 18, height: 36 },
      { x: 280, y: 396, width: 18, height: 36 },
    ],
    waterBowl: WATER_BOWL,
    censer: CENSER,
    incenseTip: INCENSE_TIP,
    visitCount: { right: 380, top: 212 },
  },
};

// 墓の無い画面（初期画面）の「空き区画」の位置
export const EMPTY_PLOT: Box = { x: 30, y: 662, width: 330, height: 30 };
