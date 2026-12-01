/**
 * BGMの決まり（どの画面で、どの音量で流すか）
 * 音を鳴らす部品に依存しないので、テストでそのまま確かめられる
 */

import { BELL_DUCK_RATIO, BGM_LEVELS, BGM_VOLUME, type BgmLevel } from '../Config/Sound';

// 画面ごとの音量の段階
// - 墓地の画面（画面1・3・4・7）と、供養・墓じまい完了：流す
// - 墓じまいの確認（6-1）：少し下げる
// - 墓を作成（画面2）・このアプリについて・利用規約・プライバシーポリシー・起動：止める
const ROUTE_LEVELS: Record<string, BgmLevel> = {
  Start: 'graveyard',
  Home: 'graveyard',
  GraveBuilt: 'graveyard',
  Visit: 'graveyard',
  Memorial: 'graveyard',
  CloseGraveDone: 'graveyard',
  CloseGrave: 'confirm',
  GraveCreate: 'off',
  About: 'off',
  Terms: 'off',
  PrivacyPolicy: 'off',
  Boot: 'off',
};

export function bgmLevelForRoute(routeName: string | undefined, sidebarOpen: boolean): BgmLevel {
  const level = (routeName && ROUTE_LEVELS[routeName]) || 'off';
  // サイドバーを開いているときは、流れていればさらに小さくする
  if (sidebarOpen && level !== 'off') {
    return 'quiet';
  }
  return level;
}

export type BgmState = {
  // 設定のBGMオン／オフ
  enabled: boolean;
  // アプリが前面にあるか
  appActive: boolean;
  // 電話の着信など、ほかのアプリが音を使っているか
  interrupted: boolean;
  level: BgmLevel;
  // お鈴が鳴っている間か
  ducked: boolean;
};

// 今の状態でのBGMの音量（0なら止める）
export function bgmTargetVolume(st: BgmState): number {
  if (!st.enabled || !st.appActive || st.interrupted) {
    return 0;
  }
  const base = BGM_VOLUME * BGM_LEVELS[st.level];
  return st.ducked ? base * BELL_DUCK_RATIO : base;
}
