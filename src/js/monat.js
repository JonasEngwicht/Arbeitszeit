// Oberfläche des Monatsstunden-Rechners (/monatsstunden-rechner). Rechnet mit dem Rechenkern aus core.js.
import { monthHoursInfo, monthlyToWeeklyHours, monthTarget, formatHM, parseIso, toIso, MONTHS } from './core.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dec = (v) => v.toFixed(2).replace('.', ',');
const trim = (v) => dec(v).replace(/,?0+$/, '');
const mark = (el, bad) => { if (bad) el.setAttribute('aria-invalid', 'true'); else el.removeAttribute('aria-invalid'); };
// Stunden als Zahl: "38,5" oder "38.5"; auch "38:30"
function hours(v) {
  const t = String(v).trim().replace(/\s|h$/gi, '');
  if (!t) return null;
  const hm = /^(\d{1,3}):([0-5]\d)$/.exec(t);
  if (hm) return +hm[1] + +hm[2] / 60;
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(t)) return null;
  return parseFloat(t.replace(',', '.'));
}
const days = () => Number($('w-days').value);

/* ---------- 1: Wochenstunden → Monatsstunden ---------- */
function computeWeek() {
  const w = hours($('w-hours').value);
  const info = w === null ? null : monthHoursInfo(w, days());
  mark($('w-hours'), !info && $('w-hours').value.trim() !== '');
  $('w-copy').hidden = !info;
  if (!info) {
    $('w-out').textContent = '–';
    $('w-detail').textContent = 'Wochenstunden eingeben, zum Beispiel 38,5';
    for (const id of ['w-year', 'w-day', 'w-433', 'w-435']) $(id).textContent = '–';
    return;
  }
  $('w-out').textContent = `${dec(info.monthly)} h`;
  $('w-detail').textContent = `${trim(w)} Stunden pro Woche = ${formatHM(info.monthlyMinutes)} Stunden im Monat`;
  $('w-year').textContent = `${trim(info.yearly).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} h`;
  $('w-day').textContent = `${trim(info.daily)} h`;
  $('w-433').textContent = `${dec(info.factor433)} h`;
  $('w-435').textContent = `${dec(info.factor435)} h`;
}

/* ---------- 2: Monatsstunden → Wochenstunden ---------- */
function computeMonth() {
  const m = hours($('m-hours').value);
  const w = m === null ? null : monthlyToWeeklyHours(m);
  mark($('m-hours'), w === null && $('m-hours').value.trim() !== '');
  $('m-out').textContent = w === null ? '–' : `${trim(m)} Stunden im Monat = ${dec(w)} Stunden pro Woche (${trim(Math.round((w / days()) * 100) / 100)} h pro Tag bei ${days()} Arbeitstagen)`;
}

/* ---------- 3: Soll-Stunden im Kalendermonat ---------- */
function computeCalendar() {
  const w = hours($('k-hours').value);
  const year = Number($('k-year').value);
  const month = Number($('k-month').value);
  const d = Number($('k-days').value);
  const t = monthTarget({ year, month, state: $('k-state').value, weeklyHours: w ?? 0, daysPerWeek: d });
  mark($('k-hours'), w === null && $('k-hours').value.trim() !== '');
  if (!t || t.hours === null) {
    $('k-out').textContent = '–';
    $('k-detail').textContent = 'Wochenstunden eingeben';
    $('k-workdays').textContent = t ? String(t.workdays) : '–';
    $('k-holidays').textContent = t ? String(t.holidays.length) : '–';
    $('k-list').innerHTML = '';
    return;
  }
  $('k-out').textContent = `${dec(t.hours)} h`;
  $('k-detail').textContent = `Soll im ${MONTHS[month - 1]} ${year}: ${t.workdays} Arbeitstage × ${trim(Math.round((w / d) * 100) / 100)} h = ${formatHM(t.minutes)} Stunden`;
  $('k-workdays').textContent = String(t.workdays);
  $('k-holidays').textContent = String(t.holidays.length);
  $('k-list').innerHTML = t.holidays.map((h) => {
    const date = parseIso(h.iso);
    return `<li class="note info">${esc(h.name)} am ${date.getDate()}. ${MONTHS[date.getMonth()]} fällt auf einen Arbeitstag und ist abgezogen.</li>`;
  }).join('');
}

function init() {
  $('week').addEventListener('input', () => { computeWeek(); computeMonth(); });
  $('week').addEventListener('change', () => { computeWeek(); computeMonth(); });
  $('back').addEventListener('input', computeMonth);
  $('cal').addEventListener('input', computeCalendar);
  $('cal').addEventListener('change', computeCalendar);
  $('w-copy').addEventListener('click', async () => {
    const b = $('w-copy');
    try {
      await navigator.clipboard.writeText($('w-out').textContent.replace(/\s*h$/, ''));
      b.textContent = 'Kopiert';
    } catch {
      b.textContent = 'Nicht möglich';
    }
    setTimeout(() => { b.textContent = 'Kopieren'; }, 1600);
  });
  // Kalender startet im laufenden Monat
  const now = toIso(new Date());
  const y = now.slice(0, 4);
  if ([...$('k-year').options].some((o) => o.value === y)) $('k-year').value = y;
  $('k-month').value = String(Number(now.slice(5, 7)));
  computeWeek();
  computeMonth();
  computeCalendar();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}
init();
