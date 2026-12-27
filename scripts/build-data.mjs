// Rebuilds data/data.js from public sources. Run: node scripts/build-data.mjs
// Pay:      ILOSTAT, average hourly earnings of employees by occupation (local currency)
// Big Mac:  The Economist, Big Mac index (CC BY 4.0)
// Food day: World Bank, Food Prices for Nutrition, cost of a healthy diet per person per day
// Tea and iPhone prices are kept by hand, each with its source, in data/prices.json
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
const CACHE = process.argv[2]; // optional folder with already fetched files
const URLS = {
  'ilo_ocu.csv': 'https://rplumber.ilo.org/data/indicator/?id=EAR_EHRA_SEX_OCU_CUR_NB_A&sex=SEX_T&classif2=CUR_TYPE_LCU&timefrom=2015&type=both&format=.csv',
  'bm.csv': 'https://raw.githubusercontent.com/TheEconomist/big-mac-data/master/output-data/big-mac-raw-index.csv',
  'cohd.json': 'https://api.worldbank.org/v2/sources/88/country/all/series/CoHD_LCU/time/all?format=json&per_page=10000',
};
async function get(name) {
  if (CACHE && existsSync(`${CACHE}/${name}`)) return readFileSync(`${CACHE}/${name}`, 'utf8');
  const r = await fetch(URLS[name]);
  if (!r.ok) throw new Error(`${name}: HTTP ${r.status}`);
  return r.text();
}
const parseLine = l => { const o = []; let q = false, s = ''; for (const c of l) { if (c === '"') q = !q; else if (c === ',' && !q) { o.push(s); s = ''; } else s += c; } o.push(s); return o; };
const table = t => { const [h, ...r] = t.trim().split(/\r?\n/).map(parseLine); return r.map(x => Object.fromEntries(h.map((k, i) => [k, x[i]]))); };

const [ilo, bm, cohd] = (await Promise.all(['ilo_ocu.csv', 'bm.csv', 'cohd.json'].map(get)));
const hand = JSON.parse(readFileSync(new URL('../data/prices.json', import.meta.url), 'utf8'));
const MIN_YEAR = 2018, MAX_GAP = 1; // price and pay may be at most one year apart
const out = {}, dropped = [];
// Short names, and countries left out because pay and price are plainly in different units.
const NAMES = { GBR: 'United Kingdom', USA: 'United States', KOR: 'South Korea', LAO: 'Laos', TZA: 'Tanzania', VNM: 'Vietnam', MDA: 'Moldova', BOL: 'Bolivia', PSE: 'Palestinian Territory', RUS: 'Russia', TUR: 'T\u00fcrkiye', BRN: 'Brunei' };
const EXCLUDE = { MDG: 'food price is hundreds of times larger than pay, so the units do not match' };

for (const r of table(ilo)) {
  const job = /^OCU_ISCO08_([1-9])$/.exec(r.classif1)?.[1];
  const v = +r.obs_value, y = +r.time;
  if (!job || !(v > 0) || y < MIN_YEAR || r['obs_status.label'] === 'Unreliable') continue;
  const cur = /\((\w{3})\)/.exec(r['note_indicator.label'])?.[1];
  const c = out[r.ref_area] ??= { name: r['ref_area.label'], years: {} };
  const e = c.years[y] ??= { cur, src: r['source.label'], pay: {}, flags: {} };
  e.pay[job] = v; if (r['obs_status.label']) e.flags[job] = r['obs_status.label'];
}
const mac = {}; for (const r of table(bm)) (mac[r.iso_a3] ??= []).push({ date: r.date, price: +r.local_price, cur: r.currency_code });
const euro = ['AUT','BEL','CYP','DEU','ESP','EST','FIN','FRA','GRC','IRL','ITA','LTU','LUX','LVA','MLT','NLD','PRT','SVK','SVN'];
const diet = {}; for (const d of JSON.parse(cohd).source.data) { if (!(d.value > 0)) continue; const id = d.variable.find(v => v.concept === 'Country').id, y = +d.variable.find(v => v.concept === 'Time').value; (diet[id] ??= {})[y] = d.value; }

const countries = {};
for (const [id, c] of Object.entries(out)) {
  if (EXCLUDE[id]) { dropped.push(id); continue; }
  const year = Math.max(...Object.keys(c.years).map(Number)), e = c.years[year], items = {};
  const macs = (mac[id] ?? (euro.includes(id) ? mac.EUZ?.map(m => ({ ...m, area: 'Euro area average' })) : null) ?? [])
    .filter(m => m.cur === e.cur && Math.abs(+m.date.slice(0, 4) - year) <= MAX_GAP)
    .sort((a, b) => Math.abs(new Date(a.date) - new Date(`${year}-07-01`)) - Math.abs(new Date(b.date) - new Date(`${year}-07-01`)));
  if (macs[0]) items.bigmac = { price: macs[0].price, date: macs[0].date.slice(0, 7), ...(macs[0].area && { note: macs[0].area }) };
  const dy = [year, year - 1, year + 1].find(y => diet[id]?.[y]);
  if (dy) items.food = { price: diet[id][dy], date: String(dy) };
  for (const item of ['tea', 'iphone']) { const p = hand[item].prices[id]; if (p && p.cur === e.cur && Math.abs(+p.date.slice(0, 4) - year) <= MAX_GAP) items[item] = { price: p.price, date: p.date, ...(p.note && { note: p.note }), ...(p.source && { source: p.source, url: p.url }) }; }
  if (!Object.keys(items).length) { dropped.push(id); continue; }
  countries[id] = { name: NAMES[id] ?? c.name, cur: e.cur, year, survey: e.src, pay: e.pay, ...(Object.keys(e.flags).length && { flags: e.flags }), items };
}
const rows = Object.entries(countries).sort((a, b) => a[1].name.localeCompare(b[1].name)).map(([k, v]) => `${k}: ${JSON.stringify(v)}`);
writeFileSync(new URL('../data/data.js', import.meta.url), `// Made by scripts/build-data.mjs. Do not edit by hand.
globalThis.CHAI_DATA = { built: '${new Date().toISOString().slice(0, 10)}', countries: {
${rows.join(',\n')}
} };
`);
const n = i => Object.values(countries).filter(c => c.items[i]).length;
console.log(`${Object.keys(countries).length} countries. tea ${n('tea')}, bigmac ${n('bigmac')}, food ${n('food')}, iphone ${n('iphone')}. Dropped (no matching price): ${dropped.join(' ') || 'none'}`);
