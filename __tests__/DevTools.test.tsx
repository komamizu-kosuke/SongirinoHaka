/**
 * 開発用ツールの切り替え（Src/Config/DevTools.ts）のテスト
 * - 初期値はオフ
 * - 「DEV」のボタンと開発用のログは、開発版で、かつ設定がオンのときだけ出る
 * - リリース版（__DEV__ が false）では、設定に関係なく出ない
 */

import { DEV_TOOLS_ENABLED } from '../Src/Config/DevTools';

// Node.js の型は入れていないので、使う分だけ形を書く
type Entry = { name: string; isDirectory: () => boolean };
type Fs = { readdirSync: (dir: string, o: { withFileTypes: true }) => Entry[]; readFileSync: (p: string, e: 'utf8') => string };
type Path = { join: (...p: string[]) => string; basename: (p: string) => string };
declare const __dirname: string;
const fs = require('fs') as Fs;
const path = require('path') as Path;

type DevGlobal = { __DEV__: boolean };
const devGlobal = globalThis as unknown as DevGlobal;

const CASES: { dev: boolean; enabled: boolean; shown: boolean }[] = [
  { dev: true, enabled: true, shown: true },
  { dev: true, enabled: false, shown: false },
  { dev: false, enabled: true, shown: false },
  { dev: false, enabled: false, shown: false },
];

afterEach(() => {
  devGlobal.__DEV__ = true;
  jest.restoreAllMocks();
  jest.resetModules();
});

test('初期値はオフ', () => {
  expect(DEV_TOOLS_ENABLED).toBe(false);
});

test.each(CASES)('DEVのボタン：__DEV__=$dev・設定=$enabled → 表示=$shown', async ({ dev, enabled, shown }) => {
  jest.resetModules();
  jest.doMock('../Src/Config/DevTools', () => ({ DEV_TOOLS_ENABLED: enabled }));
  // 画面の中身ではなく、パネルを渡しているかだけを見る
  jest.doMock('../Src/Navigation/RootNavigator', () => ({
    RootNavigator: ({ children }: { children?: unknown }) => children ?? null,
  }));
  jest.doMock('../Src/Audio/Bgm', () => ({ startBgmService: () => () => undefined }));
  // 余白の大きさが決まるまで中身を出さない部品なので、決まった大きさを返すテスト用の部品に替える
  jest.doMock('react-native-safe-area-context', () => require('react-native-safe-area-context/jest/mock').default);
  const React = require('react');
  const Renderer = require('react-test-renderer');
  // ライブラリの読み込みは開発版のまま済ませ、アプリの入口だけを __DEV__ を変えて読み込む
  require('react-native-gesture-handler');
  require('../Src/Graveyard/TimeOfDay');
  devGlobal.__DEV__ = dev;
  const App = require('../App').default;
  devGlobal.__DEV__ = true;

  let renderer: { root: { findAll: (f: (n: { props: Record<string, unknown> }) => boolean) => unknown[] }; unmount: () => void };
  await Renderer.act(() => {
    renderer = Renderer.create(React.createElement(App));
  });
  const found = renderer!.root.findAll(n => n.props.accessibilityLabel === '開発用のパネルを開く');
  expect(found.length > 0).toBe(shown);
  await Renderer.act(() => renderer.unmount());
});

test.each(CASES)('開発用のログ：__DEV__=$dev・設定=$enabled → 出力=$shown', ({ dev, enabled, shown }) => {
  jest.resetModules();
  jest.doMock('../Src/Config/DevTools', () => ({ DEV_TOOLS_ENABLED: enabled }));
  jest.doMock('../Src/Audio/Bgm', () => ({ duckBgm: () => undefined }));
  jest.doMock('../Src/Audio/AudioEngine', () => ({
    getAudio: () => {
      throw new Error('テスト用のエラー');
    },
  }));
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  const { playSe } = require('../Src/Audio/Se');
  devGlobal.__DEV__ = dev;
  playSe('tap');
  expect(warn.mock.calls.length > 0).toBe(shown);
});

// コメントを除いたコードに出てくる __DEV__ は、必ず設定と組み合わせる
test('__DEV__ だけで開発用の処理を出している場所がない', () => {
  const root = path.join(__dirname, '..');
  const files = [path.join(root, 'App.tsx')];
  const walk = (dir: string) =>
    fs.readdirSync(dir, { withFileTypes: true }).forEach(e => {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) {
        walk(p);
      } else if (/\.tsx?$/.test(e.name)) {
        files.push(p);
      }
    });
  walk(path.join(root, 'Src'));
  const bad = files.flatMap(f =>
    fs
      .readFileSync(f, 'utf8')
      .split(/\r?\n/)
      .filter(l => !/^\s*(\/\/|\/?\*)/.test(l) && l.includes('__DEV__') && !l.includes('__DEV__ && DEV_TOOLS_ENABLED'))
      .map(l => `${path.basename(f)}: ${l.trim()}`),
  );
  expect(bad).toEqual([]);
});
