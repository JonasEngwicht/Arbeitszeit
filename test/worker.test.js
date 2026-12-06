import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker/index.js';
import { INDEXNOW_KEY, INDEXNOW_KEY_PATH, berlinDate, urlsChangedOn, submitChanged } from '../worker/indexnow.js';

const SITEMAP = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>https://derarbeitszeitrechner.de/</loc><lastmod>2026-12-06</lastmod></url>
<url><loc>https://derarbeitszeitrechner.de/mindestlohn-rechner</loc><lastmod>2026-12-06</lastmod></url>
<url><loc>https://derarbeitszeitrechner.de/alt</loc><lastmod>2026-11-27</lastmod></url>
<url><loc>https://derarbeitszeitrechner.de/datenschutz</loc></url>
</urlset>`;

test('IndexNow: deutsches Datum, auch über Mitternacht und Zeitumstellung', () => {
  assert.equal(berlinDate(new Date('2026-12-07T02:30:00Z')), '2026-12-07');
  assert.equal(berlinDate(new Date('2026-12-07T02:30:00Z'), -1), '2026-12-06');
  assert.equal(berlinDate(new Date('2026-12-06T23:30:00Z')), '2026-12-07'); // 00:30 Uhr deutscher Zeit
  assert.equal(berlinDate(new Date('2027-03-29T02:30:00Z'), -1), '2027-03-28'); // Tag nach der Umstellung auf Sommerzeit
  assert.equal(berlinDate(new Date('2027-01-01T02:30:00Z'), -1), '2026-12-31');
});

test('IndexNow: nur Seiten mit passendem lastmod', () => {
  assert.deepEqual(urlsChangedOn(SITEMAP, '2026-12-06'), ['https://derarbeitszeitrechner.de/', 'https://derarbeitszeitrechner.de/mindestlohn-rechner']);
  assert.deepEqual(urlsChangedOn(SITEMAP, '2026-12-05'), []);
  assert.deepEqual(urlsChangedOn('', '2026-12-06'), []);
});

test('IndexNow: meldet die Seiten des Vortags genau einmal im richtigen Format', async () => {
  const calls = [];
  const fetchImpl = async (url, init) => { calls.push({ url, init }); return { status: 202 }; };
  const r = await submitChanged({ host: 'derarbeitszeitrechner.de', sitemapXml: SITEMAP, now: new Date('2026-12-07T02:30:00Z'), fetchImpl });
  assert.equal(r.status, 202);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, 'https://api.indexnow.org/indexnow');
  assert.equal(calls[0].init.method, 'POST');
  assert.deepEqual(JSON.parse(calls[0].init.body), {
    host: 'derarbeitszeitrechner.de',
    key: INDEXNOW_KEY,
    keyLocation: `https://derarbeitszeitrechner.de/${INDEXNOW_KEY}.txt`,
    urlList: ['https://derarbeitszeitrechner.de/', 'https://derarbeitszeitrechner.de/mindestlohn-rechner'],
  });
});

test('IndexNow: ohne Änderungen kein Aufruf', async () => {
  let called = 0;
  const r = await submitChanged({ host: 'derarbeitszeitrechner.de', sitemapXml: SITEMAP, now: new Date('2026-12-09T02:30:00Z'), fetchImpl: async () => { called++; return { status: 200 }; } });
  assert.equal(r.status, null);
  assert.equal(called, 0);
});

