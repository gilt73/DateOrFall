// Release check. Run from the project folder:  node tools/check.js
// An optional argument checks another folder (for example a copy with a deliberately broken file).
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');

const root = path.resolve(process.argv[2] || path.join(__dirname, '..'));
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const errors = [];
let ran = 0;
const check = (name, fn) => {
  const before = errors.length;
  ran++;
  try { fn(msg => errors.push(`${name}: ${msg}`)); } catch (e) { errors.push(`${name}: ${e.message}`); }
  console.log(`${errors.length === before ? 'PASS' : 'FAIL'}  ${name}`);
};

const LEVELS = ['date', 'couple', 'spicy'];
const SECTIONS = { cube: ['truth', 'dare'], cards: ['truth', 'dare'], timer_missions: ['task'] };
const GENDERS = ['unisex', 'male', 'female'];
const SLASH = /[\/\\]/;
const norm = s => s.replace(/\s+/g, ' ').trim();

let data;
const content = () => data || (data = JSON.parse(read('gamecontent.json')));
// every piece of playable text, with where it is
const items = () => [
  ...Object.keys(SECTIONS).flatMap(s => content()[s].map((x, i) => ({ s, x, t: x.content, where: `${s} id ${x.id ?? '#' + i}` }))),
  ...['actions', 'parts'].flatMap(k => content().lotto[k].map((x, i) => ({ s: 'lotto.' + k, x, t: x.text, where: `lotto.${k} #${i + 1}` })))
];

check('content: file is valid JSON with all sections', fail => {
  const d = content();
  for (const s of [...Object.keys(SECTIONS), 'this_or_that']) if (!Array.isArray(d[s]) || !d[s].length) fail(`section ${s} is missing or empty`);
  for (const k of ['actions', 'parts']) if (!Array.isArray(d.lotto?.[k]) || !d.lotto[k].length) fail(`lotto.${k} is missing or empty`);
});

check('content: every item has text', fail => {
  for (const { t, where } of items()) if (typeof t !== 'string' || !t.trim()) fail(`${where} has no text`);
  content().this_or_that.forEach((p, i) => { for (const f of ['opt1', 'opt2', 'img1', 'img2']) if (typeof p[f] !== 'string' || !p[f].trim()) fail(`this_or_that #${i + 1} has no ${f}`); });
});

check('content: unique ids', fail => {
  const seen = new Map();
  for (const s of Object.keys(SECTIONS)) for (const x of content()[s]) {
    if (!Number.isInteger(x.id)) fail(`${s} has an item with a missing or non-numeric id`);
    else if (seen.has(x.id)) fail(`id ${x.id} appears in ${seen.get(x.id)} and ${s}`);
    else seen.set(x.id, s);
  }
});

check('content: unique texts, no item in two levels', fail => {
  const seen = new Map();
  const add = (key, where, level) => {
    const first = seen.get(key);
    if (!first) return seen.set(key, { where, level });
    fail(first.level !== level ? `${where} (${level}) repeats ${first.where} (${first.level}): one item in two levels` : `${where} repeats ${first.where}`);
  };
  // questions and tasks share one pool of texts; each slot reel has its own
  for (const { s, x, t, where } of items()) add((s.startsWith('lotto') ? s : 'text') + '|' + norm(String(t)), where, x.level);
  content().this_or_that.forEach((p, i) => add('pair|' + [p.opt1, p.opt2].map(v => norm(String(v))).sort().join('|'), `this_or_that #${i + 1}`));
});

check('content: known level, type and gender', fail => {
  // 'all' would put one item in every level, so it is not accepted
  for (const { s, x, where } of items()) {
    if (!LEVELS.includes(x.level)) fail(`${where} has level "${x.level}"`);
    if (!SECTIONS[s]) continue;
    if (!SECTIONS[s].includes(x.type)) fail(`${where} has type "${x.type}"`);
    if (!GENDERS.includes(x.gender)) fail(`${where} has gender "${x.gender}"`);
  }
});

check('content: every level has items in every game', fail => {
  for (const level of LEVELS) for (const s of [...Object.keys(SECTIONS), 'lotto.actions', 'lotto.parts'])
    if (!items().some(i => i.s === s && i.x.level === level)) fail(`${s} has nothing for level ${level}`);
});

check('content: no slash or backslash forms', fail => {
  for (const { t, where } of items()) if (SLASH.test(t)) fail(`${where}: ${t}`);
  content().this_or_that.forEach((p, i) => { for (const t of [p.opt1, p.opt2]) if (SLASH.test(t)) fail(`this_or_that #${i + 1}: ${t}`); });
});

