/**
 * 開発時だけ使う：デモデータ（墓30基。上限は MAX_GRAVES）
 * - 実在の銘柄17基：内蔵の銘柄一覧にある日本株14基（証券コードと名前は一覧のとおり）と、米国株3基（証券コードなし）
 *   死因は、投資した本人の売買の失敗や後悔、または相場全体の出来事だけにする
 *   （実在の会社に、実際には起きていない不祥事や事件を結びつけない）
 * - 架空の会社3基：銘柄一覧にない証券コード（9999・999A）か、証券コードなし。死因は会社側の出来事
 * - 商品10基：投資信託・貴金属・不動産（証券コードなし）。死因は本人の失敗や相場の出来事
 * 損額は、墓格（普通〜50万未満・壱〜500万未満・弐〜1000万未満・参1000万以上）が散らばるようにしている（参は2基）
 * 種類：実在の銘柄と架空の会社は株式、投資信託は投資信託、金・不動産などはその他
 * 墓に刻む名前（7文字以内）は、自動の案をそのまま使い、案が分かりにくいものだけ手で付けている
 * 本番では使わない（DevPanel から、__DEV__ のときだけ呼ぶ）
 */

import type { GraveInput } from '../Domain/Grave';
import type { GraveKind } from '../Domain/GraveKind';
import { makeGraveName } from '../Domain/GraveName';
import type { GraveService } from '../Data/GraveService';
import { cutDateOf } from '../Domain/CutDate';
import { atJstTime } from '../Domain/JapanTime';

export type DemoKind = 'real' | 'fictional' | 'product';

export type DemoGrave = {
  category: DemoKind;
  input: GraveInput;
  // 何日前に建てたか
  builtDaysAgo: number;
  // お参りした日（何日前か）
  visitDaysAgo?: number[];
};

type Def = Omit<GraveInput, 'graveName' | 'kind' | 'cutDate'> & {
  category: DemoKind;
  // 種類を省いたときは、実在・架空は株式、商品はその他
  kind?: GraveKind;
  graveName?: string;
  builtDaysAgo: number;
  visitDaysAgo?: number[];
};

const def = (d: Def): DemoGrave => ({
  category: d.category,
  input: {
    kind: d.kind ?? (d.category === 'product' ? 'other' : 'stock'),
    securityCode: d.securityCode,
    productName: d.productName,
    graveName: d.graveName ?? makeGraveName(d.productName),
    causeOfDeath: d.causeOfDeath,
    holdingMonths: d.holdingMonths,
    lossManYen: d.lossManYen,
    will: d.will,
    // 仮の日付。seedDemoData で、建てた日（builtDaysAgo）に置き換える
    cutDate: '2000-01-01',
  },
  builtDaysAgo: d.builtDaysAgo,
  visitDaysAgo: d.visitDaysAgo,
});

