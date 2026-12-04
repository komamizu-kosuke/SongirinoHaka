/**
 * ボタンを押したときの音（暗く、短く、静かな「コトッ」）の設計と、1回分の波形づくり
 * 音を鳴らす部品に依存しないので、テストで仕様（高さ・長さ・音量の上限）を確かめられる
 *
 * - 中心の高さは 200〜400Hz。スマホのスピーカーで鳴らない低い音（150Hz未満）は使わない
 * - 音の高さは途中で変えない（上下させると、跳ねたような音になるため）
 * - 鳴り始めに TAP_ATTACK_SEC のごく短いフェードを入れ、「プツッ」というノイズを出さない
 * - 2kHz より上を弱めて（ローパス）、こもった暗い音にする
 * - 長さは 0.08〜0.15秒。最後は 0 まで下げて終わる
 * - 最大値は peak（normal 0.18 / heavy 0.22）。お鈴（最大 約0.56）と BGM（お鈴の間は 0.15）と同時に鳴っても、
 *   合計が 1 を超えない（音が割れない）
 */

export type TapKind = 'normal' | 'heavy';

export type TapShape = {
  // 中心の高さ（Hz）
  freq: number;
  // 木に当たったような響きを足す、高めの音（中心の何倍か）と強さ
  overtone: number;
  overtoneGain: number;
  // 消えていく速さ（秒。この時間で約 1/2.7 になる）
  tau: number;
  // 長さ（秒）
  length: number;
  // 当たった瞬間の、こもった雑音の強さ
  click: number;
  // 波形の最大値
  peak: number;
};

export const TAP_SHAPES: Record<TapKind, TapShape> = {
  normal: { freq: 320, overtone: 2.3, overtoneGain: 0.3, tau: 0.022, length: 0.1, click: 0.25, peak: 0.18 },
  heavy: { freq: 230, overtone: 2.3, overtoneGain: 0.3, tau: 0.035, length: 0.14, click: 0.2, peak: 0.22 },
};

// 鳴り始めのフェード（秒）と、最後に 0 まで下げる長さ（秒）
export const TAP_ATTACK_SEC = 0.003;
const TAP_RELEASE_SEC = 0.012;
// これより高い音を弱める（Hz）
export const TAP_LOWPASS_HZ = 2000;

// 決まった並びの雑音（毎回同じ音にするため、乱数ではなく計算で作る）
function noiseAt(i: number): number {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1;
}

export function renderTapSamples(sampleRate: number, kind: TapKind): Float32Array<ArrayBuffer> {
  const p = TAP_SHAPES[kind];
  const length = Math.ceil(p.length * sampleRate);
  const out = new Float32Array(new ArrayBuffer(length * 4));
  const attackN = Math.max(1, Math.round(TAP_ATTACK_SEC * sampleRate));
  const releaseN = Math.round(TAP_RELEASE_SEC * sampleRate);
  const w1 = (2 * Math.PI * p.freq) / sampleRate;
  const w2 = (2 * Math.PI * p.freq * p.overtone) / sampleRate;
  // 高い音を弱める（1次のローパスを2回かける）
  const a = 1 - Math.exp((-2 * Math.PI * TAP_LOWPASS_HZ) / sampleRate);
  let lp1 = 0;
  let lp2 = 0;

  for (let i = 0; i < length; i++) {
    const t = i / sampleRate;
    let env = Math.exp(-t / p.tau);
    if (i < attackN) {
      env *= 0.5 - 0.5 * Math.cos((Math.PI * i) / attackN);
    }
    if (i >= length - releaseN) {
      env *= (length - i) / releaseN;
    }
    // 高めの響きと雑音は、もっと早く消す
    const fast = Math.exp(-t / (p.tau * 0.4));
    const raw =
      Math.sin(w1 * i) + p.overtoneGain * fast * Math.sin(w2 * i) + p.click * fast * fast * noiseAt(i);
    lp1 += a * (raw * env - lp1);
    lp2 += a * (lp1 - lp2);
    out[i] = lp2;
  }

  // 最大値を peak にそろえる
  let max = 0;
  for (let i = 0; i < length; i++) {
    max = Math.max(max, Math.abs(out[i]));
  }
  if (max > 0) {
    const scale = p.peak / max;
    for (let i = 0; i < length; i++) {
      out[i] *= scale;
    }
  }
  return out;
}
