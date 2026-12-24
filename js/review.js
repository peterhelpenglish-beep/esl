// The review book: today's cards, random situations, and checkpoints over several units.
import { $, $$, app, esc, vi, store, save, stateOf, data, getUnit, unitsOf, levelOf, shuffle, code, t } from './util.js';
import { play, stop, clip } from './player.js';
import { echo, mountEchoes } from './record.js';
import { mountQuiz } from './quiz.js';
import { meaning, gap, choices, wordQuestions } from './words.js';
import { dueCards, dueMistakes, dueCount, dueLabel, gradeMistake, grade, missed, SOLID } from './deck.js';
import { nextHTML, checksOf, checkRow } from './progress.js';

const MOST = 20; // cards in one sitting
const started = () => data.units.filter(u => u.ready && store.units[u.id]);
const load = async keys => { const ids = [...new Set(keys.map(k => k.split('/')[0]))]; return Object.fromEntries(await Promise.all(ids.map(async id => [id, await getUnit(id)]))); };

export async function reviewPage(kind) {
  if (kind === 'today') return session([...shuffle(dueMistakes()), ...shuffle(dueCards())].slice(0, MOST), true);
  // Ahead of time: the least certain cards first. A right answer does not move a card, a wrong one sets it back.
  if (kind === 'ahead') return session(shuffle(Object.keys(store.deck).sort((a, b) => store.deck[a].box - store.deck[b].box).slice(0, MOST)), false);
  if (kind === 'quick') return session(shuffle(await quickKeys()).slice(0, 6), false);

  const n = data.notes.review, deck = Object.entries(store.deck), due = dueCount(), solid = deck.filter(([, c]) => c.box >= SOLID).length;
  const checks = data.levels.flatMap(l => checksOf(l.id));
  const link = (href, title, text) => `<li><a href="${href}"><span class="what"><b>${t(title)}</b><small lang="vi">${esc(text)}</small></span></a></li>`;
  app.innerHTML = `<div class="wrap page"><h1>${t('Review')}</h1>${vi('p', n.lead, 'class="lead"')}
    <div class="next"><div><h2>${t('Today')}</h2>${vi('p', due ? n.due.replace('{n}', due) : deck.length ? n.clear : n.empty)}</div>${due ? `<a class="btn" href="#review/today">${t('Review now')}</a>` : deck.length ? `<a class="btn line" href="#review/ahead">${t('Practice ahead')}</a>` : ''}</div>
    ${deck.length ? `<div class="deck">${vi('p', n.deck.replace('{all}', deck.length).replace('{solid}', solid))}<i style="--w:${100 * solid / deck.length}%"></i></div>` : ''}
    <section class="part"><h2>${t('Use what you know')}</h2><ul class="units">${link('#review/quick', 'Quick reactions', n.quick)}${link('#mix', 'A random situation', n.mix)}</ul></section>
    <section class="part"><h2>${t('Checkpoints')}</h2>${vi('p', data.notes.checks)}<ul class="units">${checks.map(checkRow).join('')}</ul></section>
    <section class="part"><h2>${t('Look it up')}</h2><ul class="units">${link('#notebook', 'Notebook', n.notebook)}${link('#progress', 'Your progress', n.progress)}</ul></section></div>`;
}
async function quickKeys() {
  const list = started(), use = list.length ? list : unitsOf('a1').filter(u => u.ready).slice(0, 1);
  return (await Promise.all(use.map(u => getUnit(u.id)))).flatMap(u => u.quick.map((_, i) => `${u.id}/quick/${i}`));
}