export const DEMO_GRAVES: DemoGrave[] = [
  // ---- 実在の銘柄（日本株・内蔵の銘柄一覧にあるもの） ----
  def({ category: 'real', securityCode: '8306', productName: '三菱UFJフィナンシャル・グループ', causeOfDeath: '決算跨ぎでナンピンし、窓を開けて沈む', holdingMonths: 7, lossManYen: 48, will: '含み損は、含まれていない。', builtDaysAgo: 120, visitDaysAgo: [30, 5, 3, 1] }),
  def({ category: 'real', securityCode: '8725', productName: 'MS&ADインシュアランスグループHD', causeOfDeath: '高値掴みのまま塩漬け', holdingMonths: 26, lossManYen: 240, will: '塩漬けは、保存食ではなかった。', builtDaysAgo: 300 }),
  def({ category: 'real', securityCode: '6752', productName: 'パナソニック ホールディングス', causeOfDeath: '含み損を祈りで持ち続けた', holdingMonths: 40, lossManYen: 56, will: '祈りは、株価に届かない。', builtDaysAgo: 210 }),
  def({ category: 'real', securityCode: '130A', productName: 'Veritas In Silico', causeOfDeath: '上場直後の値動きに飛びついた', holdingMonths: 0, lossManYen: 38, will: '初値は、天井だった。', builtDaysAgo: 45 }),
  def({ category: 'real', securityCode: '141A', productName: 'トライアルホールディングス', causeOfDeath: '決算後の急落で狼狽売り', holdingMonths: 5, lossManYen: 120, will: '売った日が、底だった。', builtDaysAgo: 60, visitDaysAgo: [4] }),
  def({ category: 'real', securityCode: '7203', productName: 'トヨタ自動車', causeOfDeath: '信用買いで追証が来た', holdingMonths: 10, lossManYen: 720, will: '信用は、自分にはなかった。', builtDaysAgo: 150, visitDaysAgo: [21, 2] }),
  def({ category: 'real', securityCode: '9984', productName: 'ソフトバンクグループ', causeOfDeath: '暴落相場で投げ売り', holdingMonths: 18, lossManYen: 860, will: '握力が、足りなかった。', builtDaysAgo: 380 }),
  def({ category: 'real', securityCode: '6758', productName: 'ソニーグループ', causeOfDeath: '利確できずに往って来い', holdingMonths: 9, lossManYen: 64, will: '利益は、確定するまで幻。', builtDaysAgo: 90 }),
  def({ category: 'real', securityCode: '8035', productName: '東京エレクトロン', graveName: '東エレ', causeOfDeath: '全力買いの翌日に急落', holdingMonths: 1, lossManYen: 690, will: '全力は、全損への近道。', builtDaysAgo: 33 }),
  def({ category: 'real', securityCode: '6920', productName: 'レーザーテック', causeOfDeath: '損切りラインを何度も下げた', holdingMonths: 14, lossManYen: 940, will: '損切りは早いほど安い。', builtDaysAgo: 260, visitDaysAgo: [14] }),
  def({ category: 'real', securityCode: '4755', productName: '楽天グループ', causeOfDeath: 'ナンピンを重ねて資金が尽きた', holdingMonths: 30, lossManYen: 430, will: '下がったら買う、が口癖だった。', builtDaysAgo: 330 }),
  def({ category: 'real', securityCode: '7974', productName: '任天堂', causeOfDeath: '日計りの逆張りで踏み上げられた', holdingMonths: 0, lossManYen: 27, will: '逆らったのは、相場ではなく自分。', builtDaysAgo: 12 }),
  def({ category: 'real', securityCode: '9101', productName: '日本郵船', causeOfDeath: '高配当につられて高値で買った', holdingMonths: 20, lossManYen: 180, will: '配当より、株価が下がった。', builtDaysAgo: 175 }),
  def({ category: 'real', securityCode: '3382', productName: 'セブン&アイ・ホールディングス', causeOfDeath: '思惑買いに乗って高値掴み', holdingMonths: 3, lossManYen: 32, will: '思惑は、自分の頭の中にしかなかった。', builtDaysAgo: 70 }),

  // ---- 実在の銘柄（米国株・内蔵の銘柄一覧には無いので証券コードなし） ----
  def({ category: 'real', securityCode: null, productName: 'テスラ', causeOfDeath: '信用取引で暴落に巻き込まれた', holdingMonths: 22, lossManYen: 580, will: 'レバレッジは、損もレバレッジ。', builtDaysAgo: 240 }),
  def({ category: 'real', securityCode: null, productName: 'エヌビディア', causeOfDeath: '天井圏で買い増しして急落', holdingMonths: 8, lossManYen: 15000, will: '最後に買ったのは、自分だった。', builtDaysAgo: 100, visitDaysAgo: [5, 4, 3, 2, 1] }),
  def({ category: 'real', securityCode: null, productName: 'アップル', causeOfDeath: '円高で為替差損が膨らむ', holdingMonths: 36, lossManYen: 45, will: '株は上がったのに、円で負けた。', builtDaysAgo: 400 }),

  // ---- 架空の会社（会社側の出来事が死因） ----
  def({ category: 'fictional', securityCode: '9999', productName: '架空ホールディングス', causeOfDeath: 'CEOの不倫報道でストップ安', holdingMonths: 16, lossManYen: 310, will: '経営者の私生活までは、見ていなかった。', builtDaysAgo: 140, visitDaysAgo: [3] }),
  def({ category: 'fictional', securityCode: '999A', productName: '幻想電機', causeOfDeath: '品質データの改ざんで暴落', holdingMonths: 25, lossManYen: 47, will: '確かめなかったのは、自分だった。', builtDaysAgo: 220 }),
  def({ category: 'fictional', securityCode: null, productName: '夢見バイオ', causeOfDeath: '粉飾決算が発覚して上場廃止', holdingMonths: 44, lossManYen: 12000, will: '夢は、帳簿の中にしかなかった。', builtDaysAgo: 360 }),

  // ---- 商品（投資信託・貴金属・不動産） ----
  def({ category: 'product', securityCode: null, kind: 'fund', productName: 'eMAXIS Slim 全世界株式（オール・カントリー）', causeOfDeath: '暴落の底で怖くなって解約した', holdingMonths: 28, lossManYen: 26, will: '積立は、やめた日が負けだった。', builtDaysAgo: 190, visitDaysAgo: [2] }),
  def({ category: 'product', securityCode: null, kind: 'fund', productName: 'eMAXIS Slim 米国株式（S&P500）', causeOfDeath: '円高で為替差損が膨らむ', holdingMonths: 15, lossManYen: 140, will: '為替も、相場だった。', builtDaysAgo: 160 }),
  def({ category: 'product', securityCode: null, kind: 'fund', productName: 'ひふみ投信', causeOfDeath: '成績が振るわず底で解約した', holdingMonths: 24, lossManYen: 22, will: '待てない者に、果実はない。', builtDaysAgo: 280 }),
  def({ category: 'product', securityCode: null, kind: 'fund', productName: '楽天・全米株式インデックス・ファンド', causeOfDeath: '一括投資の直後に急落した', holdingMonths: 6, lossManYen: 42, will: '時間は、分散できなかった。', builtDaysAgo: 80 }),
  def({ category: 'product', securityCode: null, productName: '純金積立', causeOfDeath: '金の高値で飛びつき買い', holdingMonths: 4, lossManYen: 18, will: '輝いて見えたのは、天井だった。', builtDaysAgo: 25, visitDaysAgo: [1] }),
  def({ category: 'product', securityCode: null, productName: '金地金（1kgバー）', graveName: '金地金', causeOfDeath: '高値で一括購入し、急落で手放した', holdingMonths: 9, lossManYen: 160, will: '金は錆びないが、損は残る。', builtDaysAgo: 110 }),
  def({ category: 'product', securityCode: null, productName: '銀地金', causeOfDeath: '値動きの荒さに耐えられず投げ売り', holdingMonths: 11, lossManYen: 9, will: '銀は、金ほど優しくなかった。', builtDaysAgo: 55 }),
  def({ category: 'product', securityCode: null, productName: 'プラチナ積立', causeOfDeath: '下落が続き、積立をやめて解約', holdingMonths: 30, lossManYen: 14, will: '安く買える時期に、やめてしまった。', builtDaysAgo: 230 }),
  def({ category: 'product', securityCode: null, productName: '区分マンション（ワンルーム投資）', causeOfDeath: '空室が続きローン返済が重荷に', holdingMonths: 60, lossManYen: 650, will: '利回りは、空室で消えた。', builtDaysAgo: 390 }),
  def({ category: 'product', securityCode: null, productName: '不動産クラウドファンディング', graveName: 'クラファン', causeOfDeath: '利回りだけを見て集中投資した', holdingMonths: 12, lossManYen: 35, will: '利回りだけ、見ていた。', builtDaysAgo: 40 }),
];

