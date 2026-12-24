// Everything taught so far in one place: the grammar and the words of each unit.
import { app, esc, md, vi, store, data, getUnit, unitsOf, table, code, t } from './util.js';
import { icon } from './player.js';
import { SOLID } from './deck.js';

export async function notebookPage(level) {
  const units = await Promise.all(unitsOf(level).filter(u => u.ready).map(u => getUnit(u.id)));
  if (!location.hash.startsWith('#notebook')) return;
  const known = (id, i) => { const c = store.deck[`${id}/words/${i}`]; return c ? `<small class="box ${c.box >= SOLID ? 'ok' : ''}">${t(c.box >= SOLID ? 'Known well' : 'In review')}</small>` : ''; };
  app.innerHTML = `<div class="wrap page"><p><a href="#review">${t('Back to review')}</a></p><h1>${t('Notebook')}</h1>
    <nav class="track" aria-label="Level">${data.levels.map(l => `<a href="#notebook/${l.id}" ${l.id === level ? 'aria-current="page"' : ''}>${l.id.toUpperCase()}</a>`).join('')}</nav>
    ${units.length ? units.map(u => `<section class="part"><h2>${code(u.id)} ${esc(u.title)}</h2>
      <details><summary>${t('Grammar')}</summary><h3 lang="vi">${md(u.grammar.h)}</h3>${vi('p', u.grammar.p)}${table(u.grammar.table)}${vi('p', u.grammar.note)}</details>
      <details><summary>${t('Words')}</summary><ul class="words">${u.words.map((x, i) => `<li>${icon(x.audio)}<div><p><b class="en">${esc(x.t)}</b> <span lang="vi">${esc(x.vi)}</span> ${known(u.id, i)}</p><p class="en eg">${esc(x.eg)}</p></div></li>`).join('')}</ul></details>
      <details><summary>${t('Key phrases')}</summary><ul class="words">${u.phrases.map(x => `<li>${icon(x.audio)}<div><p class="en">${esc(x.t)}</p><p class="hint" lang="vi">${esc(x.job)}</p></div></li>`).join('')}</ul></details>
      <p><a href="#unit/${u.id}">${t('Open the unit')}</a></p></section>`).join('') : vi('p', data.notes.nounits)}</div>`;
}
