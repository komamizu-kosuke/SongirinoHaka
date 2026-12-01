/**
 * BGMの決まり（どの画面で、どの音量で流すか）のテスト
 */

import { bgmLevelForRoute, bgmTargetVolume, type BgmState } from '../Src/Audio/BgmRules';
import { BGM_VOLUME } from '../Src/Config/Sound';

describe('画面ごとの音量の段階', () => {
  test.each(['Start', 'Home', 'GraveBuilt', 'Visit'])('墓地の画面（%s）では流す', name => {
    expect(bgmLevelForRoute(name, false)).toBe('graveyard');
  });

  test.each(['GraveCreate', 'About', 'Terms', 'PrivacyPolicy', 'Boot'])('%s では止める', name => {
    expect(bgmLevelForRoute(name, false)).toBe('off');
  });

  test('墓じまいの確認では少し下げる', () => {
    expect(bgmLevelForRoute('CloseGrave', false)).toBe('confirm');
  });

  test('サイドバーを開いているときは、さらに小さくする（止めている画面は止めたまま）', () => {
    expect(bgmLevelForRoute('Home', true)).toBe('quiet');
    expect(bgmLevelForRoute('About', true)).toBe('off');
  });

  test('知らない画面・画面が決まる前は止める', () => {
    expect(bgmLevelForRoute(undefined, false)).toBe('off');
    expect(bgmLevelForRoute('Unknown', false)).toBe('off');
  });
});

describe('音量', () => {
  const base: BgmState = { enabled: true, appActive: true, interrupted: false, level: 'graveyard', ducked: false };

  test('墓地の画面では、最大の30%程度', () => {
    expect(BGM_VOLUME).toBeCloseTo(0.3);
    expect(bgmTargetVolume(base)).toBeCloseTo(0.3);
  });

  test('お鈴が鳴っている間は半分', () => {
    expect(bgmTargetVolume({ ...base, ducked: true })).toBeCloseTo(0.15);
  });

  test('確認・サイドバーでは下げる', () => {
    expect(bgmTargetVolume({ ...base, level: 'confirm' })).toBeLessThan(0.3);
    expect(bgmTargetVolume({ ...base, level: 'quiet' })).toBeLessThan(bgmTargetVolume({ ...base, level: 'confirm' }));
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
