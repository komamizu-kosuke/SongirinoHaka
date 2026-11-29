/**
 * 画面遷移の全体
 * - サイドバー：React Navigation の Drawer（中身は手順8の後半で作る。今は枠だけ）
 * - 画面：React Navigation のスタック（1 初期画面 → 2 墓を作成 → 3 墓が建つ → 4 お参り）
 */

import { createNavigationContainerRef, DarkTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createDrawerNavigator } from '@react-navigation/drawer';
import type { ReactNode } from 'react';
import { COLORS } from '../Theme/Colors';
import { useViewport } from '../Theme/Viewport';
import { StartScreen } from '../Screens/StartScreen';
import { GraveCreateScreen } from '../Screens/GraveCreateScreen';
import { GraveBuiltScreen } from '../Screens/GraveBuiltScreen';
import { VisitScreen } from '../Screens/VisitScreen';
import { SidebarPlaceholder } from './SidebarPlaceholder';
import type { MainStackParamList, RootDrawerParamList } from './Types';

export const navigationRef = createNavigationContainerRef<RootDrawerParamList>();

// 初期画面に戻す（開発用の機能でデータを変えたあとなど）
export function resetToStart(): void {
  if (navigationRef.isReady()) {
    navigationRef.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Start' } }] });
  }
}

const Stack = createNativeStackNavigator<MainStackParamList>();
const Drawer = createDrawerNavigator<RootDrawerParamList>();

const THEME: Theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: COLORS.background, card: COLORS.background },
};

function MainStack() {
  return (
    <Stack.Navigator
      initialRouteName="Start"
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        contentStyle: { backgroundColor: COLORS.background },
      }}
    >
      <Stack.Screen name="Start" component={StartScreen} />
      <Stack.Screen name="GraveCreate" component={GraveCreateScreen} />
      <Stack.Screen name="GraveBuilt" component={GraveBuiltScreen} />
      <Stack.Screen name="Visit" component={VisitScreen} />
    </Stack.Navigator>
  );
}

export function RootNavigator({ children }: { children?: ReactNode }) {
  const viewport = useViewport();
  return (
    <NavigationContainer ref={navigationRef} theme={THEME}>
      <Drawer.Navigator
        drawerContent={SidebarPlaceholder}
        screenOptions={{
          headerShown: false,
          drawerType: 'front',
          overlayColor: 'rgba(0,0,0,0.6)',
          drawerStyle: {
            backgroundColor: COLORS.background,
            width: Math.min(320, 300 * viewport.scale),
            borderRightWidth: 1,
            borderRightColor: COLORS.panelBorder,
          },
        }}
      >
        <Drawer.Screen name="Main" component={MainStack} />
      </Drawer.Navigator>
      {children}
    </NavigationContainer>
  );
}