const DAY_MS = 24 * 60 * 60 * 1000;

// d日前の h:m（日本時間）
function daysAgo(now: Date, d: number, h: number, m: number): Date {
  return atJstTime(new Date(now.getTime() - d * DAY_MS), h, m);
}

/**
 * デモデータを作る。今の墓とお参りログは消してから作る（いつも同じ30基にするため）
 * 利用規約の同意とお鈴の音の設定は残す。作った墓の数を返す
 */
export async function seedDemoData(service: GraveService, now: Date): Promise<number> {
  await service.deleteAllGraves();

  // 建立日の古い順に建てる
  const ordered = [...DEMO_GRAVES].sort((a, b) => b.builtDaysAgo - a.builtDaysAgo);
  const visits: { graveId: string; at: Date }[] = [];
  let built = 0;
  for (const [i, g] of ordered.entries()) {
    const builtAt = daysAgo(now, g.builtDaysAgo, 20, (i * 7) % 60);
    // 損切り日は、建てた日と同じ日にする
    const result = await service.buildGrave({ ...g.input, cutDate: cutDateOf(builtAt) }, builtAt);
    if (!result.ok) {
      throw new Error(`デモの墓を建てられませんでした：${g.input.productName}（${result.reason}）`);
    }
    built += 1;
    for (const d of g.visitDaysAgo ?? []) {
      visits.push({ graveId: result.grave.id, at: daysAgo(now, d, 7, 30 + (i % 20)) });
    }
  }

  // お参りは日付の古い順に記録する（連続日数を正しく数えるため）
  visits.sort((a, b) => a.at.getTime() - b.at.getTime());
  for (const v of visits) {
    await service.recordVisit(v.graveId, v.at);
  }
  return built;
}
