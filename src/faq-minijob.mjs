// FAQ des Minijob-Rechners: wird als HTML und als strukturierte Daten (FAQPage) ausgegeben.
// Alle Beträge und Daten setzt der Build aus config.js und dem Rechenkern ein (Werte in v).
export const faqMinijob = (v) => [
  {
    q: `Wie viele Stunden darf ich ${v.year} im Minijob arbeiten?`,
    a: `Zum Mindestlohn von ${v.rate} sind es höchstens ${v.maxHours} Stunden im Monat, das sind rund ${v.maxWeek} Stunden pro Woche. Eine feste Stundengrenze gibt es nicht: Entscheidend ist, dass dein Verdienst regelmäßig nicht über ${v.limit} im Monat liegt. Mit höherem Stundenlohn sinkt die mögliche Stundenzahl, bei ${v.exRate2} pro Stunde sind es ${v.exHours2} Stunden im Monat.`,
  },
  {
    q: `Wie hoch ist die Minijob-Grenze ${v.year}?`,
    a: `Die Minijob-Grenze liegt ${v.sinceText} bei ${v.limit} im Monat und ${v.yearLimit} im Jahr.${v.prevText} Sie ist an den Mindestlohn gekoppelt (Mindestlohn × 130 ÷ 3, aufgerundet auf volle Euro) und steigt mit jeder Mindestlohnerhöhung automatisch.`,
  },
  {
    q: 'Darf ich im Minijob auch mal mehr verdienen?',
    a: `Ja, in zwei Fällen. Erstens zählt der Jahresdurchschnitt: Schwankt dein Verdienst, bleibt es ein Minijob, solange du bei zwölf Monaten Beschäftigung insgesamt nicht mehr als ${v.yearLimit} im Jahr verdienst. Zweitens darfst du die Grenze in bis zu zwei Monaten innerhalb eines Jahres überschreiten, wenn das unvorhersehbar war, zum Beispiel als Krankheitsvertretung. In diesen Monaten sind höchstens ${v.doubleLimit} erlaubt.`,
  },
  {
    q: 'Ist im Minijob brutto gleich netto?',
    a: `Fast. Du zahlst keine Beiträge zur Kranken-, Pflege- und Arbeitslosenversicherung, und die Steuer führt in der Regel der Arbeitgeber pauschal ab. Abgezogen wird nur der Eigenanteil zur Rentenversicherung von ${v.rvOwnPct}. Bei ${v.limit} Verdienst sind das ${v.rvAtLimit}, ausgezahlt werden ${v.payoutAtLimit}. Lässt du dich von der Rentenversicherungspflicht befreien, bekommst du den vollen Betrag.`,
  },
  {
    q: 'Muss ich im Minijob in die Rentenversicherung einzahlen?',
    a: `Grundsätzlich ja: Minijobs sind rentenversicherungspflichtig, dein Eigenanteil beträgt ${v.rvOwnPct} des Verdienstes. Du kannst dich aber jederzeit auf Antrag bei deinem Arbeitgeber befreien lassen. Mit eigenen Beiträgen erwirbst du volle Ansprüche, etwa auf Reha-Leistungen und Erwerbsminderungsrente. Seit dem 1. Juli 2026 kann eine Befreiung einmalig rückgängig gemacht werden.`,
  },
  {
    q: 'Kann ich zwei Minijobs gleichzeitig haben?',
    a: `Ja. Die Verdienste aus allen Minijobs werden aber zusammengerechnet. Liegt die Summe regelmäßig über ${v.limit} im Monat, ist keiner der Jobs mehr ein Minijob, und alle werden sozialversicherungspflichtig. Neben einem sozialversicherungspflichtigen Hauptjob bleibt nur ein Minijob für dich abgabenfrei.`,
  },
  {
    q: 'Habe ich im Minijob Anspruch auf Urlaub?',
    a: 'Ja. Minijobber haben wie alle Arbeitnehmer Anspruch auf mindestens vier Wochen bezahlten Urlaub im Jahr. Die Zahl der Urlaubstage richtet sich nach deinen Arbeitstagen pro Woche: Arbeitstage pro Woche × 4. Bei zwei Arbeitstagen pro Woche sind das mindestens acht Urlaubstage. Auch Lohnfortzahlung bei Krankheit und an Feiertagen steht dir zu.',
  },
  {
    q: 'Zählt Weihnachtsgeld zur Minijob-Grenze?',
    a: `Ja. Einmalzahlungen wie Weihnachts- oder Urlaubsgeld zählen zum regelmäßigen Verdienst, wenn sie zugesagt oder zu erwarten sind. Sie werden auf das Jahr verteilt: Verdienst und Sonderzahlungen zusammen dürfen ${v.yearLimit} im Jahr nicht übersteigen. Steuerfreie Zuschläge für Sonntags-, Feiertags- und Nachtarbeit zählen dagegen in der Regel nicht mit.`,
  },
  {
    q: `Was ändert sich im Minijob ${v.year}?`,
    a: v.changeText,
  },
];
