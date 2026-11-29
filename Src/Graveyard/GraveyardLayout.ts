/**
 * 墓地の画面の配置（仮想の座標 390×844 での位置）
 * 墓格ごとの位置と大きさは、ここで墓格ごとに持つ（今は普通の墓だけ）
 */

// 地平線の高さ
export const HORIZON_Y = 470;

// 仮想の画面の外（横長・縦長の端末で余る部分）も塗るための、はみ出し幅
export const BLEED = 400;

// 普通の墓の各部の位置
export const NORMAL_GRAVE = {
  // 竿石（墓名を刻む石）
  pillar: { x: 140, y: 300, width: 110, height: 266 },
  // 上台・中台・芝台
  upperBase: { x: 122, y: 566, width: 146, height: 34 },
  middleBase: { x: 100, y: 600, width: 190, height: 40 },
  lowerBase: { x: 66, y: 640, width: 258, height: 52 },
  // 花立て（左右）
  vaseLeft: { x: 82, y: 598, width: 24, height: 42 },
  vaseRight: { x: 284, y: 598, width: 24, height: 42 },
  // 水鉢
  waterBowl: { x: 170, y: 604, width: 50, height: 22 },
  // 香炉
  censer: { x: 150, y: 702, width: 90, height: 36 },
  // 墓名を縦書きで刻む位置（1文字目の中心のx、上端のy、文字の大きさ、1文字ごとの間隔）
  inscription: { centerX: 195, top: 314, fontSize: 31, step: 38 },
  // 線香の先（煙の出る位置）
  incenseTip: { x: 195, y: 680 },
} as const;

// 右上のお参り回数の位置（右端のx、上端のy）
export const VISIT_COUNT_POSITION = { right: 372, top: 92, fontSize: 14 };
