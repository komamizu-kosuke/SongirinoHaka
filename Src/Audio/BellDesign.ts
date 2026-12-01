/**
 * 寺の鐘の合成音の設計（どの高さの音を、どの強さで、何秒かけて消すか）
 * 音を鳴らす部品に依存しないので、テストで仕様（基音・倍音・うなり・余韻）を確かめられる
 *
 * - 低い基音（BELL_BASE_HZ、90〜110Hz）に、整数倍ではない倍音を重ねて、金属の鐘らしくする
 * - 少しだけずらした2つの音を重ねて、ゆっくりした「うなり」（1秒に1回前後の揺れ）を入れる
 * - 打った瞬間はごく短く強く、そこから指数関数的に消していく。いちばん長い余韻は BELL_DECAY_SEC
 * - スマホのスピーカーは低い音がほとんど出ないため、200〜700Hzの倍音を強めにして、鐘として聞こえるようにする
 */

export type BellPartial = {
  // 周波数（Hz）
  freq: number;
  // 強さ（打った直後の、落ち着いたあとの大きさ）
  gain: number;
  // 消えるまでの秒数
  decay: number;
  // うなりの幅（Hz）。0ならうなりを入れない
  beat: number;
};

// 基音に対する比（整数倍にしない）、強さ、余韻の長さの割合（BELL_DECAY_SEC に対して）、うなり
const SHAPE = [
  { ratio: 1.0, gain: 0.2, decay: 1.0, beat: 0.7 },
  { ratio: 1.52, gain: 0.16, decay: 0.95, beat: 1.1 },
  { ratio: 2.18, gain: 0.22, decay: 1.0, beat: 0.8 },
  { ratio: 2.76, gain: 0.22, decay: 0.95, beat: 1.3 },
  { ratio: 3.44, gain: 0.14, decay: 0.8, beat: 0 },
  { ratio: 4.27, gain: 0.08, decay: 0.6, beat: 1.6 },
  { ratio: 5.41, gain: 0.04, decay: 0.45, beat: 0 },
  { ratio: 6.83, gain: 0.02, decay: 0.3, beat: 0 },
];

// 余韻の終わり（decay 秒の時点）の大きさ（打った直後の何倍か）。1/100（-40dB）まで指数関数的に下げ、そのあと短く消す
// （1/10000 まで下げると、はじめの数秒で急に小さくなり、余韻が短く聞こえるため）
export const TAIL_LEVEL = 0.01;
export const TAIL_RELEASE_SEC = 0.3;

export function bellPartials(baseHz: number, decaySec: number): BellPartial[] {
  return SHAPE.map(p => ({
    freq: baseHz * p.ratio,
    gain: p.gain,
    decay: decaySec * p.decay,
    beat: p.beat,
  }));
}

// 打った瞬間の強さ（落ち着いたあとの何倍か）と、その長さ（秒）
export const STRIKE_BOOST = 1.8;
export const STRIKE_SEC = 0.08;
