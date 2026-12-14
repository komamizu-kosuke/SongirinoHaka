/**
 * 利用規約・プライバシーポリシー・このアプリについて の文案のテスト
 * リリースに必要な内容が入っているか、使わない言い方をしていないかを確かめる
 */

import { ABOUT, PRIVACY_POLICY, TERMS, TERMS_VERSION } from '../Src/Texts/Documents';

const fullText = (d: { title: string; lead?: string; sections: { heading: string; body: string }[] }) =>
  [d.title, d.lead ?? '', ...d.sections.map(s => `${s.heading}\n${s.body}`)].join('\n');

const terms = fullText(TERMS);
const privacy = fullText(PRIVACY_POLICY);
const about = fullText(ABOUT);

describe('全体の書き方', () => {
  test('「ジョークアプリ」という言葉を使わない', () => {
    for (const text of [terms, privacy, about]) {
      expect(text).not.toMatch(/ジョーク/);
    }
  });

  test('自分自身のためのアプリであること', () => {
    expect(terms).toMatch(/利用者自身のためのアプリ/);
    expect(about).toMatch(/自分自身のためのアプリ/);
  });

  test('墓に眠っているのは会社ではなく、買った株や投資商品であること', () => {
    expect(terms).toMatch(/墓に眠っているのは会社ではなく、利用者が買った株や投資商品です/);
    expect(about).toMatch(/墓に眠っているのは会社ではなく、あなたが買った株や投資商品です/);
  });

  test('墓に記す名前は、会社や商品が死んだという意味ではないこと', () => {
    for (const text of [terms, about]) {
      expect(text).toMatch(/「死んだ」「失敗した」という意味ではありません/);
      expect(text).toMatch(/過去の投資判断を供養する/);
    }
  });

  test('投資助言ではないこと・墓じまい後の文言はエントリーを勧めるものではないこと', () => {
    for (const text of [terms, about]) {
      expect(text).toMatch(/投資の助言・推奨・勧誘ではありません/);
      expect(text).toMatch(/早速エントリーをしてみましょう/);
      expect(text).toMatch(/エントリーを勧めるものでは/);
    }
  });
});

describe('利用規約', () => {
  test('版と制定日があり、同意した版（agreedTermsVersion）と対応する', () => {
    expect(TERMS.version).toBe('1.0');
    expect(TERMS_VERSION).toBe('1.0');
    expect(TERMS.enactedAt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  });

  test('死因には出来事を書いてよいが、事実でない・おとしめる内容は書かないよう求める', () => {
    expect(terms).toMatch(/損切りのきっかけになった出来事を書いてもかまいません/);
    expect(terms).toMatch(/事実でない内容や、他人や会社をおとしめることを目的とした内容は書かないで/);
  });

  test.each([
    ['他人の名前を入れて遊ぶこと', /他人の名前を墓に入れて遊ぶこと/],
    ['名誉や信用を傷つける使い方', /名誉や信用を傷つける使い方/],
    ['事実でない内容で他人をおとしめること', /事実でない内容で、他人や会社をおとしめること/],
    ['法令や公序良俗に反する使い方', /法令または公序良俗に反する使い方/],
  ])('禁止事項：%s', (_, pattern) => {
    expect(terms).toMatch(pattern);
  });

  test('通信と広告：外部と通信せず、広告を表示しない。連絡先はメールアプリで開く', () => {
    expect(terms).toMatch(/外部と通信する機能を持たず、端末の中だけで動作します/);
    expect(terms).toMatch(/本アプリには、広告を表示しません/);
    expect(terms).toMatch(/連絡先を押すと、端末のメールアプリが開きます/);
    expect(terms).not.toMatch(/広告配信事業者|ほかのアプリ|リンク/);
  });

  test('会社名・商品名は利用者が入力したもので、各社の商標であること', () => {
    expect(terms).toMatch(/利用者がご自身で入力したものです/);
    expect(terms).toMatch(/各社の商標または登録商標です/);
  });

  test('削除すると消えて戻せないこと・新しい端末へ引き継ぐ機能はないこと', () => {
    expect(terms).toMatch(/削除すると、墓とお参りの記録はすべて消え、元に戻すことはできません/);
    expect(terms).toMatch(/新しい端末へ引き継ぐ機能はありません/);
  });

  test('免責・規約の変更・準拠法（日本法）。運営者の所在地には触れない', () => {
    expect(terms).not.toMatch(/所在地|管轄/);
    expect(terms).toMatch(/免責/);
    expect(terms).toMatch(/本規約の変更/);
    expect(terms).toMatch(/日本法/);
  });
});

describe('プライバシーポリシー', () => {
  test('版と制定日がある', () => {
    expect(PRIVACY_POLICY.version).toBe('1.0');
    expect(PRIVACY_POLICY.enactedAt).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  });

  test('入力した内容は端末の中だけに保存し、運営者を含む外部へ送信しない', () => {
    expect(privacy).toMatch(/端末の中だけに保存します/);
    expect(privacy).toMatch(/運営者を含む外部へ送信することはありません/);
    for (const item of ['種類', '銘柄', '損切り日', '損額', '死因', '遺言', 'お参りの記録', 'BGMと効果音']) {
      expect(privacy).toContain(item);
    }
  });

  test('外部と通信せず、広告や利用状況の解析を行わないこと', () => {
    expect(privacy).toMatch(/外部と通信する処理はありません/);
    expect(privacy).toMatch(/本アプリには、広告を表示しません/);
    expect(privacy).toMatch(/利用状況の解析のための外部のサービスも使用しません/);
    expect(privacy).not.toMatch(/広告配信事業者|ほかのアプリ|リンク/);
  });

  test('メールで問い合わせた場合だけ、メールアドレスと内容を受け取ること', () => {
    expect(privacy).toMatch(/メールにより問い合わせた場合は、第8項のとおり、メールアドレスと問い合わせの内容を受け取ります/);
    expect(privacy).toMatch(/返信と対応のためだけに使います/);
  });

  test('ストアの配信元が独自に取得する情報と、運営者が確認する統計情報に触れていること', () => {
    expect(privacy).toMatch(/Google Playなど/);
    expect(privacy).toMatch(/統計情報を確認することがあります/);
  });

  test('「一切収集しない」という書き方をしない', () => {
    expect(privacy).not.toMatch(/一切/);
    expect(privacy).not.toMatch(/収集しません/);
  });

  test('お問い合わせ先のメールアドレスが入っている', () => {
    expect(privacy).toContain('メール：songiri.studio@gmail.com');
    expect(privacy).not.toMatch(/あとで記入/);
  });
});

describe('このアプリについて', () => {
  test('使い方の4つの流れが、順番どおりに入っている（墓の格と時間帯の説明は入れない）', () => {
    const usage = ABOUT.sections.find(s => s.heading === '3. 使い方')?.body ?? '';
    const steps = usage.split('\n').slice(0, 4);
    expect(steps[0]).toMatch(/^1\. .*墓を建てます（銘柄、死因、保有期間、損額、遺言/);
    expect(steps[1]).toMatch(/^2\. 毎日、証券アプリやチャートを見る前に.*お参りします/);
    expect(steps[2]).toMatch(/^3\. お参りの回数と、連続してお参りした日数が記録されます/);
    expect(steps[3]).toMatch(/^4\. どうしても再エントリーするときは、墓じまいをします（供養をしてから/);
    expect(usage).not.toMatch(/墓の格|時間帯/);
  });
});
