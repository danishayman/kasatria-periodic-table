// Loads people from the Google Sheet (Sheets API v4) or, on localhost with ?local, from data/people.csv.
import { CONFIG } from './config.js';

export const TIERS = {
  low: { label: 'Below $100K', max: 100_000 },
  mid: { label: '$100K – $200K', max: 200_000 },
  high: { label: '$200K and above', max: Infinity },
};

/** Red < $100K, Orange $100K–$200K, Green >= $200K. */
export function tierOf(netWorth) {
  if (netWorth < TIERS.low.max) return 'low';
  if (netWorth < TIERS.mid.max) return 'mid';
  return 'high';
}

/** "$251,260.80" -> 251260.8 (also accepts plain numbers). */
export function parseMoney(value) {
  const n = Number(String(value ?? '').replace(/[^0-9.-]/g, ''));
  return Number.isFinite(n) ? n : 0;
}

/** Turns a 2D array (header row first) into person objects. */
export function rowsToPeople(rows) {
  if (!rows?.length) return [];
  const header = rows[0].map((h) => String(h).trim().toLowerCase());
  const col = (name) => {
    const i = header.indexOf(name);
    if (i === -1) throw new Error(`Column "${name}" not found in sheet header.`);
    return i;
  };
  const idx = {
    name: col('name'), photo: col('photo'), age: col('age'),
    country: col('country'), interest: col('interest'), netWorth: col('net worth'),
  };
  const clean = (v) => String(v ?? '').replace(/ /g, ' ').trim();

  return rows.slice(1)
    .filter((r) => clean(r[idx.name]))
    .map((r) => {
      const netWorth = parseMoney(r[idx.netWorth]);
      return {
        name: clean(r[idx.name]),
        photo: clean(r[idx.photo]),
        age: clean(r[idx.age]),
        country: clean(r[idx.country]).toUpperCase(),
        interest: clean(r[idx.interest]),
        netWorth,
        tier: tierOf(netWorth),
      };
    });
}

/** Minimal RFC 4180 CSV parser (quoted fields, escaped quotes, CRLF). */
export function parseCsv(text) {
  const rows = [];
  let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); rows.push(row); row = []; field = '';
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows.filter((r) => r.some((v) => v.trim()));
}

async function fetchFromSheet() {
  const { SHEET_ID, RANGE, API_KEY } = CONFIG;
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(SHEET_ID)}` +
    `/values/${encodeURIComponent(RANGE)}?key=${encodeURIComponent(API_KEY)}`;
  const res = await fetch(url);
  if (!res.ok) {
    const detail = await res.json().catch(() => ({}));
    throw new Error(`Google Sheets request failed (${res.status}): ${detail.error?.message ?? res.statusText}`);
  }
  const { values } = await res.json();
  return rowsToPeople(values);
}

async function fetchFromFixture() {
  const res = await fetch('data/people.csv');
  if (!res.ok) throw new Error(`Could not load local fixture (${res.status}).`);
  return rowsToPeople(parseCsv(await res.text()));
}

export function fetchPeople({ local = false } = {}) {
  return local ? fetchFromFixture() : fetchFromSheet();
}
