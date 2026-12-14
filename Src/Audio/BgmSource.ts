/**
 * BGMの音のもと：音源ファイルがあればループ再生、無ければ合成した寺の鐘（SynthBell.ts）
 */

import type { AudioBufferSourceNode } from 'react-native-audio-api';
import { SOUND_FILES } from '../Assets/Sounds/SoundFiles';
import { BGM_KIND } from '../Config/Sound';
import { getAudio, loadSound } from './AudioEngine';
import { startSynthBell, type PlayingBgm } from './SynthBell';

// 音源ファイルをループで流す
function startFileLoop(source: number, currentVolume: () => number): PlayingBgm {
  let node: AudioBufferSourceNode | null = null;
  let synth: PlayingBgm | null = null;
  let active = true;
  loadSound(source).then(buffer => {
    const audio = getAudio();
    if (!active || !audio) {
      return;
    }
    if (!buffer) {
      // 読めなかったときは、合成した鐘の音で代用する
      synth = startSynthBell(currentVolume);
      return;
    }
    node = audio.ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.connect(audio.bgmBus);
    node.start();
  });
  return {
    stop: fadeSec => {
      active = false;
      const current = node;
      // 音量が 0 になってから止める（途中で切って「プツッ」と鳴らないように）
      setTimeout(() => {
        try {
          current?.stop();
          current?.disconnect();
        } catch {
          // 止まっていれば何もしない
        }
      }, fadeSec * 1000 + 100);
      synth?.stop(fadeSec);
    },
  };
}

// 設定（BGM_KIND）に合う音を流し始める。currentVolume：今のBGMの音量（開発用の記録にだけ使う）
export function startBgmSource(currentVolume: () => number): PlayingBgm {
  // 読経のファイルが無いときは、鐘（ファイルが無ければ合成）にする
  const file = BGM_KIND === 'okyo' ? SOUND_FILES.bgmOkyo ?? SOUND_FILES.bgmKane : SOUND_FILES.bgmKane;
  return file !== null ? startFileLoop(file, currentVolume) : startSynthBell(currentVolume);
}
