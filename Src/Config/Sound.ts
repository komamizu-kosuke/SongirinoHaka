/**
 * 音の設定（BGMの種類と音量、鐘を鳴らす間隔、フェードの長さ）
 */

// BGMの種類（okyo：読経 / kane：寺の鐘）
// 読経の音源ファイルが無いときは、鐘（ファイルが無ければ合成した鐘の音）を使う
export const BGM_KIND: 'okyo' | 'kane' = 'kane';

// BGMの音量（最大を1とする）。墓地の画面での音量（上限 BGM_MAX_PEAK 以下にする）
export const BGM_VOLUME = 0.9;

// 場面ごとの音量の倍率（BGM_VOLUME にかける）
export const BGM_LEVELS = {
  // 墓地の画面（画面1・3・4・7、供養、墓じまい完了）と、墓を建てる画面（サイドバーを開いているときも同じ）
  graveyard: 1,
  // 墓じまいの確認（少し下げる）
  confirm: 0.6,
  // このアプリについて・利用規約・プライバシーポリシー・起動（止める）
  off: 0,
} as const;

export type BgmLevel = keyof typeof BGM_LEVELS;

// ---- 寺の鐘（合成音） ----
// 鐘を鳴らす間隔（秒）。「ゴーン……（余韻）……　　ゴーン……」の1周期
export const BELL_INTERVAL_SEC = 10;
// 1回の鐘の余韻が消えるまでの秒数（6〜8秒）。間隔との差が、次の鐘までの静かな間になる
export const BELL_DECAY_SEC = 7;
// 墓地の画面を開いてから、最初の鐘を鳴らすまでの秒数（3秒以内）
export const FIRST_BELL_DELAY_SEC = 1;
// 鐘の基準の高さ（Hz、90〜110Hz程度）。倍音の高さはこれをもとに決める
// スマホのスピーカーで出せない低い音（150Hz未満）は鳴らさない（BellDesign.ts の LOW_CUT_HZ）
export const BELL_BASE_HZ = 92;
// 鐘を予約する先の長さ（秒）と、予約を見直す間隔（ミリ秒）
// 鳴らす時刻は音声エンジンの時計で、この長さだけ先まで予約しておく（JavaScript の処理が詰まっても鳴る時刻がずれない）
export const BELL_LOOKAHEAD_SEC = 2;
export const BELL_SCHEDULE_MS = 500;
// BGMの音量の最大値の上限（出力の最大を1とする）。鐘の波形の最大値 × BGMの音量 がこれを超えないようにする
export const BGM_MAX_PEAK = 0.9;

// 流し始めのフェードイン（秒）。最初の1回の鐘だけにかかる
export const BGM_FADE_IN_SEC = 2;
// 止めるとき（画面を離れるとき）のフェードアウト（秒）
export const BGM_FADE_OUT_SEC = 1;
// 音量を変えるとき（場面の切り替え・ダッキング）の時間（秒）
export const BGM_CHANGE_SEC = 0.4;
// お鈴が鳴っている間、BGMを下げる時間（ミリ秒）と倍率
// 下げたあとの音量は 0.9 × 0.3 ＝ 0.27。お鈴（最大 約0.45）とボタンの音（最大 0.22）と重なっても、合計が 1 を超えない
export const BELL_DUCK_MS = 5000;
export const BELL_DUCK_RATIO = 0.3;

// ---- お鈴（お参りの「チーン」） ----
// お鈴の音量の倍率（BellSound.ts の倍音の強さにかける）。0.8 で、最大は約 0.56 × 0.8 ＝ 約0.45
export const RIN_VOLUME = 0.8;

// ---- スマホの音量が小さいときの鐘（高い響きの層を混ぜる。BellMix.ts） ----
// スマホの音量（メディアの音量、0〜1）がこれ以上なら、今の鐘だけを鳴らす
export const HIGH_LAYER_START_VOLUME = 0.5;
// スマホの音量がこれ以下なら、高い響きをいっぱいに混ぜる。間は、音量に合わせて少しずつ混ぜる
export const HIGH_LAYER_FULL_VOLUME = 0.1;
// いっぱいに混ぜたときの、高い響きの層の大きさ（今の鐘はその分だけ下げ、合計が割れないようにする）
export const HIGH_LAYER_MAX_GAIN = 0.5;
