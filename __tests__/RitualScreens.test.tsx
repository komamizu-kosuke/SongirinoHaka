/**
 * お参り（VisitScreen）と供養（MemorialScreen）の画面の動きのテスト
 * - 最後まで終わったときだけ、お参りを記録する／墓を削除する
 * - 画面を離れた・アプリを離れたときは、途中でやめて、記録も削除もしない
 * - お鈴・振動・余韻のバー・秒数の表示
 */

import { createElement } from 'react';
import { Animated, AppState } from 'react-native';
import { MemorialScreen } from '../Src/Screens/MemorialScreen';
import { VisitScreen } from '../Src/Screens/VisitScreen';

const Renderer = require('react-test-renderer');

const mockPlaySe = jest.fn();
const mockVibrate = jest.fn();
const mockRecordVisit = jest.fn();
const mockCloseGrave = jest.fn();
const mockReplace = jest.fn();
let mockGraveId = 'g1';
let mockAutoStart = false;
// 画面を離れたときに呼ばれる処理
const mockBlurs = new Set<() => void>();

jest.mock('@react-navigation/native', () => {
  const navigation = {
    replace: (...args: unknown[]) => mockReplace(...args),
    goBack: () => undefined,
    setParams: () => {
      mockAutoStart = false;
    },
  };
  return {
    useNavigation: () => navigation,
    useRoute: () => ({ params: { graveId: mockGraveId, autoStart: mockAutoStart } }),
    useFocusEffect: (effect: () => void | (() => void)) =>
      require('react').useEffect(() => {
        const blur = effect();
        if (!blur) {
          return undefined;
        }
        mockBlurs.add(blur);
        return () => {
          mockBlurs.delete(blur);
          blur();
        };
      }, [effect]),
  };
});
jest.mock('../Src/Audio/Se', () => ({ playSe: (kind: string) => mockPlaySe(kind) }));
jest.mock('../Src/Audio/Haptics', () => ({ vibrateBell: () => mockVibrate() }));
jest.mock('../Src/Navigation/NavigationRef', () => ({ resetToEntry: () => undefined }));
jest.mock('../Src/Data/AppData', () => ({
  getGraveService: async () => ({
    recordVisit: async (id: string) => mockRecordVisit(id),
    closeGrave: async (id: string) => mockCloseGrave(id),
    listGraves: async () => [{ id: 'other' }],
  }),
}));
jest.mock('../Src/Hooks/UseGrave', () => {
  const state = { status: 'ready', grave: { productName: '架空ホールディングス' }, visit: { count: 0, lastVisitAt: null } };
  return { useGrave: () => ({ state }) };
});
jest.mock('../Src/Graveyard/GraveyardCanvas', () => ({ GraveyardCanvas: () => null }));
jest.mock('../Src/Graveyard/GraveScene', () => ({ toGraveScene: () => ({}) }));
jest.mock('../Src/Graveyard/TimeOfDay', () => ({ useTimeOfDay: () => ({ timeOfDay: 'day' }) }));
jest.mock('../Src/Components/AppHeader', () => ({ AppHeader: () => null }));
jest.mock('../Src/Components/FramedButton', () => ({ FramedButton: () => null }));
jest.mock('../Src/Components/GraveRecord', () => ({ GraveRecordButton: () => null, GraveRecordPanel: () => null }));
jest.mock('../Src/Theme/Viewport', () => ({
  useViewport: () => ({ scale: 1 }),
  toScreenX: () => 0,
  toScreenY: () => 0,
}));

const { FramedButton } = require('../Src/Components/FramedButton');

let tree: any;
let timing: jest.SpyInstance;
const appListeners = new Set<(state: string) => void>();

