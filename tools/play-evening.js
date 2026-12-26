// Browser test for evening.html: load this file in the page, call fast(), then await playAll({...}).
// plays a whole evening by clicking; reports what was shown
window.playAll = async (o) => {
  const w = ms => new Promise(r => setTimeout(r, ms)), q = s => document.querySelector('#main ' + s), C = JSON.parse(document.getElementById('content').textContent);
  const topic = {}; for (const k of ['truth', 'dare', 'finale']) C[k].forEach(x => topic[x[3]] = [k, x[0], x[1]]); C.timer.forEach(x => topic[x[2]] = ['timer', x[0], x[1]]);
  const R = { shown: 0, bad: [], repeats: 0, wide: 0, tall: [], undef: 0, end: '', h: [] }, seen = {}; let n = 0, last = null;
  q('[data-v=ok]').click(); await w(5); n0.value = o.names[0]; n1.value = o.names[1]; document.querySelector('#rel-' + o.rel).click(); document.querySelector('#len-' + o.len).click(); q('form .go').click(); await w(5); q('[data-v]').click(); await w(5);
  for (const p of [0, 1]) { q('[data-v]').click(); await w(5); o.ok[p].forEach(k => document.querySelector('#t-' + k).click()); q('[data-v]').click(); await w(5); document.querySelector('#w-' + p).click(); q('.go').click(); await w(5); }
  const both = new Set(o.ok[0].filter(k => o.ok[1].includes(k)));
  while (n++ < 900) {
    const m = document.getElementById('main'), t = m.innerText;
    if (/undefined|NaN|\[object/.test(t)) R.undef++;
    if (document.documentElement.scrollWidth > innerWidth) R.wide++;
    if (document.documentElement.scrollHeight > innerHeight + 1 && m.firstElementChild !== last) R.tall.push((q('h2')?.innerText || q('.fr')?.innerText || '').slice(0, 30) + ' ' + document.documentElement.scrollHeight);
    if (m.firstElementChild !== last) { last = m.firstElementChild; const s = q('.fr span')?.innerText || (q('#sec') ? q('h2').innerText : ''), c = topic[s];
      if (c) { R.shown++; if (seen[s]) R.repeats++; seen[s] = 1; if ((c[1] !== 'b' && c[1] !== o.rel) || (c[2] && !both.has(c[2]))) R.bad.push(s); if (c[2]) R.topics = (R.topics || 0) + 1; } }
    const pts = () => q('.pts').innerText.split('\n').map(x => +x.match(/\d+$/)[0]);
    if (t.includes('תחנה 4 מתוך 4')) R.before = pts(); if (t.includes('השולחן סגור') && R.before) R.lastStation = pts().map((x, k) => x - R.before[k]);   // 3 at most
    if (q('.bet')) ((R.stakes ||= {})[q('.bet').className.slice(-1)] ||= new Set()).add(q('.bet em').innerText);                                   // same points for every heat
    if (q('.ans')) R.answers = [...m.querySelectorAll('.ans button')].map(b => b.offsetWidth + 'x' + b.offsetHeight).join();
    if (q('.shot')) { R.end = q('.shot').alt; R.kb = Math.round(q('.shot').src.length / 1024); break; }
    if (o.stop && t.includes(o.stop)) { R.stopped = 1; break; }
    const b = [...m.querySelectorAll('[data-v],[data-p],#open')].filter(x => !x.disabled); if (b.length && !(q('#fz') && b[0].dataset.v === 'y' && o.late)) b[Math.floor(Math.random() * b.length)].click(); await w(o.gap || 4);
  }
  return R;
};
window.fast = () => { const st = window.setTimeout; let t = performance.now(); window.cancelAnimationFrame = clearTimeout; window.requestAnimationFrame = cb => st(() => { t += 500; cb(t); }, 1); window.setTimeout = (f, ms, ...a) => st(f, ms > 100 ? 1 : ms, ...a); };
// plays until some text appears, then checks that reopening the page returns to the very same screen
window.sameAfterReopen = async o => {
  const w = ms => new Promise(r => setTimeout(r, ms)), read = () => document.getElementById('main').innerText;
  const r = await playAll(o); if (!r.stopped) return 'did not reach: ' + o.stop; await w(30);
  const before = read(); document.getElementById('quit').returnValue = 'leave'; document.getElementById('quit').onclose({ target: { returnValue: 'leave' } }); await w(20);
  const b = document.querySelector('#main [data-v=resume]'); if (!b) return 'no resume button'; b.click(); await w(30);
  return read() === before ? 'same' : { before, after: read() };
};
