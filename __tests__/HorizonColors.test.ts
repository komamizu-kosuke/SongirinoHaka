/**
 * 地平線で空と地面の色がつながっていること（境目が一直線に見えないように）
 */

import { PALETTES } from '../Src/Graveyard/GraveyardAssets';

describe('地平線の色', () => {
  test.each(Object.entries(PALETTES))('%s：地面の最初の色は、空の最後の色と同じ', (_, palette) => {
    expect(palette.groundColors[0]).toBe(palette.skyColors[palette.skyColors.length - 1]);
  });
});
