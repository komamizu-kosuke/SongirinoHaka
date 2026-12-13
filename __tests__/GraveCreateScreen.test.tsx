/**
 * 画面2（GraveCreateScreen）のテスト：証券コードと銘柄名の組み合わせ、文字数の案内
 * - 一覧から入った銘柄名は、コードを変えたら消える（前の銘柄名のまま建てられない）
 * - 利用者が打った銘柄名は、コードを変えても消えない
 * - 一覧にないコードや、コードなしでも、名前を打てば建てられる
 */

import { createElement } from 'react';
import { GraveCreateScreen } from '../Src/Screens/GraveCreateScreen';

const Renderer = require('react-test-renderer');

const mockBuildGrave = jest.fn();

jest.mock('@react-navigation/native', () => {
  const navigation = { replace: () => undefined, goBack: () => undefined };
  return {
    useNavigation: () => navigation,
    useFocusEffect: (effect: () => void) => require('react').useEffect(effect, [effect]),
  };
});
jest.mock('../Src/Data/AppData', () => ({
  getGraveService: async () => ({
    canBuildMore: async () => true,
    hasSameProduct: async () => false,
    buildGrave: async (input: unknown) => {
      mockBuildGrave(input);
      return { ok: true, grave: { id: 'g1' } };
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

beforeEach(async () => {
  mockBuildGrave.mockClear();
  await Renderer.act(async () => {
    screen = Renderer.create(createElement(GraveCreateScreen));
  });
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
