# Kei Hämmige am Päcklitisch

Was dis isch, isch Glii Mis ;)

Web-App zum Weihnachts-Geschenkespiel: läuft auf iPhone, iPad und Computer, ohne Anmeldung, ohne Kosten und nach dem ersten Laden offline.

## Der Ablauf in Kürze

65 Karten: Karte 1 ist die Startkarte, 2 bis 60 sind die 59 normalen Spielkarten (gemischt), 61 bis 65 das Finale (feste Reihenfolge).

Päcklijagd mit echtem Würfel, dann die Spielkarten, dann die fünf Finalkarten, dann die Päckli-Garantie, dann auspacken. Die vollständigen Regeln stehen in der App unter **Spielregeln**.

## 1. Auf GitHub Pages veröffentlichen

Am einfachsten geht es am Computer.

1. ZIP entpacken. Du erhältst den Ordner `kei-haemmige`.
2. Auf [github.com](https://github.com) anmelden oder ein kostenloses Konto erstellen.
3. Oben rechts **+** und **New repository** wählen. Name: `kei-haemmige`. **Public** wählen (mit dem Gratiskonto braucht Pages ein öffentliches Repository). **Create repository**.
4. Auf der neuen Seite **uploading an existing file** anklicken.
5. Den Ordner `kei-haemmige` öffnen, **den ganzen Inhalt** markieren und ins Browserfenster ziehen. `index.html` muss auf der obersten Ebene liegen, nicht in einem Unterordner.
6. Warten, bis alle Dateien hochgeladen sind, dann **Commit changes**.
7. **Settings**, links **Pages**. Bei **Branch** `main` und `/ (root)` wählen, dann **Save**.
8. Nach ein bis drei Minuten die Seite neu laden. Oben steht die Adresse, zum Beispiel `https://deinname.github.io/kei-haemmige/`.

**Aktualisieren:** Den ganzen Inhalt des neuen Ordners ins gleiche Repository hochladen, gleichnamige Dateien werden ersetzt. Danach die App zweimal öffnen. Nicht während eines laufenden Spiels aktualisieren.

Die Adresse ist öffentlich. Namen und Spielstand bleiben aber auf dem jeweiligen Gerät und werden nirgends hochgeladen.

## 2. Auf dem iPhone installieren

1. Adresse in **Safari** öffnen.
2. **Teilen** antippen (Quadrat mit Pfeil, bei neueren iOS-Versionen allenfalls zuerst **…**).
3. **Zum Home-Bildschirm** wählen und bestätigen.
4. Die App einmal mit Internet öffnen und unter **Einstellungen > Offline** prüfen, ob «Alles gespeichert» steht.

### Wichtig: QR-Codes und Home-Bildschirm

Die iPhone-Kamera öffnet gescannte Links in **Safari**, nicht in der App auf dem Home-Bildschirm. iOS trennt den Speicher der beiden. Entscheidet euch darum vor dem Spiel für einen Weg:

- **App vom Home-Bildschirm:** Karten mit dem Knopf **Karte scannen** in der App lesen.
- **Alles in Safari:** Spiel in Safari starten und Karten mit der normalen Kamera scannen. Alle Safari-Tabs teilen denselben Spielstand, solange ihr nicht im privaten Modus seid.

Schon am falschen Ort begonnen? **Einstellungen > Spielstand übertragen**: dort kopieren, am anderen Ort einfügen. Klappt die Kamera nicht, öffnet ihr das Minispiel von Hand.

## 3. QR-Codes für die Karten

1. Die veröffentlichte App öffnen, dann **Einstellungen > QR-Codes erstellen**.
2. Die Adresse prüfen. Vorschau- und Testadressen lehnt die App ab.
3. **Alle als ZIP herunterladen**. Darin sind alle Codes als PNG und SVG sowie `adressen.csv` und `adressen.txt` für die Druck-PDF.
4. Einen Code testen, erst dann drucken. Danach Konto- und Repository-Namen nicht mehr ändern.

| Kennung | Spiel | Adresse hinter deiner App-Adresse |
|---|---|---|
| KH-00-START | Startkarte | `?spiel=start` |
| KH-01-RAD | Glücksrad | `?spiel=rad` |
| KH-02-MYSTERY | Mystery-Türen | `?spiel=mystery` |
| KH-03-PANTOMIME | Pantomime (Karten 42 bis 46, alle derselbe Code) | `?spiel=pantomime` |
| KH-04-GERAEUSCH | Geräuscheraten (Karten 47 bis 51, alle derselbe Code) | `?spiel=geraeusch` |
| KH-05-REAKTION | Reaktionsduell | `?spiel=reaktion` |
| KH-06-BOMBE | Päckli-Bombe (Karten 36 und 57 bis 60, alle derselbe Code) | `?spiel=bombe` |
| KH-07-ROULETTE | Spieler-Roulette | `?spiel=roulette` |
| KH-08-ZAHL | Zahlen-Duell | `?spiel=zahl` |
| KH-09-SCHERE | Schere, Stein, Papier | `?spiel=schere` |
| KH-10-WUERFEL | Würfelduell | `?spiel=wuerfel` |
| KH-11-FINALE | Finale | `?spiel=finale` |
| KH-12-CHLOE | Chloé entscheidet (Finalkarte 62) | `?spiel=chloe` |

## 4. Logo

Das Spiellogo mit Chloé ist als Startbild und App-Symbol eingebaut. Das Motiv ist unverändert. Nur die weissen Ecken ausserhalb des grünen Rahmens sind auf der Startseite durchsichtig und beim App-Symbol grün gefüllt. Alle Bilder liegen im Ordner `bilder/`.

Ein bereits installiertes App-Symbol aktualisiert iOS nicht: App vom Home-Bildschirm entfernen und neu hinzufügen.

## Vorlesen

Bei jeder Aufgabe gibt es den Knopf **Vorlesen**, in den Einstellungen auch **Automatisch vorlesen**. Es liest eine KI-Stimme. Alle Sätze, über 700 Namen und die Zahlen sind als fertige Aufnahmen in `stimme/` enthalten, darum kostet das nichts und läuft offline. Die sieben Namen der Runde sind voreingestellt (Liste `RUNDE` in `js/speicher.js`). Kennt die Stimme einen Namen nicht oder wurde ein Text geändert, liest die Gerätestimme diesen Satz. Welche Namen fehlen, steht in den Einstellungen.

## 5. Inhalte anpassen

Begriffe und Türaufgaben stehen in `js/inhalte.js`. Nach Änderungen an HTML, CSS, JavaScript oder Ton in `sw.js` die `VERSION` erhöhen (zum Beispiel `v8` zu `v9`), sonst zeigen Geräte weiter die gespeicherte Fassung.

## Wenn etwas nicht klappt

- **Kein Ton:** Unter **Einstellungen > Ton testen** auf **Nein** tippen, dann wechselt die App den Tonweg. Lautstärke am Gerät und in der App prüfen. Auf älteren iPhones (vor iOS 17) zusätzlich den Stummschalter lösen.
- **Seite zeigt 404:** Zwei bis drei Minuten warten. Liegt `index.html` auf der obersten Ebene?
- **Kamera bleibt schwarz:** In den iPhone-Einstellungen der App oder Safari die Kamera erlauben.

## Aufbau

```
index.html              Startdatei
manifest.webmanifest    App-Name, Symbole
sw.js                   Offline-Speicher
css/stil.css            Gestaltung
js/app.js               Navigation und Direktlinks
js/seiten.js            Startseite, Namen, Regeln, Einstellungen
js/spielbrett.js        Phasen, Finale, Päckli-Garantie, Abschluss
js/paeckli.js           Logik des Päckli-Stands
js/tafel.js             Päckli-Verwaltung und Übergaben
js/spiele.js            die zehn Minispiele und «Chloé entscheidet»
js/inhalte.js           Texte, Begriffe, Aufgaben
js/vorlesen.js          Vorlesefunktion
js/audio.js  js/qr.js  js/kern.js  js/speicher.js  js/bilder.js
stimme/                 KI-Stimme fürs Vorlesen
audio/                  38 Geräusche und Quellenangaben
bilder/ fonts/ lib/     Bilder, Schriften, QR-Bibliotheken
```

## Lizenzen

Vorlesestimme: künstlich erzeugt mit Supertonic 3 von Supertone (OpenRAIL-M), keine echte Person. 
Geräusche: siehe `audio/QUELLEN.md`, nur für privaten, nicht kommerziellen Gebrauch. Schriften Grandstander und Nunito: SIL Open Font License. `qrcode.js` von Kazuhiko Arase: MIT. `jsQR`: Apache 2.0.
