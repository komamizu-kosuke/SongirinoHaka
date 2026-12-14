/**
 * 証券コード・銘柄名・墓に刻む名前・種類のつながりのテスト
 */

import {
  changeCode,
  changeGraveName,
  changeProductName,
  EMPTY_PRODUCT_NAME_FORM as EMPTY,
  pickStock,
  type ProductNameForm,
} from '../Src/Domain/ProductNameForm';

const STOCKS: Record<string, string> = { '1111': '架空商事', '2222': '架空工業', '130A': '架空製薬' };
const lookup = (code: string) => STOCKS[code] ?? null;
const code = (form: ProductNameForm, text: string) => changeCode(form, text, lookup);

test('一覧にあるコードを入れると、銘柄名と刻む名前が入り、種類が株式になる', () => {
  expect(code({ ...EMPTY, graveKind: 'fund' }, '1111')).toEqual({
    code: '1111',
    codeStatus: 'found',
    productName: '架空商事',
    nameFromList: true,
    graveKind: 'stock',
    graveName: '架空商事',
    graveNameEdited: false,
  });
});

test('コードは、全角と小文字を直し、記号を除いて4文字までにする', () => {
  expect(code(EMPTY, '１３０ａ').productName).toBe('架空製薬');
  expect(code(EMPTY, '11-119').code).toBe('1111');
});

test('コードが変わらない入力では、何も変えない', () => {
  const form = changeProductName(code(EMPTY, '1111'), '打った名前');
  expect(code(form, '1111-')).toBe(form);
});

test.each(['9999', '111', ''])('一覧から入った銘柄名は、コードを「%s」に変えると消える', next => {
  const edited = changeGraveName(code(EMPTY, '1111'), '書き換えた名');
  expect(code(edited, next)).toEqual({ ...EMPTY, code: next, codeStatus: next.length === 4 ? 'notFound' : 'none' });
});

test('利用者が打った銘柄名は、コードを変えても消えない。一覧にあるコードなら入れ替わる', () => {
  const typed = changeProductName(EMPTY, '打った名前');
  expect(code(typed, '9999').productName).toBe('打った名前');
  expect(code(typed, '2222').productName).toBe('架空工業');
  // 一覧から入った名前を打ち直したら、利用者の名前として扱う
  expect(code(changeProductName(code(EMPTY, '1111'), '打ち直し'), '9999').productName).toBe('打ち直し');
});

test('書き換えた刻む名前は、銘柄名が変わっても残る。空にすると作り直す', () => {
  const edited = changeGraveName(changeProductName(EMPTY, '架空商事'), 'わが墓');
  expect(code(edited, '2222').graveName).toBe('わが墓');
  expect(changeGraveName(code(edited, '2222'), '').graveName).toBe('架空工業');
  expect(changeProductName(changeProductName(EMPTY, '架空'), ' ').graveName).toBe('');
});

test('候補から選ぶと、コードと銘柄名が入る', () => {
  const picked = pickStock(changeProductName(EMPTY, '架空'), { code: '2222', name: '架空工業' });
  expect(picked).toEqual(code(EMPTY, '2222'));
});
