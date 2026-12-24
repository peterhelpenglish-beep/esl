// One situation in four stages: understand, practice, handle it, use it.
import { $, $$, app, esc, md, vi, words, store, save, stateOf, data, table, code, levelOf, t } from './util.js';
import { play, clip, icon } from './player.js';
import { echo, mountEchoes } from './record.js';
import { mountQuiz } from './quiz.js';
import { record, tag, goalsHTML } from './progress.js';
import { wordQuestions } from './words.js';
import { addUnit, grade } from './deck.js';

const STAGES = ['Understand', 'Practice', 'Handle it', 'Use it'];
const part = (title, body) => `<section class="part" data-part="${esc(title)}"><h2>${t(title)}</h2>${body}</section>`;
export const ticksHTML = (list, on = {}) => `<ul class="ticks">${list.map((x, i) => `<li><label><input type="checkbox" data-tick="${i}" ${on[i] ? 'checked' : ''}><span lang="vi">${md(x)}</span></label></li>`).join('')}</ul>`;

export function unitPage(u) {
  const s = stateOf(u.id), N = data.notes, mine = u.main.script.map((x, i) => ({ ...x, i })).filter(x => x.who === u.main.you);
  save();
  const sceneLink = c => `<li><a href="#play/${u.id}/${c.id}"><span class="what"><b>${esc(c.title)}</b><small lang="vi">${esc(c.you)}</small></span><span class="tag ${s.scenes[c.id] ? 's-practiced' : ''}">${s.scenes[c.id] ? `${s.scenes[c.id]}/${c.twist ? 3 : 2}` : t('Not started')}</span></a></li>`;
  const panels = [
    part('The situation', `${vi('p', u.scene)}<div class="goal">${vi('b', N.goal)}${vi('p', u.task)}</div>`)
    + part('Listen first', `${vi('p', N.first)}<div data-quiz="main"></div>`)
    + part('Words', `${vi('p', N.wordlist)}<ul class="words">${u.words.map(x => `<li>${icon(x.audio)}<div><p><b class="en">${esc(x.t)}</b> <span lang="vi">${esc(x.vi)}</span></p><p class="en eg">${esc(x.eg)}</p></div></li>`).join('')}</ul>`)
    + part('Key phrases', `${vi('p', N.phrases)}<ul class="phrases">${u.phrases.map(x => `<li>${vi('p', x.job, 'class="job"')}<p class="en">${esc(x.t)}</p>${vi('p', x.vi, 'class="hint"')}<p class="swap">${t('Swap in')} ${x.swap.map(w => `<i>${esc(w)}</i>`).join('')}</p>${clip(x.audio)}</li>`).join('')}</ul>`)
    + part('Just enough grammar', `<h3 lang="vi">${md(u.grammar.h)}</h3>${vi('p', u.grammar.p)}${table(u.grammar.table)}${vi('p', u.grammar.note)}`),

    part('Word practice', `${vi('p', N.wordpractice)}<div data-quiz="words"></div>`)
    + part('Grammar practice', `${vi('p', N.grammarpractice)}<div data-quiz="grammar"></div>`)
    + part('Listen for details', `${vi('p', u.listen.scene)}<div data-quiz="listen"></div>`)
    + part('Read', `${vi('p', u.read.scene)}<div data-quiz="read"></div>`)
    + part('Say it clearly', `<ol class="says">${u.sounds.map(x => `<li><p class="en">${esc(x.t)}</p>${vi('p', x.note)}<div class="row">${clip(x.audio)}${echo()}</div></li>`).join('')}</ol>`)
    + part('Repeat line by line', `${vi('p', N.shadow)}<ol class="says">${mine.map(x => `<li><p class="en">${esc(x.t)}</p><div class="row"><button type="button" class="clip" data-line="${x.i}">${t('Listen')}</button>${echo()}</div></li>`).join('')}</ol>`)
    + part('Dictation', `${vi('p', N.dictation)}<ul class="units">${['main', 'listen'].map(k => `<li><a href="#dictation/${u.id}/${k}"><span class="what"><b>${esc(u[k].title)}</b></span></a></li>`).join('')}</ul>`),

    part('Traps', `<ol class="traps">${u.traps.map(x => `<li><h3 lang="vi">${md(x.name)}</h3><p class="en">${esc(x.t)}</p>${clip(x.audio)}<dl><dt class="no">${t('What goes wrong')}</dt>${vi('dd', x.wrong)}<dt>${t('The way out')}</dt>${vi('dd', x.out)}</dl></li>`).join('')}</ol>`)
    + part('When you are stuck', `<ul class="phrases">${u.stuck.map(x => `<li>${vi('p', x.when, 'class="job"')}<p class="en">${esc(x.t)}</p>${vi('p', x.why, 'class="hint"')}${clip(x.audio)}</li>`).join('')}</ul>`)
    + part('Common mistakes', `<ul class="fixes">${u.mistakes.map(x => `<li><p class="bad"><s>${esc(x.bad)}</s></p><p class="en">${esc(x.good)}</p>${vi('p', x.why, 'class="hint"')}</li>`).join('')}</ul>`),

    part('Quick reactions', `${vi('p', N.quick)}<ol class="quick">${u.quick.map(x => `<li>${vi('p', x.when, 'class="job"')}<div class="row">${echo()}</div><details><summary>${t('Show a model answer')}</summary><p class="en">${esc(x.t)}</p>${clip(x.audio)}</details></li>`).join('')}</ol>`)
    + part('Role-play', `${vi('p', N.roleplay)}<ul class="units">${sceneLink(u.scenes[0])}</ul><h3>${t('Same skill, new place')}</h3><ul class="units">${u.scenes.slice(1).map(sceneLink).join('')}</ul>`)
    + part('Write', `${vi('p', u.write.task)}<div class="writer"></div>`)
    + part('Final mission', `${vi('p', N.mission)}<div class="goal">${vi('b', N.goal)}${vi('p', u.task)}</div><p><a class="btn" href="#mission/${u.id}">${t('Open the mission')}</a></p>${goalsHTML(u.id)}`),
  ];
  app.innerHTML = `<div class="wrap page unit"><p><a href="#level/${levelOf(u.id)}">${levelOf(u.id).toUpperCase()}</a></p><header class="unit-head"><span class="plate big">${code(u.id)}</span><div><h1>${esc(u.title)}</h1>${vi('p', u.vi)}</div>${tag(u.id)}</header>
    <div class="stages" role="tablist">${STAGES.map((x, i) => `<button type="button" role="tab" id="tab${i}" aria-controls="panel${i}" data-stage="${i}">${t(x)}</button>`).join('')}</div>
    ${panels.map((x, i) => `<div role="tabpanel" id="panel${i}" aria-labelledby="tab${i}">${x}${STAGES[i + 1] ? `<p class="onward"><button type="button" class="btn" data-stage="${i + 1}">${t('Next')}: ${esc(STAGES[i + 1])}</button></p>` : ''}</div>`).join('')}</div>`;

  const show = i => {
    $$('[role=tabpanel]').forEach((p, j) => { p.hidden = i !== j; });
    $$('[role=tab]').forEach((b, j) => { b.setAttribute('aria-selected', i === j); b.tabIndex = i === j ? 0 : -1; });
  };
  show(s.stage ?? 0);
  // Short links to the parts of each stage
  $$('[role=tabpanel]').forEach(p => {
    const parts = $$('.part', p);
    p.insertAdjacentHTML('afterbegin', `<nav class="jump" aria-label="In this stage">${parts.map((x, i) => `<button type="button" data-jump="${i}">${t(x.dataset.part)}</button>`).join('')}</nav>`);
    $('.jump', p).onclick = e => { const b = e.target.closest('[data-jump]'); if (b) parts[b.dataset.jump].scrollIntoView({ behavior: 'smooth' }); };
  });
  const page = $('.unit');
  page.addEventListener('click', e => {
    const b = e.target.closest('[data-stage],[data-line]');
    if (!b) return;
    if (b.dataset.line) { const i = +b.dataset.line, x = u.main.script; play(u.main.audio, { at: x[i].at, end: x[i + 1] ? x[i + 1].at - 0.1 : u.main.dur }); return; }
    s.stage = +b.dataset.stage;
    save(); show(s.stage);
    if (!b.role) $('.stages').scrollIntoView();
  });
  $('.stages').addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: 3 }[e.key];
    if (step) { const b = $$('[role=tab]')[((s.stage ?? 0) + step) % 4]; b.click(); b.focus(); }
  });
  $$('[data-quiz]').forEach(root => {
    const k = root.dataset.quiz;
    if (k === 'words') {
      const list = wordQuestions(u.words);
      mountQuiz(root, null, list, s.q.words ??= {}, right => {
        addUnit(u);
        // A word that is already further along in the review book is only set back, never pushed ahead.
        list.forEach((q, i) => { const key = `${u.id}/words/${i}`, ok = right.includes(q); if (!ok || store.deck[key].box === 0) grade(key, ok); });
        $('.goal', root)?.remove();
        root.insertAdjacentHTML('beforeend', `<p class="goal" lang="vi">${esc(N.added)} <a href="#review">${t('Open your review book')}</a></p>`);
      });
      return;
    }
    mountQuiz(root, k === 'grammar' ? null : u[k], u[k].questions, s.q[k] ??= {}, right => { record(u.id, k, u[k].questions, right); $('.unit-head .tag').outerHTML = tag(u.id); $('.goals').outerHTML = goalsHTML(u.id); });
  });
  mountEchoes(page);
  mountWriter($('.writer'), u.write, s.write ??= {});
}

// A box to write in, with a word count, a self-check and a model answer that opens after writing.
export function mountWriter(root, w, s) {
  root.innerHTML = `<textarea aria-label="Your message" spellcheck="false">${esc(s.text || '')}</textarea><p class="count"></p>${ticksHTML(w.checks, s.ticks)}
    <details><summary>${t('Show a model answer')}</summary><p class="letter model">${esc(w.model)}</p>${w.notes ? `<ul>${w.notes.map(x => vi('li', x)).join('')}</ul>` : ''}</details>`;
  const box = $('textarea', root), count = () => {
    const n = words(box.value);
    $('.count', root).innerHTML = vi('span', `${n} ${data.notes.words} (${w.min}–${w.max})`);
  };
  count();
  box.oninput = () => { s.text = box.value; save(); count(); };
  $$('[data-tick]', root).forEach(x => { x.onchange = () => { (s.ticks ??= {})[x.dataset.tick] = x.checked; save(); }; });
}
