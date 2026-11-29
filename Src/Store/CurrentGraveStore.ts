/**
 * 今表示している墓（サイドバーの一覧で、左に金色の線を付けて目立たせるため）
 */

import { create } from 'zustand';

type CurrentGraveState = {
  graveId: string | null;
  setGraveId: (graveId: string | null) => void;
};

export const useCurrentGraveStore = create<CurrentGraveState>()(set => ({
  graveId: null,
  setGraveId: graveId => set({ graveId }),
}));
