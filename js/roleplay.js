// A conversation with a recorded partner. The site cannot understand speech: the partner's lines are
// written so that any sensible answer leads on, and the learner compares with a model at the end.
import { $, $$, app, esc, vi, save, stateOf, data, words, t } from './util.js';
import { play, stop, clip } from './player.js';
import { startRecording, stopRecording } from './record.js';
import { letterHTML } from './quiz.js';
import { ticksHTML } from './unit.js';
import { recordMission, goalsHTML } from './progress.js';
import { addUnit } from './deck.js';

const card = c => `<div class="card">${vi('p', c.you)}<dl>${c.facts.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl></div>`;
const ROUNDS = ['With help', 'On your own', 'With a surprise'];

// random: the learner came here from "a random situation"
export function playPage(u, id, random) {
  const c = u.scenes.find(x => x.id === id) || u.scenes[0], s = stateOf(u.id), N = data.notes;
  const rounds = c.twist ? 3 : 2, done = s.scenes[c.id] || 0, exit = `#unit/${u.id}`;
  app.innerHTML = `<div class="wrap page"><p><a href="${random ? '#review' : exit}">${t(random ? 'Back to review' : 'Back to the unit')}</a></p><h1>${esc(c.title)}</h1>${card(c)}
    <ol class="rounds">${ROUNDS.slice(0, rounds).map((x, i) => `<li><button type="button" class="btn ${i === (random ? 1 : Math.min(done, rounds - 1)) ? '' : 'line'}" data-round="${i}">${t(x)}</button>${vi('p', N.rounds[i])}</li>`).join('')}</ol></div>`;
  $$('[data-round]').forEach(b => { b.onclick = () => {
    const r = +b.dataset.round, turns = r === 2 ? [...c.turns.slice(0, c.twist.from), ...c.twist.turns] : c.turns;
    talk(c, turns, r === 0, answers => {
      s.scenes[c.id] = Math.max(done, r + 1); save();
      app.innerHTML = `<div class="wrap page"><h1>${t('Listen to yourself')}</h1>${vi('p', N.compare)}${reviewHTML(c, turns, answers)}
        <p class="row onward"><button type="button" class="btn line" data-more>${t('Choose another round')}</button>${random ? `<a class="btn" href="#mix">${t('Another situation')}</a>` : `<a class="btn" href="${exit}">${t('Back to the unit')}</a>`}</p></div>`;
      mountReview(turns, answers);
      $('[data-more]').onclick = () => { stop(); playPage(u, id, random); };
    });
  }; });
  scrollTo(0, 0);
}

// Runs the conversation. answers[i] is the address of a recording, or null when nothing was recorded.
function talk(c, turns, help, end) {
  const answers = [], here = location.hash;
  const ask = i => {
    const x = turns[i];
    app.innerHTML = `<div class="wrap page talk"><p class="lead">${i + 1} / ${turns.length}</p><details class="facts" ${help || !i ? 'open' : ''}><summary>${t('Your card')}</summary>${card(c)}</details>
      <div class="script"><div class="say-line now"><b class="who">${esc(c.them)}</b><p ${help ? '' : 'hidden'}>${esc(x.t)}</p>${help ? '' : `<button type="button" class="text" data-words>${t('Show the words')}</button>`}${clip(x.audio)}</div></div>
      <div class="turn">${help ? `${vi('p', x.do, 'class="job"')}<p class="en">${esc(x.hint)}</p>` : vi('p', data.notes.yourturn, 'class="job"')}
        <p class="row"><button type="button" class="btn" data-rec>${t('Record')}</button><button type="button" class="text" data-skip>${t('Say it without recording')}</button></p><p class="said" role="status"></p></div></div>`;
    scrollTo(0, 0);
    play(x.audio);
    $('[data-words]')?.addEventListener('click', e => { e.currentTarget.previousElementSibling.hidden = false; e.currentTarget.remove(); });
    const next = a => { answers[i] = a; if (location.hash !== here) return; i + 1 < turns.length ? ask(i + 1) : (stop(), end(answers), scrollTo(0, 0)); };
    const rec = $('[data-rec]'), skip = $('[data-skip]');
    skip.onclick = () => next(null);
    rec.onclick = async () => {
      if (rec.classList.contains('live')) { rec.disabled = true; stopRecording(); return; }
      stop();
      rec.disabled = true;
      const ok = await startRecording(next);
      rec.disabled = false;
      if (!ok) { rec.hidden = true; $('.said').textContent = 'No microphone available. Say it aloud, then go on.'; skip.className = 'btn'; return; }
      skip.hidden = true; rec.classList.add('live'); rec.innerHTML = t('Stop and go on');
    };
  };
  ask(0);
}

