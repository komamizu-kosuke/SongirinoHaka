/**
 * 画面2（GraveCreateScreen）のテスト：証券コードと銘柄名の組み合わせ、文字数の案内
 * - 一覧から入った銘柄名は、コードを変えたら消える（前の銘柄名のまま建てられない）
 * - 利用者が打った銘柄名は、コードを変えても消えない
 * - 一覧にないコードや、コードなしでも、名前を打てば建てられる
 * - 候補・種類・保有期間・損切り日・同じ銘柄の警告・上限と失敗の案内
 */

import { createElement } from 'react';
import { GraveCreateScreen } from '../Src/Screens/GraveCreateScreen';

const Renderer = require('react-test-renderer');

const mockBuildGrave = jest.fn();
const mockReplace = jest.fn();
let mockCanBuild = true;
let mockDuplicate = false;
let mockResult: () => unknown;

jest.mock('@react-navigation/native', () => {
  const navigation = { replace: (...args: unknown[]) => mockReplace(...args), goBack: () => undefined };
  return {
    useNavigation: () => navigation,
    useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
  };
});
jest.mock('../Src/Data/AppData', () => ({
  getGraveService: async () => ({
    canBuildMore: async () => mockCanBuild,
    hasSameProduct: async () => mockDuplicate,
    buildGrave: async (input: unknown) => {
      mockBuildGrave(input);
      return mockResult();
    },
  }),
}));
jest.mock('../Src/Graveyard/GraveyardCanvas', () => ({ GraveyardCanvas: () => null }));
jest.mock('../Src/Graveyard/TimeOfDay', () => ({ useTimeOfDay: () => ({ timeOfDay: 'day' }) }));
jest.mock('../Src/Components/AppHeader', () => ({ AppHeader: () => null, HEADER_TOP: 0, HEADER_HEIGHT: 0 }));
jest.mock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);

type Node = { props: Record<string, any> };
type Rendered = { root: { findAll: (f: (n: Node) => boolean) => Node[] }; unmount: () => void };
let screen: Rendered;

const input = (placeholder: string) =>
  screen.root.findAll(n => n.props.placeholder === placeholder && typeof n.props.onChangeText === 'function')[0];
const type = (placeholder: string, text: string) => Renderer.act(async () => input(placeholder).props.onChangeText(text));
const valueOf = (placeholder: string) => input(placeholder)?.props.value;
const hasText = (text: string) => screen.root.findAll(n => n.props.children === text).length > 0;
const submit = () =>
  Renderer.act(async () => screen.root.findAll(n => n.props.label === '墓を建てる')[0].props.onPress());

const CODE = '証券コード';
const NAME = '銘柄・投資商品名';
const ENGRAVED = '例：レーザーテック';
const CAUSE = '例：含み損により寝れなくなった';

const open = () =>
  Renderer.act(async () => {
    screen = Renderer.create(createElement(GraveCreateScreen));
  });

beforeEach(async () => {
  jest.clearAllMocks();
  mockCanBuild = true;
  mockDuplicate = false;
  mockResult = () => ({ ok: true, grave: { id: 'g1' } });
  await open();
});
afterEach(async () => {
  await Renderer.act(async () => screen.unmount());
});

test.each(['0000', '720', ''])('一覧から入った銘柄名は、コードを「%s」に変えると消える', async next => {
  await type(CODE, '7203');
  expect(valueOf(NAME)).toBe('トヨタ自動車');
  await type(ENGRAVED, 'とよた');
  await type(CODE, next);
  expect(valueOf(NAME)).toBe('');
  // 刻む名前も、次の銘柄名から作り直す
  await type(NAME, '架空');
  expect(valueOf(ENGRAVED)).toBe('架空');
});

test('一覧にあるコードどうしなら、新しい銘柄名に変わる', async () => {
  await type(CODE, '7203');
  await type(CODE, '6758');
  expect(valueOf(NAME)).toBe('ソニーグループ');
});

test('利用者が打った銘柄名は、一覧にないコードを入れても消えない', async () => {
  await type(NAME, '架空商品');
  await type(CODE, '0000');
  expect(valueOf(NAME)).toBe('架空商品');
});

