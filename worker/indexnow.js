// IndexNow: meldet geänderte Seiten an Bing und die anderen teilnehmenden Suchmaschinen
// (https://www.indexnow.org). Google nimmt nicht teil – dort zählt die Sitemap.
//
// Ablauf ohne Datenbank: Ein täglicher Cron (siehe wrangler.jsonc) liest die eigene sitemap.xml
// und meldet genau die Seiten, deren <lastmod> das gestrige Datum (deutsche Zeit) trägt.
// Der Build setzt <lastmod> auf den Tag des Deploys – jeder Deploy-Tag wird so einmal gemeldet,
// in der Nacht danach. An Tagen ohne Deploy passiert nichts.

// Der Schlüssel ist öffentlich: Er muss unter /<Schlüssel>.txt abrufbar sein, damit die
// Suchmaschine prüfen kann, dass die Meldung von dieser Website kommt.
export const INDEXNOW_KEY = '5e9f6d8d90f4116ba4feddd0e627f994';
export const INDEXNOW_KEY_PATH = `/${INDEXNOW_KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

// Datum in deutscher Zeit als JJJJ-MM-TT, verschoben um ganze Tage
export function berlinDate(now = new Date(), offsetDays = 0) {
  const d = new Date(now.getTime() + offsetDays * 86400000);
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

// Alle <loc> der Sitemap, deren <lastmod> genau auf den Tag fällt
export function urlsChangedOn(sitemapXml, isoDate) {
  const urls = [];
  for (const m of String(sitemapXml).matchAll(/<url>([\s\S]*?)<\/url>/g)) {
    const loc = /<loc>([^<]+)<\/loc>/.exec(m[1]);
    const lastmod = /<lastmod>([^<]+)<\/lastmod>/.exec(m[1]);
    if (loc && lastmod && lastmod[1].trim().slice(0, 10) === isoDate) urls.push(loc[1].trim());
  }
  return urls;
}

// Meldet die Seiten. Gibt { urls, status } zurück; status null = nichts zu melden.
export async function submitChanged({ host, sitemapXml, now = new Date(), fetchImpl = fetch }) {
  const day = berlinDate(now, -1);
  const urls = urlsChangedOn(sitemapXml, day).filter((u) => new URL(u).hostname === host);
  if (!urls.length) return { day, urls, status: null };
  const res = await fetchImpl(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host, key: INDEXNOW_KEY, keyLocation: `https://${host}${INDEXNOW_KEY_PATH}`, urlList: urls }),
  });
  return { day, urls, status: res.status };
}
