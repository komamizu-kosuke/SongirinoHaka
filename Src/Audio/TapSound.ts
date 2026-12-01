/**
 * ボタンを押したときの、短く暗い音（「コトッ」「ゴッ」という、低くこもった木の音）
 * - 音源（se_tap.mp3）があればそれを、無い間は低い短い打音を合成して鳴らす
 * - heavy：「墓をしまう」用の、少し重い音
 * - 効果音がオフのときは鳴らさない。連打しても、同じ音は0.1秒の間に1回だけ
 */

import { SOUND_FILES } from '../Assets/Sounds/SoundFiles';
import { getSettings } from '../Data/AppData';
import { getAudio, loadSound, type AudioParts } from './AudioEngine';
import { createThrottle } from './Throttle';

export type TapKind = 'normal' | 'heavy';

const throttle = createThrottle(100);

// 合成の打音（低い音の高さが下がりながら消える音に、こもったノイズを少し混ぜる）
const SYNTH = {
  normal: { fromHz: 170, toHz: 80, length: 0.15, gain: 0.55, noise: 0.18, cutoffHz: 700 },
  heavy: { fromHz: 105, toHz: 46, length: 0.3, gain: 0.75, noise: 0.22, cutoffHz: 420 },
} as const;

let noiseBuffer: ReturnType<AudioParts['ctx']['createBuffer']> | null = null;

function getNoise(audio: AudioParts) {
  if (!noiseBuffer) {
    const { ctx } = audio;
    const length = Math.floor(ctx.sampleRate * 0.3);
    const data = new Float32Array(length);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    noiseBuffer.copyToChannel(data, 0);
  }
  return noiseBuffer;
}

function playSynth(audio: AudioParts, kind: TapKind) {
  const p = SYNTH[kind];
  const { ctx, seBus } = audio;
  const now = ctx.currentTime;

  // 低い打音
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(p.fromHz, now);
  osc.frequency.exponentialRampToValueAtTime(p.toHz, now + p.length);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(p.gain, now + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + p.length);
  osc.connect(gain);
  gain.connect(seBus);
  osc.start(now);
  osc.stop(now + p.length + 0.02);

  // こもったノイズ（木に当たったような手ざわり）
  const noise = ctx.createBufferSource();
  noise.buffer = getNoise(audio);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(p.cutoffHz, now);
  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.0001, now);
  nGain.gain.exponentialRampToValueAtTime(p.noise, now + 0.002);
  nGain.gain.exponentialRampToValueAtTime(0.0001, now + p.length * 0.5);
  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(seBus);
  noise.start(now);
  noise.stop(now + p.length);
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

export function playTap(kind: TapKind = 'normal'): void {
  if (!throttle(kind)) {
    return;
  }
  try {
    if (!getSettings().getSeEnabled()) {
      return;
    }
    const audio = getAudio();
    if (!audio) {
      return;
    }
    if (SOUND_FILES.seTap !== null) {
      playFile(audio, SOUND_FILES.seTap, kind).catch(() => undefined);
    } else {
      playSynth(audio, kind);
    }
  } catch (e) {
    if (__DEV__) {
      console.warn('ボタンの音を鳴らせませんでした', e);
    }
  }
}
