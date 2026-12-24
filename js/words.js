// Questions made from the word list of a unit, so a new unit needs no extra writing.
const plain = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const spot = w => new RegExp(`\\b${plain(w.t)}\\b`, 'i');
const why = w => `*${w.t}*: ${w.vi}. *${w.eg}*`;

// Three choices for word i: its own `field` and that of two other words. The right one moves about.
export function choices(list, i, field) {
  const at = i % 3, others = [list[(i + 4) % list.length], list[(i + 7) % list.length]].map(x => x[field]);
  others.splice(at, 0, list[i][field]);
  return { opts: others, a: at };
}
export const meaning = (list, i) => ({ q: `What does “${list[i].t}” mean?`, ...choices(list, i, 'vi'), audio: list[i].audio, why: why(list[i]) });
export const gap = w => ({ q: w.eg.replace(spot(w), '{}'), a: [w.t], hint: w.vi, why: why(w) });
export const wordQuestions = list => list.map((w, i) => ({ n: i + 1, ...(i % 2 ? gap(w) : meaning(list, i)) }));
