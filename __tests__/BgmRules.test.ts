/**
 * BGMの決まり（どの画面で、どの音量で流すか）のテスト
 */

import { bgmLevelForRoute, bgmTargetVolume, type BgmState } from '../Src/Audio/BgmRules';
import { BGM_VOLUME } from '../Src/Config/Sound';

describe('画面ごとの音量の段階', () => {
  test.each(['Start', 'Home', 'GraveBuilt', 'Visit'])('墓地の画面（%s）では流す', name => {
    expect(bgmLevelForRoute(name)).toBe('graveyard');
  });

  test('墓を建てる画面（墓誌の記入）でも流す', () => {
    expect(bgmLevelForRoute('GraveCreate')).toBe('graveyard');
  });

  test.each(['About', 'Licenses', 'Terms', 'PrivacyPolicy', 'Boot'])('%s では止める', name => {
    expect(bgmLevelForRoute(name)).toBe('off');
  });

  test('墓じまいの確認では少し下げる', () => {
    expect(bgmLevelForRoute('CloseGrave')).toBe('confirm');
  });

  test('知らない画面・画面が決まる前は止める', () => {
    expect(bgmLevelForRoute(undefined)).toBe('off');
    expect(bgmLevelForRoute('Unknown')).toBe('off');
  });
});

describe('音量', () => {
  const base: BgmState = { enabled: true, appActive: true, interrupted: false, level: 'graveyard', ducked: false };

  test('墓地の画面では、最大の90%程度', () => {
    expect(BGM_VOLUME).toBeCloseTo(0.9);
    expect(bgmTargetVolume(base)).toBeCloseTo(0.9);
  });

  test('お鈴が鳴っている間は 0.27 まで下げる（お鈴・ボタンの音と重なっても割れない）', () => {
    expect(bgmTargetVolume({ ...base, ducked: true })).toBeCloseTo(0.27);
  });

  test('墓じまいの確認では少し下げる', () => {
    expect(bgmTargetVolume({ ...base, level: 'confirm' })).toBeLessThan(0.9);
    expect(bgmTargetVolume({ ...base, level: 'confirm' })).toBeGreaterThan(0);
  });

  test.each([
    ['BGMがオフ', { enabled: false }],
    ['アプリが裏に回った', { appActive: false }],
    ['着信など、ほかのアプリが音を使っている', { interrupted: true }],
    ['止める画面', { level: 'off' as const }],
  ])('%s ときは0（止める）', (_, patch) => {
    expect(bgmTargetVolume({ ...base, ...patch })).toBe(0);
  });
});
