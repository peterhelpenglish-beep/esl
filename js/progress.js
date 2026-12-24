// What counts as learned, mistakes to review, and what to do next.
import { $, app, esc, vi, md, store, save, stateOf, data, getUnit, unitsOf, code, t } from './util.js';
import { mountQuiz } from './quiz.js';

const DAY = 864e5, GAPS = [1, 3, 7]; // days until the next look at a mistake; right three times in a row clears it
const AGAIN = 7 * DAY; // the final mission counts for good when it is done again after this long
const today = () => new Date().setHours(0, 0, 0, 0);
const PARTS = ['main', 'listen', 'read'];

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
  for (const q of questions) if (!right.includes(q)) store.wrong[`${id}/${part}/${q.n}`] = { step: 0, due: today() + DAY };
  save();
}
export function recordMission(id, ticks) {
  const m = stateOf(id).mission ??= {};
  if (m.first && Date.now() - m.first >= AGAIN && ticks) m.done = Date.now();
  m.first ??= Date.now();
  save();
}

const due = () => Object.entries(store.wrong).filter(([, w]) => w.due <= Date.now());
function nextStep() {
  const n = due().length, ready = data.levels.flatMap(l => unitsOf(l.id)).filter(u => u.ready);
  if (n) return { href: '#review', text: t('Review mistakes'), why: 'review' };
  const again = ready.find(u => { const m = store.units[u.id]?.mission; return m?.first && !m.done && Date.now() - m.first >= AGAIN; });
  if (again) return { href: `#mission/${again.id}`, text: t('Do the mission again'), why: 'again', u: again };
  const open = ready.find(u => status(u.id) === 'Learning');
  if (open) return { href: `#unit/${open.id}`, text: t('Continue'), why: 'open', u: open };
  const fresh = ready.find(u => status(u.id) === 'Not started');
  if (fresh) return { href: `#unit/${fresh.id}`, text: t('Start'), why: 'fresh', u: fresh };
}
export const nextHTML = () => {
  const x = nextStep();
  if (!x) return `<div class="next">${vi('p', data.notes.next.none)}</div>`;
  return `<div class="next"><div>${x.u ? `<h2>${code(x.u.id)} ${esc(x.u.title)}</h2>` : ''}${vi('p', data.notes.next[x.why])}</div><a class="btn" href="${x.href}">${x.text}</a></div>`;
};

export function progressPage() {
  const n = data.notes, started = data.units.filter(u => store.units[u.id]), waiting = Object.keys(store.wrong).length, now = due().length;
  app.innerHTML = `<div class="wrap page"><h1>${t('Your progress')}</h1>${nextHTML()}
    <section class="part"><h2>${t('Situations')}</h2>${started.length ? started.map(u => `<article class="row-unit"><h3><a href="#unit/${u.id}">${code(u.id)} ${esc(u.title)}</a> ${tag(u.id)}</h3>${goalsHTML(u.id)}</article>`).join('') : vi('p', n.empty)}</section>
    <section class="part"><h2>${t('Mistakes to review')}</h2>${vi('p', n.mistakes)}<p><b lang="vi">${esc(n.count.replace('{now}', now).replace('{later}', waiting - now))}</b></p>${waiting ? `<p><a class="btn ${now ? '' : 'line'}" href="#review">${t('Review mistakes')}</a></p>` : ''}</section>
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

/* Review: one earlier mistake at a time, with its recording or text */
export async function reviewPage() {
  const all = Object.entries(store.wrong), list = (due().length ? due() : all).sort((a, b) => a[1].due - b[1].due).slice(0, 20), total = list.length;
  let right = 0;
  const step = async () => {
    const [key, w] = list.shift() || [];
    if (!key) {
      app.innerHTML = `<div class="wrap page"><h1>${t('Review mistakes')}</h1>${total ? `<p class="score"><b>${right}/${total}</b></p>` : vi('p', data.notes.noreview)}${nextHTML()}</div>`;
      return;
    }
    const [id, part, n] = key.split('/'), u = await getUnit(id), p = u[part], q = p.questions.find(x => x.n === +n);
    if (location.hash !== '#review') return;
    if (!q) { delete store.wrong[key]; save(); return step(); } // the question no longer exists
    app.innerHTML = `<div class="wrap page"><p class="lead">${total - list.length} / ${total}</p><h1>${esc(p.title)}</h1><div class="quiz"></div><p class="after"></p></div>`;
    mountQuiz($('.quiz'), p, [q], { once: true }, ok => {
      if (ok.length) {
        right++; w.step++;
        if (w.step >= GAPS.length) delete store.wrong[key]; else w.due = today() + GAPS[w.step] * DAY;
      } else Object.assign(w, { step: 0, due: today() + DAY });
      $('.after').innerHTML = `<button type="button" class="btn">${list.length ? t('Next') : t('Finish')}</button>`;
      $('.after button').onclick = step;
    });
    scrollTo(0, 0);
  };
  await step();
}
