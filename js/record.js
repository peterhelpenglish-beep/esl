// Records the learner. Nothing leaves the device, and recordings are gone when the page changes.
import { $, t } from './util.js';
import { play, stop } from './player.js';

let mic, rec, urls = [];
export function leave() {
  if (rec?.state === 'recording') { rec.onstop = null; rec.stop(); }
  mic?.getTracks().forEach(x => x.stop());
  urls.forEach(u => URL.revokeObjectURL(u));
  mic = rec = null; urls = [];
}
export const stopRecording = () => { if (rec?.state === 'recording') rec.stop(); };
// Returns false when there is no microphone or the learner said no to it.
export async function startRecording(done) {
  try {
    mic ??= await navigator.mediaDevices.getUserMedia({ audio: true });
    const bits = [];
    rec = new MediaRecorder(mic);
    rec.ondataavailable = e => bits.push(e.data);
    rec.onstop = () => { const u = URL.createObjectURL(new Blob(bits, { type: rec.mimeType })); urls.push(u); done(u); };
    rec.start();
  } catch { rec = null; }
  return !!rec;
}

/* Hear a line, record it, hear yourself. One line records at a time. */
export const echo = () => `<button type="button" class="btn line" data-echo>${t('Record')}</button><span class="mine"></span>`;
export function mountEchoes(root) {
  let live = null;
  const end = () => { live.innerHTML = t('Record'); live.classList.remove('live'); live = null; stopRecording(); };
  root.addEventListener('click', async e => {
    const b = e.target.closest('[data-echo]');
    if (!b) return;
    if (live) { const same = live === b; end(); if (same) return; }
    stop();
    const mine = b.nextElementSibling;
    live = b; b.innerHTML = t('Stop'); b.classList.add('live');
    const ok = await startRecording(url => {
      mine.innerHTML = `<button type="button" class="clip">${t('Hear yourself')}</button>`;
      $('button', mine).onclick = () => play(url);
    });
    if (!ok) { mine.textContent = 'No microphone available. Say it aloud anyway.'; if (live === b) end(); }
  });
}
