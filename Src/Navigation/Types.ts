/**
 * 画面遷移の型
 * サイドバー（Drawer）の中に、画面を積み重ねるスタックを1つ入れる
 */

import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainStackParamList = {
  // 1 初期画面
  Start: undefined;
  // 2 墓を作成
  GraveCreate: undefined;
  // 3 墓が建つ
  GraveBuilt: { graveId: string };
  // 4 お参り
  Visit: { graveId: string };
};

export type RootDrawerParamList = {
  Main: NavigatorScreenParams<MainStackParamList>;
};
