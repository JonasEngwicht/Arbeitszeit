// Build ohne Abhängigkeiten: rendert die Seite vor und schreibt alles nach public/.
// Aufruf: npm run build
import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, copyFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  calcDay, formatHM, formatDecimal, formatEuro, weeklyToMonthly, toIso, parseIso, MONTHS,
  salaryToHourly, salaryInfo, wageInfo, minijobMaxHours, wageCents,
  monthHoursInfo, monthlyToWeeklyHours, monthTarget, hourlyToSalary, minWageAt, minijobAt,
} from '../src/js/core.js';
import { LAW, STATES } from '../src/js/config.js';
import { netSalary, grossForNet, TAX_YEARS, taxYears, taxYearFor, MIDIJOB_MAX } from '../src/js/netto.js';
import { FAQ } from '../src/faq.mjs';
import { faqStundenlohn } from '../src/faq-stundenlohn.mjs';
import { faqBruttoNetto } from '../src/faq-brutto-netto.mjs';
import { faqIndustrie } from '../src/faq-industrie.mjs';
import { faqMonat } from '../src/faq-monat.mjs';
import { faqMindestlohn } from '../src/faq-mindestlohn.mjs';
import { MINDESTLOHN_HISTORY } from '../src/mindestlohn-data.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (p) => join(root, 'src', p);
const out = join(root, 'public');
const site = JSON.parse(readFileSync(src('site.json'), 'utf8'));
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

/* ---------- JS-Module mit Inhalts-Hash (lange cachebar) ---------- */
const jsDir = src('js');
const jsFiles = readdirSync(jsDir).filter((f) => f.endsWith('.js')).sort();
const hash = createHash('sha256');
for (const f of jsFiles) hash.update(readFileSync(join(jsDir, f)));
const version = hash.digest('hex').slice(0, 10);
const assetsPath = `/assets/${version}`;
mkdirSync(join(out, 'assets', version), { recursive: true });
for (const f of jsFiles) {
  const code = readFileSync(join(jsDir, f), 'utf8')
    .replace(/^\s*\/\/.*$/gm, '') // Zeilenkommentare
    .replace(/\n{2,}/g, '\n');
  writeFileSync(join(out, 'assets', version, f), code);
}

/* ---------- CSS ---------- */
const css = readFileSync(src('styles.css'), 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/\s*\n\s*/g, '')
  .replace(/\s*([{};,])\s*/g, '$1')
  .replace(/;}/g, '}');

/* ---------- Vorgerendertes Ergebnis ---------- */
const pre = calcDay({ start: '08:00', end: '16:30', breaks: [{ kind: 'min', minutes: 30 }] });

/* ---------- Tabellen ---------- */
let decRows = '';
for (let i = 1; i <= 20; i++) {
  decRows += '<tr>';
  for (const m of [i, i + 20, i + 40]) decRows += `<td>${m} Min.</td><td>${formatDecimal(m).replace(/^0,/, '0,')} h</td>`;
  decRows += '</tr>';
}
let monthRows = '';
for (const h of [10, 12, 15, 19.5, 20, 25, 30, 35, 37, 37.5, 38, 38.5, 39, 40, 42, 45, 48]) {
  const m = weeklyToMonthly(h * 60);
  monthRows += `<tr><td>${String(h).replace('.', ',')} h</td><td>${formatHM(m)} h</td><td>${formatDecimal(m)} h</td></tr>`;
}

/* ---------- FAQ ---------- */
const renderFaq = (list) => `<div class="faq">${list.map((f, i) => `<details${i === 0 ? ' open' : ''}><summary><h3>${esc(f.q)}</h3></summary><p>${esc(f.a)}</p></details>`).join('')}</div>`;
const faqEntity = (list) => list.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } }));
const jsonldString = (obj) => JSON.stringify(obj).replace(/</g, '\\u003c');
const faqHtml = renderFaq(FAQ);

/* ---------- Gemeinsame Bausteine aller Seiten ---------- */
// Datum in deutscher Zeit, auch wenn der Build-Server in UTC läuft
const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const year = Number(today.slice(0, 4));
// Rechner-Seiten: Reihenfolge = Reihenfolge in Navigation und Fußzeile
const ic = (d) => `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const TOOLS = [
  { path: '/', label: 'Arbeitszeitrechner', desc: 'Arbeitsstunden mit Pausen für Tag, Woche und Monat berechnen – mit Überstundenkonto und Excel-Export.', icon: ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>') },
  { path: '/stundenlohnrechner', label: 'Stundenlohnrechner', desc: 'Monatsgehalt in Stundenlohn umrechnen und zurück – mit Mindestlohn-Check und Netto-Schätzung.', icon: ic('<path d="M17 7a6 6 0 1 0 0 10"/><path d="M5 10h8M5 14h8"/>') },
  { path: '/brutto-netto-rechner', label: 'Brutto-Netto-Rechner', desc: 'Nettogehalt aus Monatsgehalt oder Stundenlohn – mit Steuerklasse, Bundesland und allen Abzügen.', icon: ic('<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>') },
  { path: '/mindestlohn-rechner', label: 'Mindestlohn-Rechner', desc: 'Mindestlohn pro Monat brutto und netto, Gehalt prüfen und Stunden im Minijob berechnen.', icon: ic('<path d="M12 3v18M7 8h7a3 3 0 0 1 0 6H9a3 3 0 0 0 0 6h8"/>') },
  { path: '/industrieminuten-rechner', label: 'Industrieminuten-Rechner', desc: 'Stunden und Minuten in Industriezeit umrechnen und zurück – mit Formel und Tabelle.', icon: ic('<path d="M4 20V10l5 3V10l5 3V5h6v15z"/>') },
  { path: '/monatsstunden-rechner', label: 'Monatsstunden-Rechner', desc: 'Wochenstunden in Monatsstunden umrechnen und zurück – mit Tabelle und Soll-Stunden je Kalendermonat.', icon: ic('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>') },
];
const otherTools = (current) => TOOLS.filter((t) => t.path !== current);
const brandSvg = '<svg aria-hidden="true" width="26" height="26" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="currentColor"/><circle cx="16" cy="16" r="9" fill="none" stroke="#fff" stroke-width="2.5"/><path d="M16 10.5V16l3.5 2.5" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>';
const headCommon = `<meta name="theme-color" content="#0b5cad" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#0f1720" media="(prefers-color-scheme: dark)">
<meta name="color-scheme" content="light dark">
<link rel="icon" href="/favicon.ico?v=2" sizes="32x32">
<link rel="icon" href="/favicon.svg?v=2" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=2">
<link rel="manifest" href="/site.webmanifest">`;
const brand = `<a class="brand" href="/" aria-label="derarbeitszeitrechner.de – Startseite">${brandSvg}<span>derarbeitszeitrechner<span class="tld">.de</span></span></a>`;
// Kopf aller Seiten: Marke, Menü „Alle Rechner“ und darunter die wichtigsten Rechner als Schnellzugriff.
// Die Schnellzugriff-Zeile zeigt immer genau NAV_PILLS Rechner: die ersten aus TOOLS, wobei die aktuelle
// Seite den letzten Platz bekommt, falls sie nicht dabei ist. So passt die Zeile am Desktop ohne Scrollen,
// egal wie viele Rechner dazukommen. Das Menü listet immer alle. Reihenfolge in TOOLS = Priorität.
const NAV_PILLS = 4;
const navIcon = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/></svg>';
const chevIcon = '<svg class="chev" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
const header = (current) => {
  const cur = (t) => (t.path === current ? ' aria-current="page"' : '');
  const top = TOOLS.slice(0, NAV_PILLS);
  const pills = top.some((t) => t.path === current) || !TOOLS.some((t) => t.path === current)
    ? top
    : [...top.slice(0, NAV_PILLS - 1), TOOLS.find((t) => t.path === current)];
  return `<header class="top">
  <div class="wrap top-in">
    ${brand}
    <details class="allnav">
      <summary aria-label="Menü: Alle Rechner">${navIcon}<span class="an-long">Alle Rechner</span> <span class="an-short">Menü</span>${chevIcon}</summary>
      <nav class="allnav-panel" aria-label="Alle Rechner">${TOOLS.map((t) => `<a href="${t.path}"${cur(t)}>${t.icon}<span>${t.label}</span></a>`).join('')}</nav>
    </details>
    <nav class="topnav" aria-label="Schnellzugriff">${pills.map((t) => `<a href="${t.path}"${cur(t)}>${t.label}</a>`).join('')}</nav>
  </div>
