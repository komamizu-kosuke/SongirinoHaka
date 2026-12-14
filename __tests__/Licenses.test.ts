/**
 * ライセンス画面の内容のテスト
 * 載せた著作権表示とライセンスの文が、元のライセンスファイルと一字一句同じことと、必須のものが抜けていないことを確かめる
 */

import { LICENSES, licenseBlocks } from '../Src/Texts/LicenseDocument';

// Node の機能と生成スクリプト（型の定義が無いので require で読む）
const fs = require('fs');
const path = require('path');
const tool = require('../Tools/CreateLicenses.js');

const ROOT: string = tool.ROOT;
const readJson = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8'));
const inventory = readJson(tool.INVENTORY_FILE);
const components = readJson(tool.COMPONENTS_FILE);

type Source = { file: string; copyright?: string[]; copyrightFile?: string; comment?: string; notice?: string; credit?: string };
type Entry = { name: string; license: string; source: Source };
const entries: Entry[] = tool.listEntries(inventory, components);
// glog の中の、Windows 用の処理だけのライセンス。Android のアプリには入らないので載せない
const NOT_IN_ANDROID = ['Copyright (c) 2003-2008, Jouni Malinen <j@w1.fi> and contributors'];
const HEADINGS: Record<string, string> = {
  MIT: 'MIT License',
  'BSD-3-Clause': 'BSD 3-Clause License',
  'BSD-2-Clause': 'BSD 2-Clause License',
  'Apache-2.0': 'Apache License 2.0',
};

const readText = (file: string): string => fs.readFileSync(tool.resolveSource(file), 'utf8').replace(/\r\n?/g, '\n');
// 元のファイルの文。コメントの中に書かれたものは、行頭の記号だけを外す（生成スクリプトとは別に書く）
function original(file: string, comment?: string): string {
  const lines = readText(file).split('\n');
  return lines.map(line => (comment ? line.replace(/^\s*(\/\*|\/\/|\*) ?/, '') : line).trimEnd()).join('\n');
}
const words = (text: string) => text.replace(/\s+/g, ' ').trim();
// 比べるための形：箇条書きの記号と、BSD の名前・HOLDER／OWNER の違いを消す（生成スクリプトとは別に書く）
const comparable = (text: string) =>
  words(text.replace(/^\s*(\*|-|\d\.)\s+/gm, '').replace(/``|''/g, '"'))
    .replace(/Neither the names? .{1,80}? nor the names/g, 'Neither the name of X nor the names')
    .replace(/COPYRIGHT OWNER/g, 'COPYRIGHT HOLDER');
const partsOf = (heading: string) => LICENSES.sections.filter(section => section.heading === heading).flatMap(section => section.parts);

test('Licenses.json が、今の部品の一覧とライセンスファイルから作り直したものと同じ', () => {
  expect(LICENSES).toEqual(tool.buildLicenses(inventory, components));
});

test('一覧の npm の部品の版が、今入っている版と同じ（違うときは CreateLicenses.js --scan を実行する）', () => {
  for (const item of inventory.npm) {
    const installed = readJson(path.join(ROOT, item.directory, 'package.json'));
    expect(`${item.directory} ${installed.version}`).toBe(`${item.directory} ${item.version}`);
  }
});

test('package.json の dependencies は、すべて一覧に入っている', () => {
  const names = inventory.npm.map((item: { name: string }) => item.name);
  for (const name of Object.keys(readJson(path.join(ROOT, 'package.json')).dependencies)) {
    expect(names).toContain(name);
  }
});

test('どの部品も、ライセンスの本文と、ファイルにある著作権表示が載っている', () => {
  for (const entry of entries) {
    const source = comparable(original(entry.source.file, entry.source.comment));
    const part = partsOf(HEADINGS[entry.license]).find(candidate => source.includes(comparable(candidate.text)));
    expect(`${entry.name} ${part ? 'あり' : 'なし'}`).toBe(`${entry.name} あり`);
    if (!part || entry.license === 'Apache-2.0') {
      continue;
    }
    const shown = part.copyrights.flatMap(item => item.split('\n'));
    if (entry.source.copyright) {
      const file = readText(entry.source.copyrightFile || entry.source.file);
      entry.source.copyright.forEach(line => expect(file).toContain(line));
      expect(shown).toEqual(expect.arrayContaining(entry.source.copyright));
    } else {
      // 冒頭の「Copyright …」の行が、すべて載っている
      const lines = original(entry.source.file, entry.source.comment).split('\n').slice(0, 40).map(line => line.trim());
      const expected = lines.filter(line => /^(\S+ )?Copyright (\([cC]\)|\d{4})/.test(line) && !NOT_IN_ANDROID.includes(line));
      expect(`${entry.name} ${expected.length > 0}`).toBe(`${entry.name} true`);
      expect(shown).toEqual(expect.arrayContaining(expected));
    }
  }
});

