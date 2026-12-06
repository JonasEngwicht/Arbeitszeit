// FAQ des Mindestlohn-Rechners: wird als HTML und als strukturierte Daten (FAQPage) ausgegeben.
// Alle Beträge und Daten setzt der Build aus config.js und den Rechenkernen ein (Werte in v).
export const faqMindestlohn = (v) => [
  {
    q: `Wie hoch ist der Mindestlohn ${v.year}?`,
    a: `Der gesetzliche Mindestlohn beträgt ${v.sinceText} ${v.rate} brutto pro Stunde.${v.prevText} Er gilt bundesweit und für alle Branchen als unterste Lohngrenze.`,
  },
  {
    q: `Wie viel ist der Mindestlohn ${v.year} im Monat?`,
    a: `Bei einer 40-Stunden-Woche sind es ${v.month40} brutto im Monat (${v.rate} × 40 × 13 ÷ 3). Bei 35 Wochenstunden sind es ${v.month35}, bei 30 Wochenstunden ${v.month30} und bei 20 Wochenstunden ${v.month20}.`,
  },
  {
    q: `Wie viel bleibt vom Mindestlohn ${v.year} netto?`,
    a: `Von ${v.month40} brutto bei 40 Wochenstunden bleiben in Steuerklasse I ohne Kinder und ohne Kirchensteuer rund ${v.net40} netto im Monat, also etwa ${v.netHour40} pro Stunde.${v.draftText} Der genaue Betrag hängt von Steuerklasse, Kindern, Kirchensteuer und Krankenkasse ab.`,
  },
  {
    q: `Wie viele Stunden darf ich ${v.year} im Minijob arbeiten?`,
    a: `Die Minijob-Grenze liegt ${v.year} bei ${v.minijob} im Monat. Mit dem Mindestlohn von ${v.rate} sind das höchstens ${v.minijobHours} Stunden im Monat, also rund ${v.minijobHoursWeek} Stunden pro Woche. Verdienst du mehr pro Stunde, sinkt die mögliche Stundenzahl.`,
  },
  {
    q: 'Warum steigt die Minijob-Grenze mit dem Mindestlohn?',
    a: `Die Grenze ist an den Mindestlohn gekoppelt: Mindestlohn × 130 ÷ 3, aufgerundet auf volle Euro. So bleiben im Minijob immer rund zehn Wochenstunden zum Mindestlohn möglich. Für ${v.year} ergibt das ${v.rate} × 130 ÷ 3 = ${v.minijob}.`,
  },
  {
    q: 'Für wen gilt der Mindestlohn nicht?',
    a: 'Ausgenommen sind unter anderem Auszubildende, Jugendliche unter 18 Jahren ohne abgeschlossene Berufsausbildung, Pflichtpraktika und bestimmte freiwillige Praktika bis zu drei Monaten, Langzeitarbeitslose in den ersten sechs Monaten einer neuen Beschäftigung und ehrenamtlich Tätige. Für Auszubildende gilt stattdessen die Mindestausbildungsvergütung.',
  },
  {
    q: 'Zählt Trinkgeld zum Mindestlohn?',
    a: 'Nein. Trinkgeld kommt von den Gästen und nicht vom Arbeitgeber, deshalb darf es nicht auf den Mindestlohn angerechnet werden. Der Mindestlohn muss für jede tatsächlich geleistete Arbeitsstunde als Lohn gezahlt werden.',
  },
  {
    q: 'Was kann ich tun, wenn mein Lohn unter dem Mindestlohn liegt?',
    a: 'Rechne zuerst mit deinen tatsächlich geleisteten Stunden nach und sprich deinen Arbeitgeber an. Auskunft gibt das Bürgertelefon des Bundesarbeitsministeriums zum Mindestlohn; für die Kontrolle ist der Zoll zuständig. Den Anspruch auf Mindestlohn kannst du nicht durch eine Vereinbarung im Arbeitsvertrag verlieren.',
  },
  {
    q: 'Werden meine Daten gespeichert oder übertragen?',
    a: 'Nein. Der Mindestlohn-Rechner rechnet vollständig in deinem Browser. Deine Eingaben werden nicht an einen Server übertragen und nicht gespeichert. Es gibt kein Konto und keine Anmeldung.',
  },
];
