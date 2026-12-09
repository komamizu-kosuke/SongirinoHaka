/**
 * 寺の鐘（合成音）の設計が仕様どおりかのテスト
 */

import {
  BELL_ATTACK_SEC,
  bellLengthSec,
  bellPartials,
  LOW_CUT_HZ,
  peakOf,
  renderBellSamples,
} from '../Src/Audio/BellDesign';
import {
  BELL_BASE_HZ,
  BELL_DECAY_SEC,
  BELL_INTERVAL_SEC,
  BGM_FADE_IN_SEC,
  BGM_LEVELS,
  BGM_MAX_PEAK,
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

test('基準の高さは90〜110Hz。倍音は基準の整数倍ではない', () => {
  expect(BELL_BASE_HZ).toBeGreaterThanOrEqual(90);
  expect(BELL_BASE_HZ).toBeLessThanOrEqual(110);
  for (const p of partials) {
    const ratio = p.freq / BELL_BASE_HZ;
    expect(Math.abs(ratio - Math.round(ratio))).toBeGreaterThan(0.1);
  }
});

test('スマホのスピーカーで出せない150Hz未満の音は鳴らさず、200〜1000Hzで鐘らしくする', () => {
  expect(LOW_CUT_HZ).toBe(150);
  for (const p of partials) {
    expect(p.freq).toBeGreaterThanOrEqual(LOW_CUT_HZ);
  }
  const total = partials.reduce((a, p) => a + p.gain, 0);
  const band = partials.filter(p => p.freq >= 200 && p.freq <= 1000).reduce((a, p) => a + p.gain, 0);
  expect(band / total).toBeGreaterThan(0.95);
});

test('少しずらした音を重ねて、ゆっくりしたうなり（2Hz未満）を入れる', () => {
  const beats = partials.filter(p => p.beat > 0);
  expect(beats.length).toBeGreaterThanOrEqual(2);
  for (const p of beats) {
    expect(p.beat).toBeLessThan(2);
  }
});

describe('鐘1回分の波形', () => {
  const rate = 48000;
  const samples = renderBellSamples(rate, BELL_BASE_HZ, BELL_DECAY_SEC);

  test('長さは余韻の秒数と最後のフェードの分', () => {
    expect(samples.length).toBe(Math.ceil(bellLengthSec(BELL_DECAY_SEC) * rate));
  });

  test('最大値は1。BGMの音量をかけても、上限（0.9）を超えない', () => {
    expect(peakOf(samples)).toBeCloseTo(1, 5);
    expect(peakOf(samples) * BGM_VOLUME * BGM_LEVELS.graveyard).toBeLessThanOrEqual(BGM_MAX_PEAK);
  });

  test('鳴り始めは0から、5〜10ミリ秒かけて上がる（いきなり最大にならない）', () => {
    expect(BELL_ATTACK_SEC).toBeGreaterThanOrEqual(0.005);
    expect(BELL_ATTACK_SEC).toBeLessThanOrEqual(0.01);
    expect(samples[0]).toBe(0);
    // 最初の1ミリ秒は、最大値のごく一部だけ
    expect(peakOf(samples.subarray(0, rate / 1000))).toBeLessThan(0.1);
  });

  test('余韻が早く消えすぎない（3〜4秒の余韻が、最大から -28dB 以上。音量を下げても聞こえるように）', () => {
    let sum = 0;
    for (let i = 3 * rate; i < 4 * rate; i++) {
      sum += samples[i] * samples[i];
    }
    const db = 20 * Math.log10(Math.sqrt(sum / rate));
    expect(db).toBeGreaterThan(-28);
  });

  test('最後は0まで下がって終わる（途中で切れて「プツッ」と鳴らない）', () => {
    expect(peakOf(samples.subarray(samples.length - rate / 100))).toBeLessThan(0.001);
  });
});

test('音量は最大の90%。最初の鐘は3秒以内に鳴り、2秒のフェードインがかかる', () => {
  expect(BGM_VOLUME).toBeCloseTo(0.9);
  expect(FIRST_BELL_DELAY_SEC).toBeLessThanOrEqual(3);
  expect(BGM_FADE_IN_SEC).toBe(2);
});
