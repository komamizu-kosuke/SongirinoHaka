/**
 * 画面部品（入力欄・ボタン・パネルなど）の色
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
} as const;

// 明朝体系のフォント（端末に入っているものを使う。アプリには同梱しない）
export const SERIF = 'serif';