check('content: [שם] exactly where personalized is true', fail => {
  for (const { s, x, t, where } of items()) {
    const has = String(t).includes('[שם]');
    if (has !== (x.personalized === true)) fail(`${where}: ${has ? '[שם] without personalized' : 'personalized without [שם]'}`);
    if (has && (s === 'timer_missions' || s.startsWith('lotto'))) fail(`${where}: this game does not fill in [שם]`);
  }
  content().this_or_that.forEach((p, i) => { if ((p.opt1 + p.opt2).includes('[שם]')) fail(`this_or_that #${i + 1}: this game does not fill in [שם]`); });
});

const scripts = f => [...read(f).matchAll(/<script\b(?![^>]*application\/json)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
for (const f of ['index.html', 'admin.html', 'evening.html']) check(`code: scripts in ${f} parse`, fail => {
  const list = scripts(f);
  if (!list.length) fail('no script found');
  list.forEach(code => new vm.Script(code, { filename: f }));
});

check('code: LEVELS in index.html matches INCLUDES in admin.html', fail => {
  const literal = (f, name) => {
    const m = read(f).match(new RegExp(`const ${name} = (\\{[\\s\\S]*?\\});`));
    if (!m) throw new Error(`${name} not found in ${f}`);
    return vm.runInNewContext(`(${m[1]})`);
  };
  const flat = o => JSON.stringify(Object.keys(o).sort().map(k => [k, [...o[k]].sort()]));
  const game = Object.fromEntries(Object.entries(literal('index.html', 'LEVELS')).map(([k, v]) => [k, v.includes]));
  const admin = literal('admin.html', 'INCLUDES');
  if (flat(game) !== flat(admin)) fail(`game ${flat(game)} vs dashboard ${flat(admin)}`);
  if (Object.keys(game).sort().join() !== [...LEVELS].sort().join()) fail(`levels are ${Object.keys(game)}; update tools/check.js too`);
});

check('evening: content has no slash forms and no repeated text', fail => {
  const c = JSON.parse(read('evening.html').match(/<script type="application\/json" id="content">([\s\S]*?)<\/script>/)[1]);
  const seen = new Set();
  for (const [kind, list] of Object.entries(c)) for (const x of list) {
    const text = JSON.stringify(x);
    if (SLASH.test(Array.isArray(x) ? x.join(' ') : x)) fail(`${kind}: ${text}`);
    if (seen.has(kind + text)) fail(`${kind} repeats ${text}`);
    seen.add(kind + text);
  }
});

check('evening: no text that is also in gamecontent.json', fail => {
  const c = JSON.parse(read('evening.html').match(/<script type="application\/json" id="content">([\s\S]*?)<\/script>/)[1]);
  const game = new Set([...items().map(i => norm(String(i.t))), ...content().this_or_that.flatMap(p => [p.opt1, p.opt2]).map(v => norm(String(v)))]);
  // the text is the string itself, or the longest string in the entry
  for (const [kind, list] of Object.entries(c)) for (const x of list)
    for (const s of [x].flat()) if (typeof s === 'string' && s.length > 8 && game.has(norm(s))) fail(`${kind}: ${s}`);
});

check('version: the same everywhere', fail => {
  const html = read('index.html');
  const version = html.match(/<meta name="app-version" content="([^"]+)"/)?.[1];
  if (!/^\d+\.\d+\.\d+$/.test(version || '')) return fail('no version in the app-version meta tag');
  const span = html.match(/<span id="app-version">([^<]*)<\/span>/)?.[1];
  if (span !== version) fail(`app-version span is ${span}, meta is ${version}`);
  for (const [, file, v] of html.matchAll(/([\w.-]+\.(?:webp|png))\?v=([\d.]+)/g)) if (v !== version) fail(`${file}?v=${v}, expected ${version}`);
  for (const [, file] of html.matchAll(/(?:src|href)="([\w.-]+\.(?:webp|png))"/g)) fail(`${file} is loaded without ?v=`);
  const evening = read('evening.html');
  if (evening.match(/<meta name="app-version" content="([^"]+)"/)?.[1] !== version) fail(`evening.html is not version ${version}`);
  for (const [, file, v] of evening.matchAll(/([\w.-]+\.(?:webp|png))\?v=([\d.]+)/g)) if (v !== version) fail(`evening.html: ${file}?v=${v}, expected ${version}`);
  const log = read('CHANGELOG.md').match(/^## (\d+\.\d+\.\d+)/m)?.[1];
  if (log !== version) fail(`newest CHANGELOG.md entry is ${log}, app is ${version}`);
});

if (errors.length) {
  console.log(`\n${errors.length} problem(s):`);
  errors.slice(0, 40).forEach(e => console.log('  - ' + e));
  process.exit(1);
}
console.log(`\nAll ${ran} checks passed (version ${read('index.html').match(/app-version" content="([^"]+)"/)[1]}, ${items().length + content().this_or_that.length} content items).`);
