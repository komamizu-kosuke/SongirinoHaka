/**
 * 「このアプリについて」の本文の書き方を読む
 * - **文字** は太字
 * - {名前} は差し込み（メールアドレス・URL・日付など）。値と、開く先（なければ押せない）を渡す
 * 画面の部品と、文字列だけを取り出す関数（テスト用）の両方で使う
 */

export type Insert = { label: string; url?: string };

export type Segment =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'insert'; key: string; label: string; url?: string };

// 値が空のときに出す文字
export const PENDING_LABEL = '作成中';

const TOKEN = /(\*\*[^*]+\*\*|\{[A-Z_]+\})/;

// 1行を、ふつうの文字・太字・差し込みに分ける
export function parseLine(line: string, inserts: Record<string, Insert>): Segment[] {
  return line
    .split(TOKEN)
    .filter(part => part !== '')
    .map((part): Segment => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return { kind: 'bold', text: part.slice(2, -2) };
      }
      const m = /^\{([A-Z_]+)\}$/.exec(part);
      if (m) {
        const insert = inserts[m[1]];
        if (!insert) {
          // 知らない名前はそのまま出す（見落としに気づけるように）
          return { kind: 'text', text: part };
        }
        return { kind: 'insert', key: m[1], label: insert.label, url: insert.url };
      }
      return { kind: 'text', text: part };
    });
}

// 本文を行ごとに分けて読む
export function parseBody(body: string, inserts: Record<string, Insert>): Segment[][] {
  return body.split('\n').map(line => parseLine(line, inserts));
}

// 画面に出る文字だけを取り出す（太字の印は消え、差し込みは値になる）
export function plainText(body: string, inserts: Record<string, Insert>): string {
  return parseBody(body, inserts)
    .map(line => line.map(seg => (seg.kind === 'insert' ? seg.label : seg.text)).join(''))
    .join('\n');
}

// メールアドレスの差し込み（空なら「作成中」で押せない）
export function emailInsert(address: string): Insert {
  return address ? { label: address, url: `mailto:${address}` } : { label: PENDING_LABEL };
}

// URLの差し込み（空なら「作成中」で押せない）。label を渡すと、URLの代わりにその文字を出す
export function urlInsert(url: string, label?: string): Insert {
  return url ? { label: label ?? url, url } : { label: PENDING_LABEL };
}
