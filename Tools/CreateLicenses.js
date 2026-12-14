/**
 * ライセンス画面（このアプリについて →「ライセンス」）に載せるデータを作る
 * アプリに実際に入る部品を調べ、ライセンスで表示が必須のもの（著作権表示・ライセンスの全文・NOTICE）だけをそのまま写す
 * 部品の名前や版、パブリックドメインの部品など、義務ではないものは載せない
 *
 * 使い方（プロジェクトのフォルダで実行する）
 *   node Tools/CreateLicenses.js --scan ：入る部品を調べ直してから作る（部品を追加・更新したとき。数分かかる）
 *   node Tools/CreateLicenses.js        ：前に調べた部品の一覧から作り直す
 *
 * 読むもの：Tools/Licenses/Components.json（npm 以外の部品と、表示が不要な部品の一覧）、Tools/Licenses/Texts（ライセンス文）
 * 書くもの：Tools/Licenses/Inventory.json（入る部品の一覧）、Src/Texts/Licenses.json（アプリに入れるデータ）
 * 一覧に無い部品や、決めた種類以外のライセンスが見つかったときは、何も書かずに止まる
 * Node に最初から入っている機能だけを使う。通信はしない
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

// ドライブ文字が小文字だと Metro が失敗するので、実際の表記（C:）にそろえる
const ROOT = fs.realpathSync.native(path.resolve(__dirname, '..'));
const LICENSES_DIR = path.join(ROOT, 'Tools', 'Licenses');
const COMPONENTS_FILE = path.join(LICENSES_DIR, 'Components.json');
const INVENTORY_FILE = path.join(LICENSES_DIR, 'Inventory.json');
const OUTPUT_FILE = path.join(ROOT, 'Src', 'Texts', 'Licenses.json');
// 調べるときの一時ファイル（Git に入らない場所）
const WORK_DIR = path.join(ROOT, 'android', 'build', 'Licenses');

const TITLE = 'ライセンス';

// 載せるライセンスの種類（画面に出す順）。mark は、本文がその種類であることを確かめる言葉
const LICENSE_TYPES = [
  { id: 'MIT', heading: 'MIT License', mark: 'Permission is hereby granted, free of charge' },
  { id: 'BSD-3-Clause', heading: 'BSD 3-Clause License', mark: 'endorse or promote products' },
  { id: 'BSD-2-Clause', heading: 'BSD 2-Clause License', mark: 'Redistribution and use in source and binary forms' },
  { id: 'ISC', heading: 'ISC License', mark: 'Permission to use, copy, modify' },
  { id: 'Apache-2.0', heading: 'Apache License 2.0', mark: 'Version 2.0, January 2004' },
];

const TITLE_LINE = /^#*\s*\(?(The )?MIT( License)?\)?( \(MIT\))?$/i;
const COPYRIGHT_LINE = /^(\S+ )?(Copyright\b|\(c\) )/i;
const END_OF_APACHE_TERMS = 'END OF TERMS AND CONDITIONS';

const readJson = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const collapse = text => text.replace(/\s+/g, ' ').trim();

// Components.json の file（Texts/… か、プロジェクトの中のファイル）を実際の場所にする
function resolveSource(file) {
  return file.startsWith('Texts/') ? path.join(LICENSES_DIR, file) : path.join(ROOT, file);
}

function readLines(file) {
  return fs.readFileSync(resolveSource(file), 'utf8').replace(/^﻿/, '').replace(/\r\n?/g, '\n').split('\n');
}

// ソースコードの冒頭に書かれたライセンスは、行頭のコメント記号（// や *）だけを外す
function removeCommentMark(line, comment) {
  if (!comment) {
    return line;
  }
  const mark = comment.trim();
  const trimmed = line.trimStart();
  return trimmed.startsWith(mark) ? trimmed.slice(mark.length).replace(/^ /, '') : line;
}

// 1つの部品のライセンスファイルから、著作権表示と本文を取り出す（文字は変えない）
function extractLicense(source) {
  let lines = readLines(source.file).map(line => removeCommentMark(line, source.comment).trimEnd());
  if (source.from) {
    // after：その行より後ろから探す（同じ言葉が何度も出てくるファイルのため）
    const after = source.after ? lines.findIndex(line => line.includes(source.after)) : 0;
    const first = lines.findIndex((line, i) => i >= after && line.includes(source.from));
    const last = source.to ? lines.findIndex((line, i) => i >= first && line.includes(source.to)) : lines.length - 1;
    if (after < 0 || first < 0 || last < 0) {
      throw new Error(`${source.file} の中に、ライセンスの範囲が見つかりません`);
    }
    lines = lines.slice(first, last + 1);
  }
  let copyright = source.copyright;
  if (copyright) {
    const original = readLines(source.copyrightFile || source.file).join('\n');
    for (const line of copyright) {
      if (!original.includes(line)) {
        throw new Error(`${source.file} の中に、著作権表示が見つかりません：${line}`);
      }
    }
  }
  let start = 0;
  if (!source.whole) {
    const found = [];
    while (start < lines.length) {
      const line = lines[start].trim();
      if (line === 'All rights reserved.' && found.length > 0) {
        // 前の行の著作権表示の続き
        found[found.length - 1] += `\n${line}`;
      } else if (COPYRIGHT_LINE.test(line)) {
        found.push(line);
      } else if (line !== '' && !TITLE_LINE.test(line)) {
        break;
      }
      start += 1;
    }
    copyright = copyright || found;
  }
  if (source.credit) {
    // 作者が、名前を載せてほしいと書いている文
    const original = collapse(readLines(source.file).map(line => removeCommentMark(line, source.comment)).join(' '));
    if (!original.includes(source.credit)) {
      throw new Error(`${source.file} の中に「${source.credit}」がありません`);
    }
    copyright = [...copyright, source.credit];
  }
  // whole のときは、著作権表示も本文の中に含めたまま載せる
  return { copyright: copyright || [], text: lines.slice(start).join('\n').trimEnd().replace(/^\n+/, '') };
}

// 同じ内容の文章かどうかを比べるための形
// - 改行、空白、箇条書きの記号、引用符の違いは無視する
// - BSD は、「名前を宣伝に使わない」の条項の名前と、HOLDER・OWNER の違いだけなら、同じ内容とみなす
//   （免責の文に会社名が入っているもの（Apple）は、別の文章として残る）
// - Apache 2.0 は、条文の後ろの付録を比べない
function wordingKey(license, text) {
  const body = license === 'Apache-2.0' ? text.split(END_OF_APACHE_TERMS)[0] : text;
  const plain = collapse(body.replace(/^\s*(\*|-|\d\.)\s+/gm, '').replace(/``|''/g, '"'));
  if (!license.startsWith('BSD')) {
    return plain;
  }
  return plain
    .replace(/Neither the names? .{1,80}? nor the names of its contributors/, 'Neither the name of {NAME} nor the names of its contributors')
    .replace(/COPYRIGHT (HOLDERS?|OWNERS?)/g, 'COPYRIGHT HOLDER');
}

/** ---- 入る部品を調べる ---- */

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, encoding: 'utf8', shell: command.endsWith('.bat'), maxBuffer: 1 << 28 });
  if (result.status !== 0) {
    throw new Error(`${command} が失敗しました\n${result.stdout}\n${result.stderr}`);
  }
  return result.stdout;
}

