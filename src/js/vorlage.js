// Oberfläche der Stundenzettel-Vorlage (/stundenzettel-vorlage). Die Dateien erzeugt export.js im Browser.
import { MONTHS, WEEKDAYS_SHORT, daysInMonth, holidays, monthTarget } from './core.js';
import { STATES } from './config.js';

const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const opts = () => {
  const state = $('v-state').value;
  return { year: Number($('v-year').value), month: Number($('v-month').value), state, stateName: STATES[state] || '', name: $('v-name').value.trim(), employer: $('v-employer').value.trim() };
};

function infoLine({ year, month, state, stateName }) {
  const t = monthTarget({ year, month, state });
  const free = t.holidays.length;
  return `${MONTHS[month - 1]} ${year}${stateName ? ` in ${stateName}` : ''}: ${t.workdays} Arbeitstage (Mo–Fr)${free ? `, ${free} ${free === 1 ? 'Feiertag' : 'Feiertage'} an einem Werktag` : ''}.`;
}

function render() {
  const o = opts();
  const hol = holidays(o.year, o.state);
  let rows = '';
  for (let d = 1; d <= daysInMonth(o.year, o.month); d++) {
    const iso = `${o.year}-${String(o.month).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const wd = new Date(o.year, o.month - 1, d).getDay();
    const off = wd === 0 || wd === 6 || hol[iso];
    rows += `<tr${off ? ' class="off"' : ''}><td>${String(d).padStart(2, '0')}.${String(o.month).padStart(2, '0')}.</td><td>${WEEKDAYS_SHORT[wd]}</td><td></td><td></td><td></td><td></td><td>${esc(hol[iso] || '')}</td></tr>`;
  }
  $('v-body').innerHTML = rows;
  $('v-caption').textContent = `Vorschau: Stundenzettel ${MONTHS[o.month - 1]} ${o.year}`;
  $('v-status').textContent = infoLine(o);
}

function download(name, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

async function make(button, build) {
  const label = button.textContent;
  button.disabled = true;
  try {
    const ex = await import('./export.js');
    const { name, blob } = build(ex);
    download(name, blob);
    $('v-status').textContent = `${name} wurde erstellt.`;
  } catch {
    $('v-status').textContent = 'Die Datei konnte nicht erstellt werden. Bitte lade die Seite neu und versuche es noch einmal.';
  }
  button.disabled = false;
  button.textContent = label;
}

function init() {
  // Vorbelegung: aktueller Monat des Geräts (der Build kennt nur seinen eigenen Tag)
  const now = new Date();
  if ([...$('v-year').options].some((o) => Number(o.value) === now.getFullYear())) {
    $('v-year').value = String(now.getFullYear());
    $('v-month').value = String(now.getMonth() + 1);
  }
  for (const id of ['v-month', 'v-year', 'v-state']) $(id).addEventListener('change', render);
  $('v-pdf').addEventListener('click', (e) => make(e.currentTarget, (ex) => ex.blankSheet('pdf', opts())));
  $('v-xlsx').addEventListener('click', (e) => make(e.currentTarget, (ex) => ex.blankSheet('xlsx', opts())));
  $('v-year-xlsx').addEventListener('click', (e) => make(e.currentTarget, (ex) => ex.excelTemplate(opts().year)));
  render();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}
init();