</header>
<script type="module" src="${assetsPath}/nav.js"></script>`;
};
const footer = (tagline) => `<footer class="foot">
  <div class="wrap foot-in">
    <div class="foot-brand">
      ${brand}
      <p>Kostenlose Rechner für Arbeitszeit, Lohn und Gehalt. Ohne Anmeldung, ohne Werbung, ohne Tracking – deine Eingaben bleiben auf deinem Gerät.</p>
    </div>
    <nav aria-label="Rechner"><p class="foot-h">Rechner</p>${TOOLS.map((t) => `<a href="${t.path}">${t.label}</a>`).join('')}</nav>
    <nav aria-label="Rechtliches"><p class="foot-h">Rechtliches</p><a href="/impressum">Impressum</a><a href="/datenschutz">Datenschutz</a><a href="/kontakt">Kontakt</a></nav>
    <p class="foot-copy">© ${year} derarbeitszeitrechner.de${tagline ? ` – ${tagline}` : ''}</p>
  </div>
</footer>`;
// Inhaltsverzeichnis aus den H2-Überschriften der Vorlage
const tocFor = (tpl) => {
  const items = [...tpl.matchAll(/<h2 id="(h-[\w-]+)">([\s\S]*?)<\/h2>/g)].filter((m) => !['h-recht', 'h-tools'].includes(m[1]));
  return `<nav class="toc" aria-label="Inhalt"><p class="toc-h">Inhalt</p><ol>${items.map((m) => `<li><a href="#${m[1]}">${m[2]}</a></li>`).join('')}</ol></nav>`;
};
const toolCards = (current) => `<section aria-labelledby="h-tools" class="tools-sec">
<h2 id="h-tools">Weitere kostenlose Rechner</h2>
<div class="tool-grid">${otherTools(current).map((t) => `<a class="tool-card" href="${t.path}"><span class="tool-ic">${t.icon}</span><span class="tool-t">${t.label}</span><span class="tool-d">${t.desc}</span></a>`).join('')}</div>
</section>`;
const about = (method) => `<p class="about"><strong>Über diesen Rechner:</strong> derarbeitszeitrechner.de ist ein unabhängiges, kostenloses Angebot ohne Werbung und ohne Tracking. ${method} Fehler gefunden oder eine Idee? <a href="/kontakt">Schreib uns</a>.</p>`;

/* ---------- Strukturierte Daten: Website, Betreiber, Seite, Rechner, FAQ, Brotkrumen ---------- */
const orgId = `${site.url}/#org`;
const websiteId = `${site.url}/#website`;
const pageGraph = ({ path, title, description, app, faq, crumb }) => {
  const url = `${site.url}${path}`;
  const id = (frag) => `${url}#${frag}`;
  const graph = [
    { '@type': 'Organization', '@id': orgId, name: site.domain, url: `${site.url}/`, logo: `${site.url}/icon-512.png` },
    { '@type': 'WebSite', '@id': websiteId, url: `${site.url}/`, name: site.name, alternateName: site.domain, inLanguage: 'de-DE', publisher: { '@id': orgId } },
    { '@type': 'WebPage', '@id': id('webpage'), url, name: title, description, inLanguage: 'de-DE', isPartOf: { '@id': websiteId }, mainEntity: { '@id': id('app') }, dateModified: today },
    {
      '@type': 'WebApplication', '@id': id('app'), url, operatingSystem: 'Alle (Webbrowser)', inLanguage: 'de-DE', isAccessibleForFree: true,
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, publisher: { '@id': orgId }, ...app,
    },
    { '@type': 'FAQPage', '@id': id('faq'), mainEntity: faqEntity(faq) },
  ];
  if (crumb) {
    graph.push({
      '@type': 'BreadcrumbList', '@id': id('breadcrumb'),
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Arbeitszeitrechner', item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: crumb, item: url },
      ],
    });
  }
  return { '@context': 'https://schema.org', '@graph': graph };
};
// Längen prüfen, damit Google nichts abschneidet
const checkMeta = (title, description) => {
  if (title.length > 60) throw new Error(`Title zu lang (${title.length}): ${title}`);
  if (description.length > 155) throw new Error(`Description zu lang (${description.length}): ${description}`);
};

