/**
 * 画面遷移の型
 * サイドバー（Drawer）の中に、画面を積み重ねるスタックを1つ入れる
 */

import type { NavigatorScreenParams } from '@react-navigation/native';

export type MainStackParamList = {
  // 起動時の振り分け（利用規約の同意 → 画面1 か 画面7）
  Boot: undefined;
  // 利用規約（consent：初回起動時の同意 / read：サイドバーから読む）
  Terms: { mode: 'consent' | 'read' };
  // このアプリについて
  About: undefined;
  // ライセンス（このアプリについて から開く）
  Licenses: undefined;
  // プライバシーポリシー
  PrivacyPolicy: undefined;
  // 1 初期画面
  Start: undefined;
  // 7 再訪時の初期画面
  Home: undefined;
  // 2 墓を作成
  GraveCreate: undefined;
  // 3 墓が建つ
  GraveBuilt: { graveId: string };
  // 4 お参り
  // autoStart：開いたらすぐにお参り（線香・お鈴・合掌）を始める
  Visit: { graveId: string; autoStart?: boolean };
  // 6-1 墓じまい選択（下から出るシート）
  CloseGrave: undefined;
  // 墓じまいの前の供養（10秒）。終わったら墓を削除して 6-2 へ
  Memorial: { graveId: string };
  // 6-2 墓じまい完了
  CloseGraveDone: { productName: string; remaining: number };
};

export type RootDrawerParamList = {
  Main: NavigatorScreenParams<MainStackParamList>;
};
