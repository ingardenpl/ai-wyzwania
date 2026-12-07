/* NEO-LUBLIN 2049: przewijanie i orientacja na długich stronach.
   1. Odnośnik #kotwica otwiera zwinięty <details>, w którym leży cel.
   2. Pływający przycisk po przewinięciu ekranu: „Spis” (okno z nagłówkami strony) albo „Na górę”.
   3. Szerokie tabele: ramka przewijana w bok także klawiaturą, z zanikającą krawędzią jako wskazówką.
   4. Mapa AIQ (regulacje.html): osłona, żeby kółko myszy i palec przewijały stronę, a nie utknęły w ramce.
   Bez zależności; bez tego skryptu strona działa jak zwykły dokument. */
(function () {
  "use strict";
  // tłumaczenie: window.NEO_I18N ładuje tylko angielska strona (assets/i18n-en.js); bez niego tekst polski
  var T = function (s) { var d = window.NEO_I18N; return (d && d[s]) || s; };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var waski = window.matchMedia ? window.matchMedia("(max-width: 860px)") : { matches: false };

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  // ---------------------------------------------------------------- 1. kotwice w zwiniętych blokach
  function celHasha(h) {
    if (!h || h.length < 2) return null;
    try { return document.getElementById(decodeURIComponent(h.slice(1))); } catch (e) { return null; }
  }
  // zwraca true, gdy trzeba było coś otworzyć (strona się wydłużyła, więc cel zmienił miejsce)
  function odslon(cel) {
    var zmiana = false, wew = cel.querySelector(":scope > details.bib-mod");
    if (wew && !wew.open) { wew.open = true; zmiana = true; }
    for (var d = cel.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) if (!d.open) { d.open = true; zmiana = true; }
    return zmiana;
  }
  function zHasha() { var c = celHasha(location.hash); if (c && odslon(c)) c.scrollIntoView({ block: "start" }); }
  function kotwice() {
    zHasha();
    window.addEventListener("hashchange", zHasha);
    // ponowne kliknięcie tego samego odnośnika nie wywołuje hashchange
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]');
      if (a && a.getAttribute("href") === location.hash) setTimeout(zHasha, 0);
    });
  }

  // ---------------------------------------------------------------- 2. spis i powrót na górę
  function naglowki(main) {
    return Array.prototype.filter.call(main.querySelectorAll("h2"), function (h) {
      return h.offsetParent !== null && h.textContent.trim() && !h.closest(".wiedza-toc, .card, dialog, [role=dialog]");
    });
  }
  function tytul(h) { return h.textContent.replace(/\s+/g, " ").trim(); }
  function naGore(main) {
    var daleko = window.scrollY > window.innerHeight * 4;   // z daleka bez animacji: długi przelot tylko rozmywa tekst
    window.scrollTo({ top: 0, behavior: reduce || daleko ? "auto" : "smooth" });
    main.focus({ preventScroll: true });
  }
  function plywajacy() {
    var main = document.getElementById("tresc");
    if (!main) return;
    var b = el("button", "do-gory"), okno = null, zeSpisem = false, czeka = false;
    b.type = "button"; b.hidden = true;
    document.body.appendChild(b);

    function tryb() {
      // na szerokim ekranie strona Wiedzy ma spis przyklejony z boku: wystarczy powrót na górę
      zeSpisem = typeof HTMLDialogElement === "function" && !(document.querySelector(".wiedza-toc") && !waski.matches) && naglowki(main).length >= 3;
      b.textContent = zeSpisem ? "☰ " + T("Spis") : "↑ " + T("Na górę");
      if (zeSpisem) b.setAttribute("aria-haspopup", "dialog"); else b.removeAttribute("aria-haspopup");
    }
    function odswiez() {
      czeka = false;
      var ukryj = window.scrollY < window.innerHeight * 1.2;
      if (b.hidden && !ukryj) tryb();
      b.hidden = ukryj;
    }
    window.addEventListener("scroll", function () { if (!czeka) { czeka = true; requestAnimationFrame(odswiez); } }, { passive: true });
    window.addEventListener("resize", function () { if (!b.hidden) tryb(); });

    function przejdz(h) {
      okno.close();
      odslon(h);
      h.scrollIntoView({ block: "start" });
      history.replaceState(null, "", "#" + encodeURIComponent(h.id));
      h.tabIndex = -1; h.focus({ preventScroll: true });
    }
    function otworz() {
      if (!okno) {
        okno = el("dialog", "spis-okno"); okno.setAttribute("aria-labelledby", "spis-okno-t");
        document.body.appendChild(okno);
        okno.addEventListener("click", function (e) { if (e.target === okno) okno.close(); });   // kliknięcie w tło
      }
      okno.textContent = "";
      var gora = el("div", "spis-gora"), t = el("p", "spis-t", T("Na tej stronie")), x = el("button", "btn ghost", T("Zamknij"));
      t.id = "spis-okno-t"; x.type = "button"; x.addEventListener("click", function () { okno.close(); });
      gora.appendChild(t); gora.appendChild(x); okno.appendChild(gora);
      var ol = el("ol"), biezacy = null, poz = [];
      function pozycja(txt, dzialanie) {
        var li = el("li"), p = el("button", "spis-p", txt); p.type = "button"; p.addEventListener("click", dzialanie);
        li.appendChild(p); ol.appendChild(li); return p;
      }
      pozycja("↑ " + T("Początek strony"), function () { okno.close(); naGore(main); });
      naglowki(main).forEach(function (h, i) {
        if (!h.id) h.id = "czesc-" + (i + 1);
        var p = pozycja(tytul(h), function () { przejdz(h); });
        if (h.getBoundingClientRect().top <= 120) biezacy = p;
        poz.push(p);
      });
      okno.appendChild(ol);
      okno.showModal();
      var start = biezacy || poz[0];
      if (biezacy) biezacy.setAttribute("aria-current", "location");
      if (start) { start.focus(); start.scrollIntoView({ block: "center" }); }
    }
    b.addEventListener("click", function () { if (zeSpisem) otworz(); else naGore(main); });
  }

  // ---------------------------------------------------------------- 3. szerokie tabele
  function tabele() {
    document.querySelectorAll("main table").forEach(function (t) {
      if (t.closest(".tab-ramka")) return;
      var w = el("div", "tab-ramka");
      t.parentNode.insertBefore(w, t); w.appendChild(t);
      function stan() {
        var szersza = w.scrollWidth > w.clientWidth + 1;
        if (szersza) { w.tabIndex = 0; w.setAttribute("role", "region"); w.setAttribute("aria-label", T("Tabela przewijana w bok")); }
        else { w.removeAttribute("tabindex"); w.removeAttribute("role"); w.removeAttribute("aria-label"); }
        w.classList.toggle("wiecej", szersza && w.scrollLeft + w.clientWidth < w.scrollWidth - 2);
      }
      w.addEventListener("scroll", stan, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(stan).observe(w); else window.addEventListener("resize", stan);
      stan();
    });
  }

  // ---------------------------------------------------------------- 4. mapa w ramce
  function mapa() {
    var ramka = document.querySelector(".reg-ramka"), f = ramka && ramka.querySelector("iframe"), rzad = document.querySelector(".reg-rzad");
    if (!f || !rzad) return;
    var oslona = el("button", "reg-oslona"), przel = el("button", "btn ghost reg-przel");
    oslona.type = przel.type = "button";
    oslona.appendChild(el("span", null, T("Kliknij, aby sterować mapą")));
    ramka.appendChild(oslona); rzad.appendChild(przel);
    function ustaw(on) {
      oslona.hidden = on;
      document.documentElement.classList.toggle("mapa-wl", on);   // telefon: radio nie zasłania przycisków mapy
      przel.textContent = on ? T("Wróć do przewijania strony") : T("Steruj mapą");
    }
    function wlacz() { ustaw(true); f.focus(); }
    oslona.addEventListener("click", wlacz);
    przel.addEventListener("click", function () { if (oslona.hidden) ustaw(false); else wlacz(); });
    // mysz opuściła mapę: znów przewija się strona
    ramka.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") ustaw(false); });
    ustaw(false);
  }

  document.addEventListener("DOMContentLoaded", function () { tabele(); kotwice(); plywajacy(); mapa(); });
})();
