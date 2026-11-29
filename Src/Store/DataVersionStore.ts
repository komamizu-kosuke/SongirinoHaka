/**
 * 墓のデータが変わったことを、各画面に知らせるための番号
 * 墓を建てた・お参りした・墓じまいした・開発用の機能でデータを変えたときに bump() する。
 * 画面は、この番号が変わったら読み直す
 */

import { create } from 'zustand';

type DataVersionState = {
  version: number;
  bump: () => void;
};

export const useDataVersionStore = create<DataVersionState>()(set => ({
  version: 0,
  bump: () => set(s => ({ version: s.version + 1 })),
}));
