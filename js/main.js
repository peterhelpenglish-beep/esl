// Loads the course and shows the page named in the address (#level/a2, #unit/a2-01, #play/a2-01/hotel …).
import { $, $$, app, data, loadCourse, getUnit, levelOf, t } from './util.js';
import { stop } from './player.js';
import { leave } from './record.js';
import { homePage, levelPage } from './home.js';
import { unitPage } from './unit.js';
import { playPage, missionPage } from './roleplay.js';
import { dictationPage } from './dictation.js';
import { progressPage } from './progress.js';
import { reviewPage, mixPage, checkPage } from './review.js';
import { notebookPage } from './notebook.js';
import { dueLabel } from './deck.js';

const FAILED = '<p class="wrap wait">This page could not be loaded. Check your connection and reload. If you opened index.html straight from a folder, run it through a local server as described in the README.</p>';
const UNIT = { unit: unitPage, play: playPage, mission: missionPage, dictation: dictationPage };

async function route() {
  stop(); leave();
  const hash = location.hash, [page, id, sub, more] = hash.slice(1).split('/');
  const level = ['level', 'check'].includes(page) ? id?.slice(0, 2) : UNIT[page] && id ? levelOf(id) : '';
  $('#due').textContent = dueLabel();
  document.body.classList.toggle('upper', ['b1', 'b2'].includes(level));
  $$('#nav a').forEach(a => { a.hash === `#level/${level}` || a.hash === `#${page}` ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (page === 'progress') progressPage();
  else if (page === 'review') await reviewPage(id);
  else if (page === 'mix') await mixPage();
  else if (page === 'check') await checkPage(id);
  else if (page === 'notebook') await notebookPage(id || 'a1');
  else if (page === 'level') levelPage(id);
  else if (UNIT[page] && data.units.find(u => u.id === id)?.ready) {
    const u = await getUnit(id).catch(e => { console.error(e); });
    if (location.hash !== hash) return; // the learner has moved on
    if (u) UNIT[page](u, sub, more); else app.innerHTML = FAILED;
  } else homePage();
  scrollTo(0, 0);
}

try {
  await loadCourse();
  $('#nav').innerHTML = data.levels.map(l => `<a href="#level/${l.id}">${l.id.toUpperCase()}</a>`).join('') + `<a href="#review">${t('Review')}<b id="due"></b></a><a class="wide" href="#progress">${t('Progress')}</a>`;
  addEventListener('hashchange', route);
  await route();
} catch (e) {
  console.error(e);
  app.innerHTML = FAILED;
}
