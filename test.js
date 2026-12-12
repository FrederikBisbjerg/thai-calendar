// node test.js — checks the engine against published dates and real moon phases
require('./thaical.js');
const T = globalThis.ThaiCal;
let fail = 0;
const eq = (name, got, want) => { if (got !== want) { fail++; console.log('FAIL', name, 'got', got, 'want', want); } };
const hol = (y, name) => { const h = T.holidays(y); return Object.keys(h).filter(k => h[k].some(x => (x.en === name || x.en.startsWith(name + ' ') || (name.endsWith('1') && x.en.startsWith(name))))).sort()[0]; };

// Loy Krathong, published dates
const loy = { 2000: '11-11', 2001: '10-31', 2002: '11-19', 2003: '11-08', 2004: '11-26', 2005: '11-16', 2006: '11-05', 2007: '11-24',
  2008: '11-12', 2009: '11-02', 2010: '11-21', 2011: '11-10', 2012: '11-28', 2013: '11-17', 2014: '11-06', 2015: '11-25', 2016: '11-14',
  2017: '11-03', 2018: '11-22', 2019: '11-11', 2020: '10-31', 2021: '11-19', 2022: '11-08', 2023: '11-27', 2024: '11-15', 2025: '11-05', 2026: '11-24' };
for (const y in loy) eq('Loy ' + y, hol(+y, 'Loy Krathong'), y + '-' + loy[y]);
const others = [['Makha Bucha', '2020-02-08', '2021-02-26', '2022-02-16', '2023-03-06', '2024-02-24', '2025-02-12', '2026-03-03', '2027-02-21'],
  ['Visakha Bucha', '2020-05-06', '2021-05-26', '2022-05-15', '2023-06-03', '2024-05-22', '2025-05-11', '2026-05-31', '2027-05-20'],
  ['Asalha Bucha', '2020-07-05', '2021-07-24', '2022-07-13', '2023-08-01', '2024-07-20', '2025-07-10', '2026-07-29', '2027-07-18'],
  ['Khao Phansa', '2024-07-21', '2025-07-11', '2026-07-30'], ['Ok Phansa', '2025-10-07', '2026-10-26'],
  ['Chinese New Year', '2024-02-10', '2025-01-29', '2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03'],
  ['Qingming', '2024-04-04', '2025-04-04', '2026-04-05'], ['Sat Chin', '2024-08-18', '2025-09-06', '2026-08-27'],
  ['Mid-Autumn Moon Festival', '2024-09-17', '2025-10-06', '2026-09-25'],
  ['Vegetarian Festival (day 1', '2023-10-15', '2024-10-03', '2025-10-21']];
for (const [name, ...dates] of others) for (const d of dates) eq(name + ' ' + d, hol(+d.slice(0, 4), name), d);

