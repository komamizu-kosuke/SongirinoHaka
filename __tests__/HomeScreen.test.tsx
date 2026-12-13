/**
 * 画面7（HomeScreen）のテスト：墓が0基になったときの動き
 * - 裏に残っているときは、画面を切り替えない（最後の1基の墓じまいの完了画面を飛ばさない）
 * - 前面にあるときは、起動時と同じ振り分けへ移る
 */

import { createElement } from 'react';
import { HomeScreen } from '../Src/Screens/HomeScreen';
import { useDataVersionStore } from '../Src/Store/DataVersionStore';

const Renderer = require('react-test-renderer');

const mockResetToEntry = jest.fn();
const mockGetFeatured = jest.fn();
let mockFocused = true;

jest.mock('@react-navigation/native', () => {
  const navigation = { isFocused: () => mockFocused, navigate: () => undefined };
  return {
    useNavigation: () => navigation,
    useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
  };
});
jest.mock('../Src/Navigation/NavigationRef', () => ({ resetToEntry: () => mockResetToEntry() }));
jest.mock('../Src/Data/AppData', () => ({
  getGraveService: async () => ({ getFeaturedGraveInfo: async () => mockGetFeatured() }),
}));
// 見た目は確かめないので、描画の部品は空にする
jest.mock('../Src/Graveyard/GraveyardCanvas', () => ({ GraveyardCanvas: () => null }));
jest.mock('../Src/Graveyard/GraveScene', () => ({ toGraveScene: () => null }));
jest.mock('../Src/Graveyard/TimeOfDay', () => ({ useTimeOfDay: () => ({ timeOfDay: 'day' }) }));
jest.mock('../Src/Components/AppHeader', () => ({ AppHeader: () => null }));
jest.mock('../Src/Components/FramedButton', () => ({ FramedButton: () => null }));
jest.mock('../Src/Components/GraveRecord', () => ({ GraveRecordButton: () => null, GraveRecordPanel: () => null }));
jest.mock('../Src/Theme/Viewport', () => ({
  useViewport: () => ({ scale: 1 }),
  toScreenX: () => 0,
  toScreenY: () => 0,
}));

const FEATURED = { grave: { id: 'g1' }, visit: { count: 0, lastVisitAt: null }, streakDays: 0 };

test.each([
  { where: '裏に残っている', focused: false, calls: 0 },
  { where: '前面にある', focused: true, calls: 1 },
])('墓が0基になったとき、$where → 振り分けの回数=$calls', async ({ focused, calls }) => {
  mockResetToEntry.mockClear();
  mockFocused = true;
  mockGetFeatured.mockReturnValue(FEATURED);
  let renderer: { unmount: () => void };
  await Renderer.act(async () => {
    renderer = Renderer.create(createElement(HomeScreen));
  });
  expect(mockResetToEntry).not.toHaveBeenCalled();

  // 墓じまいで最後の1基が無くなり、データが変わったことが伝わる
  mockFocused = focused;
  mockGetFeatured.mockReturnValue(null);
  const before = mockGetFeatured.mock.calls.length;
  await Renderer.act(async () => {
    useDataVersionStore.getState().bump();
  });
  expect(mockGetFeatured.mock.calls.length).toBeGreaterThan(before);
  expect(mockResetToEntry).toHaveBeenCalledTimes(calls);
  await Renderer.act(async () => renderer.unmount());
});
