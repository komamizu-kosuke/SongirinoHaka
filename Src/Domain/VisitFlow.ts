/**
 * お参りの流れ「待機 → 点火 → お鈴 → 合掌 → 完了」
 *
 * - 「線香を焚く」で点火。少しして、お鈴が鳴る（ここから5秒の余韻）
 * - お鈴のあと合掌を表示し、余韻の5秒が終わったら「完了」
 * - 「完了」になったときだけ onComplete を呼ぶ（ここでお参りログを記録する）
 * - 途中で cancel（画面を離れた、アプリを離れた）したら、記録せずに待機に戻る
 * 時間の計り方（タイマー）は外から渡せるので、テストでは偽のタイマーで確かめられる
 */

export type VisitPhase = 'idle' | 'ignite' | 'bell' | 'gassho' | 'done';

export const VISIT_TIMING = {
  // 点火してから、お鈴が鳴るまで
  igniteMs: 800,
  // お鈴が鳴ってから、合掌を出すまで
  bellMs: 1200,
  // お鈴の余韻（お鈴が鳴ってから完了まで）
  afterglowMs: 5000,
} as const;

export type VisitFlowCallbacks = {
  onPhase: (phase: VisitPhase) => void;
  onBell: () => void;
  onComplete: () => void;
};

export type TimerApi = {
  set: (fn: () => void, ms: number) => unknown;
  clear: (handle: unknown) => void;
};

const defaultTimers: TimerApi = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: handle => clearTimeout(handle as ReturnType<typeof setTimeout>),
};

export class VisitFlow {
  private phase: VisitPhase = 'idle';
  private handles: unknown[] = [];

  constructor(
    private readonly callbacks: VisitFlowCallbacks,
    private readonly timers: TimerApi = defaultTimers,
  ) {}

  getPhase(): VisitPhase {
    return this.phase;
  }

  // 途中（点火・お鈴・合掌）か
  isRunning(): boolean {
    return this.phase === 'ignite' || this.phase === 'bell' || this.phase === 'gassho';
  }

  private setPhase(phase: VisitPhase): void {
    this.phase = phase;
    this.callbacks.onPhase(phase);
  }

  // 「線香を焚く」。途中のときは何もしない。始めたら true
  start(): boolean {
    if (this.isRunning()) {
      return false;
    }
    this.clearTimers();
    this.setPhase('ignite');
    const t = VISIT_TIMING;
    this.handles.push(
      this.timers.set(() => {
        this.setPhase('bell');
        this.callbacks.onBell();
      }, t.igniteMs),
      this.timers.set(() => this.setPhase('gassho'), t.igniteMs + t.bellMs),
      this.timers.set(() => {
        this.handles = [];
        this.setPhase('done');
        this.callbacks.onComplete();
      }, t.igniteMs + t.afterglowMs),
    );
    return true;
  }

  // 途中でやめる（記録しない）。途中でなければ何もしない
  cancel(): void {
    if (!this.isRunning()) {
      return;
    }
    this.clearTimers();
    this.setPhase('idle');
  }

  private clearTimers(): void {
    for (const h of this.handles) {
      this.timers.clear(h);
    }
    this.handles = [];
  }
}