test('Worker: liefert die IndexNow-Schlüsseldatei und leitet Kurzadressen weiter', async () => {
  const env = { ASSETS: { fetch: async () => new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }) } };
  assert.match(INDEXNOW_KEY, /^[a-f0-9]{32}$/);
  const key = await worker.fetch(new Request(`https://derarbeitszeitrechner.de${INDEXNOW_KEY_PATH}`), env);
  assert.equal(key.status, 200);
  assert.equal(await key.text(), INDEXNOW_KEY);
  const alias = await worker.fetch(new Request('https://derarbeitszeitrechner.de/mindestlohn'), env);
  assert.equal(alias.status, 301);
  assert.equal(alias.headers.get('Location'), 'https://derarbeitszeitrechner.de/mindestlohn-rechner');
  const www = await worker.fetch(new Request('https://www.derarbeitszeitrechner.de/stundenlohnrechner'), env);
  assert.equal(www.headers.get('Location'), 'https://derarbeitszeitrechner.de/stundenlohnrechner');
  const page = await worker.fetch(new Request('https://derarbeitszeitrechner.de/'), env);
  assert.equal(page.status, 200);
  assert.match(page.headers.get('Content-Security-Policy'), /script-src 'self'/);
});

test('Worker: Cron meldet über die eigene Sitemap', async () => {
  const today = berlinDate(new Date());
  const yesterday = berlinDate(new Date(), -1);
  const xml = `<urlset><url><loc>https://derarbeitszeitrechner.de/</loc><lastmod>${yesterday}</lastmod></url><url><loc>https://derarbeitszeitrechner.de/x</loc><lastmod>${today}</lastmod></url></urlset>`;
  const env = { ASSETS: { fetch: async (req) => { assert.equal(new URL(req.url).pathname, '/sitemap.xml'); return new Response(xml); } } };
  const realFetch = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, init) => { sent.push(JSON.parse(init.body)); return new Response(null, { status: 200 }); };
  try {
    let pending;
    await worker.scheduled({}, env, { waitUntil: (p) => { pending = p; } });
    await pending;
  } finally { globalThis.fetch = realFetch; }
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].urlList, ['https://derarbeitszeitrechner.de/']);
});

test('Stundenzettel-Vorlage: Tage, Feiertage und Dateien', async () => {
  const { sheetDays, blankSheet } = await import('../src/js/export.js');
  const jan = sheetDays(2027, 1, 'BY');
  assert.equal(jan.length, 31);
  assert.deepEqual(jan.filter((d) => d.holiday).map((d) => `${d.dateDe} ${d.holiday}`), ['01.01. Neujahr', '06.01. Heilige Drei Könige']);
  assert.equal(jan[0].weekday, 'Fr');
  assert.equal(jan.filter((d) => d.weekend).length, 10);
  // ohne Bundesland nur die bundesweiten Feiertage
  assert.deepEqual(sheetDays(2027, 1).filter((d) => d.holiday).map((d) => d.holiday), ['Neujahr']);
  assert.equal(sheetDays(2028, 2).length, 29); // Schaltjahr
  const pdf = blankSheet('pdf', { year: 2027, month: 1, state: 'BY', stateName: 'Bayern', name: 'Jörg Müßig', employer: '' });
  assert.equal(pdf.name, 'stundenzettel-vorlage-2027-01-by.pdf');
  const bytes = new Uint8Array(await pdf.blob.arrayBuffer());
  const txt = Buffer.from(bytes).toString('latin1');
  assert.ok(txt.startsWith('%PDF-1.4'));
  assert.ok(txt.trimEnd().endsWith('%%EOF'));
  assert.ok(txt.includes('(Stundenzettel Januar 2027)'));
  assert.ok(txt.includes('(J\xf6rg M\xfc\xdfig)')); // Umlaute in WinAnsi
  assert.ok(txt.includes('(Heilige Drei K\xf6nige)'));
  // Die Länge des Inhaltsstroms muss zur Angabe passen, sonst öffnen strenge PDF-Leser die Datei nicht
  const m = /<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/.exec(txt);
  assert.equal(m[2].length, Number(m[1]));
  const xlsx = blankSheet('xlsx', { year: 2027, month: 1 });
  assert.equal(xlsx.name, 'stundenzettel-vorlage-2027-01.xlsx');
  assert.equal(Buffer.from(await xlsx.blob.arrayBuffer()).subarray(0, 2).toString('latin1'), 'PK');
});
