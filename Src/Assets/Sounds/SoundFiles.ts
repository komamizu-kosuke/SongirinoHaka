/**
 * 音源ファイルの一覧（アプリの中で、音源の読み込みはここだけで行う）
 *
 * 音源ファイルはまだ無いので、すべて null にしている。null の間は、合成した音で代用する（アプリは落ちない）。
 * ファイルを置いたら、次の手順で使えるようにする。
 *   1. このフォルダ（Src/Assets/Sounds/）にファイルを置く
 *   2. 同じフォルダの LICENSES.txt に、ファイル名・入手元・利用条件を書く
 *   3. 下の null を require('./ファイル名') に書き換える（例：bgmKane: require('./bgm_kane.mp3')）
 * require は、ファイルが無いとアプリを組み立てられないため、ファイルを置いてから書き換えること。
 */

// require で読み込んだ音源（Metro が付ける番号）。無いときは null
export type SoundSource = number | null;

export const SOUND_FILES: {
  // BGM：低く静かな読経（ループ）
  bgmOkyo: SoundSource;
  // BGM：間をあけて鳴る寺の鐘（ループ）
  bgmKane: SoundSource;
  // ボタンを押したときの、低くこもった木の音（0.15秒程度）
  seTap: SoundSource;
} = {
  bgmOkyo: null,
  bgmKane: null,
  seTap: null,
};
