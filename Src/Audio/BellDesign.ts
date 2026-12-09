/**
 * 寺の鐘の合成音の設計と、鐘1回分の波形づくり
 * 音を鳴らす部品に依存しないので、テストで仕様（倍音・うなり・余韻・音量の上限）を確かめられる
 *
 * - 基準の高さ（BELL_BASE_HZ、90〜110Hz）に対して、整数倍ではない倍音を重ねて、金属の鐘らしくする
 * - スマホのスピーカーで出せない低い音（LOW_CUT_HZ＝150Hz 未満）は鳴らさない
 *   （強く入れるとスピーカーがひずんで「ジジッ」とビリつくため）。200〜1000Hz の倍音で鐘らしく聞かせる
 *   基準の高さの音そのものは鳴らさないが、倍音の並びから、耳には低い鐘として聞こえる
 * - 少しだけずらした2つの音を重ねて、ゆっくりした「うなり」（1秒に1回前後の揺れ）を入れる
 * - 鳴り始めは BELL_ATTACK_SEC かけて立ち上げ、打った瞬間だけ少し強くして、そこから指数関数的に消していく
 *   いちばん長い余韻は BELL_DECAY_SEC。最後は 0 まで下げて終わる（途中で切れて「プツッ」と鳴らない）
 * - 波形の最大値は 1 にそろえる。鳴らす音量は BGM の音量（BGM_VOLUME）で決まるので、最大でも BGM_VOLUME になる
 * - スマホの音量が小さいとき用に、高いお鈴のような澄んだ響きの層（約1300Hz の「チーン」）も作る（renderBellHighSamples）
 *   低い音は音量を下げると先に聞こえなくなるため、音量が小さいときだけ、この層を混ぜる（混ぜる量は BellMix.ts）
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

// これより低い音は鳴らさない（スマホのスピーカーで出せず、ひずみの元になる）
export const LOW_CUT_HZ = 150;

// 基準の高さに対する比（整数倍にしない）、強さ、余韻の長さの割合（BELL_DECAY_SEC に対して）、うなり
// 基準 92Hz のとき、約 200・254・316・393・498・628・791・984Hz
const SHAPE = [
  { ratio: 2.18, gain: 0.24, decay: 1.0, beat: 0.8 },
  { ratio: 2.76, gain: 0.24, decay: 0.95, beat: 1.1 },
  { ratio: 3.44, gain: 0.2, decay: 0.85, beat: 0 },
  { ratio: 4.27, gain: 0.14, decay: 0.7, beat: 1.3 },
  { ratio: 5.41, gain: 0.09, decay: 0.55, beat: 0 },
  { ratio: 6.83, gain: 0.05, decay: 0.4, beat: 1.6 },
  { ratio: 8.6, gain: 0.03, decay: 0.3, beat: 0 },
  { ratio: 10.7, gain: 0.015, decay: 0.22, beat: 0 },
];

// 余韻の終わり（decay 秒の時点）の大きさ（打った直後の何倍か）。1/20（-26dB）まで指数関数的に下げ、そのあと短く消す
// スマホの音量を下げても余韻が聞こえるよう、ゆっくり消していく（1/100 だと、すぐに聞こえなくなった）
export const TAIL_LEVEL = 0.05;
export const TAIL_RELEASE_SEC = 0.3;

// 鳴り始めのフェード（秒）。0からいきなり鳴らすと「プツッ」「ジジッ」と鳴るため
export const BELL_ATTACK_SEC = 0.008;
// 打った瞬間の強さ（落ち着いたあとの何倍か）と、その強さが引いていく速さ（秒）
// 打った瞬間だけを強くしすぎると、最大値を1にそろえたときに余韻が小さくなるため、控えめにする
export const STRIKE_BOOST = 1.15;
export const STRIKE_SEC = 0.08;

// 高い響きの層（小さい音量でも聞こえる高さ）。高いお鈴を打ったような、澄んだ「チーン」にする
// 基準 92Hz のとき、約 1316Hz の澄んだ音に、お鈴らしい約2.7倍の倍音（約 3579Hz）を少しだけ重ねる
// 高さの近い音を何本も重ねると、ぶつかって濁り、ドラム缶を叩いたような音になるため、2本だけにする
// 主の音は、ゆっくりしたうなり（0.7Hz）を入れて長く響かせ、倍音は早めに消す
const HIGH_SHAPE = [
  { ratio: 14.3, gain: 0.8, decay: 1.0, beat: 0.7 },
  { ratio: 38.9, gain: 0.2, decay: 0.45, beat: 0 },
];

function toPartials(shape: typeof SHAPE, baseHz: number, decaySec: number): BellPartial[] {
  return shape.map(p => ({
    freq: baseHz * p.ratio,
    gain: p.gain,
    decay: decaySec * p.decay,
    beat: p.beat,
  })).filter(p => p.freq >= LOW_CUT_HZ);
}

export function bellPartials(baseHz: number, decaySec: number): BellPartial[] {
  return toPartials(SHAPE, baseHz, decaySec);
}

// 高い響きの層の倍音
export function bellHighPartials(baseHz: number, decaySec: number): BellPartial[] {
  return toPartials(HIGH_SHAPE, baseHz, decaySec);
}

// 鐘1回分の長さ（秒）
export function bellLengthSec(decaySec: number): number {
  return decaySec + TAIL_RELEASE_SEC;
}

/**
 * 鐘1回分の波形を作る（最大値は 1）
 * 正弦波は、1つ前と2つ前の値から次の値を求める方法で作る（Math.sin を毎回呼ばず、起動時に重くならない）
 */
