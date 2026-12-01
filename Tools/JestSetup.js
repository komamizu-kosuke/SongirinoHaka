/**
 * Jest の共通の準備
 *
 * Reanimated 4.8 が用意しているテスト用の部品（react-native-reanimated/mock）は、
 * この構成の Jest では端末用のファイルを読み込んでしまい起動できない。
 * そのため、このアプリが使う機能だけを持つ、最小限の代わりの部品に置き換える。
 * 使う機能を増やしたときは、ここにも足す。
 */

/* global jest */

// ---- ネイティブの保存先・音のライブラリ（Jest では動かないので、何もしない代わりの部品にする） ----
// データの処理そのものは、TestSupport のメモリ上の部品で別にテストしている

// アプリ設定（MMKV）：メモリ上に持つだけ
jest.mock('react-native-mmkv', () => ({
  createMMKV: () => {
    const values = new Map();
    return {
      getString: key => (typeof values.get(key) === 'string' ? values.get(key) : undefined),
      getNumber: key => (typeof values.get(key) === 'number' ? values.get(key) : undefined),
      getBoolean: key => (typeof values.get(key) === 'boolean' ? values.get(key) : undefined),
      set: (key, value) => values.set(key, value),
      remove: key => values.delete(key),
    };
  },
}));

// データベース（op-sqlite）：どのSQLにも空の結果を返す
jest.mock('@op-engineering/op-sqlite', () => {
  const empty = async () => ({ rows: [], rowsAffected: 0 });
  return {
    open: () => ({
      execute: empty,
      transaction: async fn => fn({ execute: empty }),
    }),
  };
});

// 音（react-native-audio-api）：鳴らさない（AudioContext を作ろうとすると失敗し、アプリ側は無音で続ける）
jest.mock('react-native-audio-api', () => ({
  AudioContext: class {
    constructor() {
      throw new Error('Jest では音を出さない');
    }
  },
  decodeAudioData: async () => null,
  AudioManager: {
    observeAudioInterruptions: () => {},
    addSystemEventListener: () => ({ remove: () => {} }),
  },
}));

jest.mock('react-native-reanimated', () => {
  // 共有値の代わり（値を持つだけ）
  const makeShared = value => ({
    value,
    get: () => value,
    set: v => {
      value = typeof v === 'function' ? v(value) : v;
    },
  });
  return {
    __esModule: true,
    // react-native-gesture-handler が読み込み時に使う
    default: { createAnimatedComponent: component => component },
    useSharedValue: initial => makeShared(initial),
    useDerivedValue: compute => makeShared(compute()),
    // 毎フレームの処理：Jest では動かさない
    useFrameCallback: () => ({ setActive: () => {}, isActive: false, callbackId: -1 }),
  };
});
