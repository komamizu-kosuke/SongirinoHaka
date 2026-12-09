/**
 * スマホの音量が小さいときに、寺の鐘に高い響きの層を混ぜる仕組みのテスト
 */

import {
  bellHighPartials,
  peakOf,
  renderBellHighSamples,
  renderBellSamples,
} from '../Src/Audio/BellDesign';
import { bellLayerGains, readSystemVolume } from '../Src/Audio/BellMix';
import {
  BELL_BASE_HZ,
  BELL_DECAY_SEC,
  BGM_MAX_PEAK,
  BGM_VOLUME,
  HIGH_LAYER_FULL_VOLUME,
  HIGH_LAYER_MAX_GAIN,
  HIGH_LAYER_START_VOLUME,
} from '../Src/Config/Sound';

describe('混ぜる量', () => {
  test('スマホの音量が50%以上なら、今の鐘だけ', () => {
    expect(HIGH_LAYER_START_VOLUME).toBe(0.5);
    for (const v of [0.5, 0.7, 1]) {
      expect(bellLayerGains(v)).toEqual({ low: 1, high: 0 });
    }
  });

  test('10%以下なら、高い響きをいっぱいに混ぜる', () => {
    expect(HIGH_LAYER_FULL_VOLUME).toBe(0.1);
    for (const v of [0.1, 0.05, 0]) {
      expect(bellLayerGains(v).high).toBeCloseTo(HIGH_LAYER_MAX_GAIN);
    }
  });

  test('間は、音量が下がるほど少しずつ増える（急に切り替わらない）', () => {
    let prev = -1;
    for (let v = 0.5; v >= 0.1; v -= 0.01) {
      const { high } = bellLayerGains(v);
      expect(high).toBeGreaterThanOrEqual(prev);
      expect(high - Math.max(prev, 0)).toBeLessThan(0.03);
      prev = high;
    }
    expect(bellLayerGains(0.3).high).toBeCloseTo(HIGH_LAYER_MAX_GAIN / 2);
  });

  test('2つの層の倍率の合計はいつも1（重ねても割れない）', () => {
    for (let v = 0; v <= 1; v += 0.05) {
      const { low, high } = bellLayerGains(v);
      expect(low + high).toBeCloseTo(1);
    }
  });

  test('おかしな値が来ても、今の鐘だけにする／範囲に収める', () => {
    expect(bellLayerGains(NaN)).toEqual({ low: 1, high: 0 });
    expect(bellLayerGains(-1).high).toBeCloseTo(HIGH_LAYER_MAX_GAIN);
    expect(bellLayerGains(2)).toEqual({ low: 1, high: 0 });
  });

  test('スマホの音量を読めない環境では 1（今の鐘だけ）', () => {
    expect(readSystemVolume()).toBe(1);
  });
});

describe('高い響きの層', () => {
  const rate = 48000;
  const low = renderBellSamples(rate, BELL_BASE_HZ, BELL_DECAY_SEC);
  const high = renderBellHighSamples(rate, BELL_BASE_HZ, BELL_DECAY_SEC);

  test('小さい音量でも聞こえる1000〜4000Hzの音で、基準の整数倍ではない', () => {
    for (const p of bellHighPartials(BELL_BASE_HZ, BELL_DECAY_SEC)) {
      expect(p.freq).toBeGreaterThanOrEqual(1000);
      expect(p.freq).toBeLessThanOrEqual(4000);
      const ratio = p.freq / BELL_BASE_HZ;
      expect(Math.abs(ratio - Math.round(ratio))).toBeGreaterThan(0.05);
    }
  });

  test('お鈴のように、澄んだ主の音1本と、約2.7倍の倍音1本だけ（音を重ねすぎて濁らせない）', () => {
    const [main, over] = bellHighPartials(BELL_BASE_HZ, BELL_DECAY_SEC);
    expect(bellHighPartials(BELL_BASE_HZ, BELL_DECAY_SEC)).toHaveLength(2);
    expect(over.freq / main.freq).toBeGreaterThan(2.6);
    expect(over.freq / main.freq).toBeLessThan(2.8);
    expect(main.gain).toBeGreaterThan(over.gain * 3);
    expect(main.decay).toBeGreaterThan(over.decay);
  });

  test('最大値は1、長さは今の鐘と同じ、0から始まり0で終わる', () => {
    expect(peakOf(high)).toBeCloseTo(1);
    expect(high.length).toBe(low.length);
    expect(Math.abs(high[0])).toBeLessThan(0.001);
    expect(peakOf(high.subarray(high.length - rate / 100))).toBeLessThan(0.001);
  });

  test('いちばん小さい音量で重ねても、BGMの上限を超えない', () => {
    const { low: gl, high: gh } = bellLayerGains(0);
    let peak = 0;
    for (let i = 0; i < low.length; i++) {
      peak = Math.max(peak, Math.abs(low[i] * gl + high[i] * gh));
    }
    expect(peak * BGM_VOLUME).toBeLessThanOrEqual(BGM_MAX_PEAK);
  });
});
