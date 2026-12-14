/**
 * BGMの鳴り方のテスト：音のエンジンへの命令（鳴らす・止める・音量を動かす）を、時刻つきで全部記録して確かめる
 * - 鐘は1秒後に始まり、10秒おき。スマホの音量が小さいときは「チーン」
 * - お鈴の間・場面の切り替え・オフ・裏に回ったとき・着信のときの、音量と止め方
 * - 音源ファイルがあるときのループと、読めないときの代わりの鐘
 */

import { AppState } from 'react-native';
import type { SoundSource } from '../Src/Assets/Sounds/SoundFiles';

// 音のエンジンへの命令の記録（「秒 命令」）
const mockLog: string[] = [];
let mockT0 = 0;
let mockVolume = 1;
let mockSetting = true;
let mockLoaded: unknown = null;
const mockFiles: { bgmOkyo: SoundSource; bgmKane: SoundSource } = { bgmOkyo: null, bgmKane: null };
const mockNow = () => (Date.now() - mockT0) / 1000;
const mockWrite = (text: string) => mockLog.push(`${mockNow().toFixed(2)} ${text}`);
let mockInterruption: (e: { type: string }) => void = () => undefined;

jest.mock('react-native-audio-api', () => ({
  AudioManager: {
    observeAudioInterruptions: (v: unknown) => mockWrite(`focus ${v}`),
    addSystemEventListener: (_: string, fn: typeof mockInterruption) => {
      mockInterruption = fn;
      return { remove: () => mockWrite('focus listener removed') };
    },
    getSystemVolume: () => mockVolume,
  },
}));
jest.mock('../Src/Config/DevTools', () => ({ DEV_TOOLS_ENABLED: true }));
jest.mock('../Src/Assets/Sounds/SoundFiles', () => ({ SOUND_FILES: mockFiles }));
jest.mock('../Src/Data/AppData', () => ({
  getSettings: () => ({
    getBgmEnabled: () => mockSetting,
    setBgmEnabled: (v: boolean) => {
      mockSetting = v;
    },
  }),
}));
jest.mock('../Src/Audio/BellDesign', () => ({
  peakOf: () => 0.5,
  renderBellSamples: () => new Float32Array(1),
  renderBellHighSamples: () => new Float32Array(2),
}));
jest.mock('../Src/Audio/AudioEngine', () => {
  const param = (name: string) => ({
    cancelScheduledValues: (at: number) => mockWrite(`${name} cancel@${at.toFixed(2)}`),
    setValueAtTime: (v: number, at: number) => mockWrite(`${name} set ${v.toFixed(3)}@${at.toFixed(2)}`),
    cancelAndHoldAtTime: (at: number) => mockWrite(`${name} hold@${at.toFixed(2)}`),
    linearRampToValueAtTime: (v: number, at: number) => mockWrite(`${name} ramp ${v.toFixed(3)}@${at.toFixed(2)}`),
  });
  let count = 0;
  const bgmBus = { name: 'bus', gain: param('bus') };
  const ctx = {
    get currentTime() {
      return mockNow();
    },
    sampleRate: 8000,
    createBuffer: (_: number, length: number) => ({
      name: length === 1 ? 'ゴーン' : 'チーン',
      duration: 7,
      copyToChannel: () => undefined,
    }),
    createGain: () => {
      const name = `gain${++count}`;
      return {
        name,
        gain: param(name),
        connect: (to: { name: string }) => mockWrite(`${name} -> ${to.name}`),
        disconnect: () => mockWrite(`${name} disconnect`),
      };
    },
    createBufferSource: () => {
      const name = `source${++count}`;
      const node = {
        name,
        buffer: null as { name: string } | null,
        loop: false,
        connect: (to: { name: string }) => mockWrite(`${name} -> ${to.name}`),
        disconnect: () => mockWrite(`${name} disconnect`),
        start: (at?: number) =>
          mockWrite(`${name} start ${node.buffer?.name}${node.loop ? ' loop' : ''}@${at === undefined ? 'now' : at.toFixed(2)}`),
        stop: () => mockWrite(`${name} stop`),
      };
      return node;
    },
  };
  return {
    getAudio: () => ({ ctx, bgmBus }),
    loadSound: async () => mockLoaded,
    resumeAudio: () => mockWrite('resume'),
    suspendAudio: () => mockWrite('suspend'),
  };
});