/* One card after another. counted: right answers move cards on. A card that went wrong comes back once at the end. */
async function session(keys, counted) {
  const here = location.hash, units = await load(keys), misses = [];
  if (location.hash !== here) return;
  const list = keys.map(key => ({ key })), first = keys.length;
  let right = 0, at = 0;
  const step = () => {
    stop();
    const x = list[at++];
    if (!x) return finish();
    const [uid, part, n] = x.key.split('/'), u = units[uid], mistake = x.key in store.wrong && !['words', 'phrases', 'quick'].includes(part);
    const item = mistake ? u[part]?.questions.find(q => q.n === +n) : u[part]?.[n];
    if (!item) { delete store.wrong[x.key]; delete store.deck[x.key]; save(); return step(); } // the unit has changed since
    const done = ok => {
      if (!x.again) {
        if (ok) right++; else { misses.push(item); if (!mistake) list.push({ key: x.key, again: true }); }
        if (mistake) gradeMistake(x.key, ok); else if (counted || !ok) grade(x.key, ok);
        save();
        $('#due').textContent = dueLabel();
      }
      $('.after').innerHTML = `<button type="button" class="btn">${at < list.length ? t('Next') : t('Finish')}</button>`;
      $('.after button').onclick = step;
      $('.after button').focus({ preventScroll: true });
    };
    app.innerHTML = `<div class="wrap page"><div class="deck slim"><p>${Math.min(at, list.length)} / ${list.length}</p><i style="--w:${100 * at / list.length}%"></i></div><p class="hint">${code(uid)} ${esc(u.title)}</p><div class="now"></div><p class="after"></p></div>`;
    const root = $('.now');
    if (mistake) {
      root.innerHTML = '<div class="quiz"></div>';
      mountQuiz($('.quiz'), part === 'grammar' ? null : u[part], [item], { once: true }, ok => done(ok.length === 1));
    } else if (part === 'words') wordCard(root, u.words, +n, store.deck[x.key]?.box || 0, done);
    else sayCard(root, item, done);
    scrollTo(0, 0);
  };
  const finish = () => {
    app.innerHTML = `<div class="wrap page"><h1>${t('Review done')}</h1>${first ? `<p class="score"><b>${right}/${first}</b> ${vi('span', data.notes.review[right === first ? 'allright' : 'someback'])}</p>` : vi('p', data.notes.review.clear)}
      ${misses.length ? `<h2>${t('See these again')}</h2><ul class="phrases">${misses.map(x => `<li><p class="en">${esc(x.t || x.q.replace(/\{\}|_{2,}/, x.opts ? x.opts[x.a] : x.a[0]))}</p>${vi('p', x.vi || x.when || x.why, 'class="hint"')}${x.audio ? clip(x.audio) : ''}</li>`).join('')}</ul>` : ''}
      <p class="row onward"><a class="btn" href="#mix">${t('A random situation')}</a><a class="btn line" href="#review">${t('Back to review')}</a></p></div>`;
    scrollTo(0, 0);
  };
  step();
}

// A word gets harder as it is remembered: hear it, then find it, then write it.
function wordCard(root, words, i, box, done) {
  const w = words[i], q = { n: 1, ...(box === 0 ? meaning(words, i) : box === 1 ? { q: 'Which word is it?', hint: w.vi, ...choices(words, i, 't'), why: `*${w.t}*. *${w.eg}*` } : gap(w)) };
  root.innerHTML = '<div class="quiz"></div>';
  mountQuiz($('.quiz', root), null, [q], { once: true }, ok => {
    root.insertAdjacentHTML('beforeend', `<p>${clip(w.audio)}</p>`);
    play(w.audio);
    done(ok.length === 1);
  });
  if (box === 0) play(w.audio);
  $('input[type=text]', root)?.focus({ preventScroll: true });
}
// A sentence is said aloud first, then compared. The learner is the judge.
function sayCard(root, x, done) {
  const n = data.notes.review;
  root.innerHTML = `<div class="say-card">${vi('p', x.when || x.job, 'class="job"')}${x.when ? '' : vi('p', `“${x.vi}”`)}${vi('p', n.say, 'class="hint"')}<div class="row">${echo()}<button type="button" class="btn" data-show>${t('Show the answer')}</button></div></div><div class="answer"></div>`;
  mountEchoes(root);
  $('[data-show]', root).onclick = e => {
    e.currentTarget.remove();
    $('.answer', root).innerHTML = `<div class="say-line you"><p>${esc(x.t)}</p>${clip(x.audio)}</div>${vi('p', n.judge)}<p class="row"><button type="button" class="btn" data-ok="1">${t('Yes')}</button><button type="button" class="btn line" data-ok="">${t('Not yet')}</button></p>`;
    play(x.audio);
    $$('[data-ok]', root).forEach(b => { b.onclick = () => { $$('[data-ok]', root).forEach(y => { y.disabled = true; y.classList.toggle('line', y !== b); }); done(!!b.dataset.ok); }; });
  };
}

