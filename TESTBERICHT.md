# Testbericht, 24. Dezember 2026

## Womit getestet wurde

- **Chromium** (Playwright), unter einem Unterpfad wie bei GitHub Pages: 143 Prüfungen, im Schlusslauf alle bestanden.
- **WebKit 2.52** (WebKitGTK unter Linux): 21 Prüfungen, alle bestanden. Safari auf iPhone und iPad nutzt dieselbe Engine-Familie. Geprüft sind alle zehn Minispiele, «Chloé entscheidet», alle 38 Audiodateien, 59. Karte, Finale, Garantie und alle 13 QR-Ziele bei laufendem Spiel.
- Dazu 14 Prüfungen der KI-Stimme (alle Texte haben eine Aufnahme, geheime Begriffe bleiben geheim), ein Offline-Lauf mit abgeschaltetem Server und Sichtkontrollen.

## Die gewünschten Spielsituationen

| Situation | Ergebnis |
|---|---|
| Person ohne Päckli | Übergabe entfällt, Teilnahme weiter möglich, im Roulette ausschliessbar |
| Mehrere mit gleich vielen | alle werden gekennzeichnet, bei der Garantie wählt die empfangende Person |
| Eine Person hat alles (28 zu 0) | Garantie ergibt 16 und sechsmal 2 |
| Minispiel abgebrochen | Stand, Aufgabe und Person am Zug unverändert |
| Minispiel wiederholt | beliebig oft, zählt nie als Karte |
| QR-Link während des Spiels | Spielstand vorhanden, Rückkehr zum Spiel |
| App geschlossen und neu geöffnet | Neuladen in Phase 1 und im Finale, Stand bleibt |
| Internet fällt aus | Startseite, Minispiele, Geräusche und Finale laufen offline |
| 59. Spielkarte abgeschlossen | keine 60. möglich, Finale ohne Rückfrage |
| Fünf Finalkarten gespielt | danach nur noch die Päckli-Garantie |
| Päckli-Garantie | Mindestzahl 1 und 2, zu wenig Geschenke (10 und 4 für 7 Personen), Korrektur, Zurücknehmen |

## Weitere Prüfungen

| Bereich | Geprüft |
|---|---|
| Päckli-Stand | 4000 zufällige Buchungen: Summe immer gleich, nie negativ |
| Verwaltung | mehrere übertragen, ungleich tauschen, korrigieren, rückgängig, Doppeltippen |
| Minispiele | alle zehn und «Chloé entscheidet», Ergebnis, Gleichstand, einmalige Übergabe nach Bestätigung |
| Pantomime, Geräusche | Zeiten, keine Wiederholung, 38 Audiodateien abspielbar |
| Chloé entscheidet | alle Eingetragenen dabei, 70000 Ziehungen gleichmässig verteilt, Personen mit den wenigsten Päckli geschützt, Übergabe, Rückkehr ins Finale |
| Päckli-Bombe | 25 Durchgänge zwischen 8 und 25 Sekunden, Päckli wird nur einmal gezählt |
| Timer | Zurück, Browser-Zurück, App-Wechsel und Neustart hinterlassen keine laufenden Timer |
| QR-Export | alle 26 Bilddateien maschinell gelesen, Adressliste vollständig, Test- und Vorschau-Adressen abgelehnt |
| Kartenscanner | mit einem Kameravideo, fehlende Kamera ergibt einen Hinweis |
| Darstellung | 24 Ansichten in 8 Grössen, Hoch- und Querformat, nichts abgeschnitten |

## Was nicht getestet wurde

- **Kein echtes iPhone oder iPad.** Der WebKit-Test ist nahe dran, ersetzt aber kein Gerät. Ton, Vorlesestimme, Kamera, Installation, Wachhalten und Teilen von Dateien sind für iOS gebaut, aber dort nicht ausprobiert.
- **Die Geräusche hat niemand angehört.** Ausgewählt wurden sie mit einem Programm zur Geräuscherkennung. 34 sind Aufnahmen von Tieren und Alltag, 4 sind Weihnachtsklänge, eingespielt mit aufgenommenen Instrumenten.
- GitHub Pages selbst und gedruckte QR-Codes.
- Ein ganzer Spielabend mit sieben Personen. Die Dauer von 2 bis 3 Stunden ist eine Schätzung.

## Einschränkungen

- Safari und die App auf dem Home-Bildschirm haben getrennte Spielstände. Übertragen geht von Hand in den Einstellungen.
- Die App kennt die Texte der gedruckten Karten nicht. Was eine Karte am Stand ändert, tragt ihr bei Bedarf selbst ein.
- Reichen die Geschenke nicht einmal für eines pro Person, können nicht alle eines erhalten. Die App verteilt dann so viele wie möglich.
- Vor iOS 17 schaltet der seitliche Stummschalter auch den Ton der App aus. Der Bildschirm bleibt frühestens ab iOS 16.4 wach, in der installierten App zuverlässig erst ab iOS 18.4.
- Wird das Gerät gesperrt, bricht eine laufende Minispiel-Runde ab. Der Spielstand bleibt.
- Im privaten Modus oder beim Löschen der Websitedaten geht der Spielstand verloren.

## Fünf-Minuten-Test auf dem iPhone

1. App öffnen, **Einstellungen > Ton testen**, dann **Automatisch vorlesen** einschalten.
2. Geräuscheraten: ein Geräusch zweimal abspielen.
3. Päckli-Bombe bis zum Knall laufen lassen.
4. Spiel starten, zwei Würfe eintragen, App schliessen, neu öffnen.
5. **Karte scannen** mit einem Code vom Computerbildschirm, danach denselben Code mit der Kamera-App.
6. Flugmodus einschalten, App neu öffnen, Glücksrad drehen.
