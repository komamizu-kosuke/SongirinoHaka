/**
 * 「このアプリについて」の本文が、決めた文章と一字一句同じかを確かめる
 * - 元の文章（太字の印・差し込みの名前・<sub> を含む）と、About.json を組み立て直したものを比べる
 * - 画面に出る文字（太字の印を消し、差し込みに値を入れたもの）も比べる
 */

import { ABOUT } from '../Src/Texts/Documents';
import { aboutInserts } from '../Src/Texts/AboutInserts';
import { emailInsert, parseLine, plainText, urlInsert, PENDING_LABEL } from '../Src/Texts/RichText';
import { getStockListUpdatedAt } from '../Src/Data/StockListRepository';

// 決めた文章（このとおりに表示する）
const EXPECTED = `このアプリについて

1. 自分自身のためのアプリです
「損切りの墓」は、自分の過去の損切りを振り返って反省し、同じ銘柄に衝動的に再エントリーしないための、自分自身のためのアプリです。
損切りして二度と触らないと誓った銘柄を墓に供え、チャートを見る前に手を合わせることで、「もう一度エントリーしたい」という衝動を鎮めます。
このアプリは、投資の損切りを「墓」や「供養」に見立てたパロディ作品です。実在の会社、金融商品、証券取引所、宗教団体などとは関係がありません。

2. 誓いと供養の意味
墓を建てることは、**その銘柄に二度と触らないと誓うこと**です。
損切りは終わりではありません。含み損を抱えて眠れなかった夜、「戻るはずだ」と言い聞かせた日々、そして最後に自分の手で切った瞬間。その痛みを忘れたとき、人は同じ銘柄に、同じ理由で戻っていきます。
だからこそ、ここで弔います。失ったお金と、間違えた判断と、捨てきれなかった未練を供養し、もう二度と繰り返さないと、この墓の前で誓ってください。
毎日手を合わせるのは、その誓いを忘れないためです。

3. 使い方
1. 損切りして二度と触らないと決めた銘柄の墓を建てます（銘柄、死因、保有期間、損額、遺言を入力します）。
2. 毎日、証券アプリやチャートを見る前にこのアプリを開き、お参りします。
3. お参りの回数と、連続してお参りした日数が記録されます。
4. どうしても再エントリーするときは、墓じまいをします（供養をしてから墓をしまいます）。

**損切り専用の記録簿としても使えます。**銘柄、損切りの理由、保有期間、損額を一か所に残しておけるので、自分がどんな場面で、どんな理由で負けてきたかを見返す記録としてもご活用ください。

4. 墓に記す名前について
墓に眠っているのは会社ではなく、あなたが買った株や投資商品です。墓に会社名や商品名を記すことがありますが、それはその会社や商品が「死んだ」「失敗した」という意味ではありません。墓は、あなた自身の過去の投資判断を供養するためのものです。

5. 投資は自己責任です
**投資の判断は、すべてご自身の責任で行ってください。**
このアプリの表示や演出は、投資の助言・推奨・勧誘ではありません。特定の銘柄の売買を勧めるものではありません。
墓じまいのあとの「早速エントリーをしてみましょう」という文言も、エントリーを勧めるものではなく、皮肉の演出です。
このアプリを使ったこと、または使わなかったことによって生じた投資の損失について、開発者は責任を負いません。

6. このアプリの利用も自己責任です
**このアプリは、ご自身の判断と責任でご利用ください。**
このアプリは「墓」や「供養」というとても繊細なものを扱っています。本来の目的である「自分の損切りを供養し、記録すること」以外には使わないでください。たとえば、次のような使い方です。
・実在の人物や亡くなった方の名前を墓に記す
・他人や会社をおとしめたり、からかったりする目的で使う
・墓の画面を、誤解を招く形で他人に見せたり、公開したりする
使い方を誤ったことで起きたトラブルや不利益について、**開発者は一切関知せず、責任も負いません。**
また開発者は、アプリが常に正しく動くこと、記録が失われないこと、表示される情報（銘柄一覧など）が最新かつ正確であることを保証しません。

7. データについて
墓とお参りの記録は、この端末の中だけに保存します。アプリを削除すると墓も消え、元に戻すことはできません。機種変更のときに引き継ぐ機能もありません。
このアプリは、外部と通信する機能を持たず、この端末の中だけで動きます。墓やお参りの記録を、開発者を含む外部へ送ることはありません。

8. 広告について
このアプリには、広告がありません。広告を表示するための仕組みや、利用状況を調べるための仕組みも入れていません。

9. 開発者について・ご依頼
このアプリの開発者は、ほかにもアプリや、自分専用に使うWebサイトなどを制作しています。
「こんなアプリが欲しい」「自分用のサイトを作ってほしい」といったご要望があれば、お気軽にお問い合わせください。アプリへのご意見や不具合のご報告も、こちらで受け付けています。
連絡先を押すと、端末のメールアプリが開きます。このアプリが自動でメールを送ることはありません。
メール：{CONTACT_EMAIL}

<sub>銘柄一覧：東証の上場銘柄をもとにアプリに内蔵（{STOCK_LIST_DATE} 時点）。更新はアプリのバージョンアップのときに行います。</sub>`;

