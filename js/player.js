// Plays recordings. One shared audio element, so only one thing can sound at a time.
import { $, $$, esc, t } from './util.js';

const audio = new Audio();
audio.preload = 'none';
let now = null; // { src, end, done }
const time = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Resolves to true when the recording reaches its end, false when it is stopped or fails.
export function play(src, { at = 0, end, rate = 1 } = {}) {
  stop();
  return new Promise(done => {
    now = { src, end, done };
    if (audio.getAttribute('src') !== src) audio.src = src;
    audio.currentTime = at;
    audio.playbackRate = rate;
    audio.play().catch(e => {
      if (e.name === 'AbortError') return; // another recording was started
      finish(false);
      const n = $('#note');
      n.textContent = 'The recording could not be played. Check your connection and try again.';
      n.hidden = false;
      setTimeout(() => { n.hidden = true; }, 5000);
    });
  });
}
function finish(ok) { const d = now?.done; now = null; audio.pause(); d?.(ok); paint(); }
export function stop() { if (now) finish(false); }

const STOP = () => t('Stop'), LISTEN = () => t('Listen');
export const clip = src => `<button type="button" class="clip" data-clip="${esc(src)}">${LISTEN()}</button>`;
// The same button without words, for long lists.
export const icon = src => clip(src).replace('"clip"', '"clip icon"');
export const playerHTML = p => `<div class="player" data-src="${esc(p.audio)}" data-dur="${p.dur}"><button type="button" class="btn" data-play>${t('Play')}</button>
  <input type="range" min="0" max="${p.dur}" step="0.1" value="0" aria-label="Position in the recording"><span class="at">0:00 / ${time(p.dur)}</span>
  <label>${t('Speed')} <select><option value="0.75">0.75×</option><option value="1" selected>1×</option><option value="1.2">1.2×</option></select></label></div>`;
const rateOf = box => +$('select', box).value;

// Bring every control on the page in line with what the audio element is doing.
const label = (b, html) => { if (b.dataset.now !== html) { b.innerHTML = html; b.dataset.now = html; } };
function paint() {
  $$('[data-clip]').forEach(b => { const on = now?.src === b.dataset.clip && !now.end; b.classList.toggle('on', on); label(b, on ? STOP() : LISTEN()); });
  $$('.player').forEach(box => {
    const on = now?.src === box.dataset.src;
    label($('[data-play]', box), on ? t('Pause') : t('Play'));
    if (on) box.at = audio.currentTime;
    const at = Math.min(box.at || 0, +box.dataset.dur);
    $('input', box).value = at;
    $('.at', box).textContent = `${time(at)} / ${time(+box.dataset.dur)}`;
    $$(`[data-at][data-of="${box.dataset.src}"]`).forEach(b => b.closest('.say-line').classList.toggle('on', on && at >= +b.dataset.at && at < +b.dataset.end));
  });
}
audio.addEventListener('timeupdate', () => { if (now?.end && audio.currentTime >= now.end) finish(true); else paint(); });
audio.addEventListener('ended', () => finish(true));

document.addEventListener('click', e => {
  const b = e.target.closest('[data-play],[data-at],[data-clip]');
  if (!b) return;
  const d = b.dataset;
  if (d.clip) return now?.src === d.clip ? stop() : void play(d.clip);
  if (d.at) return void play(d.of, { at: +d.at, end: +d.end });
  const box = b.closest('.player'), { src, dur } = box.dataset;
  if (now?.src === src) return stop();
  if (box.at >= dur - 0.3) box.at = 0;
  play(src, { at: box.at || 0, rate: rateOf(box) }).then(ok => { if (ok) { box.at = 0; paint(); } });
});
document.addEventListener('input', e => {
  const box = e.target.closest('.player');
  if (!box) return;
  if (e.target.type === 'range') { box.at = +e.target.value; if (now?.src === box.dataset.src) audio.currentTime = box.at; else paint(); }
  else if (now?.src === box.dataset.src) audio.playbackRate = rateOf(box);
});
