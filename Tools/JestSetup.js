/**
 * Jest の共通の準備
 *
 * Reanimated 4.8 が用意しているテスト用の部品（react-native-reanimated/mock）は、
 * この構成の Jest では端末用のファイルを読み込んでしまい起動できない。
 * そのため、このアプリが使う機能だけを持つ、最小限の代わりの部品に置き換える。
 * 使う機能を増やしたときは、ここにも足す。
 */

/* global jest */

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
  };
});
