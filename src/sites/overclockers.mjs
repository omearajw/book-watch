import { get, decode, money } from '../http.mjs';

// Each product tile carries its analytics data (name, stock) as JSON in an attribute, which is
// steadier than the visible markup. Its price excludes VAT, so the price shown on the tile is used.
export async function search(query) {
  const { status, body } = await get(`https://www.overclockers.co.uk/search?sSearch=${encodeURIComponent(query)}`);
  const listings = [];
  for (const tile of body.split('class="product h-100 w-100"').slice(1)) {
    let data;
    try { data = JSON.parse(decode(tile.match(/data-tracking-product-tile="([^"]*)"/)?.[1] ?? '')); } catch { continue; }
    const href = tile.match(/href="(\/[^"]+\.html)"/)?.[1];
    // A reduced item shows its old price first, struck through; the current one is in "sales".
    const price = money(tile.match(/class="sales js-sales">[\s\S]*?content="([\d.]+)"/)?.[1]);
    if (!data?.item_name || price == null || !href || data.stock_status === 'out_of_stock') continue;
    listings.push({
      site: 'Overclockers',
      id: `overclockers:${data.item_id}`,
      title: data.item_name,
      price,
      total: price,
      postage: 'not included',
      condition: 'New',
      url: `https://www.overclockers.co.uk${href}`,
      image: tile.match(/<img[^>]+src="(https:[^"]+)"/)?.[1] ?? null,
    });
  }
  return { status, listings };
}
