// Entwicklung des gesetzlichen Mindestlohns seit der Einführung (Euro brutto pro Stunde).
// Quellen: Mindestlohnkommission und Mindestlohnanpassungsverordnungen; Übersichten u. a. bei der
// Bundesregierung (mindestlohn-faq) und der Hans-Böckler-Stiftung. Abgeglichen am 06.12.2026.
// Die Werte ab 2026 stehen zusätzlich mit Gültigkeitsdatum in src/js/config.js (LAW.minWage);
// der Build prüft, dass beide Stellen übereinstimmen.
export const MINDESTLOHN_HISTORY = [
  { from: '2015-01-01', value: 8.5 },
  { from: '2017-01-01', value: 8.84 },
  { from: '2019-01-01', value: 9.19 },
  { from: '2020-01-01', value: 9.35 },
  { from: '2021-01-01', value: 9.5 },
  { from: '2021-07-01', value: 9.6 },
  { from: '2022-01-01', value: 9.82 },
  { from: '2022-07-01', value: 10.45 },
  { from: '2022-10-01', value: 12 },
  { from: '2024-01-01', value: 12.41 },
  { from: '2025-01-01', value: 12.82 },
  { from: '2026-01-01', value: 13.9 },
  { from: '2027-01-01', value: 14.6 },
];
