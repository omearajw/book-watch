// Deal rules for watches with a usual price, shared by the website and the checker
// (scripts/check.mjs imports this file) so what the page calls a deal is what notifies.

export const AUCTION_FINAL_HOURS = 24;
export const hoursLeft = l => (l.endsAt ? (new Date(l.endsAt) - Date.now()) / 3600000 : Infinity);

// At or under the watch's price is a great deal; up to the "show deals up to" price (the usual
// price when unset) is a good one. An auction is only rated in its last day: before that its bid
// isn't a price anyone will pay.
export const dealCeiling = w => w.showUpTo || w.typicalPrice;
export const underCeiling = (l, w) => Boolean(w.typicalPrice) && l.total != null && l.total <= dealCeiling(w);

export function deal(l, w) {
  if (!underCeiling(l, w) || (l.auction && hoursLeft(l) > AUCTION_FINAL_HOURS)) return null;
  const saving = w.typicalPrice - l.total;
  return { tier: l.total <= w.maxPrice ? 'great' : 'good', saving, percent: Math.round((saving / w.typicalPrice) * 100) };
}

// eBay offers are on the item price, and sellers' automatic decline is set against it: in
// practice a card listed at £715 auto-rejects £650 (91%), so a suggestion starts at 93% of the
// item price, rounded up to £5, or the watch's great-deal price if that's higher. No suggestion
// when even that is over the deal ceiling.
export const OFFER_FLOOR = 0.93;
export function suggestedOffer(l, w) {
  if (!l.acceptsOffers || l.auction || !w.typicalPrice || l.price == null || l.total <= w.maxPrice) return null;
  const postage = l.total - l.price;
  const offer = Math.ceil(Math.max(w.maxPrice - postage, l.price * OFFER_FLOOR) / 5) * 5;
  const total = Math.round((offer + postage) * 100) / 100;
  return offer < l.price && total <= dealCeiling(w) ? { offer, total } : null;
}

// Why a listing should notify: 'great' always; with notifyGood also 'good', and 'offer' when an
// offer would bring it within the deal ceiling. null means no notification.
export function notifyReason(l, w) {
  if (!w.typicalPrice || l.total == null || (l.auction && hoursLeft(l) > AUCTION_FINAL_HOURS)) return null;
  if (l.total <= w.maxPrice) return 'great';
  if (!w.notifyGood) return null;
  if (l.total <= dealCeiling(w)) return 'good';
  return suggestedOffer(l, w) ? 'offer' : null;
}
