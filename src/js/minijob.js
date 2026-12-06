// Oberfläche des Minijob-Rechners (/minijob-rechner). Rechnet mit core.js.
import { minijobInfo, minijobMaxHours, minijobMaxWeeklyHours, minWageAt, minijobAt, formatEuro } from './core.js';
import { LAW } from './config.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const euro = (v) => formatEuro(Math.round(v * 100));
const dec = (v, digits = 2) => v.toFixed(digits).replace('.', ',');
const trim = (v) => dec(v).replace(/,?0+$/, '');
const noteHtml = (list) => list.map((w) => `<li class="note ${w.level}">${esc(w.text)}</li>`).join('');
const mark = (el, bad) => { if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); };
// "1.000" oder "1.000,50" = Tausenderpunkt; "14.6" = Dezimalpunkt
function numFlex(v) {
  const t = String(v).trim().replace(/\s|€/g, '');
  if (!t) return null;
  const n = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? parseFloat(t.replace(/\./g, '').replace(',', '.')) : parseFloat(t.replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}
const year = () => Number($('y-year').value);
// Stichtag in der Jahresmitte: dann gilt sicher der Wert des gewählten Jahres
const iso = (y = year()) => `${y}-07-01`;

/* ---------- 1: Verdienst und Auszahlung ---------- */
function computePay() {
  const rate = numFlex($('m-rate').value);
  const hours = numFlex($('m-hours').value);
  const per = $('m-per').value;
  const y = year();
  const exempt = $('m-exempt').checked;
  const info = minijobInfo({ rate, hours, per, iso: iso(y), rvExempt: exempt });
  mark($('m-rate'), !(rate > 0) && $('m-rate').value.trim() !== '');
  mark($('m-hours'), !(hours > 0) && $('m-hours').value.trim() !== '');
  $('m-copy').hidden = !info;
  if (!info) {
    $('m-label').textContent = 'Verdienst im Monat';
    $('m-out').textContent = '–';
    $('m-detail').textContent = 'Stundenlohn und Stunden eingeben';
    for (const id of ['m-payout', 'm-rv', 'm-year', 'm-mh']) $(id).textContent = '–';
    $('m-notes').innerHTML = '';
    return;
  }
  $('m-label').textContent = info.over ? 'Verdienst im Monat – kein Minijob mehr' : 'Verdienst im Monat';
  $('m-out').textContent = euro(info.monthly);
  $('m-detail').textContent = per === 'month' ? `${euro(rate)} × ${trim(hours)} Stunden` : `${euro(rate)} × ${trim(hours)} Stunden × 13 ÷ 3`;
  $('m-year').textContent = euro(info.yearly);
  $('m-mh').textContent = `${dec(info.monthlyHours)} h`;
  const notes = [];
  if (info.over) {
    $('m-payout').textContent = '–';
    $('m-rv').textContent = '–';
    notes.push({ level: 'warn', text: `${euro(-info.room)} über der Minijob-Grenze ${y} von ${euro(info.limit)}. Als regelmäßiger Verdienst ist das kein Minijob mehr, sondern eine sozialversicherungspflichtige Beschäftigung.` });
    notes.push({ level: 'info', text: `Mit ${euro(rate)} pro Stunde bleibst du bis ${dec(info.maxHours, 1)} Stunden im Monat (rund ${dec(info.maxHoursWeek, 1).replace(/,0$/, '')} pro Woche) in der Grenze.` });
  } else {
    $('m-payout').textContent = euro(info.payout);
    $('m-rv').textContent = exempt ? 'befreit' : euro(info.rvShare);
    const roomHours = Math.floor((info.room / rate) * 10 + 1e-9) / 10;
    notes.push({ level: 'ok', text: info.room < 0.005
      ? `Genau an der Minijob-Grenze ${y} von ${euro(info.limit)}.`
      : `In der Minijob-Grenze ${y} von ${euro(info.limit)}: noch ${euro(info.room)} Luft${roomHours >= 0.1 ? `, das sind ${dec(roomHours, 1)} Stunden im Monat` : ''}.` });
    if (info.rvMinBase) notes.push({ level: 'info', text: `Unter ${euro(LAW.minijobRv.minBase)} Verdienst gilt der Mindestbeitrag zur Rentenversicherung, dein Eigenanteil ist deshalb höher als ${trim(LAW.minijobRv.total - LAW.minijobRv.employer)} %. Er entfällt, wenn du schon über einen Hauptjob rentenversichert bist.` });
  }
  if (info.belowMinWage) notes.unshift({ level: 'warn', text: `${euro(rate)} liegen unter dem Mindestlohn ${y} von ${euro(info.minWage)}. Auch im Minijob gilt der Mindestlohn.` });
  $('m-notes').innerHTML = noteHtml(notes);
}

/* ---------- 2: Maximale Stunden ---------- */
function computeMax() {
  const y = year();
  const min = minWageAt(iso(y));
  const rate = numFlex($('x-rate').value);
  const limit = minijobAt(iso(y));
  const max = rate > 0 ? minijobMaxHours(rate, iso(y)) : null;
  mark($('x-rate'), max === null && $('x-rate').value.trim() !== '');
  if (max === null) {
    $('x-out').textContent = '–';
    $('x-notes').innerHTML = '';
    return;
  }
  const week = minijobMaxWeeklyHours(rate, iso(y));
  $('x-out').textContent = `Höchstens ${dec(max, 1)} Stunden im Monat, rund ${dec(week, 1).replace(/,0$/, '')} Stunden pro Woche`;
  $('x-notes').innerHTML = noteHtml([rate < min
    ? { level: 'warn', text: `${euro(rate)} liegen unter dem Mindestlohn ${y} von ${euro(min)}. Auch im Minijob gilt der Mindestlohn.` }
    : { level: 'info', text: `Minijob-Grenze ${y}: ${euro(limit)} im Monat. Gerechnet: ${euro(limit)} ÷ ${euro(rate)}.` }]);
}

// Beim Jahreswechsel den Mindestlohn des neuen Jahres einsetzen, wenn noch der des alten Jahres im Feld steht
let lastYear = year();
function onYear() {
  const y = year();
  const oldMin = dec(minWageAt(iso(lastYear)));
  for (const id of ['m-rate', 'x-rate']) if ($(id).value.trim() === oldMin) $(id).value = dec(minWageAt(iso(y)));
  lastYear = y;
  computePay();
  computeMax();
}

function init() {
  $('y-year').addEventListener('change', onYear);
  $('pay').addEventListener('input', (e) => { if (e.target.id !== 'y-year') computePay(); });
  $('pay').addEventListener('change', (e) => { if (e.target.id !== 'y-year') computePay(); });
  $('max').addEventListener('input', computeMax);
  $('m-copy').addEventListener('click', async () => {
    const b = $('m-copy');
    try {
      await navigator.clipboard.writeText($('m-out').textContent);
      b.textContent = 'Kopiert';
    } catch {
      b.textContent = 'Nicht möglich';
    }
    setTimeout(() => { b.textContent = 'Kopieren'; }, 1600);
  });
  computePay();
  computeMax();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}
init();