// リリース用のバンドルに入った npm の部品
function scanNpm() {
  fs.mkdirSync(WORK_DIR, { recursive: true });
  const map = path.join(WORK_DIR, 'index.map');
  run(
    'node',
    [
      'node_modules/react-native/cli.js', 'bundle', '--platform', 'android', '--dev', 'false', '--entry-file', 'index.js',
      '--bundle-output', 'android/build/Licenses/index.bundle',
      '--sourcemap-output', 'android/build/Licenses/index.map',
      '--assets-dest', 'android/build/Licenses/assets',
    ],
    ROOT,
  );
  const directories = new Set();
  const collect = node => {
    for (const source of node.sources || []) {
      const normalized = source.replace(/\\/g, '/');
      const at = normalized.lastIndexOf('node_modules/');
      if (at >= 0) {
        const rest = normalized.slice(at + 'node_modules/'.length).split('/');
        const name = rest[0].startsWith('@') ? `${rest[0]}/${rest[1]}` : rest[0];
        directories.add(normalized.slice(normalized.indexOf('node_modules/'), at) + `node_modules/${name}`);
      }
    }
    (node.sections || []).forEach(section => collect(section.map));
  };
  collect(readJson(map));
  return [...directories].sort().map(directory => {
    const info = readJson(path.join(ROOT, directory, 'package.json'));
    return { name: info.name, version: info.version, license: info.license, directory };
  });
}

// リリース版に入る Android の部品
function scanGradle(components) {
  const gradlew = process.platform === 'win32' ? '.\\gradlew.bat' : './gradlew';
  const tree = run(
    gradlew,
    ['app:dependencies', '--configuration', 'releaseRuntimeClasspath', '--offline', '-q'],
    path.join(ROOT, 'android'),
  );
  const found = new Set();
  for (const line of tree.split('\n')) {
    const match = /--- ([\w.-]+):([\w.-]+)(?::([^\s{]\S*|\{[^}]*\}))?(?: -> (\S+))?/.exec(line);
    if (match && match[1] !== 'project') {
      const replaced = match[4] && match[4].includes(':') ? match[4].split(':') : null;
      const [group, name, version] = replaced || [match[1], match[2], match[4] || match[3]];
      found.add(`${group}:${name}:${version}`);
    }
  }
  // 中身のファイルが無いもの（版をそろえるためだけの部品など）は入れない
  return [...found].sort().filter(id => !components.gradleWithoutFiles.includes(id.split(':').slice(0, 2).join(':')));
}

/** ---- データを作る ---- */

