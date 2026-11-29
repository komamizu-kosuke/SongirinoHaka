/**
 * 墓地の画面の素材（アプリの中で、素材の読み込みはここだけで行う）
 *
 * 今は仮の素材として、Skiaの図形で描くための色の組み合わせだけを持つ。
 * 本番の画像に差し替えるときは、下の ASSET_FILES の一覧にある場所に画像を置き、
 * useGraveyardAssets の中で読み込むように変える。各層の部品は、ここから受け取った素材だけを使う。
 */

import type { TimeOfDay } from './TimeOfDay';

/**
 * 本番の素材のファイル名と置き場所の一覧（予定）
 * 画像は 名前.png / 名前@2x.png / 名前@3x.png を同じフォルダに置ける形にする
 */
export const ASSET_FILES = {
  // 1 空（時間帯ごとに1枚）
  skyDay: 'Src/Assets/Images/Sky/SkyDay.png',
  skyDusk: 'Src/Assets/Images/Sky/SkyDusk.png',
  skyNight: 'Src/Assets/Images/Sky/SkyNight.png',
  sun: 'Src/Assets/Images/Sky/Sun.png',
  moon: 'Src/Assets/Images/Sky/Moon.png',
  starSprite: 'Src/Assets/Images/Sky/StarSprite.png',
  // 2 遠景（時間帯ごとに1枚）と霧
  farDay: 'Src/Assets/Images/Far/FarDay.png',
  farDusk: 'Src/Assets/Images/Far/FarDusk.png',
  farNight: 'Src/Assets/Images/Far/FarNight.png',
  fog: 'Src/Assets/Images/Far/Fog.png',
  // 3 墓本体（墓格ごとに1枚。時間帯の色合いは色フィルターで変える）
  graveNormal: 'Src/Assets/Images/Grave/GraveNormal.png',
  graveIchi: 'Src/Assets/Images/Grave/GraveIchi.png',
  graveNi: 'Src/Assets/Images/Grave/GraveNi.png',
  graveSan: 'Src/Assets/Images/Grave/GraveSan.png',
  // 5 お供え
  flowerSprite: 'Src/Assets/Images/Offering/FlowerSprite.png',
  water: 'Src/Assets/Images/Offering/Water.png',
  incense: 'Src/Assets/Images/Offering/Incense.png',
  // 6 演出
  smokeSprite: 'Src/Assets/Images/Effect/SmokeSprite.png',
} as const;

export type PlaqueColors = { label: string; value: string; accent: string };

// 暗い石の上の刻字の色（時間帯で大きく変えない）
const PLAQUE_ON_DARK: PlaqueColors = { label: '#b39a62', value: '#d6cfbd', accent: '#d06a5c' };

// 時間帯ごとの色の組み合わせ（仮の素材）
export type GraveyardPalette = {
  // 1 空
  skyColors: string[];
  skyPositions: number[];
  celestial: 'sun' | 'sunset' | 'moon';
  celestialColor: string;
  celestialGlow: string;
  starColor: string;
  // 2 遠景
  // 地面の色（地平線→画面の下）。地平線に境目が出ないよう、最初の色は空の最後の色（skyColors の末尾）と同じにする
  groundColors: [string, string];
  farGraveColor: string;
  treeColor: string;
  fogColor: string;
  fogOpacity: number;
  // 3 墓本体・5 お供え にかける色フィルター（4×5の色行列）
  tintMatrix: number[];
  // 4 刻字
  // 普通の墓（明るいグレーの石）の墓名の色
  inscriptionColor: string;
  // 黒い石（壱・弐・参）に刻む金色の墓名の色
  goldColor: string;
  // 台に刻む情報の色。明るい石の上（昼の普通の墓）と、暗い石の上
  plaqueOnLight: PlaqueColors;
  plaqueOnDark: PlaqueColors;
  visitCountColor: string;
  // 石灯籠の灯り
  lanternColor: string;
  // 6 演出
  smokeColor: string;
  smokeOpacity: number;
  emberColor: string;
};

// 色をそのまま使う行列
const IDENTITY = [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1, 0];

