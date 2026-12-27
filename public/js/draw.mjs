// Fallback only for local previews without a compiled Cerune library.
export const fallback = {
  draw_index: (seed, remaining) => seed % remaining,
  is_reversed: (seed) => seed % 2,
  rank_fragment: (hits, theme, position) => hits * 10 + theme * 4 + position * 2
};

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
