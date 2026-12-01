/**
 * 寺の鐘（合成音）の設計が仕様どおりかのテスト
 */

import { bellPartials } from '../Src/Audio/BellDesign';
import {
  BELL_BASE_HZ,
  BELL_DECAY_SEC,
  BELL_INTERVAL_SEC,
  BGM_FADE_IN_SEC,
  BGM_VOLUME,
  FIRST_BELL_DELAY_SEC,
} from '../Src/Config/Sound';

const partials = bellPartials(BELL_BASE_HZ, BELL_DECAY_SEC);

test('鐘は10秒に1回。余韻は6〜8秒で、次の鐘までに2〜4秒の静かな間がある', () => {
  expect(BELL_INTERVAL_SEC).toBe(10);
  const longest = Math.max(...partials.map(p => p.decay));
  expect(longest).toBeGreaterThanOrEqual(6);
  expect(longest).toBeLessThanOrEqual(8);
  const silence = BELL_INTERVAL_SEC - longest;
  expect(silence).toBeGreaterThanOrEqual(2);
  expect(silence).toBeLessThanOrEqual(4);
});

test('基音は90〜110Hz', () => {
  expect(partials[0].freq).toBeGreaterThanOrEqual(90);
  expect(partials[0].freq).toBeLessThanOrEqual(110);
});

test('倍音は基音の整数倍ではない', () => {
  for (const p of partials.slice(1)) {
    const ratio = p.freq / partials[0].freq;
    expect(Math.abs(ratio - Math.round(ratio))).toBeGreaterThan(0.1);
  }
});

test('少しずらした音を重ねて、ゆっくりしたうなり（2Hz未満）を入れる', () => {
  const beats = partials.filter(p => p.beat > 0);
  expect(beats.length).toBeGreaterThanOrEqual(2);
  for (const p of beats) {
    expect(p.beat).toBeLessThan(2);
  }
});

test('スマホのスピーカーでも聞こえるよう、200Hz以上の倍音に強さの半分以上を置く', () => {
  const total = partials.reduce((a, p) => a + p.gain, 0);
  const upper = partials.filter(p => p.freq >= 200).reduce((a, p) => a + p.gain, 0);
  expect(upper / total).toBeGreaterThan(0.5);
});

test('音量は最大の30%。最初の鐘は3秒以内に鳴り、2秒のフェードインがかかる', () => {
  expect(BGM_VOLUME).toBeCloseTo(0.3);
  expect(FIRST_BELL_DELAY_SEC).toBeLessThanOrEqual(3);
  expect(BGM_FADE_IN_SEC).toBe(2);
});
