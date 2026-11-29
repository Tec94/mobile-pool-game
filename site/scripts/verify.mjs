// npm run deploy:verify [-- base]: after a deploy, the page, the free match and the App Clip file answer 200 from
// the live site, and the App Clip file is JSON (Apple follows no redirect, so none is followed here). The join endpoint
// answers a bad email (so no row is stored) with a JSON 400 that is never cached.
import { pathToFileURL } from 'node:url';

const PAGES = ['/.well-known/apple-app-site-association', '/', '/play/'];
const JOIN = '/api/join';

export async function verify(base = 'https://runout.win', ms = 10000) {
  const bad = [];
  const get = (path, init) => fetch(`${base}${path}`, { redirect: 'manual', ...init, signal: AbortSignal.timeout(ms) }); // a hung site fails, not stalls
  const check = async (path, init, test) => {
    try { const why = await test(await get(path, init)); if (why) bad.push(`${base}${path}: ${why}`); }
    catch (e) { bad.push(`${base}${path}: ${e.cause?.code || e.name === 'TimeoutError' && `no answer in ${ms} ms` || e.message}`); }
  };
  for (const path of PAGES) await check(path, {}, async r => {
    if (r.status !== 200) return `answered ${r.status}`;
    const body = await r.text();
    if (path.endsWith('association')) try { JSON.parse(body); } catch { return 'not JSON'; }
  });
  await check(JOIN, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"email":"x"}' }, async r => {
    if (r.status !== 400) return `answered ${r.status} to a bad email, not 400`;
    if (r.headers.get('cache-control') !== 'no-store') return 'no cache-control: no-store';
    try { JSON.parse(await r.text()); } catch { return 'not JSON'; }
  });
  return bad;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bad = await verify(process.argv[2]), n = PAGES.length + 1;
  for (const b of bad) console.error(b);
  console.log(bad.length ? `${bad.length} of ${n} failed` : `all ${n} answer`);
  process.exitCode = bad.length ? 1 : 0;
}
