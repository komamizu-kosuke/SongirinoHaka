/**
 * 連打への対策（同じ音は0.1秒の間に1回だけ）のテスト
 */

import { createThrottle } from '../Src/Audio/Throttle';

test('0.1秒以内の2回目は鳴らさず、0.1秒たてば鳴らす', () => {
  let t = 1000;
  const allow = createThrottle(100, () => t);
  expect(allow('normal')).toBe(true);
  t += 50;
  expect(allow('normal')).toBe(false);
  t += 49;
  expect(allow('normal')).toBe(false);
  t += 1;
  expect(allow('normal')).toBe(true);
});

test('種類が違う音は、別々に数える', () => {
  const t = 0;
  const allow = createThrottle(100, () => t);
  expect(allow('normal')).toBe(true);
  expect(allow('heavy')).toBe(true);
  expect(allow('normal')).toBe(false);
});
