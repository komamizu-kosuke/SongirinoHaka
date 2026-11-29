/**
 * 時間帯の状態（アプリ全体で1つだけ持つ）
 * - now：今の時刻。時計の更新（useTimeOfDayTicker）だけが書き換える
 * - override：開発時の手動切り替え。ボタンだけが書き換える。null なら自動
 * - offsetMs：開発時の「時刻を指定する」で使う、端末の時刻とのずれ（ミリ秒）。本番では常に0
 * 項目を分けているので、自動の時刻の更新が手動の選択を上書きすることはない。
 * どの更新も、呼ばれた順に同期的に反映されるので、最後の操作が必ず残る。
 */

import { create } from 'zustand';
import type { TimeOfDay } from '../Graveyard/TimeOfDay';

type TimeOfDayState = {
  now: Date;
  override: TimeOfDay | null;
  offsetMs: number;
  setNow: (now: Date) => void;
  setOverride: (override: TimeOfDay | null) => void;
  setOffsetMs: (offsetMs: number) => void;
};

export const useTimeOfDayStore = create<TimeOfDayState>()(set => ({
  now: new Date(),
  override: null,
  offsetMs: 0,
  setNow: now => set({ now }),
  setOverride: override => set({ override }),
  setOffsetMs: offsetMs => set({ offsetMs }),
}));
