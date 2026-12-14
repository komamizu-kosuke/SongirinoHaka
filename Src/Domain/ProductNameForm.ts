/**
 * 「墓を建てる」の、証券コード・銘柄名・墓に刻む名前・種類のつながり
 * - 証券コードを4桁入れると、銘柄一覧から銘柄名が入る。銘柄が入ったときは、種類を株式にする
 * - コードを変えたら、一覧から入った前の銘柄名は消す。利用者が打った銘柄名は消さない
 * - 銘柄名が決まると、墓に刻む名前の案が入る。利用者が書き換えたあとは、変えない
 * 今の状態と入力から、次の状態を返すだけの関数にしている（画面が無くてもテストできるように）
 */

import type { GraveKind } from './GraveKind';
import { makeGraveName } from './GraveName';
import { normalizeSecurityCode } from './GraveValidation';
import type { StockItem } from './StockSearch';

export type ProductNameForm = {
  code: string;
  // 証券コードが銘柄一覧にあったか（4桁そろうまでは none）
  codeStatus: 'none' | 'found' | 'notFound';
  productName: string;
  // 今の銘柄名が、銘柄一覧から自動で入ったものか（利用者が打った名前なら false）
  nameFromList: boolean;
  // 種類（株式／投資信託／その他）。墓名の後ろの「株之墓」「之墓」が決まる
  graveKind: GraveKind;
  // 墓に刻む名前（最大7文字）。銘柄名を入れると案が入り、利用者が書き換えられる
  graveName: string;
  graveNameEdited: boolean;
};

export const EMPTY_PRODUCT_NAME_FORM: ProductNameForm = {
  code: '',
  codeStatus: 'none',
  productName: '',
  nameFromList: false,
  graveKind: 'stock',
  graveName: '',
  graveNameEdited: false,
};

// 銘柄名から、墓に刻む名前の案を作る（銘柄名が空なら空）
function suggestGraveName(productName: string): string {
  return productName.trim() === '' ? '' : makeGraveName(productName);
}

// 銘柄名が決まったら、墓に刻む名前も（利用者が書き換えていなければ）作り直す
function withProductName(form: ProductNameForm, productName: string): ProductNameForm {
  return {
    ...form,
    productName,
    graveName: form.graveNameEdited ? form.graveName : suggestGraveName(productName),
  };
}

// 銘柄一覧の銘柄を入れる
function withStock(form: ProductNameForm, code: string, name: string): ProductNameForm {
  return { ...withProductName(form, name), code, codeStatus: 'found', nameFromList: true, graveKind: 'stock' };
}

// 証券コードの欄を書き換えた。lookup は、コードから銘柄名を探す処理（無ければ null）
export function changeCode(
  form: ProductNameForm,
  text: string,
  lookup: (code: string) => string | null,
): ProductNameForm {
  const code = normalizeSecurityCode(text).replace(/[^0-9A-Z]/g, '').slice(0, 4);
  if (code === form.code) {
    return form;
  }
  const complete = code.length === 4;
  const found = complete ? lookup(code) : null;
  if (found) {
    return withStock(form, code, found);
  }
  const next: ProductNameForm = { ...form, code, codeStatus: complete ? 'notFound' : 'none' };
  // 前のコードで入った銘柄名と墓に刻む名前は、今のコードと合わないので消す（利用者が打った銘柄名は消さない）
  return form.nameFromList
    ? { ...next, productName: '', graveName: '', graveNameEdited: false, nameFromList: false }
    : next;
}

// 銘柄名の欄を、利用者が書き換えた
export function changeProductName(form: ProductNameForm, text: string): ProductNameForm {
  return { ...withProductName(form, text), nameFromList: false };
}

// 墓に刻む名前の欄を書き換えた。空にしたら、銘柄名からの自動作成に戻す
export function changeGraveName(form: ProductNameForm, text: string): ProductNameForm {
  return text === ''
    ? { ...form, graveName: suggestGraveName(form.productName), graveNameEdited: false }
    : { ...form, graveName: text, graveNameEdited: true };
}

// 名前で探した候補から選んだ
export function pickStock(form: ProductNameForm, item: StockItem): ProductNameForm {
  return withStock(form, item.code, item.name);
}
