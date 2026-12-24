// What the learner has to see again, and when. Two boxes: mistakes in questions, and a deck of words and sentences.
import { store, save } from './util.js';

const DAY = 864e5;
const GAPS = [1, 3, 7]; // mistakes: days until the next look; right three times in a row clears one
const STEPS = [1, 3, 7, 16, 35]; // deck: days until the next look after 1, 2, 3 … right answers in a row
export const SOLID = 4; // right this many times in a row counts as known well
const today = () => new Date().setHours(0, 0, 0, 0);
const tomorrow = () => today() + DAY;

// Keys: "a1-03/words/4" in the deck, "a1-03/listen/5" (question number) for a mistake.
export const missed = (uid, part, n) => { store.wrong[`${uid}/${part}/${n}`] = { step: 0, due: tomorrow() }; };
export function gradeMistake(key, ok) {
  const w = store.wrong[key];
  if (!w) return;
  if (!ok) Object.assign(w, { step: 0, due: tomorrow() });
  else if (++w.step >= GAPS.length) delete store.wrong[key];
  else w.due = today() + GAPS[w.step] * DAY;
}
export function grade(key, ok) {
  const c = store.deck[key] ??= { box: 0, due: 0 };
  c.box = ok ? c.box + 1 : 0;
  c.due = ok ? today() + STEPS[Math.min(c.box, STEPS.length) - 1] * DAY : tomorrow();
}
// Puts the words and sentences of a unit in the deck. Cards that are already there keep their place.
export function addUnit(u) {
  for (const part of ['words', 'phrases', 'quick']) u[part].forEach((_, i) => { store.deck[`${u.id}/${part}/${i}`] ??= { box: 0, due: tomorrow() }; });
  save();
}
const isDue = ([, x]) => x.due <= Date.now();
export const dueCards = () => Object.entries(store.deck).filter(isDue).map(([k]) => k);
export const dueMistakes = () => Object.entries(store.wrong).filter(isDue).map(([k]) => k);
export const dueCount = () => dueCards().length + dueMistakes().length;
export const dueLabel = () => { const n = dueCount(); return n > 20 ? '20+' : n || ''; }; // one sitting is 20 cards
