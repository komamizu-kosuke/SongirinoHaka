/**
 * 起動時の振り分け（起動画面と同じ色の画面のまま、すぐに次の画面へ入れ替える）
 * 利用規約に未同意なら利用規約、墓が0基なら画面1、1基以上なら画面7
 */

import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { resetToEntry } from '../Navigation/NavigationRef';
import { COLORS } from '../Theme/Colors';

export function BootScreen() {
  useEffect(() => {
    resetToEntry(true);
  }, []);
  return <View style={styles.root} />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.splash,
  },
});
