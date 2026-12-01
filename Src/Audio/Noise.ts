/**
 * 合成音に混ぜるノイズ（打った瞬間の手ざわり）。一度作ったら使い回す
 */

import type { AudioParts } from './AudioEngine';

let noise: ReturnType<AudioParts['ctx']['createBuffer']> | null = null;

export function getNoiseBuffer(audio: AudioParts) {
  if (!noise) {
    const { ctx } = audio;
    const length = Math.floor(ctx.sampleRate * 0.3);
    const data = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noise = ctx.createBuffer(1, length, ctx.sampleRate);
    noise.copyToChannel(data, 0);
  }
  return noise;
}
