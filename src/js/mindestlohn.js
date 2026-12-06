// Oberfläche des Mindestlohn-Rechners (/mindestlohn-rechner). Rechnet mit core.js und netto.js.
import { wageInfo, salaryInfo, hourlyToSalary, minijobMaxHours, minijobMaxWeeklyHours, minWageAt, minijobAt, formatEuro } from './core.js';
import { netSalary } from './netto.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const euro = (v) => formatEuro(Math.round(v * 100));
const dec = (v, digits = 2) => v.toFixed(digits).replace('.', ',');
const trim = (v) => dec(v).replace(/,?0+$/, '');
const noteHtml = (list) => list.map((w) => `<li class="note ${w.level}">${esc(w.text)}</li>`).join('');
const mark = (el, bad) => { if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); };
// "3.000" oder "3.000,50" = Tausenderpunkt; "17.5" = Dezimalpunkt
function numFlex(v) {
  const t = String(v).trim().replace(/\s|€/g, '');
  if (!t) return null;
  const n = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? parseFloat(t.replace(/\./g, '').replace(',', '.')) : parseFloat(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const year = () => Number($('y-year').value);
// Stichtag in der Jahresmitte: dann gilt sicher der Wert des gewählten Jahres
const iso = (y = year()) => `${y}-07-01`;

/* ---------- 1: Mindestlohn im Monat ---------- */
function computeMonth() {
  const hours = numFlex($('p-hours').value);
  const y = year();
  const rate = minWageAt(iso(y));
  const info = wageInfo({ rate, weeklyHours: hours, iso: iso(y) });
  mark($('p-hours'), !info && $('p-hours').value.trim() !== '');
  $('p-label').textContent = `Mindestlohn ${y} im Monat (brutto)`;
  $('p-copy').hidden = !info;
  if (!info) {
    $('p-out').textContent = '–';
    $('p-detail').textContent = 'Wochenstunden eingeben';
    for (const id of ['p-rate', 'p-year', 'p-mh', 'p-net']) $(id).textContent = id === 'p-rate' ? euro(rate) : '–';
    $('p-notes').innerHTML = '';
    return;
  }
  $('p-out').textContent = euro(info.monthly);
  $('p-detail').textContent = `${euro(rate)} × ${trim(hours)} Stunden × 13 ÷ 3`;
  $('p-rate').textContent = euro(rate);
  $('p-year').textContent = euro(info.yearly);
  $('p-mh').textContent = `${dec(info.monthlyHours)} h`;
  const notes = [];
  const r = netSalary({ year: y, grossMonthly: info.monthly, taxClass: Number($('p-class').value), minijobLimit: info.minijobLimit });
  if (r.zone === 'minijob') {
    $('p-net').textContent = 'ohne Abzüge';
    notes.push({ level: 'info', text: `Minijob: ${euro(info.monthly)} liegen in der Grenze von ${euro(info.minijobLimit)}. Der Lohn wird in der Regel ohne Steuerabzug ausgezahlt; nur der Eigenanteil zur Rentenversicherung geht ab, wenn du dich nicht befreien lässt.` });
  } else {
    $('p-net').textContent = `${r.zone === 'midijob' ? 'mind. ' : 'ca. '}${formatEuro(r.net)}`;
    if (r.zone === 'midijob') notes.push({ level: 'info', text: 'Übergangsbereich (Midijob bis 2.000 € im Monat): Du zahlst geringere Sozialbeiträge. Das ist nicht eingerechnet, dein tatsächliches Netto ist etwas höher.' });
    if (r.draft) notes.push({ level: 'warn', text: `Netto ${r.year} vorläufig: gerechnet nach dem Entwurf des Bundesfinanzministeriums.` });
  }
  const prevRate = minWageAt(iso(y - 1));
  if (prevRate !== rate) {
    const prev = wageInfo({ rate: prevRate, weeklyHours: hours, iso: iso(y - 1) });
    const diff = info.monthly - prev.monthly;
    notes.unshift({ level: 'ok', text: `${diff > 0 ? '+' : '−'}${euro(Math.abs(diff))} brutto im Monat gegenüber ${y - 1} (${euro(prevRate)} pro Stunde, ${euro(prev.monthly)} im Monat).` });
  }
  $('p-notes').innerHTML = noteHtml(notes);
}

/* ---------- 2: Gehalt prüfen ---------- */
function computeCheck() {
  const amount = numFlex($('c-amount').value);
  const hours = numFlex($('c-hours').value);
  const y = year();
  const info = salaryInfo({ amount, weeklyHours: hours, iso: iso(y) });
  if (!info) {
    $('c-out').textContent = '–';
    $('c-notes').innerHTML = '';
    return;
  }
  const diff = Math.round((info.rate - info.minWage) * 100) / 100;
  $('c-out').textContent = `${euro(info.monthly)} bei ${trim(hours)} Wochenstunden = ${euro(info.rate)} pro Stunde`;
  $('c-notes').innerHTML = noteHtml([info.belowMinWage
    ? { level: 'warn', text: `Das liegt ${euro(Math.abs(diff))} pro Stunde unter dem Mindestlohn ${y} von ${euro(info.minWage)}. Bei ${trim(hours)} Wochenstunden sind mindestens ${euro(hourlyToSalary(info.minWage, hours))} im Monat nötig.` }
    : { level: 'ok', text: `Das liegt ${euro(diff)} pro Stunde über dem Mindestlohn ${y} von ${euro(info.minWage)}.` }]);
}

/* ---------- 3: Minijob ---------- */
function computeMinijob(reset = false) {
  const y = year();
  const min = minWageAt(iso(y));
  if (reset) $('j-rate').value = dec(min);
  const rate = numFlex($('j-rate').value);
  const limit = minijobAt(iso(y));
  const max = rate > 0 ? minijobMaxHours(rate, iso(y)) : null;
  mark($('j-rate'), max === null && $('j-rate').value.trim() !== '');
  if (max === null) {
    $('j-out').textContent = '–';
    $('j-notes').innerHTML = '';
    return;
  }
  const week = minijobMaxWeeklyHours(rate, iso(y));
  $('j-out').textContent = `Höchstens ${dec(max, 1)} Stunden im Monat, rund ${dec(week, 1).replace(/,0$/, '')} Stunden pro Woche`;
  $('j-notes').innerHTML = noteHtml([rate < min
    ? { level: 'warn', text: `${euro(rate)} liegen unter dem Mindestlohn ${y} von ${euro(min)}. Auch im Minijob gilt der Mindestlohn.` }
    : { level: 'info', text: `Minijob-Grenze ${y}: ${euro(limit)} im Monat. Gerechnet: ${euro(limit)} ÷ ${euro(rate)}.` }]);
}

function init() {
  $('y-year').addEventListener('change', () => { computeMonth(); computeCheck(); computeMinijob(true); });
  $('month').addEventListener('input', computeMonth);
  $('month').addEventListener('change', computeMonth);
  $('check').addEventListener('input', computeCheck);
  $('minijob').addEventListener('input', () => computeMinijob());
  $('p-copy').addEventListener('click', async () => {
    const b = $('p-copy');
    try {
      await navigator.clipboard.writeText($('p-out').textContent);
      b.textContent = 'Kopiert';
    } catch {
      b.textContent = 'Nicht möglich';
    }
    setTimeout(() => { b.textContent = 'Kopieren'; }, 1600);
  });
  computeMonth();
  computeCheck();
  computeMinijob();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}
init();
