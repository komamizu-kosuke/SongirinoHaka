/**
 * 画面部品（入力欄・ボタン・パネルなど）の色
 * 操作パネルは、どの時間帯でも暗い色のままにする
 */

export const COLORS = {
  background: '#0a0a0c',
  panel: 'rgba(9, 9, 11, 0.9)',
  panelBorder: '#3b3529',
  gold: '#c9b78a',
  goldBright: '#e0c98f',
  goldDim: '#7d6f50',
  buttonFill: '#141210',
  text: '#d2cbb9',
  textDim: '#8f8877',
  textFaint: '#5e5a4e',
  danger: '#cf6a5a',
  inputBackground: '#0e0e11',
  inputBorder: '#3d3a33',
  inputBorderFocused: '#8c7a52',
} as const;

// 明朝体系の仮のフォント（本番では同梱の明朝体に差し替える）
export const SERIF = 'serif';
