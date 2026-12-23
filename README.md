# Mahjongg

Mahjongg Solitaire für eine Person, auf Deutsch und Englisch. Läuft im Browser und lässt sich als App (PWA) installieren, danach auch ohne Internet.

**Spielen:** https://krix.github.io/Mahjongg/

![Mahjongg auf dem Schildkröten-Brett](icons/screenshot-wide.png)

- Live-Prüfung, ob das Spiel noch zu gewinnen ist, mit Rücksprung zum letzten lösbaren Stand
- Jedes Brett ist beim Start lösbar
- Sechs Bretter, Tagesspiel, Tipp, Zurück, Mischen, Bestzeiten
- Vollbild ohne Systemleisten: die installierte Android-App startet direkt so, sonst per Knopf oben
- Alle Steine als Vektorgrafik, drei Tischfarben, Ton und Effekte

## Als App installieren

- **Android, Windows, Mac, Linux (Chrome oder Edge):** im Spiel oben auf „App installieren“ tippen.
- **iPhone, iPad:** im Browser auf „Teilen“ tippen, dann „Zum Home-Bildschirm“. Der Knopf „App installieren“ zeigt die Schritte.

## Aufbau

Reines HTML, CSS und JavaScript, ohne Build-Schritt.

| Datei | Inhalt |
| --- | --- |
| `index.html` | Seite und Gestaltung |
| `rules.js` | Bretter, Austeilen, Löser |
| `solver-worker.js` | Löser im Hintergrund |
| `tiles.js` | Zeichnungen der Steine |
| `text.js` | Texte, Deutsch und Englisch |
| `effects.js` | Partikel und Klänge |
| `game.js` | Spielablauf |
| `pwa.js`, `sw.js`, `manifest.webmanifest` | Installation und Offline-Betrieb |

Lokal starten: `python3 -m http.server`, dann http://localhost:8000 öffnen.

Nach jeder Änderung `VERSION` in `sw.js` erhöhen, sonst behalten installierte Apps die alte Fassung. Offene Spiele zeigen dann oben den Knopf „Aktualisieren“.

## Schriften

Alegreya und Alegreya Sans sowie die Umrisse der chinesischen Zeichen (Noto Serif CJK) stehen unter der SIL Open Font License 1.1, siehe `fonts/`.
