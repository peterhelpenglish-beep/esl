// Dictation: hear one turn, write what is missing, compare word by word.
import { $, $$, app, esc, save, stateOf, code, t } from './util.js';
import { play } from './player.js';

const plain = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^\w]+|[^\w]+$/g, '');
// Short turns are written out in full. In longer ones every other longer word is left out.
function gaps(list) {
  if (list.length <= 6) return new Set(list.keys());
  const long = [...list.keys()].filter(i => plain(list[i]).length > 3);
  return new Set(long.filter((_, k) => k % 2 === 0));
}

export function dictationPage(u, part) {
  const p = u[part] && part === 'listen' ? u.listen : u.main, s = stateOf(u.id).dictation[part] ??= { i: 0, right: 0, total: 0 }, exit = `#unit/${u.id}`;
  const draw = () => {
    if (s.i >= p.script.length) {
      app.innerHTML = `<div class="wrap page"><h1>${esc(p.title)}</h1><p class="score"><b>${s.right}/${s.total}</b></p><p class="row"><button class="btn line" type="button" data-restart>${t('Try again')}</button><a class="btn" href="${exit}">${t('Back to the unit')}</a></p></div>`;
      $('[data-restart]').onclick = () => { Object.assign(s, { i: 0, right: 0, total: 0 }); save(); draw(); };
      return;
    }
    const line = p.script[s.i], end = p.script[s.i + 1] ? p.script[s.i + 1].at - 0.1 : p.dur, list = line.t.split(/\s+/), miss = gaps(list);
    app.innerHTML = `<div class="wrap page dict"><p><a href="${exit}">${code(u.id)}</a></p><h1>${esc(p.title)}</h1><p class="lead">${s.i + 1} / ${p.script.length} ${esc(line.who)}</p>
      <p class="row"><button class="btn" type="button" data-hear="1">${t('Listen')}</button><button class="btn line" type="button" data-hear="0.75">${t('Slowly')}</button></p>
      <form><p class="sentence">${list.map((w, i) => miss.has(i) ? `<input type="text" data-w="${i}" size="${Math.max(3, w.length)}" aria-label="Missing word" autocomplete="off" autocapitalize="off" spellcheck="false">` : esc(w)).join(' ')}</p><button class="btn">${t('Check answers')}</button></form></div>`;
    $$('[data-hear]').forEach(b => { b.onclick = () => play(p.audio, { at: line.at, end, rate: +b.dataset.hear }); });
    const inputs = $$('[data-w]');
    // The space bar moves to the next word, as in ordinary typing.
    inputs.forEach((x, k) => x.addEventListener('keydown', e => { if (e.key === ' ') { e.preventDefault(); inputs[k + 1]?.focus(); } }));
    let checked = false;
    $('form').onsubmit = e => {
      e.preventDefault();
      if (checked) { draw(); return; }
      checked = true;
      for (const x of inputs) {
        const w = list[x.dataset.w], ok = plain(x.value) === plain(w);
        s.total++; if (ok) s.right++;
        x.outerHTML = ok ? `<b class="yes">${esc(w)}</b>` : `<b class="fix">${x.value.trim() ? `<s>${esc(x.value)}</s> ` : ''}${esc(w)}</b>`;
      }
      s.i++; save();
      $('form .btn').innerHTML = t('Next');
      $('form .btn').focus();
    };
  };
  draw();
}
