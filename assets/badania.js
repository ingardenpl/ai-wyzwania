/* NEO-LUBLIN 2049: zakładka „Badania”. Podzakładki: AI i prawo, Cyberbezpieczeństwo, Neuroprawo, Środowisko.
   Dane: badania_aiq.json (przegląd badań i cyberbezpieczeństwo z mapy regulacji AIQ, tools/aiq_sync.py, CC BY 4.0)
   oraz wpisy kursu osadzone w stronie (#badania-kurs, z 04_zrodla/badania_kurs.json). Treść wstawiamy przez
   textContent, nie innerHTML. Adres #ai / #cyber / #neuro / #srodowisko otwiera wybraną podzakładkę. */
(function () {
  "use strict";
  var OBSZARY = {
    "ethics": "Etyka", "theory": "Teoria", "societal-impact": "Oddziaływanie społeczne", "methods-data": "Metody i dane",
    "empirical-profession": "Zawody prawnicze", "institutions": "Instytucje", "safety": "Bezpieczeństwo AI",
    "empirical-courts": "Sądy i wymiar sprawiedliwości", "regulation-impact": "Oddziaływanie regulacji"
  };
  var RODZAJE = {
    "article": "artykuł", "working-paper": "preprint", "report": "raport", "book": "książka", "dataset": "zbiór danych",
    "benchmark": "benchmark", "centre": "ośrodek", "journal": "czasopismo", "survey": "badanie ankietowe",
    "church-document": "dokument Kościoła", "chapter": "rozdział", "network": "sieć",
    "threat-report": "raport o zagrożeniach", "incident": "incydent", "crime": "przestępstwo", "framework": "ramy i standardy",
    "attack": "technika ataku", "research-area": "obszar badań", "statute": "akt prawny", "case": "orzeczenie",
    "soft-law": "rekomendacja", "technology": "technologia", "data": "dane"
  };
  var TAGI = {
    neuro: /neuro|brain|bci/i,
    cyber: /cyber|security|jailbreak|deepfake|adversar|poison|hacking/i,
    srodowisko: /environ|energy|climate|carbon|water|sustain|footprint/i
  };
  var ZAKLADKI = ["ai", "cyber", "neuro", "srodowisko"];

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function norm(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l"); }

  function tekst(r) { return norm([r.title, r.authors, r.venue, r.finding, r.summary, (r.tags || []).join(" "), r.year, r.date].join(" ")); }

  // jedna karta: tytuł z linkiem, metryczka, ustalenie, znaczniki
  function karta(r) {
    var li = el("li", "bad-karta");
    var h = el("h3", "bad-tytul");
    if (r.url) { var a = el("a", null, r.title); a.href = r.url; a.target = "_blank"; a.rel = "noopener noreferrer"; h.appendChild(a); }
    else h.textContent = r.title;
    li.appendChild(h);
    var rok = String(r.year || (r.date || "").slice(0, 4) || "");
    var meta = [r.authors, r.venue, rok && String(r.venue || "").indexOf(rok) < 0 ? rok : ""].filter(Boolean).join(" · ");
    if (meta) li.appendChild(el("p", "bad-meta", meta));
    if (r.finding || r.summary) li.appendChild(el("p", "bad-tekst", r.finding || r.summary));
    var z = el("p", "bad-znaczniki");
    z.appendChild(el("span", "tag", RODZAJE[r.kind] || r.kind || "pozycja"));
    if (r.area && OBSZARY[r.area]) z.appendChild(el("span", "tag", OBSZARY[r.area]));
    if (r.zrodlo === "kurs") z.appendChild(el("span", "tag bad-kurs", "kurs"));
    else z.appendChild(el("span", "tag bad-aiq", "AIQ"));
    if (r.verified === "h" || r.conf === "h") z.appendChild(el("span", "tag bad-ok", "sprawdzone w źródle"));
    if (r.modul) { var m = el("a", "tag", "temat " + (+r.modul)); m.href = "moduly/" + r.modulSlug + "/wiedza.html"; z.appendChild(m); }
    li.appendChild(z);
    return li;
  }

  // panel z filtrem kategorii, wyszukiwarką i listą
  function panel(id, wpisy, grupuj, etykietyGrup) {
    var box = document.getElementById("pz-" + id);
    if (!box) return;
    var lista = box.querySelector(".bad-lista"), filtry = box.querySelector(".bad-filtry"), szukaj = box.querySelector("input[type=search]"), licz = box.querySelector(".bad-licznik");
    var grupy = {}, wybrana = "";
    wpisy.forEach(function (r) { var g = grupuj(r) || "inne"; (grupy[g] = grupy[g] || []).push(r); });
    var kolejnosc = Object.keys(grupy).sort(function (a, b) { return grupy[b].length - grupy[a].length; });
    function chip(k, nazwa, n) {
      var b = el("button", "chip" + (k === wybrana ? " on" : ""), nazwa + " (" + n + ")");
      b.type = "button"; b.setAttribute("aria-pressed", String(k === wybrana));
      b.addEventListener("click", function () { wybrana = k; [].forEach.call(filtry.children, function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", String(x === b)); }); rysuj(); });
      filtry.appendChild(b);
    }
    chip("", "wszystko", wpisy.length);
    kolejnosc.forEach(function (g) { chip(g, etykietyGrup[g] || RODZAJE[g] || g, grupy[g].length); });
    // po 24 karty: wszystkie naraz dawały na telefonie 180 ekranów przewijania
    var NA_RAZ = 24, widac = 0, pasuja = [], wiecej = el("button", "btn ghost bad-wiecej");
    wiecej.type = "button"; lista.parentNode.insertBefore(wiecej, lista.nextSibling);
    var karty = wpisy.slice().sort(function (a, b) { return String(b.year || b.date || "").localeCompare(String(a.year || a.date || "")); }).map(function (r) { return { r: r, grupa: grupuj(r) || "inne", tekst: tekst(r), li: null }; });
    function dopisz() {
      var pierwsza = null;
      pasuja.slice(widac, widac + NA_RAZ).forEach(function (k) { k.li = k.li || karta(k.r); lista.appendChild(k.li); pierwsza = pierwsza || k.li; });
      widac = Math.min(widac + NA_RAZ, pasuja.length);
      var reszta = pasuja.length - widac;
      wiecej.hidden = !reszta;
      wiecej.textContent = "Pokaż kolejne " + Math.min(NA_RAZ, reszta) + " (zostało " + reszta + ")";
      licz.textContent = !pasuja.length ? "Nic nie pasuje. Zmień słowo albo kategorię." : "Znaleziono " + pasuja.length + " z " + wpisy.length + (reszta ? ", widać " + widac : "");
      return pierwsza;
    }
    function rysuj() {
      var q = norm(szukaj.value.trim());
      pasuja = karty.filter(function (k) { return (!wybrana || k.grupa === wybrana) && (!q || k.tekst.indexOf(q) >= 0); });
      lista.textContent = ""; widac = 0; dopisz();
    }
    wiecej.addEventListener("click", function () { var k = dopisz(), a = k && k.querySelector("a"); if (a) a.focus({ preventScroll: true }); });
    szukaj.addEventListener("input", rysuj);
    rysuj();
  }

  function pokaz(id) {
    if (ZAKLADKI.indexOf(id) < 0) id = "ai";
    document.querySelectorAll('[role="tab"][data-pz]').forEach(function (t) {
      var on = t.dataset.pz === id;
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
      document.getElementById("pz-" + t.dataset.pz).hidden = !on;
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    var tabs = [].slice.call(document.querySelectorAll('[role="tab"][data-pz]'));
    if (!tabs.length) return;
    tabs.forEach(function (t, i) {
      t.addEventListener("click", function () {
        pokaz(t.dataset.pz); history.replaceState(null, "", "#" + t.dataset.pz);
        // zmiana działu z głębi listy: wracamy do jej początku
        var pasek = t.parentNode; if (pasek.getBoundingClientRect().top < 0) pasek.scrollIntoView({ block: "start" });
      });
      t.addEventListener("keydown", function (e) {
        var j = e.key === "ArrowRight" ? i + 1 : e.key === "ArrowLeft" ? i - 1 : null;
        if (j === null) return;
        var nt = tabs[(j + tabs.length) % tabs.length]; nt.focus(); nt.click(); e.preventDefault();
      });
    });
    pokaz(location.hash.slice(1));
    window.addEventListener("hashchange", function () { pokaz(location.hash.slice(1)); });

    var kurs = [];
    try { kurs = JSON.parse(document.getElementById("badania-kurs").textContent); } catch (e) {}
    kurs.forEach(function (r) { r.zrodlo = "kurs"; });
    var stan = document.getElementById("bad-stan");
    fetch("badania_aiq.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).catch(function () { return { badania: [], cyber: [] }; }).then(function (d) {
      var B = d.badania || [], C = d.cyber || [];
      if (stan) stan.textContent = B.length ? "Dane AIQ: " + B.length + " badań i " + C.length + " pozycji o cyberbezpieczeństwie, aktualizacja " + (d.aktualizacja || "").slice(0, 10) + "." : "Nie udało się wczytać danych AIQ; widać tylko wpisy kursu.";
      var tag = function (re) { return function (r) { return re.test((r.tags || []).join(" ")) || re.test(r.title || ""); }; };
      var zKursu = function (z) { return kurs.filter(function (r) { return r.zakladka === z; }); };
      panel("ai", B.concat(zKursu("ai")), function (r) { return r.area || r.grupa; }, OBSZARY);
      var cyberKurs = zKursu("cyber"), cyberBad = B.filter(tag(TAGI.cyber));
      panel("cyber", cyberKurs.concat(cyberBad, C), function (r) { return r.grupa || (r.zrodlo === "kurs" || r.area ? "badania" : r.kind); }, { "badania": "badania naukowe" });
      panel("neuro", zKursu("neuro").concat(B.filter(tag(TAGI.neuro))), function (r) { return r.grupa || "badania"; }, { "badania": "badania naukowe", "prawo": "prawo i regulacje", "technologia": "technologie", "sady": "sądy i dowody" });
      panel("srodowisko", zKursu("srodowisko").concat(B.filter(tag(TAGI.srodowisko))), function (r) { return r.grupa || "badania"; }, { "badania": "badania naukowe", "dane": "dane i raporty", "prawo": "prawo i polityka", "centra": "centra danych" });
    });
  });
})();
