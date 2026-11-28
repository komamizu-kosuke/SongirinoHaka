/**
 * 損切りの墓 アプリの入口
 * 手順4の時点では、ひな形の初期画面を外した仮の表示だけを置く
 */

import { StatusBar, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

function App() {
  return (
    // サイドバーのスワイプなどのため、ジェスチャーのルート部品で全体を囲む
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <View style={styles.container}>
          <Text style={styles.title}>損切りの墓</Text>
        </View>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0a0a0c',
  },
  title: {
    color: '#c9b78a',
    fontSize: 22,
    letterSpacing: 8,
    fontFamily: 'serif',
  },
});

export default App;
