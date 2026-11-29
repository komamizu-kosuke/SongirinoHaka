/**
 * 利用規約とプライバシーポリシーの公開ページ（HTML）を作る
 * アプリの中で表示している本文（Src/Texts/Terms.json・PrivacyPolicy.json）と同じ内容から作るので、文面がずれない
 *
 * 使い方：node Tools/ExportDocuments.js
 * 書き出し先：Docs/Terms.html、Docs/PrivacyPolicy.html（プロジェクトの中だけ）
 * Node に最初から入っている機能（fs・path）だけを使う。通信はしない
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.join(ROOT, 'Docs');

const DOCUMENTS = [
  { source: 'Src/Texts/PrivacyPolicy.json', output: 'PrivacyPolicy.html' },
  { source: 'Src/Texts/Terms.json', output: 'Terms.html' },
];

// HTMLとして安全な文字にする
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// 本文：改行は <br>、https で始まるURLはリンクにする
function formatBody(text) {
  return escapeHtml(text)
    .replace(/(https:\/\/[A-Za-z0-9./_\-?=&;%#]+)/g, '<a href="$1">$1</a>')
    .replace(/\n/g, '<br>\n');
}

function render(doc) {
  const sections = doc.sections
    .map(s => `    <section>\n      <h2>${escapeHtml(s.heading)}</h2>\n      <p>${formatBody(s.body)}</p>\n    </section>`)
    .join('\n');
  return `<!doctype html>
<html lang="ja">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(doc.title)}｜損切りの墓</title>
  <style>
    body { margin: 0; padding: 24px 16px 48px; background: #0a0a0c; color: #d2cbb9; font-family: serif; line-height: 1.8; }
    main { max-width: 720px; margin: 0 auto; }
    h1 { font-size: 1.5rem; letter-spacing: 0.2em; color: #e0c98f; }
    h2 { font-size: 1.05rem; color: #c9b78a; margin: 1.6em 0 0.4em; }
    p { margin: 0; }
    .meta { text-align: right; color: #8f8877; font-size: 0.9rem; }
    a { color: #e0c98f; }
  </style>
</head>
<body>
  <main>
    <h1>${escapeHtml(doc.title)}</h1>
    <p class="meta">第${escapeHtml(doc.version)}版　${escapeHtml(doc.enactedAt)} 制定</p>
    <p>${formatBody(doc.lead || '')}</p>
${sections}
  </main>
</body>
</html>
`;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  for (const d of DOCUMENTS) {
    const doc = JSON.parse(fs.readFileSync(path.join(ROOT, d.source), 'utf8'));
    const out = path.join(OUT_DIR, d.output);
    fs.writeFileSync(out, render(doc), 'utf8');
    console.log(`書き出しました：${path.relative(ROOT, out)}（第${doc.version}版）`);
  }
}

main();
