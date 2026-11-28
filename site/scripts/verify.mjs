// npm run deploy:verify [-- base]: after a deploy, the page, the free match and the App Clip file answer 200 from
// the live site, and the App Clip file is JSON (Apple follows no redirect, so none is followed here).
import { pathToFileURL } from 'node:url';

const PAGES = ['/.well-known/apple-app-site-association', '/', '/play/'];

export async function verify(base = 'https://runout.win') {
  const bad = [];
  for (const path of PAGES) {
    const url = `${base}${path}`;
    try {
      const r = await fetch(url, { redirect: 'manual' });
      if (r.status !== 200) { bad.push(`${url}: answered ${r.status}`); continue; }
      const body = await r.text();
      if (path.endsWith('association')) try { JSON.parse(body); } catch { bad.push(`${url}: not JSON`); }
    } catch (e) { bad.push(`${url}: ${e.cause?.code || e.message}`); }
  }
  return bad;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bad = await verify(process.argv[2]);
  for (const b of bad) console.error(b);
  console.log(bad.length ? `${bad.length} of ${PAGES.length} failed` : `all ${PAGES.length} answer`);
  process.exitCode = bad.length ? 1 : 0;
}
