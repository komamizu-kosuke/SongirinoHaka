/**
 * 効果音の入口（playSe）のテスト
 * - 鳴らすたびに、その時点の設定（seEnabled）を読む（切り替えた直後から反映される）
 * - 効果音がオフなら、ボタンの音もお鈴も鳴らさない
 */

const mockRenderTap = jest.fn();
const mockRenderBell = jest.fn();
const mockDuckBgm = jest.fn();

jest.mock('../Src/Audio/TapSound', () => ({ renderTap: (...a: unknown[]) => mockRenderTap(...a) }));
jest.mock('../Src/Audio/BellSound', () => ({ renderBell: (...a: unknown[]) => mockRenderBell(...a) }));
jest.mock('../Src/Audio/Bgm', () => ({ duckBgm: () => mockDuckBgm() }));
jest.mock('../Src/Audio/AudioEngine', () => ({ getAudio: () => ({}) }));

import { getSettings } from '../Src/Data/AppData';
import { playSe } from '../Src/Audio/Se';

let now = 0;
beforeEach(() => {
  mockRenderTap.mockClear();
  mockRenderBell.mockClear();
  mockDuckBgm.mockClear();
  // 連打の対策（0.1秒）にかからないよう、毎回時刻を進める
  now += 1000;
  jest.spyOn(Date, 'now').mockReturnValue(now);
});

test('効果音オン：ボタンの音とお鈴が鳴り、お鈴の間はBGMを下げる', () => {
  getSettings().setSeEnabled(true);
  playSe('tap');
  playSe('bell');
  expect(mockRenderTap).toHaveBeenCalledTimes(1);
  expect(mockRenderBell).toHaveBeenCalledTimes(1);
  expect(mockDuckBgm).toHaveBeenCalledTimes(1);
});

test('効果音オフ：ボタンの音もお鈴も鳴らない', () => {
  getSettings().setSeEnabled(false);
  playSe('tap');
  playSe('tapHeavy');
  playSe('bell');
  expect(mockRenderTap).not.toHaveBeenCalled();
  expect(mockRenderBell).not.toHaveBeenCalled();
});

test('切り替えた直後から反映される（鳴らすたびに設定を読む）', () => {
  getSettings().setSeEnabled(true);
  playSe('tap');
  expect(mockRenderTap).toHaveBeenCalledTimes(1);

  getSettings().setSeEnabled(false);
  now += 1000;
  jest.spyOn(Date, 'now').mockReturnValue(now);
  playSe('tap');
  expect(mockRenderTap).toHaveBeenCalledTimes(1);

  getSettings().setSeEnabled(true);
  now += 1000;
  jest.spyOn(Date, 'now').mockReturnValue(now);
  playSe('tap');
  expect(mockRenderTap).toHaveBeenCalledTimes(2);
});
