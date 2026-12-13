/**
 * BGMの見張り（startBgmService）のテスト：アプリを閉じて、開き直したとき
 * 「アプリを終了」や端末の戻るで閉じても JavaScript の値は残ることがあるので、
 * 開き直したら必ず鐘と音の処理が再開することを確かめる
 */

import { AppState } from 'react-native';

const mockStart = jest.fn();
const mockResume = jest.fn();
let mockBgmEnabled = true;

jest.mock('react-native-audio-api', () => ({
  AudioManager: {
    observeAudioInterruptions: () => undefined,
    addSystemEventListener: () => ({ remove: () => undefined }),
  },
}));
jest.mock('../Src/Data/AppData', () => ({
  getSettings: () => ({ getBgmEnabled: () => mockBgmEnabled }),
}));
jest.mock('../Src/Audio/BellMix', () => ({
  readSystemVolume: () => 1,
  bellLayerGains: () => ({ low: 1, high: 0 }),
}));
jest.mock('../Src/Audio/BellDesign', () => ({
  peakOf: () => 0.1,
  renderBellSamples: () => new Float32Array(8),
  renderBellHighSamples: () => new Float32Array(8),
}));
jest.mock('../Src/Audio/AudioEngine', () => {
  const param = {
    cancelScheduledValues: () => undefined,
    setValueAtTime: () => undefined,
    cancelAndHoldAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
  };
  const node = () => ({ gain: param, connect: () => undefined, disconnect: () => undefined });
  const ctx = {
    currentTime: 0,
    sampleRate: 8000,
    createGain: node,
    createBuffer: () => ({ duration: 7, copyToChannel: () => undefined }),
    createBufferSource: () => ({ ...node(), start: () => mockStart(), stop: () => undefined }),
  };
  return {
    getAudio: () => ({ ctx, bgmBus: node(), seBus: node() }),
    loadSound: async () => null,
    resumeAudio: () => mockResume(),
    suspendAudio: () => undefined,
  };
});

import { setBgmRoute, startBgmService } from '../Src/Audio/Bgm';

let notify: (st: string) => void = () => undefined;
const appState = AppState as unknown as { currentState: string };
const originalState = appState.currentState;

beforeEach(() => {
  jest.useFakeTimers();
  mockStart.mockClear();
  mockResume.mockClear();
  mockBgmEnabled = true;
  appState.currentState = 'active';
  jest.spyOn(AppState, 'addEventListener').mockImplementation(((_: string, f: (st: string) => void) => {
    notify = f;
    return { remove: () => undefined };
  }) as never);
});

afterEach(() => {
  appState.currentState = originalState;
  jest.restoreAllMocks();
  jest.useRealTimers();
});

// 墓地の画面で鐘が流れている状態から、アプリを閉じる（裏に回ってから、画面が片付けられる）
function openAndClose() {
  const stop = startBgmService();
  setBgmRoute('Home');
  notify('background');
  stop();
  mockStart.mockClear();
  mockResume.mockClear();
}

test('閉じて開き直すと、前面に戻った知らせが来なくても鐘が鳴る', () => {
  openAndClose();
  const stop = startBgmService();
  // 画面が決まる前は、前回の画面の記録で鳴らし始めない
  expect(mockStart).not.toHaveBeenCalled();
  setBgmRoute('Home');
  expect(mockResume).toHaveBeenCalled();
  expect(mockStart).toHaveBeenCalled();
  stop();
});

test('BGMがオフでも、お鈴とボタンの音のために音の処理を再開する', () => {
  openAndClose();
  mockBgmEnabled = false;
  const stop = startBgmService();
  setBgmRoute('Home');
  expect(mockResume).toHaveBeenCalled();
  expect(mockStart).not.toHaveBeenCalled();
  stop();
});

test('裏にある間は鳴らさず、前面に来たら鳴る', () => {
  openAndClose();
  appState.currentState = 'background';
  const stop = startBgmService();
  setBgmRoute('Home');
  expect(mockStart).not.toHaveBeenCalled();
  notify('active');
  expect(mockStart).toHaveBeenCalled();
  stop();
});