/* A role-play from any unit the learner has opened, the least practiced ones first */
export async function mixPage() {
  const list = started(), use = list.length ? list : unitsOf('a1').filter(u => u.ready).slice(0, 1);
  const units = await Promise.all(use.map(u => getUnit(u.id)));
  if (location.hash !== '#mix') return;
  const all = shuffle(units.flatMap(u => u.scenes.map(s => ({ u, s, n: stateOf(u.id).scenes[s.id] || 0 })))).sort((a, b) => a.n - b.n);
  const pick = all[Math.floor(Math.random() * Math.min(5, all.length))];
  location.replace(`#play/${pick.u.id}/${pick.s.id}/mix`);
}

/* Checkpoint: grammar and words from several units, new questions every time */
export async function checkPage(id) {
  const c = checksOf(levelOf(id || '')).find(x => x.id === id);
  if (!c) return reviewPage();
  const units = await Promise.all(c.units.map(u => getUnit(u.id)));
  if (location.hash !== `#check/${id}`) return;
  const each = c.whole ? 15 : 10;
  const from = make => shuffle(units.flatMap(u => make(u).map(q => ({ ...q, u, real: q.n })))).slice(0, each);
  const list = [...from(u => u.grammar.questions.map(q => ({ ...q, part: 'grammar' }))), ...from(u => wordQuestions(u.words).map(q => ({ ...q, part: 'words' })))].map((q, i) => ({ ...q, n: i + 1 }));
  app.innerHTML = `<div class="wrap page"><h1>${c.whole ? id.toUpperCase() : `${code(c.units[0].id)}–${code(c.units.at(-1).id)}`} ${t('Checkpoint')}</h1>${vi('p', data.notes.checkstart.replace('{n}', list.length), 'class="lead"')}<div class="result"></div><div class="quiz"></div></div>`;
  mountQuiz($('.quiz'), null, list, { once: true }, right => {
    const s = store.checks[id] ??= { best: 0, total: list.length }, weak = {};
    s.best = Math.max(s.best, right.length); s.last = Date.now();
    for (const q of list) if (!right.includes(q)) {
      (weak[q.u.id] ??= { u: q.u, n: 0 }).n++;
      if (q.part === 'words') grade(`${q.u.id}/words/${q.real - 1}`, false); else missed(q.u.id, 'grammar', q.real);
    }
    save();
    const worst = Object.values(weak).sort((a, b) => b.n - a.n).slice(0, 3), scenes = c.whole ? shuffle(units).slice(0, 3).map(u => ({ u, s: shuffle(u.scenes)[0] })) : [];
    $('.result').innerHTML = `<div class="next"><div><h2>${right.length}/${list.length}</h2>${vi('p', data.notes[right.length >= 0.8 * list.length ? 'checkpass' : 'checkmore'])}</div></div>
      ${worst.length ? `<h2>${t('Study these again')}</h2><ul class="units">${worst.map(({ u, n }) => `<li><a href="#unit/${u.id}"><span class="plate">${code(u.id)}</span><span class="what"><b>${esc(u.title)}</b><small lang="vi">${esc(data.notes.wrongcount.replace('{n}', n))}</small></span></a></li>`).join('')}</ul>` : ''}
      ${scenes.length ? `<h2 class="group">${t('Now use it')}</h2>${vi('p', data.notes.checkscenes)}<ul class="units">${scenes.map(({ u, s }) => `<li><a href="#play/${u.id}/${s.id}/mix"><span class="plate">${code(u.id)}</span><span class="what"><b>${esc(s.title)}</b><small lang="vi">${esc(s.you)}</small></span></a></li>`).join('')}</ul>` : ''}
      <h2 class="group">${t('Your answers')}</h2>`;
    setTimeout(() => scrollTo(0, 0));
  });
}
