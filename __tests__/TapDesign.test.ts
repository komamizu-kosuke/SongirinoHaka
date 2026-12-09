/**
 * ボタンを押したときの音（暗く、短く、静かな「コトッ」）の設計が仕様どおりかのテスト
 */

import { renderTapSamples, TAP_ATTACK_SEC, TAP_LOWPASS_HZ, TAP_SHAPES, type TapKind } from '../Src/Audio/TapDesign';
import { RIN_PARTIALS } from '../Src/Audio/BellSound';
import { BELL_DUCK_RATIO, BGM_VOLUME, RIN_VOLUME } from '../Src/Config/Sound';

const RATE = 48000;
const KINDS: TapKind[] = ['normal', 'heavy'];

function peak(samples: Float32Array): number {
  return samples.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
}

test.each(KINDS)('%s：中心の高さは200〜400Hz（150Hz未満を使わない）、高い音は2kHzより上を弱める', kind => {
  const p = TAP_SHAPES[kind];
  expect(p.freq).toBeGreaterThanOrEqual(200);
  expect(p.freq).toBeLessThanOrEqual(400);
  expect(TAP_LOWPASS_HZ).toBeLessThanOrEqual(2000);
});

test.each(KINDS)('%s：長さは0.08〜0.15秒', kind => {
  const samples = renderTapSamples(RATE, kind);
  const sec = samples.length / RATE;
  expect(sec).toBeGreaterThanOrEqual(0.08);
  expect(sec).toBeLessThanOrEqual(0.15);
});

test.each(KINDS)('%s：鳴り始めは2〜5ミリ秒のフェード。最後は0まで下がる', kind => {
  expect(TAP_ATTACK_SEC).toBeGreaterThanOrEqual(0.002);
  expect(TAP_ATTACK_SEC).toBeLessThanOrEqual(0.005);
  const samples = renderTapSamples(RATE, kind);
  expect(Math.abs(samples[0])).toBeLessThan(0.001);
  expect(peak(samples.subarray(samples.length - 10))).toBeLessThan(0.01);
});

test.each(KINDS)('%s：最大値は決めた値（0.25以下）。お鈴・BGMと同時に鳴っても合計が1を超えない', kind => {
  const samples = renderTapSamples(RATE, kind);
  expect(peak(samples)).toBeCloseTo(TAP_SHAPES[kind].peak, 5);
  expect(peak(samples)).toBeLessThanOrEqual(0.25);
  // お鈴の倍音の強さの合計 × お鈴の音量（BellSound.ts）＋お鈴の間のBGM＋ボタンの音
  const rin = RIN_PARTIALS.reduce((sum, p) => sum + p.gain, 0) * RIN_VOLUME;
  expect(rin + BGM_VOLUME * BELL_DUCK_RATIO + peak(samples)).toBeLessThan(1);
});
