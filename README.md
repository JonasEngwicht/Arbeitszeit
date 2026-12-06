# derarbeitszeitrechner.de

**Live: [derarbeitszeitrechner.de](https://derarbeitszeitrechner.de/)** – kostenlose Rechner für Arbeitszeit, Lohn und Gehalt. Ohne Anmeldung, ohne Werbung, ohne Tracking.

| Rechner | Was er kann |
| --- | --- |
| [Arbeitszeitrechner](https://derarbeitszeitrechner.de/) | Arbeitsstunden mit Pausen für Tag, Woche und Monat, Überstundenkonto, Excel-Export |
| [Stundenlohnrechner](https://derarbeitszeitrechner.de/stundenlohnrechner) | Monatsgehalt ⇄ Stundenlohn, Mindestlohn-Check, Netto-Schätzung |
| [Brutto-Netto-Rechner](https://derarbeitszeitrechner.de/brutto-netto-rechner) | Nettogehalt nach dem Programmablaufplan des Bundesfinanzministeriums |
| [Mindestlohn-Rechner](https://derarbeitszeitrechner.de/mindestlohn-rechner) | Mindestlohn pro Monat brutto und netto, Gehalts-Check, Stunden im Minijob |
| [Minijob-Rechner](https://derarbeitszeitrechner.de/minijob-rechner) | Verdienst, Minijob-Grenze, maximale Stunden, Rentenbeitrag und Auszahlung |
| [Stundenzettel-Vorlage](https://derarbeitszeitrechner.de/stundenzettel-vorlage) | Leerer Stundenzettel je Monat als PDF und Excel, mit Feiertagen je Bundesland |
| [Industrieminuten-Rechner](https://derarbeitszeitrechner.de/industrieminuten-rechner) | Stunden und Minuten ⇄ Industriezeit |
| [Monatsstunden-Rechner](https://derarbeitszeitrechner.de/monatsstunden-rechner) | Wochenstunden ⇄ Monatsstunden, Soll-Stunden je Kalendermonat |

Läuft komplett im Browser (keine Server-Datenbank, kein Konto), ausgeliefert über einen Cloudflare Worker mit Static Assets.

## Aufbau

| Pfad | Inhalt |
| --- | --- |
| `src/js/core.js` | Rechenkern ohne UI-Abhängigkeit (rechnet in ganzen Minuten) |
| `src/js/config.js` | Rechtswerte mit Gültigkeitsdatum (Mindestlohn, Pausen, Ruhezeit …) |
| `src/js/app.js` | Oberfläche: Tag, Woche, Monat, Feierabend, Addieren, Dezimal, Profile |
| `src/js/store.js` | Speicher im Browser (IndexedDB, Fallback localStorage), JSON-Backup |
| `src/js/export.js` | CSV, Excel (.xlsx) und PDF – wird erst beim Export geladen |
| `src/index.html`, `src/styles.css`, `src/faq.mjs` | Seite, Design, FAQ (auch als strukturierte Daten) |
| `src/stundenlohnrechner.html`, `src/js/lohn.js`, `src/faq-stundenlohn.mjs` | Unterseite `/stundenlohnrechner`: Vorlage, Oberfläche, FAQ. Alle Euro-Beträge im Text setzt der Build aus dem Rechenkern ein |
| `src/site.json` | Betreiberdaten für Impressum/Datenschutz, „Stand“-Datum |
| `src/js/netto.js` | Netto-Rechenkern: Lohnsteuer nach dem amtlichen Programmablaufplan des BMF (2026 endgültig, 2027 Entwurf), Solidaritätszuschlag, Kirchensteuer, Sozialversicherung, Netto → Brutto |
| `src/brutto-netto-rechner.html`, `src/js/bn.js`, `src/faq-brutto-netto.mjs` | Unterseite `/brutto-netto-rechner`: Vorlage, Oberfläche, FAQ. Alle Beträge im Text setzt der Build aus dem Netto-Rechenkern ein |
| `src/industrieminuten-rechner.html`, `src/js/industrie.js`, `src/faq-industrie.mjs` | Unterseite `/industrieminuten-rechner`: Normalzeit ⇄ Industriezeit, Arbeitszeit von–bis in Dezimalstunden, Minuten ⇄ Industrieminuten, Tabellen aus dem Build |
| `src/monatsstunden-rechner.html`, `src/js/monat.js`, `src/faq-monat.mjs` | Unterseite `/monatsstunden-rechner`: Wochenstunden ⇄ Monatsstunden, Soll-Stunden je Kalendermonat. Alle Werte im Text setzt der Build aus dem Rechenkern ein |
| `src/mindestlohn-rechner.html`, `src/js/mindestlohn.js`, `src/faq-mindestlohn.mjs`, `src/mindestlohn-data.mjs` | Unterseite `/mindestlohn-rechner`: Mindestlohn pro Monat brutto und netto, Gehalts-Check, Stunden im Minijob. Der Build nimmt automatisch den nächsten bekannten Mindestlohn aus `config.js` als Schwerpunkt (ab 2027: 14,60 €) und prüft beim Bauen, dass `config.js`, die Historie und die Minijob-Formel (× 130 ÷ 3, aufgerundet) zusammenpassen |
| `src/minijob-rechner.html`, `src/js/minijob.js`, `src/faq-minijob.mjs` | Unterseite `/minijob-rechner`: Verdienst, Minijob-Grenze, maximale Stunden, Eigenanteil zur Rentenversicherung und Auszahlung. Rechnet mit `minijobInfo` aus `core.js`. Die Arbeitgeberabgaben stehen je Jahr in `config.js` (`minijobEmployer`); fehlt ein Jahr, zeigt die Seite statt der Tabelle einen allgemeinen Text und den Hinweis aus `minijobEmployerHint` |
| `src/stundenzettel-vorlage.html`, `src/js/vorlage.js`, `src/faq-vorlage.mjs` | Unterseite `/stundenzettel-vorlage`: leerer Monats-Stundenzettel als PDF und Excel (Monat, Jahr, Bundesland, optional Name und Arbeitgeber), dazu die Jahresvorlage. Die Dateien erzeugt `blankSheet` in `src/js/export.js` im Browser |
| `scripts/build.mjs` | Build ohne Abhängigkeiten → `public/` (vorgerendert, CSS inline, Assets mit Hash). Kopf, Fußzeile, Rechner-Navigation und die Karten „Weitere Rechner“ aller Seiten kommen aus der Liste `TOOLS` (Reihenfolge = Priorität: die ersten vier stehen als Schnellzugriff im Kopf, das Menü „Alle Rechner“ – `src/js/nav.js` – zeigt alle); Inhaltsverzeichnis (aus den H2 der Vorlage) und strukturierte Daten (`pageGraph`) entstehen ebenfalls im Build, der Title (≤ 60) und Description (≤ 155 Zeichen) prüft |
| `worker/index.js` | Weiterleitungen (www, derstundenrechner.de und Kurz-Adressen wie `/industrieminuten` → 301), Sicherheits- und Cache-Header |
| `worker/indexnow.js` | IndexNow (Bing u. a.): Ein täglicher Cron (02:30 UTC, `wrangler.jsonc`) meldet die Seiten, deren `<lastmod>` in der Sitemap auf den Vortag fällt – also jeden Deploy-Tag genau einmal. Der Schlüssel ist öffentlich und wird vom Worker unter `/<Schlüssel>.txt` ausgeliefert. Ergebnis steht im Worker-Log („IndexNow: …“) |
| `test/core.test.js` | Die 12 Abnahme-Testfälle plus Randfälle, dazu die Testfälle des Stundenlohnrechners |
| `test/netto.test.js` | Amtliche Prüftabellen des BMF (2026 und Entwurf 2027, je 516 Werte) und von Hand nachgerechnete Beiträge |
| `test/worker.test.js` | Worker: Weiterleitungen, Sicherheits-Header, IndexNow-Schlüsseldatei und die Cron-Meldung (mit nachgestelltem Netzwerk) |

## Entwickeln

```bash
npm test          # Rechenkern-Tests (Node ≥ 20, keine Installation nötig)
npm run build     # erzeugt public/
npx wrangler dev  # lokal ansehen
```

## Deployen

Jeder Push auf `main` wird von Cloudflare (Workers Builds) automatisch deployt.
`wrangler deploy` führt vorher `node scripts/build.mjs` aus (siehe `wrangler.jsonc`).
Manuell: `npm run deploy`.

## Funktionen über das MVP hinaus (Phase 2)

Tagesarten (Urlaub, Krank, Feiertag, Überstundenabbau), Feiertage je Bundesland, Überstundenkonto mit Startsaldo,
Zuschläge nach § 3b EStG, Gehalt ↔ Stundenlohn, Minijob-Check, Stempeluhr, Teilen-Link (Daten nur im URL-Fragment),
PWA mit Service Worker (`public/sw.js` wird vom Build erzeugt). Alles im Rechenkern getestet (`npm test`).

## Jährliche Pflege

- Neue Rechtswerte in `src/js/config.js` mit `from`-Datum anhängen (z. B. Mindestlohn).
- Netto-Rechner: Sobald das BMF den endgültigen Programmablaufplan für das neue Jahr veröffentlicht, die Werte in
  `TAX_YEARS` (`src/js/netto.js`) mit dem Abschnitt MPARA und dem Tarif (UPTAB) abgleichen, die beiden Prüftabellen
  am Ende des Dokuments in `test/netto.test.js` übernehmen und `draft` auf `false` setzen. `npm test` muss alle
  Tabellenwerte auf den Euro genau treffen. Der Rechner nimmt automatisch die Werte des laufenden Kalenderjahres.
- Stand 26.11.2026: 2027 beruht auf dem Entwurf vom 8.10.2026 und wird im Rechner als „vorläufig“ gekennzeichnet.
  Der Entwurf nennt für die Beitragsbemessungsgrenze der Rentenversicherung im Text 106.240 €, im Ablaufplan
  106.200 €; nur mit 106.200 € stimmen seine Prüftabellen. In der endgültigen Fassung prüfen.
- Minijob-Rechner: Sobald die Minijob-Zentrale die Arbeitgebersätze für das neue Jahr nennt, sie in
  `LAW.minijobEmployer` (`src/js/config.js`) eintragen und den Hinweis in `minijobEmployerHint` entfernen.
  Stand 06.12.2026: Für 2027 sind höhere Arbeitgeberabgaben angekündigt (u. a. Krankenversicherung), die Sätze
  standen noch nicht fest. Auch den Beitragssatz in `LAW.minijobRv` prüfen (2026: 18,6 %).
- Bei jedem Jahreswechsel einmal neu deployen: Viele Texte richten sich nach dem Kalenderjahr des Builds.
- `stand` in `src/site.json` aktualisieren.
- Texte zum Mindestlohn in `src/index.html` (Abschnitt „Stundenrechner mit Lohn“) prüfen.
