/**
 * 画面部品（入力欄・ボタン・パネルなど）の色。画面や部品には色を直接書かず、ここに名前を付けて使う
 * 墓地の絵の色は Src/Graveyard/GraveyardAssets.ts など、Src/Graveyard の中にある
 * 操作パネルは、どの時間帯でも暗い色のままにする
 */

export const COLORS = {
  background: '#0a0a0c',
  // 起動画面（Android）の背景と同じ色。起動直後の画面をこの色にして、色が急に切り替わって見えないようにする
  // android/app/src/main/res/values/colors.xml の splash_background と同じ値にすること
  splash: '#15151C',
  panel: 'rgba(9, 9, 11, 0.9)',
  panelBorder: '#3b3529',
  gold: '#c9b78a',
  goldBright: '#e0c98f',
  goldDim: '#7d6f50',
  // 利用規約・プライバシーポリシー・このアプリについて の、見出し・太字・リンクの色（濃い山吹色）
  // 暗い背景の上で、白っぽい本文（text）とはっきり見分けられる色にする。3つの画面で同じ色を使う
  documentAccent: '#D9A21B',
  buttonFill: '#141210',
  text: '#d2cbb9',
  textDim: '#8f8877',
  textFaint: '#5e5a4e',
  danger: '#cf6a5a',
  inputBackground: '#0e0e11',
  inputBorder: '#3d3a33',
  inputBorderFocused: '#8c7a52',

  // 画面の上の ≡ ボタン
  menuBorder: '#4a4538',
  menuFill: 'rgba(8,8,10,0.55)',

  // 文字の影（墓地の絵の上でも読めるように）
  titleShadow: 'rgba(0,0,0,0.7)',
  textShadowStrong: 'rgba(0,0,0,0.8)',
  textShadowSoft: 'rgba(0,0,0,0.6)',

  // 重ねて出す画面（確認・サイドバー・墓じまい・墓誌）の、後ろを暗くする色と地の色
  overlay: 'rgba(0,0,0,0.6)',
  recordOverlay: 'rgba(0,0,0,0.55)',
  sheetBackground: '#0c0c0e',
  sheetBorder: '#3a3428',
  sheetHandle: '#4a4538',
  recordBackground: '#0d0d10',

  // 区切り線と、一覧の枠
  divider: '#2e2b25',
  aboutDivider: '#25242a',
  listBorder: '#2a2823',

  // 選んでいる・押している間の地の色
  selectedFill: '#1c1913',
  listSelectedFill: '#1b1813',
  listPressedFill: '#211d16',

  // 枠つきのボタン（FramedButton）
  buttonBorder: '#8c7a52',
  buttonPressedFill: '#221e16',
  buttonDisabledBorder: '#2e2b25',
  buttonDisabledFill: 'rgba(14,14,16,0.9)',
  buttonDangerBorder: '#7a4234',
  buttonMutedBorder: '#3a3730',

  // 墓じまいの文字
  dangerSoft: '#d88a72',
  closeGraveAsk: '#e0b8a8',

  // 墓地の絵の上に置く、墓誌のボタンと案内の枠
  sceneBorder: '#5a5140',
  recordButtonFill: 'rgba(9, 9, 11, 0.85)',
  homeBorder: '#4a4436',
  memorialBorder: '#5a4a3a',

  // お参り・供養の文字とバー
  ritualText: '#e6d3a3',
  gasshoGlow: 'rgba(255, 214, 140, 0.55)',
  chimeText: '#d8d0bc',
  ritualTrack: '#2a2824',
  ritualFill: '#c9a35a',

  // 入力画面
  formDim: 'rgba(6, 6, 8, 0.84)',
  warning: '#d0a85a',
  suggestionBackground: '#101013',

  // オン／オフの切り替え
  toggleTrack: '#2c2c2c',
  toggleBorder: '#3a3a3a',
  toggleTrackOn: '#6e5d3c',
  toggleBorderOn: '#8c7a52',
  toggleKnob: '#8a8a8a',

  // 「このアプリについて」の背景（墓地の夜に合わせた、青みのある暗い色）
  aboutBackground: '#07080d',
} as const;

// 明朝体系のフォント（端末に入っているものを使う。アプリには同梱しない）
export const SERIF = 'serif';
