/**
 * 墓じまいの前の供養（10秒）のテスト
 * 完了したときだけ削除し、途中でやめたら削除しないこと
 */

import { MEMORIAL_DURATION_MS, MemorialFlow, type MemorialPhase } from '../Src/Domain/MemorialFlow';

function setup() {
  const phases: MemorialPhase[] = [];
  const calls = { start: 0, complete: 0 };
  const flow = new MemorialFlow({
    onPhase: p => phases.push(p),
    onStart: () => {
      calls.start += 1;
    },
    onComplete: () => {
      calls.complete += 1;
    },
  });
  return { flow, phases, calls };
}

beforeEach(() => {
  jest.useFakeTimers();
});
afterEach(() => {
  jest.useRealTimers();
});

test('供養は10秒', () => {
  expect(MEMORIAL_DURATION_MS).toBe(10000);
});

test('待機 → 供養 → 完了 と進み、10秒たったときに1回だけ削除する', () => {
  const { flow, phases, calls } = setup();
  expect(flow.start()).toBe(true);
  expect(flow.getPhase()).toBe('memorial');
  expect(calls.start).toBe(1);

  jest.advanceTimersByTime(MEMORIAL_DURATION_MS - 1);
  expect(calls.complete).toBe(0);

  jest.advanceTimersByTime(1);
  expect(flow.getPhase()).toBe('done');
  expect(calls.complete).toBe(1);
  expect(phases).toEqual(['memorial', 'done']);
});

test.each([0, 1, 5000, MEMORIAL_DURATION_MS - 1])('%iミリ秒でやめたら削除しない', ms => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(ms);
  flow.cancel();
  expect(flow.getPhase()).toBe('idle');
  jest.advanceTimersByTime(60000);
  expect(calls.complete).toBe(0);
});

test('供養中にもう一度押しても、始め直さない', () => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(3000);
  expect(flow.start()).toBe(false);
  jest.advanceTimersByTime(60000);
  expect(calls.start).toBe(1);
  expect(calls.complete).toBe(1);
});

test('完了したあとは、もう始められない（墓は1回しかしまえない）', () => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(MEMORIAL_DURATION_MS);
  expect(flow.start()).toBe(false);
  expect(calls.complete).toBe(1);
});

test('やめたあとに始め直すと、そこから10秒で削除する', () => {
  const { flow, calls } = setup();
  flow.start();
  jest.advanceTimersByTime(7000);
  flow.cancel();
  flow.start();
  jest.advanceTimersByTime(MEMORIAL_DURATION_MS - 1);
  expect(calls.complete).toBe(0);
  jest.advanceTimersByTime(1);
  expect(calls.complete).toBe(1);
});
