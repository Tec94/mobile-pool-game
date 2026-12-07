// Run: npm test   (counts as the menus show them: thousands commas, and the top strip's short form)
import assert from 'node:assert';
import { num, short } from './count.ts';
const eq = (a, b, msg) => assert.deepStrictEqual(a, b, msg);

const at = [9999, 10000, 10050, 99999, 100000, 999999, 1999999];
eq(at.map(x => short(x)), ['9,999', '10,000', '10,050', '99,999', '100,000', '999,999', '1.99M'], 'wide (landscape): exact below a million, then floored millions');
eq(at.map(x => short(x, true)), ['9,999', '10K', '10K', '99.9K', '100K', '999K', '1.99M'], 'narrow (portrait): from 10,000 one floored decimal, from 100,000 whole thousands; never more than there is');
eq(num(4320), '4,320', 'thousands commas');
eq([short(1e9), short(1e9, true)], ['1.00B', '1.00B'], 'the 1e9 cap reads as a billion, not 1000.00M');
console.log('ok 1 counts');
