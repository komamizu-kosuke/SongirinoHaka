/**
 * 合成した寺の鐘（音源ファイルが無い間の代用）を、一定の間隔で鳴らす
 * - 鐘1回分の音は、最初に1回だけ作っておき（BellDesign.ts）、それを一定の間隔で鳴らし直す
 * - 鳴らす時刻は、JavaScript のタイマーではなく音声エンジンの時計（ctx.currentTime）で少し先に予約する
 *   （JavaScript の処理が詰まっても、音が途切れたりずれたりしないように）
 * - 鐘を鳴らすたびにスマホの音量を読み、小さいときは「チーン」の高いお鈴に切り替える（BellMix.ts）
 * いつ流していつ止めるか、音量をいくつにするかは Bgm.ts で決める
 */

import type { AudioBuffer, AudioBufferSourceNode, GainNode } from 'react-native-audio-api';
import { DEV_TOOLS_ENABLED } from '../Config/DevTools';
import {
  BELL_BASE_HZ,
  BELL_DECAY_SEC,
  BELL_INTERVAL_SEC,
  BELL_LOOKAHEAD_SEC,
  BELL_SCHEDULE_MS,
  BGM_MAX_PEAK,
  FIRST_BELL_DELAY_SEC,
} from '../Config/Sound';
import { getAudio, type AudioParts } from './AudioEngine';
import { peakOf, renderBellHighSamples, renderBellSamples } from './BellDesign';
import { bellLayerGains, readSystemVolume } from './BellMix';

// 流しているBGM
// stop(fadeSec)：次の鐘を取り消し、fadeSec 秒で音量が 0 になってから、鳴っている鐘も止めて片付ける
export type PlayingBgm = { stop: (fadeSec: number) => void };

// 鐘1回分の音。low は「ゴーン」、high は「チーン」、peak は「ゴーン」の波形の最大値
type Bell = { low: AudioBuffer; high: AudioBuffer; peak: number };

let preparedBell: Bell | null = null;

function toBuffer({ ctx }: AudioParts, samples: Float32Array<ArrayBuffer>): AudioBuffer {
  const buffer = ctx.createBuffer(1, samples.length, ctx.sampleRate);
  buffer.copyToChannel(samples, 0);
  return buffer;
}

// 鐘1回分の音を用意する（一度作ったら使い回す）。音を出せないときは null
export function prepareBell(): Bell | null {
  if (preparedBell) {
    return preparedBell;
  }
  const audio = getAudio();
  if (!audio) {
    return null;
  }
  const rate = audio.ctx.sampleRate;
  const low = renderBellSamples(rate, BELL_BASE_HZ, BELL_DECAY_SEC);
  const high = renderBellHighSamples(rate, BELL_BASE_HZ, BELL_DECAY_SEC);
  preparedBell = { low: toBuffer(audio, low), high: toBuffer(audio, high), peak: peakOf(low) };
  return preparedBell;
}

// 開発用ツールがオンの間だけ（Src/Config/DevTools.ts）、鳴らした時刻と、そのときの音量の最大値を Metro のコンソールに出す
function logStrike(at: number, delaySec: number, systemVolume: number, high: number, peak: number) {
  if (!(__DEV__ && DEV_TOOLS_ENABLED)) {
    return;
  }
  const time = new Date(Date.now() + delaySec * 1000);
  const hh = String(time.getHours()).padStart(2, '0');
  const mm = String(time.getMinutes()).padStart(2, '0');
  const ss = String(time.getSeconds()).padStart(2, '0');
  const ms = String(time.getMilliseconds()).padStart(3, '0');
  console.log(
    `[BGM] 鐘 ${hh}:${mm}:${ss}.${ms}（音声の時計 ${at.toFixed(2)}秒）最大音量 ${peak.toFixed(3)} / 上限 ${BGM_MAX_PEAK}` +
      `（スマホの音量 ${Math.round(systemVolume * 100)}%・${high > 0 ? 'チーン' : 'ゴーン'}）` +
      (peak > BGM_MAX_PEAK ? ' ※上限を超えています' : ''),
  );
}

/**
 * 鐘を一定の間隔で鳴らし続ける（最初の1回は FIRST_BELL_DELAY_SEC 後）
 * currentVolume：今のBGMの音量（開発用の記録にだけ使う）
 */
export function startSynthBell(currentVolume: () => number): PlayingBgm {
  const audio = getAudio();
  const bell = prepareBell();
  if (!audio || !bell) {
    return { stop: () => undefined };
  }
  const { ctx, bgmBus } = audio;
  const length = bell.low.duration;
  // 予約した鐘（鳴らす時刻つき）。鳴り終わったものは片付ける
  // 1回の鐘は、今の鐘と高い響きの層の2つの音と、それぞれの音量のつまみでできている
  type Node = AudioBufferSourceNode | GainNode;
  let sources: { nodes: Node[]; at: number }[] = [];
  let nextAt = ctx.currentTime + FIRST_BELL_DELAY_SEC;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let active = true;

  const release = (nodes: Node[]) => {
    for (const node of nodes) {
      if ('stop' in node) {
        try {
          node.stop();
        } catch {
          // 止まっていれば何もしない
        }
      }
      try {
        node.disconnect();
      } catch {
        // つながっていなければ何もしない
      }
    }
  };

  // 1つの層を鳴らす（音 → 音量のつまみ → BGMの出口）
  const playLayer = (layer: AudioBuffer, gain: number, at: number): Node[] => {
    const node = ctx.createBufferSource();
    node.buffer = layer;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    node.connect(g);
    g.connect(bgmBus);
    node.start(at);
    return [node, g];
  };

  const schedule = () => {
    if (!active) {
      return;
    }
    const now = ctx.currentTime;
    // 鳴り終わった鐘を片付ける
    sources = sources.filter(s => {
      if (s.at + length + 0.1 < now) {
        release(s.nodes);
        return false;
      }
      return true;
    });
    // 処理が詰まって予約が遅れたときは、過ぎた分は鳴らさず、少し先から鳴らし直す
    if (nextAt < now + 0.05) {
      nextAt = now + 0.1;
    }
    // 少し先（BELL_LOOKAHEAD_SEC）までの鐘を予約する
    while (nextAt < now + BELL_LOOKAHEAD_SEC) {
      // 鳴らすたびにスマホの音量を読み、小さいときは「チーン」、それ以外は「ゴーン」を鳴らす
      const systemVolume = readSystemVolume();
      const mix = bellLayerGains(systemVolume);
      const nodes: Node[] = [];
      if (mix.low > 0) {
        nodes.push(...playLayer(bell.low, mix.low, nextAt));
      }
      if (mix.high > 0) {
        nodes.push(...playLayer(bell.high, mix.high, nextAt));
      }
      sources.push({ nodes, at: nextAt });
      // 鐘の波形の最大値 × BGMの音量（つまみの今の目標値）。ダッキング中は下がる
      logStrike(nextAt, nextAt - now, systemVolume, mix.high, bell.peak * currentVolume());
      nextAt += BELL_INTERVAL_SEC;
    }
    timer = setTimeout(schedule, BELL_SCHEDULE_MS);
  };
  schedule();

  return {
    stop: fadeSec => {
      active = false;
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
      const now = ctx.currentTime;
      // まだ鳴っていない（予約しただけの）鐘は取り消す
      const ringing = sources.filter(s => {
        if (s.at > now) {
          release(s.nodes);
          return false;
        }
        return true;
      });
      sources = [];
      // 音量が 0 になってから止めて片付ける
      setTimeout(() => ringing.forEach(s => release(s.nodes)), fadeSec * 1000 + 100);
    },
  };
}
