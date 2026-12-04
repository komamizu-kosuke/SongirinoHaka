/**
 * ボタンを押したときの、暗く、短く、静かな音（「コトッ」という押し心地の音）
 * - 音源（se_tap.mp3）があればそれを、無い間は合成した音（TapDesign.ts）を鳴らす
 *   合成の音は、種類ごとに最初の1回だけ作っておき、押すたびにそれを鳴らす（毎回の計算をしない）
 * - heavy：「墓をしまう」用の、少し重い音
 * 鳴らすときは、必ず Se.ts の playSe を通す（効果音のオン／オフはそこで確かめる）
 */

import type { AudioBuffer, AudioBufferSourceNode } from 'react-native-audio-api';
import { SOUND_FILES } from '../Assets/Sounds/SoundFiles';
import { loadSound, type AudioParts } from './AudioEngine';
import { renderTapSamples, type TapKind } from './TapDesign';

export type { TapKind } from './TapDesign';

const buffers: Partial<Record<TapKind, AudioBuffer>> = {};

function getTapBuffer(audio: AudioParts, kind: TapKind): AudioBuffer {
  let buffer = buffers[kind];
  if (!buffer) {
    const rate = audio.ctx.sampleRate;
    const samples = renderTapSamples(rate, kind);
    buffer = audio.ctx.createBuffer(1, samples.length, rate);
    buffer.copyToChannel(samples, 0);
    buffers[kind] = buffer;
  }
  return buffer;
}

// 鳴り終わったら、つなぎを外して片付ける
function releaseWhenDone(node: AudioBufferSourceNode, seconds: number) {
  setTimeout(() => {
    try {
      node.disconnect();
    } catch {
      // つながっていなければ何もしない
    }
  }, seconds * 1000 + 200);
}

function playSynth(audio: AudioParts, kind: TapKind) {
  const buffer = getTapBuffer(audio, kind);
  const node = audio.ctx.createBufferSource();
  node.buffer = buffer;
  node.connect(audio.seBus);
  node.start();
  releaseWhenDone(node, buffer.duration);
}

async function playFile(audio: AudioParts, source: number, kind: TapKind) {
  const buffer = await loadSound(source);
  if (!buffer) {
    playSynth(audio, kind);
    return;
  }
  const node = audio.ctx.createBufferSource();
  node.buffer = buffer;
  // 重い音は、少し低く・大きくする
  node.playbackRate.value = kind === 'heavy' ? 0.75 : 1;
  const gain = audio.ctx.createGain();
  gain.gain.value = kind === 'heavy' ? 1 : 0.8;
  node.connect(gain);
  gain.connect(audio.seBus);
  node.start();
}

// 打音を1回鳴らす（Se.ts からだけ呼ぶ）
export function renderTap(audio: AudioParts, kind: TapKind): void {
  if (SOUND_FILES.seTap !== null) {
    playFile(audio, SOUND_FILES.seTap, kind).catch(() => undefined);
  } else {
    playSynth(audio, kind);
  }
}
