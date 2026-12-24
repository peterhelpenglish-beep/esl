// Shared helpers, saved progress and loaded content.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const app = $('#app');

export const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
// Minimal markup used in the Vietnamese notes: **bold** and *English words*.
export const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i lang="en">$1</i>');
export const vi = (tag, s, attrs = '') => `<${tag} lang="vi" ${attrs}>${md(s)}</${tag}>`;
export const words = s => s.trim().split(/\s+/).filter(Boolean).length;
export const table = t => `<table class="tbl" lang="vi"><thead><tr>${t.head.map(h => `<th>${md(h)}</th>`).join('')}</tr></thead><tbody>${t.rows.map(r => `<tr>${r.map(c => `<td>${md(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;

// The name under which progress is saved. Sites on the same GitHub account share one storage, so it must be unique.
const KEY = 'everyday-english-v1';
export let store = { units: {}, wrong: {}, deck: {}, checks: {}, track: 'c' };
try { store = { ...store, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
export const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch { } };
export const stateOf = id => store.units[id] ??= { q: {}, scenes: {}, dictation: {} };

const getJSON = async f => {
  const r = await fetch(f);
  if (!r.ok) throw Error(f);
  return r.json();
};
export const data = {}; // notes: data/notes.vi.json, levels and units: data/units.json
export async function loadCourse() {
  const [notes, course] = await Promise.all([getJSON('data/notes.vi.json'), getJSON('data/units.json')]);
  Object.assign(data, course, { notes });
}

// Interface text in English with a small Vietnamese gloss, which is hidden from B1 on.
export const t = en => `<span>${esc(en)}<small class="vn" lang="vi">${esc(data.notes.ui[en])}</small></span>`;

export const code = id => id.toUpperCase().replace(/-0?/, '.');
export const levelOf = id => id.slice(0, 2);
export const trackOf = id => /[ct]/.test(id[3]) ? id[3] : null; // c: work, t: school, null: everyone
export const TRACKS = { c: 'Work', t: 'School' };
export const shuffle = list => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const unitsOf = level => data.units.filter(u => levelOf(u.id) === level && [null, store.track].includes(trackOf(u.id)));

// Loads one unit and puts each recording next to the line it belongs to.
const loaded = {};
export async function getUnit(id) {
  if (loaded[id]) return loaded[id];
  const file = `data/${id.replace('-', '/')}`;
  const [u, sound] = await Promise.all([getJSON(file + '.json'), getJSON(file + '.audio.json')]);
  for (const part of ['main', 'listen']) {
    const { src, dur, at } = sound[part];
    Object.assign(u[part], { audio: src, dur });
    u[part].script.forEach((x, i) => { x.at = at[i]; });
  }
  for (const part of ['words', 'phrases', 'sounds', 'traps', 'stuck', 'quick']) u[part].forEach((x, i) => { x.audio = sound[`${part}/${i}`].src; });
  for (const s of [...u.scenes, u.mission]) for (const [name, turns] of [['turns', s.turns], ['twist', s.twist?.turns || []]]) turns.forEach((x, i) => {
    x.audio = sound[`${s.id}/${name}/${i}`].src;
    x.modelAudio = sound[`${s.id}/${name}/${i}/model`].src;
  });
  const about = data.units.find(x => x.id === id);
  return loaded[id] = { ...about, ...u, task: about.mission }; // mission is the conversation itself, task says what it is about
}
