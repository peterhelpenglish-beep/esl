// Questions, marking and feedback. A question has five fields: n, q ({} is a gap), a, ev (the proof) and why.
import { $, $$, esc, vi, store, save, t, data } from './util.js';
import { playerHTML, clip } from './player.js';

const norm = s => s.trim().toLowerCase().replace(/[’‘]/g, "'").replace(/^\$/, '').replace(/[.,;:!?]+$/, '').replace(/\s+/g, ' ').replace(/^(a|an|the) /, '').replace(/ ?(dollars?|p\.?m)$/, '').trim();
export const isRight = (q, v = '') => q.opts ? v === String(q.a) : q.a.some(a => norm(a) === norm(v));
const answer = q => q.opts ? q.opts[q.a] : q.a[0];

const mark = (s, ev) => ev && s.includes(ev) ? esc(s).replace(esc(ev), m => `<mark id="ev">${m}</mark>`) : esc(s);

// The words of a recording, as the two sides of a conversation.
export const scriptHTML = (p, ev) => `<div class="script">${p.script.map((x, i) => `<div class="say-line ${x.who === p.you ? 'you' : ''}"><b class="who">${esc(x.who)}</b>
  <p>${mark(x.t, ev)}</p>${x.vi ? vi('p', x.vi, 'class="tr"') : ''}
  <button type="button" data-of="${p.audio}" data-at="${x.at}" data-end="${p.script[i + 1] ? p.script[i + 1].at - 0.1 : p.dur}" aria-label="Play line ${i + 1}"></button></div>`).join('')}</div>`;
export const letterHTML = (p, ev) => `<div class="letter"><dl>${p.head.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>${p.paras.map(x => `<p>${mark(x, ev)}</p>`).join('')}</div>`;

const questionHTML = (q, ans, done) => {
  const v = ans[q.n] ?? '', off = done ? 'disabled' : '', ok = isRight(q, v);
  const field = `<input type="text" data-n="${q.n}" value="${esc(v)}" class="gap ${done ? (ok ? 'good' : 'bad') : ''}" ${off} aria-label="Question ${q.n}" autocomplete="off" autocapitalize="off" spellcheck="false">`;
  return `<fieldset class="item" id="item${q.n}"><legend>${esc(q.q).replace('{}', field)}</legend>${q.audio ? clip(q.audio) : ''}${q.hint ? vi('p', q.hint, 'class="hint"') : ''}${(q.opts || []).map((o, i) =>
    `<label class="pick ${!done ? '' : i === q.a ? 'good' : String(i) === v ? 'bad' : ''}"><input type="radio" name="q${q.n}" data-n="${q.n}" value="${i}" ${String(i) === v ? 'checked' : ''} ${off}><span>${esc(o)}</span></label>`).join('')}
    ${done ? `<div class="fb ${ok ? '' : 'no'}"><p><b>${ok ? t('Right') : v ? t('Not quite') : t('Not answered')}</b>${ok ? '' : ` <span class="key">${esc(answer(q))}</span>`}</p>${vi('p', q.why)}
      ${q.ev ? `<button type="button" class="text" data-ev="${q.n}">${t('Show where it says so')}</button>` : ''}</div>` : ''}</fieldset>`;
};

// One set of questions with its recording or text, or without any (p is null). s keeps the answers; finished(right) is called after marking.
export function mountQuiz(root, p, questions, s, finished) {
  s.ans ??= {};
  const sound = !!p?.script;
  root.innerHTML = `<div class="${p ? 'cols' : ''}">${sound ? `<div class="rec">${playerHTML(p)}</div>` : ''}<div class="source"></div><form></form></div>`;
  const src = $('.source', root), form = $('form', root);
  let open = !!s.done;
  const source = ev => {
    if (!p) return;
    src.innerHTML = !sound ? letterHTML(p, ev) : open
      ? `${scriptHTML(p, ev)}<label class="switch"><input type="checkbox" data-tr> ${t('Vietnamese translation')}</label>`
      : `${vi('p', data.notes.hidden, 'class="hint"')}<button type="button" class="text" data-open>${t('Show the words now')}</button>`;
    const tr = $('[data-tr]', src);
    if (tr) tr.onchange = () => src.classList.toggle('with-tr', tr.checked);
    const o = $('[data-open]', src);
    if (o) o.onclick = () => { open = true; source(); };
  };
  const draw = () => {
    const right = questions.filter(q => isRight(q, s.ans[q.n])).length;
    form.innerHTML = questions.map(q => questionHTML(q, s.ans, s.done)).join('') + (s.done
      ? `<p class="score" role="status"><b>${right}/${questions.length}</b> ${vi('span', data.notes[right === questions.length ? 'perfect' : 'retry'])}</p>${s.once ? '' : `<button type="button" class="btn line" data-again>${t('Try again')}</button>`}`
      : `<button class="btn">${t('Check answers')}</button>`);
  };
  source(); draw();
  form.addEventListener('input', e => { if (e.target.dataset.n) { s.ans[e.target.dataset.n] = e.target.value; save(); } });
  form.addEventListener('submit', e => {
    e.preventDefault();
    if (s.done) return;
    s.done = open = true;
    const right = questions.filter(q => isRight(q, s.ans[q.n]));
    finished(right);
    save(); draw(); source();
    form.scrollIntoView();
  });
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-ev],[data-again]');
    if (!b) return;
    if (b.dataset.ev) { source(questions.find(q => q.n === +b.dataset.ev).ev); $('#ev', src).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
    s.ans = {}; s.done = open = false;
    save(); source(); draw();
    root.scrollIntoView();
  });
}