let bgm: typeof import('../Src/Audio/Bgm');
let stop: () => void;
let changeApp: (st: string) => void = () => undefined;
const appState = AppState as unknown as { currentState: string };
const originalState = appState.currentState;

// 0.1秒ずつ時間を進める（音源ファイルの読み込みが終わるのも待つ）
const wait = async (seconds: number) => {
  for (let i = 0; i < Math.round(seconds * 10); i++) {
    jest.advanceTimersByTime(100);
    await Promise.resolve();
  }
};
// 記録から、その命令だけを取り出す
const only = (pattern: RegExp) => mockLog.filter(line => pattern.test(line));
// 鳴らした音と時刻（例：「ゴーン@1.00」）
const strikes = () => only(/ start /).map(line => line.replace(/.* start /, ''));
// 最後に決めたBGMの音量（例：「0.900@2.00」）
const lastRamp = () => only(/ bus ramp /).pop()?.replace(/.* ramp /, '');

const open = async () => {
  bgm = require('../Src/Audio/Bgm');
  stop = bgm.startBgmService();
  await wait(0.1);
  mockT0 = Date.now();
  mockLog.length = 0;
  bgm.setBgmRoute('Home');
};

beforeEach(() => {
  jest.resetModules();
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 11, 14, 12, 0, 0));
  mockT0 = Date.now();
  mockLog.length = 0;
  mockVolume = 1;
  mockSetting = true;
  mockLoaded = null;
  mockFiles.bgmOkyo = null;
  mockFiles.bgmKane = null;
  appState.currentState = 'active';
  jest.spyOn(console, 'log').mockImplementation((text: string) => {
    mockWrite(text);
  });
  jest.spyOn(require('react-native').AppState, 'addEventListener').mockImplementation(((_: string, fn: typeof changeApp) => {
    changeApp = fn;
    return { remove: () => mockWrite('app listener removed') };
  }) as never);
  require('react-native').AppState.currentState = 'active';
});

