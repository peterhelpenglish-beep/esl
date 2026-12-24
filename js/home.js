// The home page with the route from A1 to B2, and the list of situations in a level.
import { $$, app, esc, vi, store, save, data, unitsOf, trackOf, code, TRACKS, t } from './util.js';
import { nextHTML, status, tag, checksOf, checkRow } from './progress.js';

const ROW = 104; // height of one level on the route, in pixels
const y = i => ROW * i + ROW / 2;
// One road up to the end of A2, then two: work and school.
const roads = () => {
  const fork = y(1) + 20, line = (k, d) => `<path class="road ${k} ${k !== 'all' && store.track !== k ? 'off' : ''}" d="${d}"/>`;
  return `<svg class="roads" width="80" height="${ROW * 4}" aria-hidden="true">
    ${line('t', `M20 ${fork}l36 36V${y(3)}`)}${line('c', `M20 ${fork}V${y(3)}`)}${line('all', `M20 ${y(0)}V${fork}`)}
    <circle cx="20" cy="${y(0)}" r="10"/><circle cx="20" cy="${y(1)}" r="10"/><rect x="10" y="${y(2) - 10}" width="56" height="20" rx="10"/><rect x="10" y="${y(3) - 10}" width="56" height="20" rx="10"/></svg>`;
};
const trackPicker = () => `<div class="track" role="group" aria-label="Choose your branch">${Object.entries(TRACKS).map(([k, name]) =>
  `<button type="button" class="k-${k}" data-track="${k}" aria-pressed="${store.track === k}">${t(name)}</button>`).join('')}</div>`;
const mountTrack = redraw => $$('[data-track]').forEach(b => { b.onclick = () => { store.track = b.dataset.track; save(); redraw(); }; });

export function homePage() {
  const n = data.notes;
  app.innerHTML = `<div class="wrap hero"><div class="intro"><h1>English for the things you have to do today</h1>${vi('p', n.home, 'class="lead"')}${nextHTML()}</div>
    <nav class="sign" aria-label="Levels">${roads()}<ol>${data.levels.map(l => {
      const list = unitsOf(l.id), done = list.filter(u => ['Practiced', 'Can do'].includes(status(u.id))).length;
      return `<li><a href="#level/${l.id}"><b>${l.id.toUpperCase()}</b><span lang="vi">${esc(n.stops[l.id])}<small>${done}/${list.length} ${esc(n.done)}</small></span></a></li>`;
    }).join('')}</ol>${vi('p', n.fork)}${trackPicker()}</nav></div>
    <section class="wrap part"><h2>${t('How one situation works')}</h2><ol class="how">${n.how.map(([a, b]) => `<li><h3>${t(a)}</h3>${vi('p', b)}</li>`).join('')}</ol></section>
    <footer class="wrap foot">${n.footer.map(x => vi('p', x)).join('')}</footer>`;
  mountTrack(homePage);
}

export function levelPage(id) {
  const l = data.levels.find(x => x.id === id);
  if (!l) return homePage();
  const list = unitsOf(id), forked = list.some(u => trackOf(u.id)), checks = checksOf(id);
  const row = u => {
    const body = `<span class="plate">${code(u.id)}</span><span class="what"><b>${esc(u.title)}</b><span lang="vi">${esc(u.vi)}</span><small lang="vi">${esc(u.mission)}</small><small class="focus" lang="vi"><b>${esc(data.notes.focus)}</b> ${esc(u.focus)}<br><b>${esc(data.notes.topic)}</b> ${esc(u.topic)}</small></span>`;
    return `<li>${u.ready ? `<a href="#unit/${u.id}">${body}${tag(u.id)}</a>` : `<div class="soon">${body}<span class="tag">${t('Coming soon')}</span></div>`}</li>`;
  };
  app.innerHTML = `<div class="wrap page"><h1>${id.toUpperCase()}</h1>${vi('p', l.can, 'class="lead"')}
    ${forked ? `<h2 class="group">${t('For everyone')}</h2>` : ''}<ul class="units">${list.filter(u => !trackOf(u.id)).map(row).join('')}</ul>
    ${forked ? `<h2 class="group">${t('Your branch')}</h2>${trackPicker()}<ul class="units">${list.filter(u => trackOf(u.id)).map(row).join('')}</ul>` : ''}
    ${checks.length ? `<h2 class="group">${t('Checkpoints')}</h2>${vi('p', data.notes.checks)}<ul class="units">${checks.map(checkRow).join('')}</ul>` : ''}</div>`;
  mountTrack(() => levelPage(id));
}
