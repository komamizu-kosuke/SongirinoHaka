/**
 * 開発時だけ使う：確認用のテストの墓（架空の銘柄）
 * 墓格4種（30万・480万・700万・1億8000万）と、すべての項目が最大文字数の墓
 */

import type { GraveInput } from '../Domain/Grave';
import { makeGraveName } from '../Domain/GraveName';

const make = (
  over: Omit<GraveInput, 'graveName' | 'cutDate'> & { graveName?: string; cutDate?: string },
): GraveInput => ({
  ...over,
  graveName: over.graveName ?? makeGraveName(over.productName),
  // 損切り日（確認用の決まった日付）
  cutDate: over.cutDate ?? '2026-01-15',
});

export const TEST_GRAVES: GraveInput[] = [
  make({
    kind: 'stock',
    securityCode: '9999',
    productName: '架空ホールディングス',
    causeOfDeath: '決算跨ぎでナンピンし、窓を開けて沈む',
    holdingMonths: 16,
    lossManYen: 30,
    will: '含み損は、含まれていない。',
  }),
  make({
    kind: 'stock',
    securityCode: '8888',
    productName: '幻想電機',
    causeOfDeath: '材料出尽くしの高値掴み',
    holdingMonths: 25,
    lossManYen: 480,
    will: '上がると思った？',
  }),
  make({
    // 架空の会社なので、実在の会社の証券コードは使わない
    kind: 'stock',
    securityCode: null,
    productName: '夢見バイオ',
    causeOfDeath: '治験失敗でS安3連発',
    holdingMonths: 44,
    lossManYen: 700,
    will: '夢は、見るものだ。',
  }),
  make({
    kind: 'stock',
    securityCode: '0001',
    productName: '架空商事',
    causeOfDeath: '全力レバレッジで追証、そして退場',
    holdingMonths: 62,
    lossManYen: 18000,
    will: '市場は、いつもそこにある。',
  }),
  make({
    // すべての項目が最大の文字数・最大の値（ふつうの文章で、画面の折り返しや切れを確かめる）
    // 銘柄名40文字・墓名7文字（＋株之墓 で10文字）・死因25文字・遺言60文字・保有期間50年11ヶ月・損額999,999万円
    // 証券コード 999Z は、銘柄一覧に無い架空のもの
    kind: 'stock',
    securityCode: '999Z',
    productName: 'ネオ・グローバル・フューチャー・テクノロジー・アンド・ドリーム・ホールディングス',
    graveName: 'ネオグローバル',
    causeOfDeath: '含み損を抱えたまま決算を跨ぎ、ストップ安で強制退場',
    holdingMonths: 611,
    lossManYen: 999999,
    will: '戻るはずだと言い聞かせた日々は、もう戻らない。損切りラインを決めずに買うな。祈りは戦略ではない。次こそ、自分の手で切れ。',
  }),
];
