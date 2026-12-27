// The desktop and Web builds share src/cards.ceru. Validate all four executions
// before replacing the Web snapshot, even when every route agrees on bad input.
import {execFileSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {readFileSync, renameSync, unlinkSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const [action, repo] = process.argv.slice(2);
if (!['check', 'build'].includes(action) || process.argv.length > 4) {
  throw new Error('Usage: node scripts/deck.mjs check|build [Cerune source directory]');
}

function cerune(...args) {
  const exe = repo ? 'cargo' : (process.env.CERUNE || 'cerune');
  const prefix = repo
    ? ['run', '--quiet', '--locked', '--manifest-path', resolve(repo, 'Cargo.toml'), '--']
    : [];
  return execFileSync(exe, [...prefix, 'project', ...args], {
    cwd: root, stdio: ['ignore', 'pipe', 'inherit'],
  });
}

const project = ['--manifest', 'Cerune.toml', '--allow-read', '.'];
cerune('check', ...project);
const bytes = cerune('run', 'deck', ...project, '--route', 'hir');
for (const route of ['mir', 'ssa', 'vm']) {
  const result = cerune('run', 'deck', ...project, '--route', route);
  if (!result.equals(bytes)) throw new Error(`Deck output differs between HIR and ${route}`);
}
const path = resolve(root, 'public/data/cards.txt');
if (action === 'check') {
  if (!bytes.equals(readFileSync(path))) throw new Error('Rebuild public/data/cards.txt and review the changes.');
  execFileSync(process.execPath, ['scripts/check-data.mjs'], {cwd: root, stdio: 'inherit'});
} else {
  const tmp = path + '.' + randomUUID() + '.tmp';
  writeFileSync(tmp, bytes, {flag: 'wx'});
  try {
    execFileSync(process.execPath, ['scripts/check-data.mjs', tmp], {cwd: root, stdio: 'inherit'});
    renameSync(tmp, path);
  } catch (error) {
    unlinkSync(tmp);
    throw error;
  }
}
console.log('Deck matches on HIR, MIR, SSA and VM.');