// Deploy list (the cp line in ci.yml) covers every file the service worker caches and the page loads, and nothing else
const fs = require('fs'), here = (f) => __dirname + '/' + f;
const cp = fs.readFileSync(here('.github/workflows/ci.yml'), 'utf8').match(/cp -R (.+) _site\//);
const site = cp ? cp[1].trim().split(/\s+/) : [];
const deployed = (f) => site.some((s) => f === s || f.startsWith(s + '/'));
const cached = JSON.parse(fs.readFileSync(here('sw.js'), 'utf8').match(/var FILES = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const loaded = [...fs.readFileSync(here('index.html'), 'utf8').matchAll(/(?:src|href)="([^"#:]+)"/g)].map((m) => m[1]);
const icons = JSON.parse(fs.readFileSync(here('manifest.webmanifest'), 'utf8')).icons.map((i) => i.src);
eq('deploy list found in ci.yml', site.length > 0, true);
for (const s of site) eq('deploy list entry exists: ' + s, fs.existsSync(here(s)), true);
for (const f of ['index.html', 'sw.js', ...cached.filter((f) => f !== './'), ...loaded, ...icons]) eq('deployed: ' + f, deployed(f) && fs.existsSync(here(f)), true);
for (const f of ['test.js', 'package.json', 'CLAUDE.md', 'scripts', 'docs', 'tools']) eq('not deployed: ' + f, deployed(f), false);

// Calibration: lag of real full moons behind the calendar, per year, with known type
// The rule alone must reproduce every known year type, and the walk from 1850 must land on the anchor
// 2027: Bank of Thailand notice No. 37/2569 (17 Aug 2026). Loy Krathong 2027 has no published date yet, so no test.
const knownMax = Math.max(...Object.keys(T.KNOWN).map(Number));
for (let y = 2000; y <= knownMax; y++) eq('rule ' + y, T._rule(y, T.yearStart(y)), T.KNOWN[y]);
eq('official to the last known year', [T.official(knownMax), T.official(knownMax + 1)].join(), 'true,false');
eq('1999 length', T.yearStart(2000) - T.yearStart(1999), [354, 355, 384][T.yearType(1999)]);
eq('2024 length', T.yearStart(2025) - T.yearStart(2024), 354);

// Every computed full-moon day must stay within a day or so of the real full moon, 1900-2150
let worst = 0, counts = {};
for (let y = 1900; y <= 2150; y++) {
  for (const m of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
    const cal = T.lunarDay(y, m, 15);
    const k = Math.round(T.kNear(cal + 0.5) - 0.5) + 0.5;
    const diff = Math.floor(T.moonPhase(k) + 7 / 24) - cal;
    counts[diff] = (counts[diff] || 0) + 1; worst = Math.max(worst, Math.abs(diff));
  }
}
console.log('full-moon day offsets (real - calendar), 1900-2150:', JSON.stringify(counts));
if (worst > 2) { fail++; console.log('FAIL drift', worst); }
const seq = []; for (let y = 2027; y <= 2040; y++) seq.push(y + ':' + T.yearType(y)); console.log('predicted types', seq.join(' '));

// Notes storage (store.js): a backup file is checked in full; stored data is repaired, never thrown away
require('./store.js');
const S = globalThis.ThaiStore;
const acts = [{ id: 'pray', icon: '🙏', name: 'Praying' }, { id: 'c1', icon: '🙂', name: 'Mine' }];
const good = { v: 2, acts, log: { '2026-12-01': ['pray', 'c1'] }, notes: { '2026-12-01': 'Temple at 7' } };
const ok = S.validate(JSON.parse(JSON.stringify(good)));
eq('good export passes', ok.ok, true);
eq('good export unchanged', JSON.stringify(ok.data), JSON.stringify(good));
// the three bad files reproduced on 11 Dec 2026: each was saved, then broke the app at start
eq('log value a number', S.validate({ v: 2, acts, log: { '2026-12-01': 5 } }).ok, false);
eq('log value an object', S.validate({ v: 2, acts, log: { '2026-12-01': {} } }).ok, false);
eq('null in acts', S.validate({ v: 2, acts: [null], log: {} }).ok, false);
eq('not an object', S.validate([good]).ok, false);
eq('log missing', S.validate({ acts }).ok, false);
eq('id in log not a string', S.validate({ acts, log: { '2026-12-01': [7] } }).ok, false);
eq('note not a string', S.validate({ acts, log: {}, notes: { '2026-12-01': 7 } }).ok, false);
eq('note too long', S.validate({ acts, log: {}, notes: { '2026-12-01': 'x'.repeat(S.NOTE_MAX + 1) } }).ok, false);
eq('note at the limit', S.validate({ acts, log: {}, notes: { '2026-12-01': 'x'.repeat(S.NOTE_MAX) } }).ok, true);
eq('key not a day', S.validate(JSON.parse('{"acts":[],"log":{"__proto__":["pray"]}}')).ok, false);
eq('old file without notes or v', JSON.stringify(S.validate({ acts, log: {} }).data), JSON.stringify({ v: 1, acts, log: {}, notes: {} }));
const fixed = S.clean({ v: 2, acts: [acts[0], null, { id: 3 }], log: { '2026-12-01': ['pray', 5], '2026-12-02': 9, x: ['pray'] }, notes: { '2026-12-01': 'a', '2026-12-02': {} } });
eq('clean keeps the good part', JSON.stringify(fixed.data), JSON.stringify({ v: 2, acts: [acts[0]], log: { '2026-12-01': ['pray'] }, notes: { '2026-12-01': 'a' } }));
eq('clean counts what it dropped', fixed.dropped, 6);
eq('clean of good data drops nothing', S.clean(good).dropped, 0);
eq('clean of unreadable data', S.clean(null), null);
eq('clean of a number', S.clean(5), null);
const now = Date.parse('2026-12-11T12:00:00Z'), day = 86400000;
eq('reminder: never exported', S.backupDue(null, now, true), true);
eq('reminder: exported 10 days ago', S.backupDue(new Date(now - 10 * day).toISOString(), now, true), false);
eq('reminder: exported 31 days ago', S.backupDue(new Date(now - 31 * day).toISOString(), now, true), true);
eq('reminder: nothing to lose', S.backupDue(null, now, S.hasData({ log: {}, notes: {} })), false);
// Month-cell labels: every English word of 7+ letters has break points (soft hyphens), 1990-2060
eq('soft hyphens', T.names.softHyphens('Songkran Day'), 'Song\u00adkran Day');
const unbroken = new Set();
for (let y = 1990; y <= 2060; y++) for (const list of Object.values(T.holidays(y))) for (const x of list) {
  const sub = /^Substitution day for (.+)$/.exec(x.en), label = sub ? sub[1].split(' – ')[0] : x.en.split(' – ')[0];
  for (const w of T.names.softHyphens(label).split(/\s+/)) if (!w.includes('\u00ad') && w.replace(/[^A-Za-z]/g, '').length >= 7) unbroken.add(w);
}
eq('long label words without break points (add them to syllablesEn)', [...unbroken].join(' '), '');

console.log(fail ? fail + ' FAILED' : 'all checks passed');
process.exitCode = fail ? 1 : 0;
