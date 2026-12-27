import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {parseDeck} from '../public/js/deck.mjs';
import {chooseCards, fallback} from '../public/js/draw.mjs';
import {createLibrary} from '../public/wasm/library.mjs';

const root = new URL('../', import.meta.url);
const {cards} = parseDeck(readFileSync(new URL('public/data/cards.txt', root), 'utf8'));
const {functions} = await createLibrary(readFileSync(new URL('public/wasm/library.wasm', root)));

// Replay fortune.ceru's next_seed in the Web draw. The largest product fits in 47 bits.
function replay(seed) {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed;
  };
}

function fortune(seed, count, route) {
  const stdout = execFileSync(process.env.CERUNE || 'cerune', [
    'project', 'run', 'fortune', '--manifest', 'Cerune.toml', '--allow-read', '.', '--route', route,
    '--', String(seed), String(count), 'general'
  ], {cwd: root, encoding: 'utf8', windowsHide: true});
  const lines = stdout.trimEnd().split(/\r?\n/);
  assert.equal(lines.length, 3 + count * 5);
  assert.deepEqual(lines.slice(0, 2), ['CERUNE_TAROT_DRAW', String(count)]);
  assert.equal(lines.at(-1), 'END');
  return Array.from({length: count}, (_, i) => [lines[2 + i * 5], lines[4 + i * 5]]);
}

// Seed 45 selects slot 51 twice. The second draw must take the original last card.
for (const seed of [1, 45, 1337, 2147483646]) {
  for (const count of [1, 3]) {
    const expected = fortune(seed, count, 'hir');
    for (const route of ['mir', 'ssa', 'vm']) {
      assert.deepEqual(fortune(seed, count, route), expected,
        `${route} draw differs from HIR for seed ${seed}, count ${count}`);
    }
    assert.equal(new Set(expected.map(([id]) => id)).size, count);
    for (const [name, engine] of [['Wasm', functions], ['JS', fallback]]) {
      const actual = chooseCards(cards, count, engine, replay(seed))
        .map(({card, reversed}) => [card.id, reversed ? '逆位置' : '正位置']);
      assert.deepEqual(actual, expected, `${name} draw differs from fortune for seed ${seed}, count ${count}`);
    }
  }
}
console.log('Card IDs and orientations agree across four fortune routes, Web Wasm and Web JS.');
