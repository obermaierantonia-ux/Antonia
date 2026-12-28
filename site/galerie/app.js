(() => {
  "use strict";

  const $ = (id) => document.getElementById(id);
  const ALLE = "__alle__";

  let daten = null;            // Inhalt von galerien/index.json
  let aktiv = null;            // aktuell geöffnete Galerie
  let aktuellerOrdner = null;  // null = alle Ordner
  let sichtbar = [];           // Bilder der aktuellen Ansicht
  let lbIndex = 0;

  const kodiere = (text) => text.split("/").map(encodeURIComponent).join("/");

  function bildUrl(ordner, datei, vorschau = false) {
    const art = vorschau ? "_vorschau" : "bilder";
    return `../galerien/${aktiv.id}/${art}/${kodiere(ordner)}/${kodiere(datei)}`;
  }

  function alleBilder(filter) {
    const liste = [];
    for (const o of aktiv.ordner) {
      if (filter && o.name !== filter) continue;
      for (const d of o.dateien) {
        liste.push({ ordner: o.name, datei: d, url: bildUrl(o.name, d), vorschauUrl: bildUrl(o.name, d, true) });
      }
    }
    return liste;
  }

  async function sha256Hex(text) {
    const puffer = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return [...new Uint8Array(puffer)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }

  async function ladeDaten() {
    if (!daten) {
      const antwort = await fetch("../galerien/index.json", { cache: "no-cache" });
      if (!antwort.ok) throw new Error("index.json nicht gefunden");
      daten = await antwort.json();
    }
    return daten;
  }

  async function findeNachCode(code) {
    const { galerien } = await ladeDaten();
    for (const g of galerien) {
      if ((await sha256Hex(g.salt + code)) === g.hash) return g;
    }
    return null;
  }

  function oeffne(g) {
    aktiv = g;
    aktuellerOrdner = null;
    $("login").hidden = true;
    $("galerie").hidden = false;
    $("titel").textContent = g.titel;
    $("zipOrdner").hidden = false;
    baueOrdnerReiter();
    zeige();
  }

  function baueOrdnerReiter() {
    const nav = $("ordner");
    nav.innerHTML = "";
    const eintraege = [{ name: null, anzeige: "Alle Bilder" }, ...aktiv.ordner.map((o) => ({ name: o.name, anzeige: o.name }))];
    for (const e of eintraege) {
      const b = document.createElement("button");
      b.className = "reiter";
      b.textContent = e.anzeige;
      b.dataset.key = e.name ?? ALLE;
      b.addEventListener("click", () => {
        aktuellerOrdner = e.name;
        zeige();
      });
      nav.appendChild(b);
    }
  }

  function markiereReiter() {
    const aktivKey = aktuellerOrdner ?? ALLE;
    for (const b of $("ordner").children) {
      b.classList.toggle("aktiv", b.dataset.key === aktivKey);
    }
    $("zipOrdner").hidden = aktuellerOrdner === null;
  }

  function zeige() {
    sichtbar = alleBilder(aktuellerOrdner);
    const raster = $("raster");
    raster.innerHTML = "";

    $("status").textContent = sichtbar.length
      ? `${sichtbar.length} Bild${sichtbar.length === 1 ? "" : "er"} · Ein Klick auf ein Bild öffnet es groß mit Download-Knopf`
      : "In diesem Ordner sind noch keine Bilder.";

    sichtbar.forEach((b, i) => {
      const kachel = document.createElement("button");
      kachel.className = "kachel";
      kachel.setAttribute("aria-label", b.datei);
      const img = document.createElement("img");
      img.loading = "lazy";
      img.alt = b.datei;
      img.src = aktiv.vorschau ? b.vorschauUrl : b.url;
      kachel.appendChild(img);
      kachel.addEventListener("click", () => oeffneLightbox(i));
      raster.appendChild(kachel);
    });
    markiereReiter();
  }

  // ---------- Lightbox ----------
  function oeffneLightbox(i) {
    lbIndex = i;
    zeigeLightbox();
    $("lightbox").hidden = false;
    document.body.style.overflow = "hidden";
  }

  function schliesseLightbox() {
    $("lightbox").hidden = true;
    document.body.style.overflow = "";
  }

  function zeigeLightbox() {
    const b = sichtbar[lbIndex];
    $("lbBild").src = b.url;
    $("lbBild").alt = b.datei;
    $("lbDownload").href = b.url;
    $("lbDownload").download = b.datei;
    $("lbZurueck").hidden = lbIndex === 0;
    $("lbWeiter").hidden = lbIndex === sichtbar.length - 1;
  }

  function naechstes(richtung) {
    const neu = lbIndex + richtung;
    if (neu < 0 || neu >= sichtbar.length) return;
    lbIndex = neu;
    zeigeLightbox();
  }

  // ---------- ZIP-Download ----------
  async function zipLaden(liste, dateiname) {
    if (!liste.length) return;
    const knoepfe = document.querySelectorAll(".aktionen .knopf");
    knoepfe.forEach((k) => (k.disabled = true));
    const status = $("status");
    try {
      const zip = new JSZip();
      let fertig = 0;
      for (const b of liste) {
        status.textContent = `Lade Bild ${fertig + 1} von ${liste.length} …`;
        const antwort = await fetch(b.url);
        if (!antwort.ok) throw new Error(`Fehler bei ${b.datei}`);
        zip.file(`${b.ordner}/${b.datei}`, await antwort.blob());
        fertig++;
      }
      status.textContent = "Erstelle ZIP-Datei …";
      const inhalt = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(inhalt);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${dateiname}.zip`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      status.textContent = "ZIP-Datei ist fertig.";
    } catch (err) {
      status.textContent = "Der Download hat nicht geklappt. Bitte versuche es erneut.";
      console.error(err);
    } finally {
      knoepfe.forEach((k) => (k.disabled = false));
    }
  }

  // ---------- Ereignisse ----------
  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const code = $("code").value.trim().toUpperCase();
    $("fehler").hidden = true;
    try {
      const g = await findeNachCode(code);
      if (!g) {
        $("fehler").hidden = false;
        return;
      }
      sessionStorage.setItem("galerieId", g.id);
      oeffne(g);
    } catch (err) {
      $("fehler").textContent = "Die Galerie konnte nicht geladen werden. Bitte später erneut versuchen.";
      $("fehler").hidden = false;
      console.error(err);
    }
  });

  $("zipAlle").addEventListener("click", () => zipLaden(alleBilder(null), aktiv.titel));
  $("zipOrdner").addEventListener("click", () => zipLaden(alleBilder(aktuellerOrdner), `${aktiv.titel} - ${aktuellerOrdner}`));

  $("abmelden").addEventListener("click", () => {
    sessionStorage.removeItem("galerieId");
    location.reload();
  });

  $("lbZu").addEventListener("click", schliesseLightbox);
  $("lbZurueck").addEventListener("click", () => naechstes(-1));
  $("lbWeiter").addEventListener("click", () => naechstes(1));
  $("lightbox").addEventListener("click", (e) => {
    if (e.target.id === "lightbox") schliesseLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if ($("lightbox").hidden) return;
    if (e.key === "Escape") schliesseLightbox();
    if (e.key === "ArrowLeft") naechstes(-1);
    if (e.key === "ArrowRight") naechstes(1);
  });

  // Galerie nach Neuladen der Seite wiederherstellen
  (async () => {
    const gespeichert = sessionStorage.getItem("galerieId");
    if (!gespeichert) return;
    try {
      const { galerien } = await ladeDaten();
      const g = galerien.find((x) => x.id === gespeichert);
      if (g) oeffne(g);
      else sessionStorage.removeItem("galerieId");
    } catch (err) {
      console.error(err);
    }
  })();
})();