const render = async (screen: () => unknown) => {
  await Renderer.act(async () => {
    tree = Renderer.create(createElement(screen as never));
  });
};
const rerender = (screen: () => unknown) => Renderer.act(async () => tree.update(createElement(screen as never)));
// 実際の画面と同じように、途中の表示の変化をはさみながら、0.1秒ずつ時間を進める
const wait = async (ms: number) => {
  for (let passed = 0; passed < ms; passed += 100) {
    await Renderer.act(async () => jest.advanceTimersByTime(100));
  }
};
const press = (label: string) =>
  Renderer.act(async () => tree.root.findAllByType(FramedButton).find((b: any) => b.props.label === label).props.onPress());
const labels = () => tree.root.findAllByType(FramedButton).map((b: any) => b.props.label);
const blur = () => Renderer.act(async () => [...mockBlurs].forEach(fn => fn()));
const leaveApp = () => Renderer.act(async () => [...appListeners].forEach(fn => fn('background')));
// 画面に出ている文字を、全部つなげて返す
const shown = (): string => {
  const join = (n: any): string =>
    n === null ? '' : typeof n === 'string' ? n : Array.isArray(n) ? n.map(join).join('') : join(n.children ?? null);
  return join(tree.toJSON());
};
// 余韻のバーの動きを始めた時間（合掌の文字の動きは 1秒より短い）
const barDurations = () => timing.mock.calls.map(c => c[1].duration).filter((ms: number) => ms > 1000);

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockGraveId = 'g1';
  mockAutoStart = false;
  mockRecordVisit.mockReturnValue({ id: 'log' });
  mockCloseGrave.mockReturnValue(true);
  appListeners.clear();
  timing = jest.spyOn(Animated, 'timing');
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, fn: (state: string) => void) => {
    appListeners.add(fn);
    return { remove: () => appListeners.delete(fn) };
  }) as never);
});

afterEach(async () => {
  await Renderer.act(async () => tree.unmount());
  expect(appListeners.size).toBe(0);
  jest.restoreAllMocks();
  jest.useRealTimers();
});

describe('お参りの画面', () => {
  test('最後まで終わると、お鈴が1回鳴り、お参りを1回だけ記録する', async () => {
    await render(VisitScreen);
    expect(shown()).toContain('お鈴の余韻0 / 5秒');
    await press('お参りする');
    expect(labels()).toContain('お参り中…');
    expect(mockPlaySe).not.toHaveBeenCalled();
    await wait(800);
    expect(mockPlaySe.mock.calls).toEqual([['bell']]);
    expect(mockVibrate).toHaveBeenCalledTimes(1);
    expect(barDurations()).toEqual([5000]);
    await wait(3000);
    expect(shown()).toContain('3 / 5秒');
    expect(mockRecordVisit).not.toHaveBeenCalled();
    await wait(2000);
    expect(shown()).toContain('5 / 5秒');
    expect(mockRecordVisit.mock.calls).toEqual([['g1']]);
    expect(labels()).toContain('お参りする');
    await wait(20000);
    expect(mockRecordVisit).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['画面を離れた', blur],
    ['アプリを離れた', leaveApp],
  ])('途中で%sときは、記録せずに最初に戻り、もう一度始められる', async (_, leave) => {
    await render(VisitScreen);
    await press('お参りする');
    await wait(3000);
    expect(shown()).toContain('2 / 5秒');
    await leave();
    expect(shown()).toContain('0 / 5秒');
    expect(labels()).toContain('お参りする');
    await wait(20000);
    expect(mockRecordVisit).not.toHaveBeenCalled();
    await press('お参りする');
    await wait(5800);
    expect(mockRecordVisit).toHaveBeenCalledTimes(1);
  });

  test('終わったあと、画面を離れると秒数が0に戻り、アプリを離れただけなら残る', async () => {
    await render(VisitScreen);
    await press('お参りする');
    await wait(5800);
    await leaveApp();
    expect(shown()).toContain('5 / 5秒');
    await blur();
    expect(shown()).toContain('0 / 5秒');
  });

  test('途中でほかの墓に変わったら、どちらの墓にも記録しない。次は新しい墓に記録する', async () => {
    await render(VisitScreen);
    await press('お参りする');
    await wait(3000);
    mockGraveId = 'g2';
    await rerender(VisitScreen);
    expect(shown()).toContain('0 / 5秒');
    await wait(20000);
    expect(mockRecordVisit).not.toHaveBeenCalled();
    await press('お参りする');
    await wait(5800);
    expect(mockRecordVisit.mock.calls).toEqual([['g2']]);
  });

  test('記録できなかったときは、バーの場所でそのことを知らせる', async () => {
    mockRecordVisit.mockReturnValue(null);
    await render(VisitScreen);
    await press('お参りする');
    await wait(5800);
    expect(shown()).toContain('お参りを記録できませんでした');
    expect(shown()).not.toContain('お鈴の余韻');
  });

  test('ホーム画面の「お参りする」から来たときは、すぐに1回だけ始まる', async () => {
    mockAutoStart = true;
    await render(VisitScreen);
    expect(labels()).toContain('お参り中…');
    await wait(30000);
    expect(mockRecordVisit).toHaveBeenCalledTimes(1);
  });
});