test.each([
  ['0000', '0000'],
  ['', null],
])('コード「%s」でも、名前を打てば建てられる', async (code, saved) => {
  await type(CODE, code);
  await type(NAME, '架空商品');
  await type(CAUSE, '決算またぎ');
  const loss = screen.root.findAll(n => n.props.keyboardType === 'number-pad' && typeof n.props.onChangeText === 'function');
  // 数字の欄（年・月・日・損額）のうち、空なのは損額だけ
  await Renderer.act(async () => loss.filter(n => n.props.value === '')[0].props.onChangeText('10'));
  await submit();
  expect(mockBuildGrave).toHaveBeenCalledWith(
    expect.objectContaining({ securityCode: saved, productName: '架空商品', graveName: '架空商品' }),
  );
});

test('名前が空のままでは、一覧にないコードだけで建てられない', async () => {
  await type(CODE, '7203');
  await type(CODE, '0000');
  await type(CAUSE, '決算またぎ');
  await submit();
  expect(mockBuildGrave).not.toHaveBeenCalled();
});

test('文字数を超えると「25文字以内」と出る', async () => {
  await type(CAUSE, 'あ'.repeat(25));
  expect(hasText('25文字以内')).toBe(false);
  await type(CAUSE, 'あ'.repeat(26));
  expect(hasText('25文字以内')).toBe(true);
});

// ---- 候補・種類・保有期間・損切り日・警告・案内 ----

const tap = (label: string) =>
  Renderer.act(async () =>
    screen.root
      .findAll(n => typeof n.props.onPress === 'function' && (n.props.accessibilityLabel === label || textOf(n) === label))[0]
      .props.onPress(),
  );
// 部品の中の文字を、全部つなげて返す
const textOf = (node: any): string =>
  typeof node === 'string' ? node : (node.children ?? []).map((c: any) => textOf(c)).join('');
const shown = () => textOf((screen as any).root);
const numbers = () =>
  screen.root.findAll(n => n.props.keyboardType === 'number-pad' && typeof n.props.onChangeText === 'function' && 'scale' in n.props);
const typeNumber = (index: number, text: string) =>
  Renderer.act(async () => numbers()[index].props.onChangeText(text));
// 保有期間が「1ヶ月未満」のときの、数字の欄の並び
const [YEAR, MONTH, DAY, LOSS] = [0, 1, 2, 3];
const fill = async () => {
  await type(NAME, '架空商品');
  await type(CAUSE, '決算またぎ');
  await typeNumber(LOSS, '80');
};

test('銘柄名の一部で探した候補を選ぶと、コードと銘柄名が入り、候補が閉じる', async () => {
  await Renderer.act(async () => input(NAME).props.onFocus({}));
  await type(NAME, 'トヨタ自動');
  expect(shown()).toContain('7203　トヨタ自動車');
  await tap('7203　トヨタ自動車');
  expect([valueOf(CODE), valueOf(NAME)]).toEqual(['7203', 'トヨタ自動車']);
  expect(hasText('銘柄一覧から入れました')).toBe(true);
  expect(shown()).not.toContain('7203　トヨタ自動車');
});

test('種類を変えると墓名が変わり、コードから銘柄が入ると株式に戻る', async () => {
  await type(NAME, '架空商品');
  expect(shown()).toContain('墓名：架空商品株之墓');
  await tap('投資信託');
  expect(shown()).toContain('墓名：架空商品之墓');
  await type(CODE, '7203');
  expect(hasText('墓名は「〇〇株之墓」になります')).toBe(true);
});

test('書き換えた墓に刻む名前は、銘柄名を変えても残る。空にすると作り直す', async () => {
  await type(NAME, '架空商品');
  await type(ENGRAVED, 'わが墓');
  await type(NAME, '架空商品２');
  expect(valueOf(ENGRAVED)).toBe('わが墓');
  await type(ENGRAVED, '');
  expect(valueOf(ENGRAVED)).toBe('架空商品２');
});

