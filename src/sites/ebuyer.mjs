import { get } from '../http.mjs';

// The search page is a Next.js app: the results are a "products" array inside the streamed
// page data rather than in the markup.
function productsFrom(body) {
  const text = [...body.matchAll(/self\.__next_f\.push\(\[1,"((?:[^"\\]|\\.)*)"\]\)/g)]
    .map(m => { try { return JSON.parse(`"${m[1]}"`); } catch { return ''; } }).join('');
  const start = text.indexOf('"products":[{');
  if (start < 0) return [];
  let depth = 0, inString = false, i = start + '"products":'.length;
  const from = i;
  for (; i < text.length; i++) {
    const c = text[i];
    if (inString) { if (c === '\\') i++; else if (c === '"') inString = false; }
    else if (c === '"') inString = true;
    else if (c === '[' || c === '{') depth++;
    else if ((c === ']' || c === '}') && --depth === 0) break;
  }
  try { return JSON.parse(text.slice(from, i + 1)); } catch { return []; }
}

export async function search(query) {
  const { status, body } = await get(`https://www.ebuyer.com/search?q=${encodeURIComponent(query)}`);
  const listings = productsFrom(body)
    .filter(p => p.name && p.productUrl && (p.discountedPrice ?? p.price) != null)
    .map(p => {
      const price = Number(p.discountedPrice ?? p.price);
      return {
        site: 'Ebuyer',
        id: `ebuyer:${p.key ?? p.objectId}`,
        title: p.brand && !p.name.toLowerCase().startsWith(p.brand.toLowerCase()) ? `${p.brand} ${p.name}` : p.name,
        price,
        total: price,
        postage: 'not included',
        condition: 'New',
        url: `https://www.ebuyer.com/${p.productUrl.split('#')[0]}`,
        image: p.image ?? null,
      };
    });
  return { status, listings };
}
