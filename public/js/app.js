import {parseDeck} from './deck.mjs';
import {chooseCards, loadEngine} from './draw.mjs';

const $ = (selector) => document.querySelector(selector);
const TOPICS = {
  general: {label: '今日のこと'},
  love: {label: '恋愛'},
  work: {label: '仕事・将来'},
  relations: {label: '人間関係'}
};
let cards = [];
let advice = [];
let topic = 'general';
let count = 1;

// Crypto-generated randomness stays in the browser; no request contains user questions.
function rand31() {
  const values = new Uint32Array(1);
  crypto.getRandomValues(values);
  return values[0] & 0x7fffffff;
}

let engine;

function getAdvice(selectedTopic, question, positionIndex) {
  const options = advice.filter(item => item.topic === selectedTopic);
  if (!options.length) return '';
  let best = options[0];
  let bestScore = -1;
  for (const [i, item] of options.entries()) {
    const hits = item.tags.filter(tag => question.includes(tag.normalize('NFKC').toLowerCase())).length;
    // Filter by topic before scoring with the selected engine.
    const score = engine.rank_fragment(hits, selectedTopic === 'general' ? 0 : 1, i === positionIndex % options.length ? 1 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }
  return best.text;
}

function el(tag, className = '', text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function makeCard({card, reversed}, position, question, positionIndex) {
  const wrapper = el('article', 'reading-card');
  const meta = el('div', 'reading-meta');
  meta.append(el('span', '', position), el('span', '', reversed ? '逆位置' : '正位置'));
  wrapper.append(meta, el('h3', '', card.name));
  wrapper.append(el('p', 'interpretation', card[reversed ? 'reversed' : 'upright'].text));
  wrapper.append(el('p', 'advice', getAdvice(topic, question, positionIndex)));
  return wrapper;
}
function showResults() {
  const question = ($('#question').value || '').normalize('NFKC').toLowerCase().trim();
  const selected = chooseCards(cards, count, engine, rand31);
  const grid = $('#card-grid');
  grid.replaceChildren();
  grid.classList.toggle('single', count === 1);
  const positions = count === 1 ? ['あなたへのメッセージ'] : ['過去', '現在', '未来'];
  selected.forEach((draw, i) => grid.append(makeCard(draw, positions[i], question, i)));
  $('#result-subtitle').textContent = `${TOPICS[topic].label} · ${count}枚引き`;
  $('#reading-setup').hidden = true;
  $('#result').hidden = false;
  $('#library').hidden = true;
  $('#result').scrollIntoView({behavior: 'smooth', block: 'start'});
}
function showLibrary() {
  $('#reading-setup').hidden = true;
  $('#result').hidden = true;
  $('#library').hidden = false;
  const grid = $('#library-grid');
  grid.replaceChildren();
  $('#library-detail').replaceChildren();
  for (const card of cards) {
    const b = el('button');
    b.type = 'button';
    b.textContent = card.name;
    b.addEventListener('click', () => {
      const detail = $('#library-detail');
      detail.replaceChildren();
      detail.append(el('strong', '', `${card.name} / ${card.en}`), el('p', '', `正位置：${card.upright.text}`), el('p', '', `逆位置：${card.reversed.text}`));
      detail.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    });
    grid.append(b);
  }
  $('#library').scrollIntoView({behavior: 'smooth', block: 'start'});
}
function showSetup() {
  $('#reading-setup').hidden = false;
  $('#result').hidden = true;
  $('#library').hidden = true;
  $('#reading-setup').scrollIntoView({behavior: 'smooth', block: 'start'});
}
async function init() {
  const response = await fetch(new URL('../data/cards.txt', import.meta.url));
  if (!response.ok) throw new Error('カードデータの読込みに失敗しました');
  ({cards, advice} = parseDeck(await response.text()));
  const loaded = await loadEngine();
  engine = loaded.functions;
  $('#engine-status').textContent = loaded.problem
    ? `WebAssembly の${loaded.problem}に失敗したため、JavaScript で抽選・採点します。`
    : '抽選・採点に Cerune の WebAssembly を使用します。';
  document.querySelectorAll('[data-topic]').forEach(button => button.addEventListener('click', () => {
    topic = button.dataset.topic;
    document.querySelectorAll('[data-topic]').forEach(item => {
      const selected = item === button;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
  }));
  document.querySelectorAll('[data-count]').forEach(button => button.addEventListener('click', () => {
    count = Number(button.dataset.count);
    document.querySelectorAll('[data-count]').forEach(item => {
      const selected = item === button;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
  }));
  $('#draw').addEventListener('click', showResults);
  $('#again').addEventListener('click', showSetup);
  $('#open-library').addEventListener('click', showLibrary);
  $('#close-library').addEventListener('click', showSetup);
  $('#draw').disabled = false;
  $('#open-library').disabled = false;
}
init().catch(() => {
  $('#engine-status').textContent = 'カードの準備に失敗しました。ページを再読み込みしてください。';
});