/* ---------- Rechtswerte als Text (aus config.js, damit nichts von Hand gepflegt wird) ---------- */
const euro = (v) => formatEuro(Math.round(v * 100));
const dateDe = (iso) => { const d = parseIso(iso); return `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const currentAndNext = (list) => {
  let cur = list[0];
  for (const item of list) if (item.from <= today) cur = item;
  return { cur, next: list.find((item) => item.from > today) || null };
};
const minWage = currentAndNext(LAW.minWage);
const minijob = currentAndNext(LAW.minijobLimit);

const homeTitle = 'Arbeitszeitrechner & Stundenrechner online – mit Pause';
const homeDescription = 'Arbeitszeit und Arbeitsstunden online berechnen: mit Pausen, Woche & Monat, Industrieminuten und Lohn. Kostenlos, ohne Anmeldung, Excel-Export.';
checkMeta(homeTitle, homeDescription);
const jsonld = pageGraph({
  path: '/',
  title: homeTitle,
  description: homeDescription,
  faq: FAQ,
  app: {
    name: 'Arbeitszeitrechner & Stundenrechner online',
    description: 'Arbeitszeit und Arbeitsstunden online berechnen: mit Pausen, Nachtschicht, Woche und Monat, Industrieminuten, Lohn und Prüfung nach Arbeitszeitgesetz. Kostenlos und ohne Anmeldung.',
    applicationCategory: 'UtilitiesApplication',
    featureList: 'Arbeitszeit mit mehreren Pausen, Nachtschicht, Pflichtpausen-Prüfung, Wochen- und Monatsansicht, Gleitzeit- und Überstundenkonto, Feierabendrechner, Stunden addieren, Dezimal- und Industrieminuten-Rechner, Stundenlohn, Export als Excel, CSV und PDF',
  },
});

const fill = (tpl, map) => tpl.replace(/\{\{(\w+)\}\}/g, (_, k) => {
  if (!(k in map)) throw new Error(`Platzhalter {{${k}}} nicht befüllt`);
  return map[k];
});

const indexTpl = readFileSync(src('index.html'), 'utf8');
const index = fill(indexTpl, {
  URL: site.url,
  ASSETS: assetsPath,
  CSS: css,
  JSONLD: jsonldString(jsonld),
  TODAY: today,
  PRE_HM: formatHM(pre.net),
  PRE_DEC: formatDecimal(pre.net),
  PRE_GROSS: formatHM(pre.gross),
  PRE_BREAK: formatHM(pre.breakTotal),
  DECIMAL_TABLE: decRows,
  MONTH_TABLE: monthRows,
  FAQ_HTML: faqHtml,
  STAND: site.stand,
  YEAR: String(year),
  HEADER: header('/'),
  FOOTER: footer('kostenloser Arbeitszeitrechner und Stundenrechner'),
  TOC: tocFor(indexTpl),
  TOOL_CARDS: toolCards('/'),
  ABOUT: about('Der Rechenkern rechnet in ganzen Minuten und wird bei jeder Änderung automatisch gegen feste Testfälle geprüft; die Rechtswerte stammen aus den genannten Quellen.'),
});
writeFileSync(join(out, 'index.html'), index);

/* ---------- Netto-Beispielwerte (aus dem Netto-Rechenkern) ---------- */
const taxYear = taxYearFor(year);
const TP = TAX_YEARS[taxYear];
const cents = (c) => formatEuro(c);
const centsShort = (c) => formatEuro(c).replace(/,00 €$/, ' €');
const pctDe = (v) => `${v.toFixed(2).replace('.', ',').replace(/,?0+$/, '')} %`;
const net = (grossMonthly, extra = {}) => netSalary({ year: taxYear, grossMonthly, ...extra });
const nx = net(3000);
const monthHours = (h) => (h * 13) / 3;

/* ---------- Stundenlohnrechner ---------- */
const ex = salaryInfo({ amount: 3000, weeklyHours: 40, iso: today });
const mw = wageInfo({ rate: minWage.cur.value, weeklyHours: 40, iso: today });
const euroShort = (v) => euro(v).replace(/,00 €$/, ' €');
const dec1 = (v) => v.toFixed(1).replace('.', ',');
const mjHours = minijobMaxHours(minWage.cur.value, today);
const lohnValues = {
  exSalary: euroShort(ex.monthly), exHours: '40', exRate: euro(ex.rate),
  exRate35: euro(salaryToHourly(3000, 35)), exRate30: euro(salaryToHourly(3000, 30)),
  minWage: euro(minWage.cur.value), minWageMonth: euro(mw.monthly),
  minWageNextFaq: minWage.next ? `Ab ${dateDe(minWage.next.from)} steigt der Mindestlohn auf ${euro(minWage.next.value)}; das sind dann ${euro(wageInfo({ rate: minWage.next.value, weeklyHours: 40, iso: minWage.next.from }).monthly)} im Monat.` : '',
  minijob: euroShort(minijob.cur.value), minijobHours: dec1(mjHours), minijobHoursWeek: dec1(Math.floor((mjHours * 3) / 13 * 10) / 10),
  taxYear: String(taxYear), exNetHour: cents(Math.round(nx.net / monthHours(40))), exNetMonth: cents(nx.net),
};
const faqLohn = faqStundenlohn(lohnValues).map((f) => ({ q: f.q, a: f.a.trim() }));
let salaryRows = '';
for (let g = 1500; g <= 6000; g += 250) {
  salaryRows += `<tr><td>${euroShort(g)}</td>${[40, 35, 30, 20].map((h) => `<td>${euro(salaryToHourly(g, h))}</td>`).join('')}</tr>`;
}
// Tabelle „Stundenlohn brutto → Monat brutto → netto“: Mindestlohn, danach ganze Euro bis 40 €
const netRates = [minWage.cur.value];
for (let r = Math.floor(minWage.cur.value) + 1; r <= 40; r++) netRates.push(r);
const netRow = (rate) => {
  const gross = hourlyToSalary(rate, 40);
  const n = net(gross);
  if (n.zone !== 'regular') throw new Error(`Netto-Tabelle: ${rate} €/h liegt nicht im normalen Bereich`);
  return { rate, gross, net: n.net, netHour: Math.round(n.net / monthHours(40)), share: n.net / Math.round(gross * 100) };
};
const netTable = netRates.map(netRow);
const netRateLabel = (r) => (Number.isInteger(r) ? `${r} €` : euro(r));
const netRowsHtml = netTable.map((x) => `<tr id="netto-${Number.isInteger(x.rate) ? x.rate : x.rate.toFixed(2).replace('.', '-')}"><td>${netRateLabel(x.rate)}</td><td>${euro(x.gross)}</td><td>${cents(x.net)}</td><td>${cents(x.netHour)}</td></tr>`).join('');
const netAt = (r) => netTable.find((x) => x.rate === r);
const sharePct = (x) => `rund ${Math.round(x.share * 100)} %`;
const netExamples = [15, 20, 25, 30].filter((r) => netAt(r)).map((r) => `${r} € Stundenlohn brutto sind ${cents(netAt(r).netHour)} netto pro Stunde`).join(', ');
const lohnTitle = `Stundenlohnrechner ${year} – brutto & netto berechnen`;
const lohnDescription = 'Stundenlohn berechnen: Gehalt in Stundenlohn umrechnen und zurück, brutto und netto. Mit Formel, Tabelle und Mindestlohn-Check. Kostenlos, ohne Anmeldung.';
checkMeta(lohnTitle, lohnDescription);
const lohnJsonld = pageGraph({
  path: '/stundenlohnrechner',
  title: lohnTitle,
  description: lohnDescription,
  faq: faqLohn,
  crumb: 'Stundenlohnrechner',
  app: {
    name: 'Stundenlohnrechner',
    description: lohnDescription,
    applicationCategory: 'FinanceApplication',
    featureList: 'Monatsgehalt oder Jahresgehalt in Stundenlohn umrechnen, Stundenlohn in Monatslohn und Jahreslohn umrechnen, Mindestlohn-Prüfung, Minijob-Prüfung, Netto-Schätzung, Tabelle Gehalt in Stundenlohn, Tabelle Stundenlohn brutto in netto',
  },
});
const lohnTpl = readFileSync(src('stundenlohnrechner.html'), 'utf8');
const lohnPage = fill(lohnTpl, {
  URL: site.url,
  ASSETS: assetsPath,
  CSS: css,
  HEAD_COMMON: headCommon,
  HEADER: header('/stundenlohnrechner'),
  FOOTER: footer('kostenloser Stundenlohnrechner'),
  TOC: tocFor(lohnTpl.replace(/\{\{TAX_YEAR\}\}/g, String(taxYear))),
  TOOL_CARDS: toolCards('/stundenlohnrechner'),
  ABOUT: about('Mindestlohn und Minijob-Grenze sind mit Gültigkeitsdatum hinterlegt und schalten zum Stichtag automatisch um; die Netto-Schätzung nutzt den Rechenkern des Brutto-Netto-Rechners.'),
  JSONLD: jsonldString(lohnJsonld),
  TITLE: esc(lohnTitle),
  DESCRIPTION: esc(lohnDescription),
  YEAR: String(year),
  STAND: site.stand,
  FAQ_HTML: renderFaq(faqLohn),
  SALARY_TABLE: salaryRows,
  NET_TABLE: netRowsHtml,
  NET_EXAMPLES: `Beispiele: ${netExamples}.`,
  NET_SHARE_LOW: sharePct(netTable[0]),
  NET_SHARE_HIGH: sharePct(netTable[netTable.length - 1]),
  EX_SALARY_RAW: '3000',
  EX_SALARY: euro(ex.monthly),
  EX_SALARY_SHORT: '3.000',
  EX_SALARY_E: euroShort(ex.monthly),
  EX_YEAR_E: euroShort(ex.yearly),
  EX_HOURS: '40',
  EX_RATE: euro(ex.rate),
  EX_YEAR: euro(ex.yearly),
  EX_MONTH_HOURS: ex.monthlyHours.toFixed(2).replace('.', ','),
  MINWAGE: euro(minWage.cur.value),
  MINWAGE_RAW: minWage.cur.value.toFixed(2).replace('.', ','),
  MINWAGE_MONTH: euro(mw.monthly),
  MINWAGE_YEAR: euro(mw.yearly),
  MINWAGE_SENTENCE: `Der gesetzliche Mindestlohn beträgt seit ${dateDe(minWage.cur.from)} <strong>${euro(minWage.cur.value)} pro Stunde</strong>${minWage.next ? ` und steigt zum ${dateDe(minWage.next.from)} auf <strong>${euro(minWage.next.value)}</strong>` : ''}.`,
  MINIJOB_SENTENCE: `Die Minijob-Grenze liegt bei ${euroShort(minijob.cur.value)} im Monat${minijob.next ? ` (ab ${dateDe(minijob.next.from)}: ${euroShort(minijob.next.value)})` : ''}.`,
  MINIJOB_HOURS: lohnValues.minijobHours,
  MINIJOB_HOURS_WEEK: lohnValues.minijobHoursWeek,
  PT_SALARY: euroShort(1500),
  PT_HOURS: '20',
  PT_RATE: euro(salaryToHourly(1500, 20)),
  PT2_HOURS: '30',
  PT2_SALARY: euroShort((ex.monthly * 30) / 40),
  TAX_YEAR: String(taxYear),
  EX_NET_HOUR: cents(Math.round(nx.net / monthHours(40))),
  EX_NET_MONTH: cents(nx.net),
});
writeFileSync(join(out, 'stundenlohnrechner.html'), lohnPage);

/* ---------- Brutto-Netto-Rechner ---------- */
const bnRows = (r) => [
  ['Lohnsteuer', r.lst, ''],
  ['Solidaritätszuschlag', r.soli, ''],
  ['Kirchensteuer', r.kist, r.rates.church ? `${r.rates.church} % der Lohnsteuer` : ''],
  ['Krankenversicherung', r.kv, pctDe(r.rates.kv)],
  ['Pflegeversicherung', r.pv, pctDe(r.rates.pv)],
  ['Rentenversicherung', r.rv, pctDe(r.rates.rv)],
  ['Arbeitslosenversicherung', r.av, pctDe(r.rates.av)],
].map(([label, c, hint]) => `<tr><th scope="row">${label}${hint ? ` <span class="bn-hint">${hint}</span>` : ''}</th><td>${cents(c)}</td></tr>`).join('')
  + `<tr class="bn-sum"><th scope="row">Steuern gesamt</th><td>${cents(r.taxes)}</td></tr>`
  + `<tr class="bn-sum"><th scope="row">Sozialabgaben gesamt</th><td>${cents(r.social)}</td></tr>`;
const pNet = Math.round((nx.net / nx.gross) * 100);
const pTax = Math.round((nx.taxes / nx.gross) * 100);
const revNet = 2500;
const revGross = grossForNet(revNet, { year: taxYear });
const mwGross = mw.monthly;
const mwNet = net(mwGross);
const hourRate = 20;
const hourGross = wageInfo({ rate: hourRate, weeklyHours: 40, iso: today }).monthly;
const hourNet = net(hourGross);
const nxBY = net(3000, { state: 'BY', church: true });
const nxNW = net(3000, { state: 'NW', church: true });
const nxSN = net(3000, { state: 'SN' });
const classInfo = [
  [1, 'I', 'Ledig, geschieden oder verwitwet', {}],
  [2, 'II', 'Alleinerziehend (hier mit einem Kind)', { children: 1, childAllowances: 1 }],
  [3, 'III', 'Verheiratet, höheres Einkommen (Partner in V)', {}],
  [4, 'IV', 'Verheiratet, ähnlich hohe Einkommen', {}],
  [5, 'V', 'Verheiratet, niedrigeres Einkommen (Partner in III)', {}],
  [6, 'VI', 'Zweiter und jeder weitere Job', {}],
];
const classTable = classInfo.map(([k, roman, who, extra]) => `<tr><td>${roman}</td><td>${who}</td><td>${cents(net(3000, { taxClass: k, ...extra }).net)}</td></tr>`).join('');
let netRows = '';
for (let g = 2500; g <= 7000; g += 500) {
  netRows += `<tr><td>${euroShort(g)}</td>${[1, 3, 5].map((k) => `<td>${cents(net(g, { taxClass: k }).net)}</td>`).join('')}</tr>`;
}
const bnValues = {
  year: String(taxYear), exGross: '3.000 €', exNet: cents(nx.net), exTaxes: cents(nx.taxes), exSocial: cents(nx.social),
  exNet3: cents(net(3000, { taxClass: 3 }).net), exNet5: cents(net(3000, { taxClass: 5 }).net),
  kvAdd: pctDe(TP.KV_ZUSATZ_SCHNITT), kvRate: pctDe(nx.rates.kv), pvRate: pctDe(TP.PVSATZAN / 10000),
  pvRateChildless: pctDe((TP.PVSATZAN + TP.PV_ZUSCHLAG) / 10000), rvRate: pctDe(nx.rates.rv), avRate: pctDe(nx.rates.av),
  revNet: euroShort(revNet), revGross: euro(revGross),
  minWage: euro(minWage.cur.value), minWageGross: euro(mwGross), minWageNet: cents(mwNet.net),
  minWageNetHour: cents(Math.round(mwNet.net / monthHours(40))),
};
const faqBn = faqBruttoNetto(bnValues);
const bnTitle = `Brutto-Netto-Rechner ${year} – Nettogehalt berechnen`;
const bnDescription = 'Brutto-Netto-Rechner: Nettogehalt aus Monatsgehalt oder Stundenlohn berechnen, mit Steuerklasse, Bundesland und allen Abzügen. Kostenlos, ohne Anmeldung.';
checkMeta(bnTitle, bnDescription);
const bnJsonld = pageGraph({
  path: '/brutto-netto-rechner',
  title: bnTitle,
  description: bnDescription,
  faq: faqBn,
  crumb: 'Brutto-Netto-Rechner',
  app: {
    name: 'Brutto-Netto-Rechner',
    description: bnDescription,
    applicationCategory: 'FinanceApplication',
    featureList: 'Netto aus Monatsgehalt, Jahresgehalt oder Stundenlohn, Steuerklassen I bis VI, Kirchensteuer nach Bundesland, Kinderfreibeträge, Zusatzbeitrag der Krankenkasse, Netto in Brutto umrechnen',
  },
});
const bnTpl = readFileSync(src('brutto-netto-rechner.html'), 'utf8');
const draftNote = `Werte für ${taxYear} vorläufig: gerechnet nach dem Entwurf des Bundesfinanzministeriums. Die endgültigen Werte können abweichen.`;
const bnPage = fill(bnTpl, {
  URL: site.url,
  ASSETS: assetsPath,
  CSS: css,
  HEAD_COMMON: headCommon,
  HEADER: header('/brutto-netto-rechner'),
  FOOTER: footer('kostenloser Brutto-Netto-Rechner'),
  TOC: tocFor(bnTpl),
  TOOL_CARDS: toolCards('/brutto-netto-rechner'),
  ABOUT: about('Die Lohnsteuer wird nach dem Programmablaufplan des Bundesfinanzministeriums berechnet und automatisch gegen dessen amtliche Prüftabellen getestet.'),
  JSONLD: jsonldString(bnJsonld),
  TITLE: esc(bnTitle),
  DESCRIPTION: esc(bnDescription),
  YEAR: String(taxYear),
  STAND: site.stand,
  FAQ_HTML: renderFaq(faqBn),
  STATE_OPTIONS: Object.entries(STATES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join(''),
  YEAR_OPTIONS: taxYears().map((y) => `<option value="${y}"${y === taxYear ? ' selected' : ''}>${y}${TAX_YEARS[y].draft ? ' (vorläufig)' : ''}</option>`).join(''),
  KV_ADD_RAW: String(TP.KV_ZUSATZ_SCHNITT).replace('.', ','),
  EX_GROSS_RAW: '3000',
  EX_GROSS: cents(nx.gross),
  EX_GROSS_E: '3.000 €',
  EX_NET: cents(nx.net),
  EX_NET_E: cents(nx.net),
  EX_NET_YEAR: cents(nx.net * 12),
  EX_NET_HOUR: cents(Math.round(nx.net / monthHours(40))),
  EX_NOTES: TP.draft ? `<li class="note warn">${esc(draftNote)}</li>` : '',
  EX_P_NET: String(pNet),
  EX_P_TAX: String(pTax),
  EX_P_SOC: String(100 - pNet - pTax),
  EX_ROWS: bnRows(nx),
  EX_TAXES: cents(nx.taxes),
  EX_SOCIAL: cents(nx.social),
  REV_NET_RAW: String(revNet),
  REV_NET: cents(revNet * 100),
  REV_NET_E: euroShort(revNet),
  REV_GROSS: euro(revGross),
  REV_GROSS_E: euro(revGross),
  REV_GROSS_YEAR: euro(revGross * 12),
  SOLZFREI: euroShort(TP.SOLZFREI),
  KV_RATE: bnValues.kvRate,
  KV_ADD: bnValues.kvAdd,
  PV_RATE: bnValues.pvRate,
  PV_RATE_CHILDLESS: bnValues.pvRateChildless,
  PV_RATE_SN: pctDe(TP.PVSATZAN_SACHSEN / 10000),
  RV_RATE: bnValues.rvRate,
  AV_RATE: bnValues.avRate,
  BBG_KV: euro(TP.BBGKV / 12),
  BBG_RV: euroShort(TP.BBGRVALV / 12),
  DRAFT_SENTENCE: TP.draft ? ` Die Werte für ${taxYear} beruhen auf dem Entwurf des Bundesfinanzministeriums und sind vorläufig.` : '',
  CLASS_TABLE: classTable,
  HOUR_RATE: euroShort(hourRate),
  HOUR_GROSS: euro(hourGross),
  HOUR_NET: cents(hourNet.net),
  HOUR_NET_HOUR: cents(Math.round(hourNet.net / monthHours(40))),
  KIST_BY: cents(nxBY.kist),
  KIST_NW: cents(nxNW.kist),
  PV_DIFF_SN: cents(nxSN.pv - nx.pv),
  HALF_FULL_GROSS: '5.000 €',
  HALF_FULL_NET: cents(net(5000).net),
  HALF_GROSS: '2.500 €',
  HALF_NET: cents(net(2500).net),
  MINIJOB: euroShort(minijob.cur.value),
  MIDIJOB: euroShort(MIDIJOB_MAX),
  NET_TABLE: netRows,
  SOURCE_PAP: esc(TP.source),
});
writeFileSync(join(out, 'brutto-netto-rechner.html'), bnPage);

/* ---------- Industrieminuten-Rechner ---------- */
const trimDec = (v) => v.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
let indRows = '';
for (let i = 1; i <= 30; i++) {
  indRows += `<tr>${[i, i + 30].map((m) => `<td>${m}</td><td>${trimDec(m / 0.6)}</td><td>${formatDecimal(m)}</td>`).join('')}</tr>`;
}
const dayRows = [234, 360, 420, 450, 456, 462, 468, 480, 495, 510, 525, 540, 600]
  .map((m) => `<tr><td>${formatHM(m)} h</td><td>${formatDecimal(m)} h</td><td>${trimDec((m * 5) / 60)}&nbsp;h/Woche</td></tr>`).join('');
const indEx = 465;
const indValues = { exHM: formatHM(indEx), exDec: formatDecimal(indEx), wage: euro(minWage.cur.value), exPay: formatEuro(wageCents(indEx, minWage.cur.value)) };
const faqInd = faqIndustrie(indValues);
const indTitle = 'Industrieminuten-Rechner: Minuten & Industriezeit umrechnen';
const indDescription = 'Industrieminuten umrechnen: Stunden und Minuten in Industriezeit (Dezimalstunden) und zurück. Mit Formel, Tabelle 1–60 Minuten und Excel-Tipp. Kostenlos.';
checkMeta(indTitle, indDescription);
const indTpl = readFileSync(src('industrieminuten-rechner.html'), 'utf8');
const indPage = fill(indTpl, {
  URL: site.url,
  ASSETS: assetsPath,
  CSS: css,
  HEAD_COMMON: headCommon,
  HEADER: header('/industrieminuten-rechner'),
  FOOTER: footer('kostenloser Industrieminuten-Rechner'),
  TOC: tocFor(indTpl),
  TOOL_CARDS: toolCards('/industrieminuten-rechner'),
  ABOUT: about('Die Umrechnung läuft über denselben automatisch getesteten Rechenkern wie der Arbeitszeitrechner.'),
  JSONLD: jsonldString(pageGraph({
    path: '/industrieminuten-rechner',
    title: indTitle,
    description: indDescription,
    faq: faqInd,
    crumb: 'Industrieminuten-Rechner',
    app: {
      name: 'Industrieminuten-Rechner',
      description: indDescription,
      applicationCategory: 'UtilitiesApplication',
      featureList: 'Stunden und Minuten in Industriezeit umrechnen, Industriezeit in Stunden und Minuten umrechnen, Arbeitszeit von–bis mit Pause in Dezimalstunden, Minuten in Industrieminuten, Tabelle 1 bis 60 Minuten',
    },
  })),
  TITLE: esc(indTitle),
  DESCRIPTION: esc(indDescription),
  STAND: site.stand,
  FAQ_HTML: renderFaq(faqInd),
  IND_TABLE: indRows,
  DAY_TABLE: dayRows,
  EX_HM: indValues.exHM,
  EX_DEC: indValues.exDec,
  WAGE: indValues.wage,
  EX_PAY: indValues.exPay,
});
writeFileSync(join(out, 'industrieminuten-rechner.html'), indPage);

/* ---------- Monatsstunden-Rechner ---------- */
const hDec = (v) => v.toFixed(2).replace('.', ',');
const hTrim = (v) => hDec(v).replace(/,?0+$/, '');
const thousands = (v) => hTrim(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const mEx = monthHoursInfo(40);
const mText = (w) => { const i = monthHoursInfo(w); return `${hDec(i.monthly)} Stunden (${formatHM(i.monthlyMinutes)} h)`; };
let hoursRows = '';
for (let w = 10; w <= 48; w += 0.5) {
  const i = monthHoursInfo(w);
  hoursRows += `<tr id="std-${String(w).replace('.', '-')}"><td>${hTrim(w)} h</td><td>${hDec(i.monthly)} h</td><td>${formatHM(i.monthlyMinutes)}</td><td>${thousands(i.yearly)} h</td></tr>`;
}
const answerList = [40, 39, 38.5, 38, 37.5, 37, 36, 35, 32, 30, 28, 25, 24, 20, 18, 15, 12, 10]
  .map((w) => `<li><strong>${hTrim(w)} Stunden pro Woche</strong> sind ${mText(w)} im Monat.</li>`).join('\n');
const factorRows = [20, 25, 30, 35, 37.5, 38.5, 39, 40]
  .map((w) => { const i = monthHoursInfo(w); return `<tr><td>${hTrim(w)} h</td><td>${hDec(i.monthly)} h</td><td>${hDec(i.factor433)} h</td><td>${hDec(i.factor435)} h</td></tr>`; }).join('');
// Jahrestabelle: ab November schon das Folgejahr
const buildMonth = Number(today.slice(5, 7));
const calYear = buildMonth >= 11 ? year + 1 : year;
let yearRows = '';
let sumDays = 0;
for (let m = 1; m <= 12; m++) {
  const t = monthTarget({ year: calYear, month: m, weeklyHours: 40 });
  sumDays += t.workdays;
  yearRows += `<tr><td>${MONTHS[m - 1]}</td><td>${t.workdays}</td>${[40, 35, 30, 20].map((w) => `<td>${hTrim((t.workdays * w) / 5)}</td>`).join('')}</tr>`;
}
yearRows += `<tr class="bn-sum"><td>Jahr ${calYear}</td><td>${sumDays}</td>${[40, 35, 30, 20].map((w) => `<td>${thousands((sumDays * w) / 5)}</td>`).join('')}</tr>`;
const calNow = monthTarget({ year, month: buildMonth, weeklyHours: 40 });
const monatValues = {
  m: mText,
  y: (w) => thousands(monthHoursInfo(w).yearly),
  f433: (w) => hDec(monthHoursInfo(w).factor433),
  f435: (w) => hDec(monthHoursInfo(w).factor435),
  exMonth: `${MONTHS[buildMonth - 1]} ${year}`, exWorkdays: String(calNow.workdays), exHours: hTrim(calNow.hours),
  minijob: lohnValues.minijob, minWage: lohnValues.minWage, minijobHours: lohnValues.minijobHours, minijobHoursWeek: lohnValues.minijobHoursWeek,
};
const faqMon = faqMonat(monatValues);
const monTitle = 'Monatsstunden-Rechner: Wochenstunden in Monat umrechnen';
const monDescription = `Wochenstunden in Monatsstunden umrechnen: 40 Stunden pro Woche sind ${hDec(mEx.monthly)} Stunden im Monat. Rechner, Formel und Tabelle von 10 bis 48 Stunden.`;
checkMeta(monTitle, monDescription);
const monTpl = readFileSync(src('monatsstunden-rechner.html'), 'utf8');
const dayDe = (iso) => { const d = parseIso(iso); return `${d.getDate()}. ${MONTHS[d.getMonth()]}`; };
const monPage = fill(monTpl, {
  URL: site.url,
  ASSETS: assetsPath,
  CSS: css,
  HEAD_COMMON: headCommon,
  HEADER: header('/monatsstunden-rechner'),
  FOOTER: footer('kostenloser Monatsstunden-Rechner'),
  TOC: tocFor(monTpl.replace(/\{\{CAL_YEAR\}\}/g, String(calYear))),
  TOOL_CARDS: toolCards('/monatsstunden-rechner'),
  ABOUT: about('Die Umrechnung und die Feiertage je Bundesland laufen über denselben automatisch getesteten Rechenkern wie der Arbeitszeitrechner.'),
  JSONLD: jsonldString(pageGraph({
    path: '/monatsstunden-rechner',
    title: monTitle,
    description: monDescription,
    faq: faqMon,
    crumb: 'Monatsstunden-Rechner',
    app: {
      name: 'Monatsstunden-Rechner',
      description: monDescription,
      applicationCategory: 'UtilitiesApplication',
      featureList: 'Wochenstunden in Monatsstunden umrechnen, Monatsstunden in Wochenstunden umrechnen, Soll-Stunden je Kalendermonat mit Feiertagen nach Bundesland, Tabelle 10 bis 48 Wochenstunden, Arbeitstage je Monat',
    },
  })),
  TITLE: esc(monTitle),
  DESCRIPTION: esc(monDescription),
  STAND: site.stand,
  FAQ_HTML: renderFaq(faqMon),
  EX_MONTHLY: hDec(mEx.monthly),
  EX_MONTHLY_HM: formatHM(mEx.monthlyMinutes),
  EX_YEARLY: thousands(mEx.yearly),
  EX_DAILY: hTrim(mEx.daily),
  EX_433: hDec(mEx.factor433),
  EX_435: hDec(mEx.factor435),
  EX_BACK: hDec(monthlyToWeeklyHours(130)),
  EX_BACK_DAY: hTrim(monthlyToWeeklyHours(130) / 5),
  MONTH_OPTIONS: MONTHS.map((n, i) => `<option value="${i + 1}"${i + 1 === buildMonth ? ' selected' : ''}>${n}</option>`).join(''),
  YEAR_OPTIONS: [year - 1, year, year + 1, year + 2].map((y) => `<option value="${y}"${y === year ? ' selected' : ''}>${y}</option>`).join(''),
  STATE_OPTIONS: Object.entries(STATES).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join(''),
  CAL_MONTH: `${MONTHS[buildMonth - 1]} ${year}`,
  CAL_HOURS: hDec(calNow.hours),
  CAL_HM: formatHM(calNow.minutes),
  CAL_WORKDAYS: String(calNow.workdays),
  CAL_HOLIDAYS: String(calNow.holidays.length),
  CAL_LIST: calNow.holidays.map((h) => `<li class="note info">${esc(h.name)} am ${dayDe(h.iso)} fällt auf einen Arbeitstag und ist abgezogen.</li>`).join(''),
  ANSWER_LIST: answerList,
  HOURS_TABLE: hoursRows,
  FACTOR_TABLE: factorRows,
  CAL_YEAR: String(calYear),
  YEAR_TABLE: yearRows,
  CAL_AVG: hDec((sumDays * 8) / 12),
  PT20: hDec(monthHoursInfo(20).monthly),
  PT25: hDec(monthHoursInfo(25).monthly),
  PT30: hDec(monthHoursInfo(30).monthly),
  MINWAGE: euro(minWage.cur.value),
  MINWAGE_MONTH: euro(mw.monthly),
});
writeFileSync(join(out, 'monatsstunden-rechner.html'), monPage);

/* ---------- Mindestlohn-Rechner ---------- */
// Im Mittelpunkt steht der nächste beschlossene Wert, solange einer ansteht; sonst der aktuelle.
const mlFocus = minWage.next || minWage.cur;
const mlYear = minWage.next ? Number(minWage.next.from.slice(0, 4)) : year;
const mlIso = `${mlYear}-07-01`;
const mlRate = minWageAt(mlIso);
// Die Werte in config.js und in der Verlaufstabelle müssen übereinstimmen
for (const item of LAW.minWage) {
  const h = MINDESTLOHN_HISTORY.find((x) => x.from === item.from);
  if (!h || h.value !== item.value) throw new Error(`Mindestlohn ${item.from}: config.js und mindestlohn-data.mjs weichen ab`);
}
// Minijob-Grenze = Mindestlohn × 130 ÷ 3, aufgerundet auf volle Euro (§ 8 Abs. 1a SGB IV)
for (const item of LAW.minijobLimit) {
  const expected = Math.ceil((minWageAt(item.from) * 130) / 3 - 1e-9);
  if (expected !== item.value) throw new Error(`Minijob-Grenze ${item.from}: ${item.value} passt nicht zur Formel (${expected})`);
}
const mlPrevItem = [...MINDESTLOHN_HISTORY].reverse().find((x) => x.from < mlFocus.from) || null;
const mlPrevYear = mlPrevItem ? mlYear - 1 : null;
const mlPrevIso = mlPrevItem ? `${mlPrevYear}-07-01` : null;
const mlPrevRate = mlPrevItem && minWageAt(mlPrevIso) !== mlRate ? minWageAt(mlPrevIso) : null;
const mlWage = (h, iso = mlIso) => wageInfo({ rate: minWageAt(iso), weeklyHours: h, iso });
const mlNet = (h, extra = {}, iso = mlIso) => {
  const w = mlWage(h, iso);
  return netSalary({ year: Number(iso.slice(0, 4)), grossMonthly: w.monthly, minijobLimit: w.minijobLimit, ...extra });
};
const ml40 = mlWage(40);
const mlNet40 = mlNet(40);
const mlTP = TAX_YEARS[mlNet40.year];
const mlLimit = minijobAt(mlIso);
const mlMax = minijobMaxHours(mlRate, mlIso);
const mlMaxWeek = Math.floor(((mlMax * 3) / 13) * 10) / 10;
const pctText = (v) => `${v.toFixed(1).replace('.', ',')} %`;
const mlNetCell = (r) => (r.zone === 'minijob' ? 'Minijob' : `${r.zone === 'midijob' ? 'mind. ' : ''}${cents(r.net)}`);
let mlRows = '';
for (const h of [10, 15, 20, 25, 30, 32, 35, 37.5, 38.5, 39, 40]) {
  const w = mlWage(h);
  const prev = mlPrevRate ? mlWage(h, mlPrevIso) : null;
  mlRows += `<tr><td>${hTrim(h)} h</td><td>${euro(w.monthly)}</td>${prev ? `<td>+${euro(w.monthly - prev.monthly)}</td>` : ''}<td>${mlNetCell(mlNet(h))}</td></tr>`;
}
const mlDraftText = mlTP.draft ? ` Das Netto für ${mlNet40.year} ist nach dem Entwurf des Bundesfinanzministeriums gerechnet und vorläufig.` : '';
let mlCompare = '';
let mlPrevSentence = '';
let mlMinijobPrev = '';
const mlPreNotes = [];
if (mlPrevRate) {
  const p40 = mlWage(40, mlPrevIso);
  const pNet40 = mlNet(40, {}, mlPrevIso);
  const pLimit = minijobAt(mlPrevIso);
  const diff = mlRate - mlPrevRate;
  mlPrevSentence = minWage.next
    ? ` Bis dahin gilt der Mindestlohn von ${euro(mlPrevRate)}. Die Erhöhung beträgt ${euro(diff)} pro Stunde, das sind ${pctText((diff / mlPrevRate) * 100)} mehr.`
    : ` Zuvor lag er bei ${euro(mlPrevRate)}; die Erhöhung beträgt ${euro(diff)} pro Stunde oder ${pctText((diff / mlPrevRate) * 100)}.`;
  mlMinijobPrev = ` ${mlPrevYear} liegt die Grenze bei ${euroShort(pLimit)}.`;
  mlCompare = `<div class="table-wrap">
<table class="first-b tight">
<caption>Mindestlohn ${mlPrevYear} und ${mlYear} im Vergleich</caption>
<thead><tr><th scope="col"></th><th scope="col">${mlPrevYear}</th><th scope="col">${mlYear}</th><th scope="col">Mehr</th></tr></thead>
<tbody>
<tr><td>Pro Stunde</td><td>${euro(mlPrevRate)}</td><td>${euro(mlRate)}</td><td>+${euro(diff)}</td></tr>
<tr><td>Monat (40 h)</td><td>${euro(p40.monthly)}</td><td>${euro(ml40.monthly)}</td><td>+${euro(ml40.monthly - p40.monthly)}</td></tr>
<tr><td>Netto (40 h, Stkl. I)</td><td>${cents(pNet40.net)}</td><td>${cents(mlNet40.net)}</td><td>+${cents(mlNet40.net - pNet40.net)}</td></tr>
<tr><td>Minijob</td><td>${euroShort(pLimit)}</td><td>${euroShort(mlLimit)}</td><td>+${euroShort(mlLimit - pLimit)}</td></tr>
</tbody>
</table>
</div>`;
  mlPreNotes.push(`<li class="note ok">+${euro(ml40.monthly - p40.monthly)} brutto im Monat gegenüber ${mlPrevYear} (${euro(mlPrevRate)} pro Stunde, ${euro(p40.monthly)} im Monat).</li>`);
}
if (mlTP.draft) mlPreNotes.push(`<li class="note warn">Netto ${mlNet40.year} vorläufig: gerechnet nach dem Entwurf des Bundesfinanzministeriums.</li>`);
const mlCheckAmount = 2400;
const mlCheck = salaryInfo({ amount: mlCheckAmount, weeklyHours: 40, iso: mlIso });
const mlCheckDiff = Math.round((mlCheck.rate - mlCheck.minWage) * 100) / 100;
const mlSince = minWage.next ? `ab dem ${dateDe(mlFocus.from)}` : `seit dem ${dateDe(mlFocus.from)}`;
const mlValues = {
  year: String(mlYear), rate: euro(mlRate), sinceText: mlSince, prevText: mlPrevSentence,
  month40: euro(ml40.monthly), month35: euro(mlWage(35).monthly), month30: euro(mlWage(30).monthly), month20: euro(mlWage(20).monthly),
  net40: cents(mlNet40.net), netHour40: cents(Math.round(mlNet40.net / monthHours(40))), draftText: mlDraftText,
  minijob: euroShort(mlLimit), minijobHours: dec1(mlMax), minijobHoursWeek: dec1(mlMaxWeek),
};
const faqMl = faqMindestlohn(mlValues);
const mlTitle = `Mindestlohn ${mlYear}: Rechner für brutto, netto & Minijob`;
const mlDescription = `Mindestlohn ${mlYear}: ${euro(mlRate)} pro Stunde${minWage.next ? ' ab 1. Januar' : ''}. Rechner für den Monatslohn brutto und netto, Tabelle nach Wochenstunden und Stunden im Minijob.`;
checkMeta(mlTitle, mlDescription);
const mlTpl = readFileSync(src('mindestlohn-rechner.html'), 'utf8');
const mlYears = [...new Set(LAW.minWage.map((x) => Number(x.from.slice(0, 4))).concat(year, mlYear))].filter((y) => y >= Number(LAW.minWage[0].from.slice(0, 4))).sort();
const mlPage = fill(mlTpl, {
  URL: site.url,
  ASSETS: assetsPath,
  CSS: css,
  HEAD_COMMON: headCommon,
  HEADER: header('/mindestlohn-rechner'),
  FOOTER: footer('kostenloser Mindestlohn-Rechner'),
  TOC: tocFor(mlTpl.replace(/\{\{YEAR\}\}/g, String(mlYear))),
  TOOL_CARDS: toolCards('/mindestlohn-rechner'),
  ABOUT: about('Mindestlohn und Minijob-Grenze sind mit Gültigkeitsdatum hinterlegt; das Netto rechnet der Rechenkern des Brutto-Netto-Rechners nach dem Programmablaufplan des Bundesfinanzministeriums.'),
  JSONLD: jsonldString(pageGraph({
    path: '/mindestlohn-rechner',
    title: mlTitle,
    description: mlDescription,
    faq: faqMl,
    crumb: 'Mindestlohn-Rechner',
    app: {
      name: `Mindestlohn-Rechner ${mlYear}`,
      description: mlDescription,
      applicationCategory: 'FinanceApplication',
      featureList: 'Mindestlohn pro Monat nach Wochenstunden, brutto und netto, Vergleich mit dem Vorjahr, Gehalt gegen den Mindestlohn prüfen, mögliche Stunden im Minijob, Entwicklung des Mindestlohns seit 2015',
    },
  })),
  TITLE: esc(mlTitle),
  DESCRIPTION: esc(mlDescription),
  STAND: site.stand,
  FAQ_HTML: renderFaq(faqMl),
  YEAR: String(mlYear),
  YEAR_OPTIONS: mlYears.map((y) => `<option value="${y}"${y === mlYear ? ' selected' : ''}>${y}</option>`).join(''),
  RATE: euro(mlRate),
  RATE_RAW: mlRate.toFixed(2).replace('.', ','),
  MONTH40: euro(ml40.monthly),
  YEAR40: euro(ml40.yearly),
  NET40: cents(mlNet40.net),
  NET_HOUR40: mlValues.netHour40,
  TAX40: cents(mlNet40.taxes),
  SOCIAL40: cents(mlNet40.social),
  NET40_3: cents(mlNet(40, { taxClass: 3 }).net),
  NET40_5: cents(mlNet(40, { taxClass: 5 }).net),
  PRE_NOTES: mlPreNotes.join(''),
  CHECK_RAW: String(mlCheckAmount),
  CHECK_OUT: `${euro(mlCheck.monthly)} bei 40 Wochenstunden = ${euro(mlCheck.rate)} pro Stunde`,
  CHECK_NOTES: mlCheck.belowMinWage
    ? `<li class="note warn">Das liegt ${euro(Math.abs(mlCheckDiff))} pro Stunde unter dem Mindestlohn ${mlYear} von ${euro(mlRate)}. Bei 40 Wochenstunden sind mindestens ${euro(hourlyToSalary(mlRate, 40))} im Monat nötig.</li>`
    : `<li class="note ok">Das liegt ${euro(mlCheckDiff)} pro Stunde über dem Mindestlohn ${mlYear} von ${euro(mlRate)}.</li>`,
  MINIJOB: euroShort(mlLimit),
  MINIJOB_C: euro(mlLimit),
  MINIJOB_HOURS: dec1(mlMax),
  MINIJOB_HOURS_WEEK: dec1(mlMaxWeek),
  MINIJOB_PREV: mlMinijobPrev,
  MIDIJOB: euroShort(MIDIJOB_MAX),
  SINCE_TEXT: mlSince,
  PREV_SENTENCE: mlPrevSentence,
  COMPARE_TABLE: mlCompare,
  PREV_TH: mlPrevRate ? `<th scope="col">Mehr als ${mlPrevYear}</th>` : '',
  MONTH_TABLE: mlRows,
  DRAFT_HINT: mlTP.draft ? ` Netto ${mlNet40.year} vorläufig.` : '',
  DRAFT_SENTENCE: mlDraftText,
  FIRST_RATE: euro(MINDESTLOHN_HISTORY[0].value),
  RISE_PCT: `rund ${Math.round((mlRate / MINDESTLOHN_HISTORY[0].value - 1) * 100)} %`,
  HISTORY_TABLE: MINDESTLOHN_HISTORY.filter((x) => x.from <= mlFocus.from).reverse().map((x) => `<tr><td>${dateDe(x.from)}</td><td>${euro(x.value)}</td><td>${euro(hourlyToSalary(x.value, 40))}</td></tr>`).join(''),
  SOURCE_PAP: esc(`Netto: ${mlTP.source}`),
});
writeFileSync(join(out, 'mindestlohn-rechner.html'), mlPage);

/* ---------- Unterseiten ---------- */
function page({ title, description, body, robots = 'index,follow', path }) {
  return `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><meta name="robots" content="${robots}">
${path ? `<link rel="canonical" href="${site.url}${path}">` : ''}
${headCommon}<style>${css}</style></head>
<body>${header(path || '')}
<main class="wrap legal">${body}</main>
${footer('')}
</body></html>`;
}

const missing = [];
const need = (v, label) => { if (v) return esc(v); missing.push(label); return `<em>[${label} ergänzen]</em>`; };
const addr = `${esc(site.owner)}<br>${need(site.street, 'Straße und Hausnummer')}<br>${need(site.zipCity, 'PLZ und Ort')}`;
const mail = site.email ? `<a href="mailto:${esc(site.email)}">${esc(site.email)}</a>` : need('', 'E-Mail-Adresse');

writeFileSync(join(out, 'impressum.html'), page({
  title: 'Impressum – derarbeitszeitrechner.de', description: 'Impressum von derarbeitszeitrechner.de', path: '/impressum',
  body: `<h1>Impressum</h1>
<h2>Angaben gemäß § 5 DDG</h2><p>${addr}</p>
<h2>Kontakt</h2><p>E-Mail: ${mail}${site.phone ? `<br>Telefon: ${esc(site.phone)}` : ''}</p>
<h2>Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV</h2><p>${addr}</p>
<h2>Haftung für Inhalte</h2><p>Die Inhalte und Berechnungen dieser Website wurden mit größter Sorgfalt erstellt. Für die Richtigkeit, Vollständigkeit und Aktualität der Inhalte und Rechenergebnisse kann jedoch keine Gewähr übernommen werden. Die Ergebnisse stellen keine Rechtsberatung dar. Tarifverträge, Betriebsvereinbarungen und Arbeitsverträge können abweichende Regelungen enthalten.</p>
<h2>Haftung für Links</h2><p>Diese Website enthält Links zu externen Websites Dritter, auf deren Inhalte kein Einfluss besteht. Für diese fremden Inhalte ist stets der jeweilige Anbieter oder Betreiber der Seiten verantwortlich. Bei Bekanntwerden von Rechtsverletzungen werden derartige Links umgehend entfernt.</p>
<h2>Verbraucherstreitbeilegung</h2><p>Wir sind nicht bereit oder verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.</p>`,
}));

writeFileSync(join(out, 'datenschutz.html'), page({
  title: 'Datenschutzerklärung – derarbeitszeitrechner.de', description: 'Datenschutzerklärung von derarbeitszeitrechner.de: Deine Eingaben bleiben auf deinem Gerät.', path: '/datenschutz',
  body: `<h1>Datenschutzerklärung</h1>
<p><strong>Kurz gesagt:</strong> Der Arbeitszeitrechner funktioniert vollständig in deinem Browser. Deine eingegebenen Arbeitszeiten, Pausen, Stundenlöhne und Profile werden ausschließlich lokal auf deinem Gerät gespeichert und nicht an uns oder Dritte übertragen. Es gibt kein Konto, keine Cookies und keine Werbung.</p>
<h2>1. Verantwortlicher</h2><p>${addr}<br>E-Mail: ${mail}</p>
<h2>2. Hosting und Server-Logfiles</h2><p>Diese Website wird über das Netzwerk der Cloudflare, Inc., 101 Townsend St., San Francisco, CA 94107, USA, ausgeliefert. Beim Aufruf der Website verarbeitet Cloudflare technisch notwendige Daten wie IP-Adresse, Zeitpunkt des Abrufs, aufgerufene Adresse, Browser-Typ und Betriebssystem, um die Seite auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage ist unser berechtigtes Interesse an einer sicheren und schnellen Bereitstellung der Website (Art. 6 Abs. 1 lit. f DSGVO). Mit Cloudflare besteht ein Auftragsverarbeitungsvertrag. Cloudflare ist unter dem EU-US Data Privacy Framework zertifiziert; zusätzlich gelten die Standardvertragsklauseln der EU-Kommission. Weitere Informationen: <a href="https://www.cloudflare.com/de-de/privacypolicy/" rel="noopener">Datenschutzerklärung von Cloudflare</a>.</p>
<h2>3. Lokale Speicherung im Browser</h2><p>Damit deine Einträge nach dem Neuladen erhalten bleiben, speichert der Rechner sie in der IndexedDB bzw. im lokalen Speicher deines Browsers. Diese Daten verlassen dein Gerät nicht und sind für uns nicht einsehbar. Die Speicherung ist für die von dir ausdrücklich gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Damit der Rechner auch ohne Internetverbindung funktioniert, legt ein Service Worker die Dateien der Website im Cache deines Browsers ab; dabei werden keine personenbezogenen Daten gespeichert. Wenn du einen Monat über „Als Link teilen“ weitergibst, stehen die Zeiten im Teil der Adresse hinter dem #-Zeichen; dieser Teil wird von Browsern nicht an unseren Server übertragen. Du kannst die Daten jederzeit löschen, indem du Einträge im Rechner entfernst oder die Websitedaten in deinem Browser löschst. Über „Datensicherung“ kannst du sie selbst als Datei exportieren.</p>
<h2>4. Cookies, Reichweitenmessung und Werbung</h2><p>Diese Website setzt keine Cookies, verwendet keine Tracking- oder Analysedienste und zeigt keine Werbung. Sollte sich das ändern, wird diese Datenschutzerklärung vorher angepasst und – soweit erforderlich – deine Einwilligung eingeholt.</p>
<h2>5. Kontakt per E-Mail</h2><p>Wenn du uns per E-Mail kontaktierst, verarbeiten wir deine Angaben zur Bearbeitung der Anfrage (Art. 6 Abs. 1 lit. b bzw. f DSGVO) und löschen sie, sobald sie nicht mehr erforderlich sind.</p>
<h2>6. Deine Rechte</h2><p>Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung (Art. 18), Datenübertragbarkeit (Art. 20) und Widerspruch (Art. 21 DSGVO). Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Landesbeauftragten für den Datenschutz und für das Recht auf Akteneinsicht Brandenburg.</p>
<p>Stand: ${esc(site.stand)}</p>`,
}));

writeFileSync(join(out, 'kontakt.html'), page({
  title: 'Kontakt – derarbeitszeitrechner.de', description: 'Kontakt zu derarbeitszeitrechner.de', path: '/kontakt',
  body: `<h1>Kontakt</h1><p>Fragen, Fehler gefunden oder eine Idee für den Rechner? Schreib uns gern:</p><p>E-Mail: ${mail}</p><p>Bitte schicke uns keine Arbeitszeitdaten – der Rechner speichert sie absichtlich nur auf deinem Gerät.</p>`,
}));

writeFileSync(join(out, '404.html'), page({
  title: 'Seite nicht gefunden – derarbeitszeitrechner.de', description: 'Diese Seite gibt es nicht.', robots: 'noindex',
  body: '<h1>Seite nicht gefunden</h1><p>Diese Seite gibt es nicht. <a href="/">Zum Arbeitszeitrechner</a></p>',
}));

/* ---------- Statisches ---------- */
const staticDir = src('static');
if (existsSync(staticDir)) for (const f of readdirSync(staticDir)) copyFileSync(join(staticDir, f), join(out, f));

writeFileSync(join(out, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /impressum\n\nSitemap: ${site.url}/sitemap.xml\n`);
const lastmod = today;
writeFileSync(join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${TOOLS.map((t) => `<url><loc>${site.url}${t.path}</loc><lastmod>${lastmod}</lastmod></url>`).join('\n')}
<url><loc>${site.url}/datenschutz</loc></url>
<url><loc>${site.url}/kontakt</loc></url>
</urlset>
`);

/* ---------- Service Worker (offline) ---------- */
const precache = [...TOOLS.map((t) => t.path), ...jsFiles.map((f) => `${assetsPath}/${f}`), '/favicon.svg', '/icon-192.png', '/site.webmanifest'];
writeFileSync(join(out, 'sw.js'), `// automatisch erzeugt von scripts/build.mjs
const CACHE = 'azr-${version}-${createHash('sha256').update(index).update(lohnPage).update(bnPage).update(indPage).update(monPage).update(mlPage).digest('hex').slice(0, 8)}';
const PRECACHE = ${JSON.stringify(precache)};
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k.startsWith('azr-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.startsWith('/assets/')) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    })));
    return;
  }
  // Seiten und übrige Dateien: zuerst Netz (immer aktuell), offline aus dem Cache
  e.respondWith(fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
    return res;
  }).catch(() => caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then((hit) => hit || (req.mode === 'navigate' ? caches.match(url.pathname.replace(/\\/$/, '') || '/').then((page) => page || caches.match('/')) : Response.error()))));
});
`);

if (missing.length) console.warn(`⚠ Impressum/Datenschutz: bitte in src/site.json ergänzen: ${[...new Set(missing)].join(', ')}`);
console.log(`✓ public/ gebaut (Assets ${assetsPath}, ${jsFiles.length} Module)`);