// 調べた部品と Components.json を合わせて、載せる部品の一覧を作る
function listEntries(inventory, components) {
  const problems = [];
  const types = LICENSE_TYPES.map(type => type.id);
  const entries = [];
  for (const item of inventory.npm) {
    const special = components.npm[item.name];
    if (special && special.version && special.version !== item.version) {
      problems.push(`${item.name} の版が変わりました（${special.version} → ${item.version}）。ライセンス文を入れ替えてください`);
    }
    let file = special && special.file;
    if (!file) {
      const found = fs.readdirSync(path.join(ROOT, item.directory)).find(name => /^licen[sc]e(\.(md|txt))?$/i.test(name));
      file = found && `${item.directory}/${found}`;
    }
    if (!file) {
      problems.push(`${item.name} のライセンスファイルがありません`);
      continue;
    }
    entries.push({ name: `${item.name} ${item.version}`, license: item.license, source: { file } });
  }
  for (const id of inventory.gradle) {
    const rule = components.gradle.find(candidate => id.startsWith(candidate.match));
    if (!rule) {
      problems.push(`${id} のライセンスが Components.json にありません`);
      continue;
    }
    const at = id.lastIndexOf(':');
    entries.push({ name: `${id.slice(0, at)} ${id.slice(at + 1)}`, license: rule.license, source: rule });
  }
  for (const item of components.embedded) {
    entries.push({ name: `${item.name}（${item.in}）`, license: item.license, source: item });
  }
  for (const entry of entries) {
    if (!types.includes(entry.license)) {
      problems.push(`${entry.name} は、決めた種類以外のライセンスです：${entry.license}`);
    }
  }
  if (problems.length > 0) {
    throw new Error(problems.join('\n'));
  }
  return entries;
}

// fullText：部品のファイルによって後ろの記入例が無いことがあるライセンスは、公式の全文を載せる（条文が同じことは確かめる）
function buildSection(type, entries, fullText, representative) {
  const official = fullText && extractLicense({ ...fullText, whole: true }).text;
  const groups = new Map();
  const notices = new Set();
  for (const entry of entries) {
    const { copyright, text } = extractLicense(entry.source);
    if (!collapse(text).includes(type.mark)) {
      throw new Error(`${entry.name} の本文が ${type.heading} に見えません`);
    }
    if (type.id !== 'Apache-2.0' && copyright.length === 0) {
      throw new Error(`${entry.name} の著作権表示が見つかりません`);
    }
    const key = wordingKey(type.id, text);
    if (!groups.has(key)) {
      const same = official && wordingKey(type.id, official) === key;
      groups.set(key, { copyrights: [], text: same ? official : text });
    }
    if (entry.source.file === representative) {
      groups.get(key).text = text;
    }
    // Apache 2.0 で必須なのは、全文と NOTICE
    if (type.id !== 'Apache-2.0') {
      const { copyrights } = groups.get(key);
      // 同じ著作権表示は1回だけ載せる
      copyrights.push(...copyright.filter(line => !copyrights.includes(line)));
    }
    if (entry.source.notice) {
      notices.add(readLines(entry.source.notice).join('\n').trimEnd());
    }
  }
  const parts = [...groups.values()];
  return { heading: type.heading, parts: [...parts, ...[...notices].map(text => ({ copyrights: [], text }))] };
}

// 決まった種類以外の、表示が必須のライセンス
function buildIndividual(item) {
  if (item.statement) {
    // 決められた1文を載せればよいもの。その文がライセンスの中にあることを確かめる
    const original = collapse(readLines(item.file).join('\n'));
    if (!original.includes(item.statement)) {
      throw new Error(`${item.file} に「${item.statement}」がありません`);
    }
    return { heading: item.heading, parts: [{ copyrights: [], text: item.text }] };
  }
  return { heading: item.heading, parts: [{ copyrights: [], text: extractLicense({ ...item, whole: true }).text }] };
}

function buildLicenses(inventory, components) {
  const entries = listEntries(inventory, components);
  const common = LICENSE_TYPES.map(type => [type, entries.filter(entry => entry.license === type.id)])
    .filter(([, members]) => members.length > 0)
    .map(([type, members]) => buildSection(type, members, components.fullText[type.id], components.representative[type.id]));
  return { title: TITLE, sections: [...common, ...components.individual.map(buildIndividual)] };
}

function writeJson(file, data) {
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

function main() {
  const components = readJson(COMPONENTS_FILE);
  const scan = process.argv.includes('--scan');
  const inventory = scan ? { npm: scanNpm(), gradle: scanGradle(components) } : readJson(INVENTORY_FILE);
  const licenses = buildLicenses(inventory, components);
  if (scan) {
    writeJson(INVENTORY_FILE, inventory);
  }
  writeJson(OUTPUT_FILE, licenses);
  for (const section of licenses.sections) {
    console.log(`・${section.heading}（本文 ${section.parts.length}件）`);
  }
  console.log('\n表示が不要なので載せていない部品');
  for (const item of components.notRequired) {
    console.log(`・${item.name}：${item.reason}`);
  }
}

module.exports = { ROOT, buildLicenses, extractLicense, listEntries, resolveSource, COMPONENTS_FILE, INVENTORY_FILE, OUTPUT_FILE };

if (require.main === module) {
  main();
}
