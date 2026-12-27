// Keep the Web draw available if loading the compiled library fails.
export const fallback = {
  draw_index: (seed, remaining) => remaining <= 0 ? 0 : seed % remaining,
  is_reversed: (seed) => seed % 2,
  rank_fragment: (hits, theme, position) => hits * 10 + theme * 4 + position * 2
};

export async function loadEngine(fetchAsset = fetch) {
  let problem = '呼出し用モジュールの読込み';
  try {
    const {createLibrary} = await import('../wasm/library.mjs');
    problem = '取得';
    const response = await fetchAsset(new URL('../wasm/library.wasm', import.meta.url));
    if (!response.ok) return {functions: fallback, problem};
    const bytes = new Uint8Array(await response.arrayBuffer());
    problem = '初期化';
    const {functions} = await createLibrary(bytes);
    return {functions, problem: null};
  } catch {
    return {functions: fallback, problem};
  }
}

export function chooseCards(cards, amount, engine, rand31) {
  const pool = [...cards];
  const chosen = [];
  for (let i = 0; i < amount; i++) {
    const idx = engine.draw_index(rand31(), pool.length);
    const card = pool[idx];
    // Keep the remaining cards in the same order as src/fortune.ceru.
    pool[idx] = pool.at(-1);
    pool.pop();
    const reversed = engine.is_reversed(rand31()) === 1;
    chosen.push({card, reversed});
  }
  return chosen;
}
