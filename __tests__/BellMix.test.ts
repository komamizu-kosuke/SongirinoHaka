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
  CHIME_SWITCH_VOLUME,
} from '../Src/Config/Sound';

describe('ゴーンとチーンの切り替え', () => {
  test('境目はスマホの音量40%', () => {
    expect(CHIME_SWITCH_VOLUME).toBe(0.4);
  });

  test('40%以上は「ゴーン」の寺の鐘だけ', () => {
    for (const v of [0.4, 0.5, 0.8, 1]) {
      expect(bellLayerGains(v)).toEqual({ low: 1, high: 0 });
    }
  });

  test('40%より下は「チーン」の高いお鈴だけ（混ぜない）', () => {
    for (const v of [0.39, 0.2, 0.07, 0]) {
      expect(bellLayerGains(v)).toEqual({ low: 0, high: 1 });
    }
  });

  test('読めない値のときは「ゴーン」', () => {
    expect(bellLayerGains(NaN)).toEqual({ low: 1, high: 0 });
  });

  test('スマホの音量を読めない環境では 1（「ゴーン」）', () => {
    expect(readSystemVolume()).toBe(1);
  });
});

describe('「チーン」の高いお鈴', () => {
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

  test('どちらの音でも、BGMの上限を超えない', () => {
    for (const v of [0, 1]) {
      const { low: gl, high: gh } = bellLayerGains(v);
      let peak = 0;
      for (let i = 0; i < low.length; i++) {
        peak = Math.max(peak, Math.abs(low[i] * gl + high[i] * gh));
      }
      expect(peak * BGM_VOLUME).toBeLessThanOrEqual(BGM_MAX_PEAK + 1e-6);
    }
  });

  test('高さは約1040Hz（小さい音量でも聞こえるよう、1000Hz は下回らない）', () => {
    const [main] = bellHighPartials(BELL_BASE_HZ, BELL_DECAY_SEC);
    expect(main.freq).toBeGreaterThan(1000);
    expect(main.freq).toBeLessThan(1100);
  });
});
