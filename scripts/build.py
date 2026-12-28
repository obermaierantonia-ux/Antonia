#!/usr/bin/env python3
"""Baut die Galerie-Website.

Liest jeden Ordner in kunden/<Name>/ (dort muss eine Datei code.txt liegen),
kopiert die Bilder nach _site/ und schreibt _site/galerien/index.json.

- Unterordner in kunden/<Name>/ werden zu Kategorien (z. B. Trauung, Partnershooting).
- Bilder direkt in kunden/<Name>/ landen in der Kategorie "Allgemein".
- Mit Pillow (pip install pillow) werden zusätzlich kleine Vorschaubilder erzeugt,
  damit die Galerie schneller lädt. Ohne Pillow funktioniert alles trotzdem.
"""
import hashlib
import json
import secrets
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KUNDEN = ROOT / "kunden"
SITE = ROOT / "site"
OUT = ROOT / "_site"
BILD_ENDUNGEN = {".jpg", ".jpeg", ".png", ".webp"}
ALLGEMEIN = "Allgemein"

try:
    from PIL import Image
except ImportError:
    Image = None


def hash_code(salt, code):
    return hashlib.sha256((salt + code).encode("utf-8")).hexdigest()


def galerie_id(kunde_name, code):
    # Nicht erratbar ohne den Code, daher taugt die ID als Teil der Adresse.
    return hashlib.sha256(f"{kunde_name}|{code}".encode("utf-8")).hexdigest()[:20]


def bilder_in(ordner):
    return sorted(
        p for p in ordner.iterdir()
        if p.is_file() and p.suffix.lower() in BILD_ENDUNGEN
    )


def unterordner_in(ordner):
    return sorted(
        p for p in ordner.iterdir()
        if p.is_dir() and not p.name.startswith((".", "_"))
    )


def baue_galerie(kunde):
    code_datei = kunde / "code.txt"
    if not code_datei.exists():
        print(f"  Übersprungen: {kunde.name} (keine code.txt)")
        return None

    code = code_datei.read_text(encoding="utf-8-sig").strip().upper()
    if len(code) < 6:
        print(f"  WARNUNG {kunde.name}: Code ist kürzer als 6 Zeichen – lieber länger wählen.")

    kategorien = []
    lose = bilder_in(kunde)
    if lose:
        kategorien.append((ALLGEMEIN, lose))
    for unter in unterordner_in(kunde):
        dateien = bilder_in(unter)
        if dateien:
            kategorien.append((unter.name, dateien))

    if not kategorien:
        print(f"  Übersprungen: {kunde.name} (keine Bilder gefunden)")
        return None

    gid = galerie_id(kunde.name, code)
    salt = secrets.token_hex(8)
    ziel = OUT / "galerien" / gid
    vorschau = Image is not None

    ordner_json = []
    anzahl = 0
    for name, dateien in kategorien:
        namen = []
        for datei in dateien:
            original = ziel / "bilder" / name / datei.name
            original.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(datei, original)

            if vorschau:
                klein = ziel / "_vorschau" / name / datei.name
                klein.parent.mkdir(parents=True, exist_ok=True)
                with Image.open(datei) as bild:
                    bild = bild.convert("RGB")
                    bild.thumbnail((800, 800))
                    bild.save(klein, quality=85)

            namen.append(datei.name)
            anzahl += 1
        ordner_json.append({"name": name, "dateien": namen})

    print(f"  {kunde.name}: {anzahl} Bilder in {len(ordner_json)} Ordner(n)")
    return {
        "id": gid,
        "titel": kunde.name,
        "salt": salt,
        "hash": hash_code(salt, code),
        "vorschau": vorschau,
        "ordner": ordner_json,
    }


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    shutil.copytree(SITE, OUT)

    galerien = []
    if KUNDEN.exists():
        for kunde in unterordner_in(KUNDEN):
            eintrag = baue_galerie(kunde)
            if eintrag:
                galerien.append(eintrag)

    (OUT / "galerien").mkdir(parents=True, exist_ok=True)
    (OUT / "galerien" / "index.json").write_text(
        json.dumps({"galerien": galerien}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    if Image is None:
        print("Hinweis: Pillow nicht installiert – keine Vorschaubilder erstellt.")
    print(f"Fertig: {len(galerien)} Galerie(n) in {OUT}")


if __name__ == "__main__":
    main()