test('正しく入力すると、その内容で建てて、次の画面へ進む', async () => {
  await fill();
  await tap('その他');
  await typeNumber(YEAR, '2025');
  await typeNumber(MONTH, '１');
  await typeNumber(DAY, '5日');
  expect(shown()).toContain('墓名：架空商品之墓');
  await type('例：損切りラインを決めて買え', '欲張るな');
  await submit();
  expect(mockBuildGrave.mock.calls).toEqual([
    [
      {
        kind: 'other',
        securityCode: null,
        productName: '架空商品',
        graveName: '架空商品',
        causeOfDeath: '決算またぎ',
        holdingMonths: 0,
        lossManYen: 80,
        will: '欲張るな',
        cutDate: '2025-01-05',
      },
    ],
  ]);
  expect(mockReplace.mock.calls).toEqual([['GraveBuilt', { graveId: 'g1' }]]);
});

test.each([
  { tab: '1年未満', values: ['11'], months: 11 },
  { tab: '1年以上', values: ['2', '5'], months: 29 },
  { tab: '1年以上', values: ['2'], months: 24 },
])('保有期間「$tab」$values → $months ヶ月', async ({ tab, values, months }) => {
  await fill();
  await tap(tab === '1年未満' ? '1年未満' : '1年以上');
  for (const [i, v] of values.entries()) {
    await typeNumber(i, v);
  }
  await submit();
  expect(mockBuildGrave).toHaveBeenCalledWith(expect.objectContaining({ holdingMonths: months }));
});

test.each([
  { tab: '1年未満', value: '12', message: '1〜11ヶ月で入力してください' },
  { tab: '1年以上', value: '51', message: '1〜50年、0〜11ヶ月で入力してください' },
])('保有期間「$tab」に $value を入れると、案内を出して建てない', async ({ tab, value, message }) => {
  await fill();
  await tap(tab);
  await typeNumber(0, value);
  await submit();
  expect(hasText(message)).toBe(true);
  expect(hasText('入力を確かめてください')).toBe(true);
  expect(mockBuildGrave).not.toHaveBeenCalled();
});

test.each(['', '2999'])('損切り日の年が「%s」のときは、建てない', async year => {
  await fill();
  await typeNumber(YEAR, year);
  await submit();
  expect(hasText('入力を確かめてください')).toBe(true);
  expect(hasText('損切りした日')).toBe(false);
  expect(mockBuildGrave).not.toHaveBeenCalled();
});

test('損額に合わせて、予定の墓格を出す', async () => {
  expect(shown()).not.toContain('普通の墓');
  await typeNumber(LOSS, '1');
  expect(shown()).toContain('普通の墓');
  await typeNumber(LOSS, '0');
  expect(shown()).not.toContain('普通の墓');
});

test('同じ銘柄の墓があるときは警告を出すが、建てられる', async () => {
  mockDuplicate = true;
  await fill();
  await Renderer.act(async () => new Promise<void>(resolve => setTimeout(() => resolve(), 350)));
  expect(shown()).toContain('同じ銘柄の墓がすでにあります');
  await submit();
  expect(mockBuildGrave).toHaveBeenCalledTimes(1);
});

const buildButton = () => screen.root.findAll(n => n.props.label === '墓を建てる')[0];
const LIMIT = '墓は100基までです。墓じまいをしてから建ててください';

test('はじめから100基あるときは、案内を出してボタンを押せなくする', async () => {
  await Renderer.act(async () => screen.unmount());
  mockCanBuild = false;
  await open();
  expect(shown()).toContain(LIMIT);
  expect(buildButton().props.disabled).toBe(true);
});

test.each([
  { name: '上限に達した', result: () => ({ ok: false, reason: 'limit' }), message: LIMIT, disabled: true },
  {
    name: '入力の間違いが見つかった',
    result: () => ({ ok: false, reason: 'invalid', errors: { causeOfDeath: '死因のエラー' } }),
    message: '死因のエラー',
    disabled: false,
  },
  {
    name: '保存に失敗した',
    result: () => {
      throw new Error('db');
    },
    message: '墓を建てられませんでした。もう一度お試しください',
    disabled: false,
  },
])('建てるときに$nameら、案内を出して画面に残る', async ({ result, message, disabled }) => {
  mockResult = result;
  await fill();
  await submit();
  expect(shown()).toContain(message);
  expect(buildButton().props.disabled).toBe(disabled);
  expect(mockReplace).not.toHaveBeenCalled();
});