describe('供養の画面', () => {
  test('すぐに始まり、10秒が終わったときだけ墓を1回削除して、完了画面へ進む', async () => {
    await render(MemorialScreen);
    expect(mockPlaySe.mock.calls).toEqual([['bell']]);
    expect(mockVibrate).toHaveBeenCalledTimes(1);
    expect(barDurations()).toEqual([10000]);
    await wait(9800);
    expect(shown()).toContain('供養9 / 10秒');
    expect(mockCloseGrave).not.toHaveBeenCalled();
    await wait(200);
    expect(shown()).toContain('10 / 10秒');
    expect(mockCloseGrave.mock.calls).toEqual([['g1']]);
    expect(mockReplace.mock.calls).toEqual([['CloseGraveDone', { productName: '架空ホールディングス', remaining: 1 }]]);
    await wait(30000);
    expect(mockCloseGrave).toHaveBeenCalledTimes(1);
  });

  test.each([
    ['画面を離れた', blur],
    ['アプリを離れた', leaveApp],
  ])('途中で%sときは、墓を削除せずに中断し、もう一度供養できる', async (_, leave) => {
    await render(MemorialScreen);
    await wait(9900);
    await leave();
    expect(shown()).toContain('供養を中断しました');
    expect(shown()).toContain('0 / 10秒');
    await wait(30000);
    expect(mockCloseGrave).not.toHaveBeenCalled();
    await press('もう一度供養する');
    expect(mockPlaySe).toHaveBeenCalledTimes(2);
    expect(shown()).toContain('供養しています');
    await wait(10000);
    expect(mockCloseGrave).toHaveBeenCalledTimes(1);
  });

  test('終わったあとに離れても、中断の表示にはならない', async () => {
    await render(MemorialScreen);
    await wait(10000);
    await leaveApp();
    await blur();
    expect(shown()).toContain('供養が終わりました');
    expect(shown()).toContain('10 / 10秒');
  });

  test('墓が見つからなかったときは、完了画面へ進まずに知らせる', async () => {
    mockCloseGrave.mockReturnValue(false);
    await render(MemorialScreen);
    await wait(10000);
    expect(mockReplace).not.toHaveBeenCalled();
    expect(shown()).toContain('墓が見つかりませんでした');
  });
});

test.each([
  ['お参り', VisitScreen],
  ['供養', MemorialScreen],
])('%sの途中で画面が閉じられたら、記録も削除もしない', async (_, screen) => {
  mockAutoStart = true;
  await render(screen);
  await wait(3000);
  await Renderer.act(async () => tree.unmount());
  await wait(30000);
  expect(mockRecordVisit).not.toHaveBeenCalled();
  expect(mockCloseGrave).not.toHaveBeenCalled();
  await render(screen);
});
