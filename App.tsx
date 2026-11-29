/**
 * 損切りの墓 アプリの入口
 * 手順6の時点では、墓地の描画の試作画面を表示する
 */

import { StatusBar, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GraveyardPreviewScreen } from './Src/Dev/GraveyardPreviewScreen';
import { useTimeOfDayTicker } from './Src/Graveyard/TimeOfDay';

function App() {
  // 時計（時間帯の自動切り替え）はアプリ全体でここだけで進める
  useTimeOfDayTicker();

  return (
    // サイドバーのスワイプなどのため、ジェスチャーのルート部品で全体を囲む
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <GraveyardPreviewScreen />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

export default App;