test('載せた本文は、どれも元のファイルの文そのまま（改行と字下げも同じ）', () => {
  const sources = [
    ...entries.map(entry => original(entry.source.file, entry.source.comment)),
    ...entries.filter(entry => entry.source.notice).map(entry => readText(entry.source.notice as string)),
    ...components.individual.map((item: Source) => original(item.file, item.comment)),
    readText(components.fullText['Apache-2.0'].file),
  ];
  const statements = components.individual.filter((item: { statement?: string }) => item.statement).map((item: { text: string }) => item.text);
  for (const part of LICENSES.sections.flatMap(section => section.parts)) {
    expect(statements.includes(part.text) || sources.some(source => source.includes(part.text))).toBe(true);
  }
});

test('同じ内容の文章は、重複して載せない', () => {
  const texts = LICENSES.sections.flatMap(section => section.parts).map(part => comparable(part.text));
  expect(new Set(texts).size).toBe(texts.length);
  expect(LICENSES.sections.slice(0, 4).map(section => section.parts.length)).toEqual([1, 2, 2, 2]);
  // 分けて残した BSD は、免責の文に Apple の名前が入っているもの
  for (const heading of ['BSD 3-Clause License', 'BSD 2-Clause License']) {
    expect(partsOf(heading).filter(part => part.text.includes('PROVIDED BY APPLE'))).toHaveLength(1);
  }
});

test('r8brain の作者名が載っている', () => {
  expect(partsOf('MIT License')[0].copyrights).toContain('Sample rate converter designed by Aleksey Vaneev of Voxengo');
});

test('1文だけでよい FreeType と libjpeg-turbo は、ライセンスで決められた文を載せる', () => {
  expect(partsOf('FreeType')).toEqual([{ copyrights: [], text: 'This software is based in part of the work of the FreeType Team.' }]);
  expect(partsOf('libjpeg-turbo')).toEqual([
    { copyrights: [], text: 'This software is based in part on the work of the Independent JPEG Group.' },
  ]);
  expect(words(readText('Texts/FreeType.txt'))).toContain('the software is based in part of the work of the FreeType Team');
  expect(words(readText('Texts/LibJpegIjg.txt'))).toContain(
    'this software is based in part on the work of the Independent JPEG Group',
  );
});

test('OkHttp に付いている NOTICE が載っている', () => {
  expect(partsOf('Apache License 2.0').map(part => part.text)).toContain(readText('Texts/OkHttpNotice.txt').trimEnd());
});

test('見出しは、表示が必須のものだけ', () => {
  expect(LICENSES.sections.map(section => section.heading)).toEqual([
    'MIT License',
    'BSD 3-Clause License',
    'BSD 2-Clause License',
    'Apache License 2.0',
    'OpenSSL',
    'PFFFT',
    'HarfBuzz',
    'dtoa',
    'FreeType',
    'libjpeg-turbo',
  ]);
});

test('決めた種類以外のライセンスや、一覧に無い部品があると、作らずに止まる', () => {
  const npm = [{ ...inventory.npm[0], license: 'GPL-3.0' }];
  expect(() => tool.buildLicenses({ ...inventory, npm }, components)).toThrow('決めた種類以外のライセンス');
  expect(() => tool.buildLicenses({ ...inventory, gradle: ['com.example:unknown:1.0'] }, components)).toThrow('com.example:unknown');
});

test('画面に、すべての見出し・著作権表示・本文が並ぶ', () => {
  const screen = licenseBlocks(LICENSES).map(block => block.text).join('\n');
  for (const section of LICENSES.sections) {
    expect(screen).toContain(section.heading);
    for (const part of section.parts) {
      expect(screen).toContain(part.text);
      part.copyrights.forEach(line => expect(screen).toContain(line));
    }
  }
});

test('Src/Texts に、拡張子だけが違う .json と .ts が無い（Metro が .json の方を読み込んでしまうため）', () => {
  const files: string[] = fs.readdirSync(path.join(ROOT, 'Src', 'Texts'));
  const names = files.map(file => path.parse(file).name);
  expect(names.filter((name, index) => names.indexOf(name) !== index)).toEqual([]);
});
