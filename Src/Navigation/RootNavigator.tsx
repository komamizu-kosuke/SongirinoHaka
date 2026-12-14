/**
 * 画面遷移の全体
 * - サイドバー：React Navigation の Drawer（画面5）
 * - 画面：React Navigation のスタック
 *   起動 → （利用規約の同意）→ 画面1 か 画面7 → 2 墓を作成 → 3 墓が建つ → 4 お参り
 *   サイドバーから → 6-1 墓じまい選択 → 6-2 墓じまい完了 → 起動時と同じ振り分け
 */

import { DarkTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { setBgmRoute } from '../Audio/Bgm';
import { SidebarBackdrop } from '../Components/SidebarBackdrop';
import { COLORS } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';
import { AboutScreen } from '../Screens/AboutScreen';
import { BootScreen } from '../Screens/BootScreen';
import { CloseGraveDoneScreen } from '../Screens/CloseGraveDoneScreen';
import { CloseGraveScreen } from '../Screens/CloseGraveScreen';
import { GraveBuiltScreen } from '../Screens/GraveBuiltScreen';
import { GraveCreateScreen } from '../Screens/GraveCreateScreen';
import { HomeScreen } from '../Screens/HomeScreen';
import { LicensesScreen } from '../Screens/LicensesScreen';
import { MemorialScreen } from '../Screens/MemorialScreen';
import { PrivacyPolicyScreen } from '../Screens/PrivacyPolicyScreen';
import { Sidebar } from '../Screens/Sidebar';
import { StartScreen } from '../Screens/StartScreen';
import { TermsScreen } from '../Screens/TermsScreen';
import { VisitScreen } from '../Screens/VisitScreen';
import { navigationRef } from './NavigationRef';
import type { MainStackParamList, RootDrawerParamList } from './Types';

const Stack = createNativeStackNavigator<MainStackParamList>();
const Drawer = createDrawerNavigator<RootDrawerParamList>();

const THEME: Theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: COLORS.background, card: COLORS.background },
};

function MainStack() {
  return (
    <Stack.Navigator
      initialRouteName="Boot"
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="Boot" component={BootScreen} />
      <Stack.Screen name="Terms" component={TermsScreen} />
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="Licenses" component={LicensesScreen} />
      <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} />
      <Stack.Screen name="Start" component={StartScreen} />
      <Stack.Screen name="Home" component={HomeScreen} />
      <Stack.Screen name="GraveCreate" component={GraveCreateScreen} />
      <Stack.Screen name="GraveBuilt" component={GraveBuiltScreen} />
      {/* 墓ごとに別の画面にする（同じ画面を使い回すと、前の墓にお参りが記録されてしまうため） */}
      <Stack.Screen name="Visit" component={VisitScreen} getId={({ params }) => params.graveId} />
      {/* 墓じまい選択は、前の画面の上に重ねて、下からシートを出す */}
      <Stack.Screen
        name="CloseGrave"
        component={CloseGraveScreen}
        options={{ presentation: 'transparentModal', animation: 'fade', contentStyle: { backgroundColor: 'transparent' } }}
      />
      <Stack.Screen name="Memorial" component={MemorialScreen} getId={({ params }) => params.graveId} />
      <Stack.Screen name="CloseGraveDone" component={CloseGraveDoneScreen} />
    </Stack.Navigator>
  );
}

export function RootNavigator({ children }: { children?: ReactNode }) {
  const viewport = useViewport();
  return (
    <NavigationContainer
      ref={navigationRef}
      theme={THEME}
      // 今の画面をBGMに知らせる（墓地の画面では流し、入力画面などでは止める）
      onReady={() => setBgmRoute(navigationRef.getCurrentRoute()?.name)}
      onStateChange={() => setBgmRoute(navigationRef.getCurrentRoute()?.name)}
    >
      <Drawer.Navigator
        drawerContent={props => <Sidebar {...props} />}
        screenOptions={{
          headerShown: false,
          drawerType: 'front',
          // Drawer が用意している後ろの幕は、触ると Android のタッチ音が鳴るので消す（代わりは SidebarBackdrop）
          overlayStyle: styles.hiddenOverlay,
          drawerStyle: {
            backgroundColor: COLORS.background,
            width: Math.min(340, 310 * viewport.scale),
            borderRightWidth: 1,
            borderRightColor: COLORS.panelBorder,
          },
        }}
      >
        <Drawer.Screen name="Main" component={MainScreen} />
      </Drawer.Navigator>
      {children}
    </NavigationContainer>
  );
}

// 画面のスタックと、サイドバーを開いているときの後ろの幕
function MainScreen() {
  return (
    <View style={styles.flex}>
      <MainStack />
      <SidebarBackdrop />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  hiddenOverlay: {
    display: 'none',
  },
});
