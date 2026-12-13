/**
 * 墓の入力のチェック（入力画面と保存処理の両方で使う）
 */

import { checkCutDate } from './CutDate';
import type { GraveInput } from './Grave';
import { isGraveKind } from './GraveKind';
import { countChars, MAX_GRAVE_BASE_LENGTH, normalizeEngravedName } from './GraveName';
import { MAX_HOLDING_MONTHS } from './HoldingPeriod';

// 文字数と値の上限
export const GRAVE_LIMITS = {
  productName: 40,
  // 墓に刻む名前（後ろの「株之墓」などは含まない）。最大7文字
  graveName: MAX_GRAVE_BASE_LENGTH,
  causeOfDeath: 25,
  will: 60,
  minLossManYen: 1,
  maxLossManYen: 999999,
  maxHoldingMonths: MAX_HOLDING_MONTHS,
} as const;

export type GraveField = keyof GraveInput;
export type GraveErrors = Partial<Record<GraveField, string>>;

// 証券コードをそろえる：全角の英数字を半角に、小文字を大文字に、前後の空白を外す
export function normalizeSecurityCode(code: string): string {
  return code
    .trim()
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch =>
      String.fromCharCode(ch.charCodeAt(0) - 0xfee0),
    )
    .toUpperCase();
}

// 証券コードの形（英数字4桁）
export function isSecurityCode(code: string): boolean {
  return /^[0-9A-Z]{4}$/.test(code);
}

// 入力をそろえる（前後の空白を外し、空欄は null にする）
export function normalizeGraveInput(input: GraveInput): GraveInput {
  const code = input.securityCode === null ? '' : normalizeSecurityCode(input.securityCode);
  const will = input.will === null ? '' : input.will.trim();
  return {
    kind: input.kind,
    securityCode: code === '' ? null : code,
    productName: input.productName.trim(),
    graveName: normalizeEngravedName(input.graveName),
    causeOfDeath: input.causeOfDeath.trim(),
    holdingMonths: input.holdingMonths,
    lossManYen: input.lossManYen,
    will: will === '' ? null : will,
    cutDate: input.cutDate.trim(),
  };
}

// 文字数の上限を超えたときの文言（入力中と「墓を建てる」を押したときで同じものを使う）
export function overLimitMessage(max: number): string {
  return `${max}文字以内`;
}

// 必須の文字の項目をチェックする
function checkRequiredText(value: string, max: number, label: string): string | undefined {
  const n = countChars(value);
  if (n === 0) {
    return `${label}を入力してください`;
  }
  if (n > max) {
    return overLimitMessage(max);
  }
  return undefined;
}

/**
 * 入力をチェックする。問題がなければ空のオブジェクトを返す（そろえた後の値を渡すこと）
 * now を渡したときは、損切り日が今日（日本時間）より後でないかも確かめる
 */
export function validateGraveInput(input: GraveInput, now?: Date): GraveErrors {
  const errors: GraveErrors = {};

  if (!isGraveKind(input.kind)) {
    errors.kind = '種類を選んでください';
  }

  if (input.securityCode !== null && !isSecurityCode(input.securityCode)) {
    errors.securityCode = '証券コードは英数字4桁で入力してください';
  }

  const product = checkRequiredText(input.productName, GRAVE_LIMITS.productName, '銘柄・投資商品名');
  if (product) {
    errors.productName = product;
  }
  const grave = checkRequiredText(input.graveName, GRAVE_LIMITS.graveName, '墓に刻む名前');
  if (grave) {
    errors.graveName = grave;
  }
  const cause = checkRequiredText(input.causeOfDeath, GRAVE_LIMITS.causeOfDeath, '死因');
  if (cause) {
    errors.causeOfDeath = cause;
  }

  if (
    !Number.isInteger(input.holdingMonths) ||
    input.holdingMonths < 0 ||
    input.holdingMonths > GRAVE_LIMITS.maxHoldingMonths
  ) {
    errors.holdingMonths = '保有期間を選んでください';
  }

  if (
    !Number.isInteger(input.lossManYen) ||
    input.lossManYen < GRAVE_LIMITS.minLossManYen ||
    input.lossManYen > GRAVE_LIMITS.maxLossManYen
  ) {
    errors.lossManYen = '損額は1〜999,999（万円）の整数で入力してください';
  }

  if (input.will !== null && countChars(input.will) > GRAVE_LIMITS.will) {
    errors.will = overLimitMessage(GRAVE_LIMITS.will);
  }

  const cutDate = checkCutDate(input.cutDate, now);
  if (cutDate) {
    errors.cutDate = cutDate;
  }

  return errors;
}

// エラーがないか
export function isValidGraveInput(input: GraveInput): boolean {
  return Object.keys(validateGraveInput(input)).length === 0;
}
