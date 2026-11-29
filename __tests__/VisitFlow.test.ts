/**
 * お参りの流れ「待機→点火→お鈴→合掌→完了」のテスト
 * 「完了」のときだけ記録し、途中でやめたら記録しないこと
 */

import { VISIT_TIMING, VisitFlow, type VisitPhase } from '../Src/Domain/VisitFlow';

function setup() {
  const phases: VisitPhase[] = [];
  const calls = { bell: 0, complete: 0 };
  const flow = new VisitFlow({
    onPhase: p => phases.push(p),
    onBell: () => {
      calls.bell += 1;
    },
    onComplete: () => {
      calls.complete += 1;
    },
  });
  return { flow, phases, calls };
}

const T = VISIT_TIMING;

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

test('待機→点火→お鈴→合掌→完了 の順に進み、完了で1回だけ記録する', () => {
  const { flow, phases, calls } = setup();
  expect(flow.getPhase()).toBe('idle');
  expect(flow.start()).toBe(true);
  expect(flow.getPhase()).toBe('ignite');

  jest.advanceTimersByTime(T.igniteMs);
  expect(flow.getPhase()).toBe('bell');
  expect(calls.bell).toBe(1);

  jest.advanceTimersByTime(T.bellMs);
  expect(flow.getPhase()).toBe('gassho');
  expect(calls.complete).toBe(0);

  // 余韻の5秒が終わる直前はまだ記録しない
  jest.advanceTimersByTime(T.afterglowMs - T.bellMs - 1);
  expect(calls.complete).toBe(0);

  jest.advanceTimersByTime(1);
  expect(flow.getPhase()).toBe('done');
  expect(calls.complete).toBe(1);
  expect(phases).toEqual(['ignite', 'bell', 'gassho', 'done']);
});

test('お鈴が鳴ってから完了まで、ちょうど余韻の5秒', () => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(T.igniteMs);
  expect(calls.bell).toBe(1);
  jest.advanceTimersByTime(T.afterglowMs);
  expect(calls.complete).toBe(1);
});

test.each([
  ['点火中', 100],
  ['お鈴の途中', T.igniteMs + 100],
  ['合掌の途中', T.igniteMs + T.bellMs + 100],
  ['完了の直前', T.igniteMs + T.afterglowMs - 1],
])('%s でやめたら記録しない', (_, ms) => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(ms);
  flow.cancel();
  expect(flow.getPhase()).toBe('idle');
  jest.advanceTimersByTime(60000);
  expect(calls.complete).toBe(0);
});

test('途中で「線香を焚く」をもう一度押しても、始め直さない（記録は1回）', () => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(T.igniteMs + 500);
  expect(flow.start()).toBe(false);
  jest.advanceTimersByTime(60000);
  expect(calls.complete).toBe(1);
  expect(calls.bell).toBe(1);
});

test('完了のあとは、もう一度お参りできる', () => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(T.igniteMs + T.afterglowMs);
  expect(flow.start()).toBe(true);
  jest.advanceTimersByTime(T.igniteMs + T.afterglowMs);
  expect(calls.complete).toBe(2);
});

test('やめたあとに始め直すと、前の分は記録されない', () => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(T.igniteMs + T.bellMs + 500);
  flow.cancel();
  flow.start();
  jest.advanceTimersByTime(T.igniteMs + T.afterglowMs);
  expect(calls.complete).toBe(1);
});

test('待機中や完了後にやめても、何も起きない', () => {
  const { flow, phases } = setup();
  flow.cancel();
  expect(phases).toEqual([]);
  flow.start();
  jest.advanceTimersByTime(T.igniteMs + T.afterglowMs);
  flow.cancel();
  expect(flow.getPhase()).toBe('done');
});
