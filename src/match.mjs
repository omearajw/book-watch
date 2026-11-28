// Terms are compared with spaces and punctuation stripped, so "Dire Bound" matches
// "direbound" and "Fairy Loot" matches "fairyloot".
export const norm = s => String(s ?? '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');

// For watches with wholeWords set: short ignore-words like "pc" or "ram" would otherwise match
// inside "PCIe" or "frame". Letters and digits are split apart so "RTX5070Ti" reads as
// "rtx 5070 ti" and still matches "5070 ti".
const words = s => String(s ?? '').toLowerCase().normalize('NFKD')
  .replace(/(?<=[a-z])(?=\d)|(?<=\d)(?=[a-z])/g, ' ').split(/[^a-z0-9]+/).filter(Boolean);

function hasWords(hay, term) {
  const t = words(term);
  if (!t.length) return false;
  for (let i = 0; i + t.length <= hay.length; i++) if (t.every((w, j) => hay[i + j] === w)) return true;
  return false;
}

// alertOn 'any' is "anything under my price" in the editor.
const RANK = { any: 0, other: 0, possible: 1, strong: 2 };

export function classify(listing, watch) {
  const whole = Boolean(watch.wholeWords);
  const title = whole ? words(listing.title) : norm(listing.title);
  const text = whole ? words(`${listing.title} ${listing.description ?? ''}`) : norm(`${listing.title} ${listing.description ?? ''}`);
  const has = (hay, t) => (whole ? hasWords(hay, t) : norm(t) && hay.includes(norm(t)));
  const find = (terms, hay) => (terms ?? []).find(t => has(hay, t));

  const mustInclude = watch.mustInclude?.length ? watch.mustInclude : [watch.query];
  // Exclusions look at the title only: a single copy's description often mentions the sequel.
  // Far under the usual price is always a part, a box or an accessory rather than the item.
  const tooCheap = watch.typicalPrice && listing.total != null && listing.total < watch.typicalPrice * 0.4;
  const relevant = mustInclude.every(t => has(title, t)) && !find(watch.exclude, title) && !tooCheap;

  const strongTerm = find(watch.strong, text);
  const possibleTerm = strongTerm ? null : find(watch.possible, text);
  const strength = strongTerm ? 'strong' : possibleTerm ? 'possible' : 'other';

  const underPrice = listing.total != null && listing.total > 0 && listing.total <= watch.maxPrice;
  const threshold = RANK[watch.alertOn] ?? RANK.possible;
  const alertable = relevant && underPrice && RANK[strength] >= threshold;

  return { relevant, strength, matchedTerm: strongTerm || possibleTerm || null, underPrice, alertable };
}
