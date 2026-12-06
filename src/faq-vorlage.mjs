// FAQ der Stundenzettel-Vorlage: wird als HTML und als strukturierte Daten (FAQPage) ausgegeben.
// Pausenwerte setzt der Build aus config.js ein (Werte in v).
export const faqVorlage = (v) => [
  {
    q: 'Ist die Stundenzettel-Vorlage wirklich kostenlos?',
    a: 'Ja. Die Vorlage als PDF und als Excel-Datei ist kostenlos, ohne Anmeldung und ohne Wasserzeichen. Die Dateien entstehen direkt in deinem Browser; es werden keine Daten hochgeladen. Du darfst die Vorlage privat und im Betrieb nutzen und weitergeben.',
  },
  {
    q: 'Was muss auf einem Stundenzettel stehen?',
    a: 'Mindestens das Datum sowie Beginn, Ende und Dauer der täglichen Arbeitszeit. Sinnvoll sind außerdem Name, Arbeitgeber, Pausen, Bemerkungen zu Urlaub, Krankheit und Feiertagen sowie die Monatssumme. Die Vorlage enthält für alles eine eigene Spalte.',
  },
  {
    q: 'Muss ein Stundenzettel unterschrieben werden?',
    a: 'Nein, eine Unterschrift ist gesetzlich nicht vorgeschrieben. Sie ist aber empfehlenswert: Unterschreiben Arbeitnehmer und Arbeitgeber, sind die Stunden von beiden Seiten bestätigt. Das hilft, wenn es später um Überstunden oder die Lohnabrechnung geht.',
  },
  {
    q: 'Wer muss einen Stundenzettel führen?',
    a: 'Ausdrücklich vorgeschrieben ist die Aufzeichnung für Minijobber (außer in Privathaushalten) und in bestimmten Branchen wie Bau, Gastronomie, Gebäudereinigung und Speditionen. Verantwortlich ist der Arbeitgeber; er kann das Ausfüllen den Beschäftigten übertragen. Nach der Rechtsprechung des Bundesarbeitsgerichts müssen Arbeitgeber darüber hinaus die Arbeitszeit aller Beschäftigten erfassen.',
  },
  {
    q: 'Bis wann muss der Stundenzettel ausgefüllt sein?',
    a: 'Wo das Mindestlohngesetz die Aufzeichnung verlangt, muss sie spätestens sieben Tage nach dem Arbeitstag vorliegen. Am sichersten trägst du die Zeiten noch am selben Tag ein.',
  },
  {
    q: 'Wie lange muss man Stundenzettel aufbewahren?',
    a: 'Arbeitgeber müssen die Aufzeichnungen nach dem Mindestlohngesetz und dem Arbeitszeitgesetz mindestens zwei Jahre aufbewahren. Als Arbeitnehmer hebst du deine Kopien am besten so lange auf, wie du noch Lohn oder Überstunden nachfordern könntest – drei Jahre sind ein guter Richtwert.',
  },
  {
    q: 'Zählt die Pause zur Arbeitszeit?',
    a: `Nein. Pausen werden von der Zeit zwischen Beginn und Ende abgezogen. Vorgeschrieben sind mindestens ${v.break1Min} Minuten Pause bei mehr als ${v.break1H} Stunden Arbeit und ${v.break2Min} Minuten bei mehr als ${v.break2H} Stunden. Trage die Pause in Minuten ein und die Stunden ohne Pause.`,
  },
  {
    q: 'Darf ich den Stundenzettel handschriftlich führen?',
    a: 'Ja. Eine bestimmte Form ist bisher nicht vorgeschrieben, ein handschriftlich ausgefüllter Stundenzettel ist genauso gültig wie eine Excel-Tabelle oder eine App. Wichtig ist, dass die Angaben vollständig, lesbar und zeitnah eingetragen sind.',
  },
];