afterEach(async () => {
  stop();
  await wait(1);
  appState.currentState = originalState;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('鐘は1秒後に始まり、10秒おきに鳴る。最初だけ2秒かけて大きくする', async () => {
  await open();
  expect(only(/resume/)).toHaveLength(1);
  expect(lastRamp()).toBe('0.900@2.00');
  await wait(35);
  expect(strikes()).toEqual(['ゴーン@1.00', 'ゴーン@11.00', 'ゴーン@21.00', 'ゴーン@31.00']);
  expect(only(/ bus ramp /)).toHaveLength(1);
  // 鳴り終わった鐘は片付ける
  expect(only(/source\d+ disconnect/)).toHaveLength(3);
});

test('スマホの音量は鐘を鳴らすたびに読み、小さいときは「チーン」にする', async () => {
  await open();
  await wait(5);
  mockVolume = 0.2;
  await wait(10);
  mockVolume = 0.4;
  await wait(10);
  expect(strikes()).toEqual(['ゴーン@1.00', 'チーン@11.00', 'ゴーン@21.00']);
});

test('処理が長く止まったあとは、過ぎた鐘をまとめて鳴らさず、少し先から鳴らし直す', async () => {
  await open();
  await wait(2);
  jest.setSystemTime(Date.now() + 25000);
  await wait(1);
  expect(strikes()).toHaveLength(2);
  const at = Number(strikes()[1].split('@')[1]);
  expect(at).toBeGreaterThan(27);
  expect(at).toBeLessThan(28);
});

test('お鈴の間は5秒だけ音量を下げる。続けて鳴らすと、最後のお鈴から5秒', async () => {
  await open();
  await wait(3);
  bgm.duckBgm();
  expect(lastRamp()).toBe('0.270@3.40');
  await wait(2);
  bgm.duckBgm();
  await wait(4.5);
  expect(lastRamp()).toBe('0.270@5.40');
  await wait(1);
  expect(lastRamp()).toBe('0.900@10.40');
  // 鐘のリズムは変わらない
  expect(strikes()).toEqual(['ゴーン@1.00', 'ゴーン@11.00']);
});

test('墓じまいの確認では少し下げ、文書の画面では1秒で消して、戻ると最初から鳴る', async () => {
  await open();
  await wait(3);
  bgm.setBgmRoute('CloseGrave');
  expect(lastRamp()).toBe('0.540@3.40');
  await wait(1);
  bgm.setBgmRoute('About');
  expect(lastRamp()).toBe('0.000@5.00');
  expect(only(/focus/).pop()).toContain('focus false');
  // 鳴っている余韻は、音量が0になってから止める
  expect(only(/ stop$/)).toEqual([]);
  await wait(1.5);
  expect(only(/ stop$/)).toHaveLength(1);
  await wait(20);
  expect(strikes()).toHaveLength(1);
  bgm.setBgmRoute('Home');
  await wait(2);
  expect(strikes()).toEqual(['ゴーン@1.00', 'ゴーン@26.50']);
});

test('まだ鳴っていない鐘は、止めるとすぐに取り消す', async () => {
  await open();
  await wait(0.5);
  bgm.setBgmRoute('Terms');
  expect(only(/ stop$/)).toHaveLength(1);
});

test('BGMをオフにすると止まって設定に残り、オンにすると鳴る', async () => {
  await open();
  await wait(2);
  bgm.setBgmEnabled(false);
  expect(mockSetting).toBe(false);
  expect(lastRamp()).toBe('0.000@3.00');
  await wait(20);
  expect(strikes()).toHaveLength(1);
  bgm.setBgmEnabled(true);
  await wait(2);
  expect(strikes()).toHaveLength(2);
});

test('裏に回るとすぐに止め、戻ると再開する', async () => {
  await open();
  await wait(2);
  changeApp('background');
  expect(lastRamp()).toBe('0.000@2.05');
  expect(only(/suspend/)).toHaveLength(1);
  await wait(20);
  expect(strikes()).toHaveLength(1);
  changeApp('active');
  await wait(2);
  expect(strikes()).toEqual(['ゴーン@1.00', 'ゴーン@23.00']);
});

test('着信の間は止め、終わりを知るためにフォーカスは持ち続ける', async () => {
  await open();
  await wait(2);
  mockInterruption({ type: 'began' });
  expect(lastRamp()).toBe('0.000@3.00');
  expect(only(/focus/)).toHaveLength(1);
  await wait(20);
  expect(strikes()).toHaveLength(1);
  mockInterruption({ type: 'ended' });
  await wait(2);
  expect(strikes()).toHaveLength(2);
});

test('音源ファイルがあるときは、それをループで流す。止めるときは音量が0になってから', async () => {
  mockFiles.bgmKane = 7;
  mockLoaded = { name: 'ファイル', duration: 60 };
  await open();
  await wait(2);
  expect(strikes()).toEqual(['ファイル loop@now']);
  bgm.setBgmRoute('About');
  expect(only(/ stop$/)).toEqual([]);
  await wait(1.5);
  expect(only(/ stop$/)).toHaveLength(1);
});

test('音源ファイルが読めないときは、合成した鐘で代用し、止めると鳴らない', async () => {
  mockFiles.bgmKane = 7;
  await open();
  await wait(12);
  expect(strikes()).toHaveLength(2);
  bgm.setBgmRoute('About');
  await wait(20);
  expect(strikes()).toHaveLength(2);
});

test('音源ファイルを読み込んでいる間に止めたら、あとから鳴り出さない', async () => {
  mockFiles.bgmKane = 7;
  mockLoaded = { name: 'ファイル', duration: 60 };
  await open();
  bgm.setBgmRoute('About');
  await wait(5);
  mockLog.length = 0;
  // 流し始めてすぐ（読み込みが終わる前）に止める
  bgm.setBgmRoute('Home');
  bgm.setBgmRoute('About');
  await wait(5);
  expect(strikes()).toEqual([]);
});
