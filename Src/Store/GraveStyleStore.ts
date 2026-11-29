/**
 * 墓石への墓名の刻み方（見比べのための2案。どちらかに決めたら、選ばなかった方は削除する）
 * - single（案1）：1列の縦書き（例：レーザーテック株之墓 を1列）。文字数に合わせて字の大きさを変える
 * - double（案2）：2列の縦書き（右の列に銘柄名を大きく、左の列に「株之墓」などを小さく）
 * 切り替えは開発時だけ（開発用のパネルから）。本番では案1のまま
 */

import { create } from 'zustand';

export type NameStyle = 'single' | 'double';

type GraveStyleState = {
  nameStyle: NameStyle;
  setNameStyle: (style: NameStyle) => void;
};

export const useGraveStyleStore = create<GraveStyleState>()(set => ({
  nameStyle: 'single',
  setNameStyle: nameStyle => set({ nameStyle }),
}));
