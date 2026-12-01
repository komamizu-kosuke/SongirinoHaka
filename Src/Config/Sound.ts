/**
 * 音の設定（BGMの種類と音量、フェードの長さ）
 */

// BGMの種類（okyo：読経 / kane：寺の鐘）
// 読経の音源ファイルが無いときは、鐘（ファイルが無ければ合成した鐘の音）を使う
export const BGM_KIND: 'okyo' | 'kane' = 'kane';

// BGMの音量（最大を1とする）。墓地の画面での音量
export const BGM_VOLUME = 0.3;

// 場面ごとの音量の倍率（BGM_VOLUME にかける）
export const BGM_LEVELS = {
  // 墓地の画面（画面1・3・4・7、供養、墓じまい完了）
  graveyard: 1,
  // 墓じまいの確認（少し下げる）
  confirm: 0.6,
  // サイドバーを開いているとき（さらに小さく）
  quiet: 0.3,
  // 入力画面・このアプリについて・利用規約など（止める）
  off: 0,
} as const;

export type BgmLevel = keyof typeof BGM_LEVELS;

// 再生を始めるときのフェードイン（秒）
export const BGM_FADE_IN_SEC = 2;
// 止めるとき（画面を離れるとき）のフェードアウト（秒）
export const BGM_FADE_OUT_SEC = 1;
// 音量を変えるとき（場面の切り替え・ダッキング）の時間（秒）
export const BGM_CHANGE_SEC = 0.4;
// お鈴が鳴っている間、BGMを下げる時間（ミリ秒）と倍率
export const BELL_DUCK_MS = 5000;
export const BELL_DUCK_RATIO = 0.5;

// 合成した鐘の音を鳴らす間隔（秒、この範囲でばらつかせる）
export const SYNTH_BELL_INTERVAL_SEC = { min: 8, max: 12 };