// About.json を、元の文章と同じ形に組み立て直す
function rebuildSource(): string {
  const sections = ABOUT.sections.map(s => `${s.heading}\n${s.body}`).join('\n\n');
  return `${ABOUT.title}\n\n${sections}\n\n<sub>${ABOUT.footnote}</sub>`;
}

// 画面に出る文字だけを組み立てる
function rebuildScreen(inserts: ReturnType<typeof aboutInserts>): string {
  const sections = ABOUT.sections.map(s => `${s.heading}\n${plainText(s.body, inserts)}`).join('\n\n');
  return `${ABOUT.title}\n\n${sections}\n\n${plainText(ABOUT.footnote, inserts)}`;
}

// 元の文章から、画面に出る文字を作る（太字の印と <sub> を消し、差し込みに値を入れる）
function expectedScreen(values: Record<string, string>): string {
  return EXPECTED.replace(/\*\*/g, '')
    .replace(/<\/?sub>/g, '')
    .replace(/\{([A-Z_]+)\}/g, (_, key: string) => values[key]);
}

test('About.json の本文が、決めた文章と一字一句同じ', () => {
  expect(rebuildSource()).toBe(EXPECTED);
});

test('メールアドレスはそのまま出し、押すとメールアプリで開く（日付は銘柄一覧の日付）', () => {
  const inserts = aboutInserts();
  expect(getStockListUpdatedAt()).toBe('2026-11-17');
  expect(rebuildScreen(inserts)).toBe(
    expectedScreen({
      CONTACT_EMAIL: 'songiri.studio@gmail.com',
      STOCK_LIST_DATE: '2026-11-17',
    }),
  );
  expect(inserts.CONTACT_EMAIL.url).toBe('mailto:songiri.studio@gmail.com');
});

test('ほかのアプリの紹介とリンクが入っていない（開くのは問い合わせのメールだけ）', () => {
  const inserts = aboutInserts();
  expect(Object.keys(inserts).sort()).toEqual(['CONTACT_EMAIL', 'STOCK_LIST_DATE']);
  const source = rebuildSource();
  expect(source).not.toMatch(/ニュースジャーニー|https?:\/\//);
});

test('値が空の間は「作成中」と出て、押しても何も開かない', () => {
  expect(emailInsert('')).toEqual({ label: PENDING_LABEL });
  expect(urlInsert('', '名前')).toEqual({ label: PENDING_LABEL });
  expect(urlInsert('https://example.com/', '名前')).toEqual({ label: '名前', url: 'https://example.com/' });
});

test('値が入ると、メールはメールアプリ、URLはブラウザで開く先になる', () => {
  expect(emailInsert('a@example.com')).toEqual({ label: 'a@example.com', url: 'mailto:a@example.com' });
  expect(urlInsert('https://example.com/app')).toEqual({ label: 'https://example.com/app', url: 'https://example.com/app' });
  const seg = parseLine('メール：{CONTACT_EMAIL}', { CONTACT_EMAIL: emailInsert('a@example.com') });
  expect(seg).toEqual([
    { kind: 'text', text: 'メール：' },
    { kind: 'insert', key: 'CONTACT_EMAIL', label: 'a@example.com', url: 'mailto:a@example.com' },
  ]);
});

test('太字の部分を読み分ける', () => {
  expect(parseLine('墓を建てることは、**誓うこと**です。', {})).toEqual([
    { kind: 'text', text: '墓を建てることは、' },
    { kind: 'bold', text: '誓うこと' },
    { kind: 'text', text: 'です。' },
  ]);
});
