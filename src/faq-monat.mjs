// FAQ des Monatsstunden-Rechners: wird als HTML und als strukturierte Daten (FAQPage) ausgegeben.
// Alle Stundenwerte setzt der Build aus dem Rechenkern ein (v.m(wochenstunden) = Text „173,33 Stunden (173:20 h)“).
export const faqMonat = (v) => [
  {
    q: '30 Stunden pro Woche – wie viele Stunden sind das im Monat?',
    a: `30 Stunden pro Woche sind im Durchschnitt ${v.m(30)} im Monat. Gerechnet wird 30 × 13 ÷ 3, denn ein Monat hat im Schnitt 4,33 Wochen. Im Jahr sind das ${v.y(30)} Stunden.`,
  },
  {
    q: '35 Stunden pro Woche – wie viele Stunden sind das im Monat?',
    a: `35 Stunden pro Woche sind im Durchschnitt ${v.m(35)} im Monat. Mit dem gerundeten Faktor 4,33 kommst du auf ${v.f433(35)} Stunden, mit 4,35 auf ${v.f435(35)} Stunden.`,
  },
  {
    q: 'Wie viele Monatsstunden hat eine 40-Stunden-Woche?',
    a: `Eine 40-Stunden-Woche hat im Durchschnitt ${v.m(40)} im Monat. Viele Arbeitsverträge und Tarifverträge runden: Mit dem Faktor 4,33 sind es ${v.f433(40)} Stunden, mit 4,35 genau ${v.f435(40)} Stunden. Welcher Wert gilt, steht in deinem Vertrag oder Tarifvertrag.`,
  },
  {
    q: '20 oder 25 Stunden pro Woche – wie viele Stunden im Monat?',
    a: `20 Stunden pro Woche sind ${v.m(20)} im Monat, 25 Stunden pro Woche ${v.m(25)}. Bei 15 Stunden pro Woche sind es ${v.m(15)}.`,
  },
  {
    q: 'Wie viele Stunden im Monat sind 38, 38,5 oder 39 Wochenstunden?',
    a: `38 Stunden pro Woche sind ${v.m(38)} im Monat, 38,5 Stunden ${v.m(38.5)} und 39 Stunden ${v.m(39)}. Bei 37,5 Stunden pro Woche sind es ${v.m(37.5)}.`,
  },
  {
    q: 'Wie rechne ich Wochenstunden in Monatsstunden um?',
    a: 'Multipliziere die Wochenstunden mit 13 und teile durch 3. Das entspricht dem Faktor 4,33: Ein Jahr hat 52 Wochen und 12 Monate, also hat ein Monat im Durchschnitt 52 ÷ 12 = 4,33 Wochen. Zurück rechnest du Monatsstunden × 3 ÷ 13.',
  },
  {
    q: 'Warum rechnen manche mit 4,33 und andere mit 4,35?',
    a: `Der Faktor 4,33 folgt aus 52 Wochen ÷ 12 Monate. Der Faktor 4,35 berücksichtigt, dass ein Jahr 365 Tage und damit etwas mehr als 52 Wochen hat (365 ÷ 7 ÷ 12 = 4,35). Bei 40 Wochenstunden macht das ${v.f433(40)} gegenüber ${v.f435(40)} Stunden im Monat. Maßgeblich ist, was dein Arbeits- oder Tarifvertrag festlegt.`,
  },
  {
    q: 'Wie viele Arbeitsstunden hat ein Monat tatsächlich?',
    a: `Das hängt von den Arbeitstagen ab: Je nach Monat und Feiertagen sind es bei einer 5-Tage-Woche meist 19 bis 23 Arbeitstage. Bei 40 Wochenstunden hat zum Beispiel der ${v.exMonth} ${v.exWorkdays} Arbeitstage und damit ${v.exHours} Stunden Soll. Der Rechner oben zählt die Arbeitstage für jeden Monat und jedes Bundesland.`,
  },
  {
    q: 'Wie viele Stunden im Monat darf ich im Minijob arbeiten?',
    a: `Im Minijob ist nicht die Stundenzahl begrenzt, sondern der Verdienst: höchstens ${v.minijob} im Monat. Mit dem Mindestlohn von ${v.minWage} sind das höchstens ${v.minijobHours} Stunden im Monat, also rund ${v.minijobHoursWeek} Stunden pro Woche.`,
  },
  {
    q: 'Werden meine Daten gespeichert oder übertragen?',
    a: 'Nein. Der Monatsstunden-Rechner rechnet vollständig in deinem Browser. Deine Eingaben werden nicht an einen Server übertragen und nicht gespeichert. Es gibt kein Konto und keine Anmeldung.',
  },
];
