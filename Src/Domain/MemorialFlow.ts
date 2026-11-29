/**
 * 墓じまいの前の供養の流れ「待機 → 供養（10秒）→ 完了」
 *
 * - 「墓じまいする」で供養を始める（お鈴を鳴らし、10秒の供養を表示する）
 * - 10秒が終わって「完了」になったときだけ onComplete を呼ぶ（ここで墓を削除する）
 * - 途中で cancel（画面を離れた、アプリを離れた）したら、削除せずに待機に戻る
 * 時間の計り方（タイマー）は外から渡せるので、テストでは偽のタイマーで確かめられる
 */

import type { TimerApi } from './VisitFlow';

export type MemorialPhase = 'idle' | 'memorial' | 'done';

export const MEMORIAL_DURATION_MS = 10000;

export type MemorialFlowCallbacks = {
  onPhase: (phase: MemorialPhase) => void;
  // 供養を始めたとき（お鈴を鳴らす）
  onStart: () => void;
  onComplete: () => void;
};

const defaultTimers: TimerApi = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: handle => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export class MemorialFlow {
  private phase: MemorialPhase = 'idle';
  private handle: unknown = null;

  constructor(
    private readonly callbacks: MemorialFlowCallbacks,
    private readonly timers: TimerApi = defaultTimers,
    private readonly durationMs: number = MEMORIAL_DURATION_MS,
  ) {}

  getPhase(): MemorialPhase {
    return this.phase;
  }

  isRunning(): boolean {
    return this.phase === 'memorial';
  }

  private setPhase(phase: MemorialPhase): void {
    this.phase = phase;
    this.callbacks.onPhase(phase);
  }

  // 供養を始める。供養中・完了後は何もしない（墓は1回しかしまえない）。始めたら true
  start(): boolean {
    if (this.phase !== 'idle') {
      return false;
    }
    this.setPhase('memorial');
    this.callbacks.onStart();
    this.handle = this.timers.set(() => {
      this.handle = null;
      this.setPhase('done');
      this.callbacks.onComplete();
    }, this.durationMs);
    return true;
  }

  // 途中でやめる（削除しない）。供養中でなければ何もしない
  cancel(): void {
    if (!this.isRunning()) {
      return;
    }
    if (this.handle !== null) {
      this.timers.clear(this.handle);
      this.handle = null;
    }
    this.setPhase('idle');
  }
}