const reviewHTML = (c, turns, answers) => `<p><button type="button" class="btn" data-whole>${t('Play the whole conversation')}</button></p>
  <ol class="script heard">${turns.map((x, i) => `<li data-i="${i}"><div class="say-line"><b class="who">${esc(c.them)}</b><p>${esc(x.t)}</p>${clip(x.audio)}</div>
    <div class="say-line you"><b class="who">${t('You')}</b>${answers[i] ? clip(answers[i]) : vi('p', data.notes.norecording, 'class="hint"')}<details><summary>${t('Show a model answer')}</summary><p class="en">${esc(x.model)}</p>${clip(x.modelAudio)}</details></div></li>`).join('')}</ol>`;
function mountReview(turns, answers) {
  $('[data-whole]').onclick = async () => {
    const here = $('.heard');
    for (const [i, x] of turns.entries()) for (const src of [x.audio, answers[i] || x.modelAudio]) {
      if (!here.isConnected) return;
      $$('li[data-i]', here).forEach(l => l.classList.toggle('on', +l.dataset.i === i));
      if (!await play(src)) return;
    }
  };
}

/* The final mission: the call without help, then the message, then a check of your own work */
export function missionPage(u) {
  const m = u.mission, s = stateOf(u.id), N = data.notes, exit = `#unit/${u.id}`;
  app.innerHTML = `<div class="wrap page"><p><a href="${exit}">${t('Back to the unit')}</a></p><h1>${t('Final mission')}</h1>${card(m)}<ul class="rules">${N.missionrules.map(x => vi('li', x)).join('')}</ul>
    <p><button type="button" class="btn" data-go>${t('Start')}</button></p></div>`;
  $('[data-go]').onclick = () => talk(m, m.turns, false, write);
  scrollTo(0, 0);

  const write = answers => {
    app.innerHTML = `<div class="wrap page"><h1>${t('Now read and write')}</h1>${vi('p', m.task)}${card(m)}<div class="cols"><div>${letterHTML(m.mail)}</div><div><textarea aria-label="Your reply" spellcheck="false"></textarea><p class="count"></p><button type="button" class="btn" data-check>${t('Check your work')}</button></div></div></div>`;
    const box = $('textarea'), count = () => { $('.count').innerHTML = vi('span', `${words(box.value)} ${N.words} (${m.min}–${m.max})`); };
    count(); box.oninput = count;
    $('[data-check]').onclick = () => check(answers, box.value);
  };
  const check = (answers, text) => {
    app.innerHTML = `<div class="wrap page"><h1>${t('Check your work')}</h1>${vi('p', N.compare)}${reviewHTML(m, m.turns, answers)}
      <section class="part"><h2>${t('Your reply')}</h2><p class="letter model">${esc(text) || '…'}</p>${vi('p', m.answer, 'class="goal"')}<details><summary>${t('Show a model answer')}</summary><p class="letter model">${esc(m.model)}</p></details></section>
      <section class="part"><h2>${t('Can you do it?')}</h2>${vi('p', N.honest)}${ticksHTML(m.checks)}<button type="button" class="btn" data-end>${t('Finish')}</button></section></div>`;
    scrollTo(0, 0);
    mountReview(m.turns, answers);
    $('[data-end]').onclick = () => {
      const all = $$('[data-tick]').every(x => x.checked);
      stop();
      recordMission(u.id, all);
      addUnit(u);
      const g = s.mission.done ? 'cando' : all ? 'later' : 'more';
      app.innerHTML = `<div class="wrap page"><h1>${t(g === 'cando' ? 'Can do' : 'Mission done')}</h1>${vi('p', N.result[g], 'class="lead"')}${goalsHTML(u.id)}<p class="row onward"><a class="btn" href="${exit}">${t('Back to the unit')}</a></p></div>`;
      scrollTo(0, 0);
    };
  };
}
