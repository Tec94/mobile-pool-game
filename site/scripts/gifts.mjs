// Gift codes (Jack 2026-12-07): one-use codes that unlock the full game (worker.js gift). Run from site/:
//   node scripts/gifts.mjs <count> <sql file>
// prints the codes (give them out; they are never stored anywhere) and writes the SQL that adds their SHA-256 hashes to
// gifts, to run on the live D1: npx wrangler d1 execute runout-waitlist --remote --file <sql file>
// Never commit the printed codes. The SQL holds hashes only.
import { createHash, randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const B32 = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // worker.js B32; 256 is a multiple of 32, so b & 31 is even
export const make = n => { const s = new Set(); while (s.size < n) s.add(Array.from(randomBytes(12), b => B32[b & 31]).join('')); return [...s]; };
export const hashOf = code => createHash('sha256').update(code).digest('hex');
export const sqlOf = codes => `INSERT OR IGNORE INTO gifts (hash) VALUES ${codes.map(c => `('${hashOf(c)}')`).join(', ')};\n`;

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [n, file] = [+process.argv[2], process.argv[3]];
  if (!(n > 0 && n <= 1000) || !file) throw Error('usage: node scripts/gifts.mjs <count 1-1000> <sql file>');
  const codes = make(n);
  writeFileSync(file, sqlOf(codes));
  console.log(codes.map(c => c.replace(/(.{4})(?=.)/g, '$1 ')).join('\n'));
}
