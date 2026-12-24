// What counts as learned, mistakes to review, and what to do next.
import { $, app, esc, vi, md, store, save, stateOf, data, unitsOf, code, t } from './util.js';
import { missed, dueCount } from './deck.js';

const DAY = 864e5, AGAIN = 7 * DAY; // the final mission counts for good when it is done again after this long
const PARTS = ['main', 'listen', 'read', 'grammar'];

// The three things that make a unit "Can do".
export function goals(id) {
  const s = store.units[id], m = s?.mission || {}, q = PARTS.map(p => s?.q[p]).filter(x => x?.best != null);
  const right = q.reduce((n, x) => n + x.best, 0), total = q.reduce((n, x) => n + x.total, 0);
  return { quiz: q.length === PARTS.length && right >= 0.8 * total, first: !!m.first, again: !!m.done, right, total, parts: q.length };
}
export function status(id) {
  if (!store.units[id]) return 'Not started';
  const g = goals(id);
  return !(g.quiz && g.first) ? 'Learning' : g.again ? 'Can do' : 'Practiced';
}
export const tag = id => { const s = status(id); return `<span class="tag s-${s.replace(' ', '-').toLowerCase()}">${t(s)}</span>`; };
export const goalsHTML = id => {
  const g = goals(id), n = data.notes.goals, m = store.units[id]?.mission;
  const when = m?.first && !g.again ? ` ${n.from} ${new Date(m.first + AGAIN).toLocaleDateString('vi-VN')}.` : '';
  return `<ul class="goals">${[[g.quiz, `${n.quiz}${g.parts ? ` ${n.now} ${g.right}/${g.total}.` : ''}`], [g.first, n.first], [g.again, n.again + when]].map(([ok, x]) => `<li class="${ok ? 'ok' : ''}" lang="vi">${md(x)}</li>`).join('')}</ul>`;
};

// Called after a set of questions is marked.
export function record(id, part, questions, right) {
  const s = stateOf(id).q[part];
  s.total = questions.length;
  s.best = Math.max(s.best ?? 0, right.length);
  for (const q of questions) if (!right.includes(q)) missed(id, part, q.n);
  save();
}
export function recordMission(id, ticks) {
  const m = stateOf(id).mission ??= {};
  if (m.first && Date.now() - m.first >= AGAIN && ticks) m.done = Date.now();
  m.first ??= Date.now();
  save();
}

// Checkpoints: the first half of a level, the second half, and the whole level. Offered once their units are written.
export function checksOf(level) {
  const list = unitsOf(level), half = Math.ceil(list.length / 2);
  return [[`${level}-1`, list.slice(0, half)], [`${level}-2`, list.slice(half)], [level, list]].filter(([, us]) => us.every(u => u.ready)).map(([id, units]) => ({ id, units, whole: id === level }));
}
function nextStep() {
  const n = dueCount(), ready = data.levels.flatMap(l => unitsOf(l.id)).filter(u => u.ready);
  if (n) return { href: '#review/today', text: t('Review now'), why: 'review', n };
  const again = ready.find(u => { const m = store.units[u.id]?.mission; return m?.first && !m.done && Date.now() - m.first >= AGAIN; });
  if (again) return { href: `#mission/${again.id}`, text: t('Do the mission again'), why: 'again', u: again };
  const practiced = u => ['Practiced', 'Can do'].includes(status(u.id));
  const check = data.levels.flatMap(l => checksOf(l.id)).find(c => !store.checks[c.id] && c.units.every(practiced));
  if (check) return { href: `#check/${check.id}`, text: t('Take the checkpoint'), why: 'check' };
  const open = ready.find(u => status(u.id) === 'Learning');
  if (open) return { href: `#unit/${open.id}`, text: t('Continue'), why: 'open', u: open };
  const fresh = ready.find(u => status(u.id) === 'Not started');
  if (fresh) return { href: `#unit/${fresh.id}`, text: t('Start'), why: 'fresh', u: fresh };
}
export const nextHTML = () => {
  const x = nextStep();
  if (!x) return `<div class="next">${vi('p', data.notes.next.none)}</div>`;
  return `<div class="next"><div>${x.u ? `<h2>${code(x.u.id)} ${esc(x.u.title)}</h2>` : ''}${vi('p', data.notes.next[x.why].replace('{n}', x.n))}</div><a class="btn" href="${x.href}">${x.text}</a></div>`;
};

export const checkRow = c => {
  const s = store.checks[c.id], n = c.units;
  return `<li><a href="#check/${c.id}"><span class="what"><b>${c.whole ? `${c.id.toUpperCase()}: ${t('Whole level')}` : `${code(n[0].id)}–${code(n.at(-1).id)}`}</b><small lang="vi">${esc(data.notes[c.whole ? 'checkwhole' : 'checkhalf'])}</small></span><span class="tag ${s ? (s.best >= 0.8 * s.total ? 's-practiced' : 's-learning') : ''}">${s ? `${s.best}/${s.total}` : t('Not started')}</span></a></li>`;
};
export function progressPage() {
  const n = data.notes, started = data.units.filter(u => store.units[u.id]), checks = data.levels.flatMap(l => checksOf(l.id)).filter(c => store.checks[c.id]);
  app.innerHTML = `<div class="wrap page"><h1>${t('Your progress')}</h1>${nextHTML()}
    <section class="part"><h2>${t('Situations')}</h2>${started.length ? started.map(u => `<article class="row-unit"><h3><a href="#unit/${u.id}">${code(u.id)} ${esc(u.title)}</a> ${tag(u.id)}</h3>${goalsHTML(u.id)}</article>`).join('') : vi('p', n.empty)}</section>
    ${checks.length ? `<section class="part"><h2>${t('Checkpoints')}</h2><ul class="units">${checks.map(checkRow).join('')}</ul></section>` : ''}
    <p class="onward"><a class="btn line" href="#review">${t('Open your review book')}</a></p>
    <section class="part"><h2>${t('Keep a copy')}</h2>${vi('p', n.backup)}<p class="row"><button class="btn line" type="button" data-save>${t('Download progress')}</button><label class="btn line">${t('Restore from a file')}<input type="file" accept=".json,application/json"></label></p><p class="said" role="status" lang="vi"></p></section></div>`;
  $('[data-save]').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(store)], { type: 'application/json' }));
    a.download = 'everyday-english-progress.json';
    a.click();
    URL.revokeObjectURL(a.href);
  };
  $('input[type=file]').onchange = async e => {
    try {
      const x = JSON.parse(await e.target.files[0].text());
      if (!x.units || !x.wrong) throw Error('not a progress file');
      Object.assign(store, x);
      save(); progressPage();
      $('.said').textContent = n.restored;
    } catch { $('.said').textContent = n.badfile; }
  };
}