export const PALETTES: Record<TimeOfDay, GraveyardPalette> = {
  // 昼：くすんだ青空と白い太陽。墓石は明るいグレー
  day: {
    skyColors: ['#5f7686', '#8fa2ac', '#bcc4c4'],
    skyPositions: [0, 0.6, 1],
    celestial: 'sun',
    celestialColor: '#f4f2ea',
    celestialGlow: '#ffffff',
    starColor: '#ffffff',
    groundColors: ['#bcc4c4', '#2c2d29'],
    farGraveColor: '#7d807b',
    treeColor: '#3c3a36',
    fogColor: '#e6e8e6',
    fogOpacity: 0.22,
    tintMatrix: IDENTITY,
    inscriptionColor: '#2a2a28',
    goldColor: '#c9a24f',
    plaqueOnLight: { label: '#5b4a28', value: '#26261f', accent: '#8f2b1f' },
    plaqueOnDark: PLAQUE_ON_DARK,
    lanternColor: '#ffd08a',
    visitCountColor: '#24262a',
    smokeColor: '#eeeeee',
    smokeOpacity: 0.5,
    emberColor: '#ff7a2e',
  },
  // 夕焼け：紫からオレンジ。太陽が沈みかけ、遠くの墓や木はシルエット。手前の墓とお供えは暗めでも形が分かる
  dusk: {
    skyColors: ['#24183a', '#5a3160', '#b2554c', '#e8914b'],
    skyPositions: [0, 0.45, 0.82, 1],
    celestial: 'sunset',
    celestialColor: '#f7a95a',
    celestialGlow: '#ffb86b',
    starColor: '#ffffff',
    groundColors: ['#e8914b', '#0b080d'],
    farGraveColor: '#1c1320',
    treeColor: '#120c15',
    fogColor: '#e7b9a0',
    fogOpacity: 0.2,
    // 暗くして、夕日の赤みと少しの紫を足す（墓石の面や線香の軸が見える明るさ）
    tintMatrix: [
      0.5, 0, 0, 0, 0.03, 0, 0.38, 0, 0, 0.015, 0, 0, 0.42, 0, 0.04, 0, 0, 0,
      1, 0,
    ],
    inscriptionColor: '#24191f',
    goldColor: '#a88a4e',
    plaqueOnLight: PLAQUE_ON_DARK,
    plaqueOnDark: PLAQUE_ON_DARK,
    lanternColor: '#ffbf6a',
    visitCountColor: '#e8d8c0',
    smokeColor: '#e4cfc8',
    smokeOpacity: 0.45,
    emberColor: '#ff8a3a',
  },
  // 夜：暗い夜空、三日月、星、霧
  night: {
    skyColors: ['#020308', '#080c1a', '#151b30'],
    skyPositions: [0, 0.55, 1],
    celestial: 'moon',
    celestialColor: '#e8e4c8',
    celestialGlow: '#cfd8ff',
    starColor: '#dfe6ff',
    groundColors: ['#151b30', '#06070b'],
    farGraveColor: '#232838',
    treeColor: '#0c0e16',
    fogColor: '#b9c3d8',
    fogOpacity: 0.38,
    // 暗くして青みを足す
    tintMatrix: [
      0.42, 0, 0, 0, 0, 0, 0.46, 0, 0, 0.01, 0, 0, 0.58, 0, 0.035, 0, 0, 0, 1,
      0,
    ],
    inscriptionColor: '#c2b27f',
    goldColor: '#d4b06a',
    plaqueOnLight: PLAQUE_ON_DARK,
    plaqueOnDark: PLAQUE_ON_DARK,
    lanternColor: '#ffb45c',
    visitCountColor: '#c9c3b0',
    smokeColor: '#cdd5e2',
    smokeOpacity: 0.55,
    emberColor: '#ff6a24',
  },
};

/**
 * 今の時間帯の素材を返す
 * 本番では、ここで時間帯と墓格に合う画像だけを先に読み込む
 */
export function useGraveyardAssets(timeOfDay: TimeOfDay): GraveyardPalette {
  return PALETTES[timeOfDay];
}