export function renderBellSamples(sampleRate: number, baseHz: number, decaySec: number): Float32Array<ArrayBuffer> {
  return renderPartials(sampleRate, bellPartials(baseHz, decaySec), decaySec);
}

// 高い響きの層の、鐘1回分の波形（最大値は 1。長さは低い層と同じ）
export function renderBellHighSamples(sampleRate: number, baseHz: number, decaySec: number): Float32Array<ArrayBuffer> {
  return renderPartials(sampleRate, bellHighPartials(baseHz, decaySec), decaySec);
}

function renderPartials(sampleRate: number, partials: BellPartial[], decaySec: number): Float32Array<ArrayBuffer> {
  const length = Math.ceil(bellLengthSec(decaySec) * sampleRate);
  const out = new Float32Array(new ArrayBuffer(length * 4));
  const attackN = Math.max(1, Math.round(BELL_ATTACK_SEC * sampleRate));

  for (const p of partials) {
    const shifts = p.beat > 0 ? [0, p.beat] : [0];
    const amp = p.gain / shifts.length;
    // 余韻：decay 秒で TAIL_LEVEL まで下げる（1サンプルごとに k 倍）
    const k = Math.pow(TAIL_LEVEL, 1 / (p.decay * sampleRate));
    const decayN = Math.round(p.decay * sampleRate);
    const releaseN = Math.round(TAIL_RELEASE_SEC * sampleRate);
    const strikeK = Math.exp(-1 / (STRIKE_SEC * sampleRate));
    for (const shift of shifts) {
      const w = (2 * Math.PI * (p.freq + shift)) / sampleRate;
      const c = 2 * Math.cos(w);
      // s0 = sin(i·w)、s1 = sin((i+1)·w)
      let s0 = 0;
      let s1 = Math.sin(w);
      let env = 1;
      let strike = STRIKE_BOOST - 1;
      const end = Math.min(length, decayN + releaseN);
      for (let i = 0; i < end; i++) {
        const y = s0;
        const next = c * s1 - s0;
        s0 = s1;
        s1 = next;
        let e = env * (1 + strike);
        if (i < attackN) {
          // 立ち上がりは、なめらかな曲線（半周期の余弦）で 0 から上げる
          e *= 0.5 - 0.5 * Math.cos((Math.PI * i) / attackN);
        }
        if (i >= decayN) {
          // 最後は 0 まで、まっすぐ下げる
          e *= Math.max(0, 1 - (i - decayN) / releaseN);
        }
        out[i] += amp * e * y;
        env *= k;
        strike *= strikeK;
      }
    }
  }

  // 最大値を 1 にそろえる（重ねた音の合計が上限を超えないように）
  const peak = peakOf(out);
  if (peak > 0) {
    const scale = 1 / peak;
    for (let i = 0; i < length; i++) {
      out[i] *= scale;
    }
  }
  return out;
}

// 波形の最大値（絶対値）
export function peakOf(samples: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) {
    const a = Math.abs(samples[i]);
    if (a > peak) {
      peak = a;
    }
  }
  return peak;
}
