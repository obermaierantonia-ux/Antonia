# Kundengalerie auf GitHub Pages

Du lädst Bilder in Ordner auf GitHub hoch. GitHub baut daraus automatisch eine Webseite. Kunden öffnen den Link, geben ihren Code ein und sehen ihre Bilder als Galerie. Sie können einzelne Bilder, einen Ordner oder alles als ZIP herunterladen.

## Aufbau

```
kunden/
  Familie-Mueller/          ← ein Ordner pro Kunde
    code.txt                ← Zugangscode, z. B. MUELLER-2026-XK7
    Trauung/                ← Unterordner = Kategorien für den Kunden
      IMG_0001.jpg
    Partnershooting/
      IMG_0042.jpg
    Bild_ohne_Ordner.jpg    ← landet automatisch in "Allgemein"
site/
  index.html                ← allgemeine Startseite (Über mich, Leistungen, Kontakt)
  style.css                 ← gemeinsames Design
  galerie/                  ← Kundengalerie (Seite unter /galerie/)
scripts/build.py            ← baut die Seite aus dem Ordner kunden/
.github/workflows/          ← sorgt dafür, dass GitHub die Seite automatisch baut
```

## Einmalige Einrichtung

1. Auf github.com ein Konto anlegen und ein neues Repository erstellen, z. B. `galerie`.
2. Alle Dateien dieses Ordners ins Repository hochladen (per Drag & Drop auf der GitHub-Seite oder mit GitHub Desktop).
3. Im Repository auf **Settings → Pages** gehen. Bei **Source** die Option **GitHub Actions** wählen.
4. Unter **Actions** prüfen, ob der Workflow „Galerie veröffentlichen“ grün durchläuft.
5. Die Seite ist danach unter `https://DEIN-NAME.github.io/galerie/` erreichbar.

## Startseite anpassen

Alle Texte stehen in `site/index.html`. Bitte vor dem Veröffentlichen anpassen:
- Name und Texte im Abschnitt „Über mich“
- E-Mail, Telefonnummer und Instagram-Profil im Abschnitt „Kontakt“ (aktuell Platzhalter)
- Leistungen und Preise, falls gewünscht

Die Startseite ist unter `https://DEIN-NAME.github.io/galerie/` bzw. `…/galerie/` für Kunden erreichbar. Kunden kommen über den Button „Kundengalerie“ dorthin.

## Galerie für einen neuen Kunden anlegen

1. Im Ordner `kunden/` einen neuen Ordner mit dem Kundennamen anlegen.
2. Darin eine Textdatei `code.txt` mit dem Zugangscode erstellen (mindestens 6 Zeichen, nicht einfach zu erraten).
3. Unterordner für Kategorien anlegen, z. B. `Trauung`, `Partnershooting`, `Familie`.
4. Bilder in die passenden Ordner hochladen.
5. Speichern bzw. committen. Nach ein bis zwei Minuten ist die Galerie online.
6. Dem Kunden den Link und den Code schicken.

Hinweise:
- Dateinamen mit Leerzeichen oder Umlauten funktionieren, Sonderzeichen wie `#` oder `?` bitte vermeiden.
- Unterstützte Formate: JPG, PNG, WebP.
- Ein Kundenordner ohne `code.txt` oder ohne Bilder wird übersprungen.

## Lokal testen (optional)

```bash
pip install pillow
python scripts/build.py
cd _site && python -m http.server 8000
```

Dann im Browser `http://localhost:8000` öffnen.

## Wichtige Grenzen

- **Privatsphäre:** GitHub Pages ist eine statische Seite ohne Benutzer-Login. Wer den vollständigen Link kennt, kann die Bilder direkt abrufen. Der Zugangscode schützt die Oberfläche, aber nicht die Dateien selbst. Die Adressen sind allerdings lang und nicht erratbar.
- **Repository privat machen:** Dann sind die Originalbilder in `kunden/` nicht öffentlich sichtbar. Für Pages mit einem privaten Repository braucht man allerdings einen GitHub-Pro-Account.
- **Code-Sicherheit:** Die Codes werden nur als Prüfsumme veröffentlicht. Kurze, einfache Codes lassen sich trotzdem ausprobieren. Lieber lange Codes wählen.
- **Speicher:** GitHub empfiehlt Repositories unter 1 GB, einzelne Dateien sollten unter 100 MB liegen. Bei sehr vielen Shootings in voller Auflösung lohnt sich ein Speicherdienst mit Passwortschutz, z. B. Google Drive oder Cloud-Speicher, statt GitHub.
- **Große ZIP-Dateien:** Der Download läuft im Browser. Sehr große Galerien (mehrere GB) können auf dem Handy an Grenzen stoßen.
