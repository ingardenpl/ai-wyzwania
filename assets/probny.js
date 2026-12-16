/* Próbny test w układzie testu zaliczeniowego: 20 pytań zamkniętych (po równo z tematów) i 2 otwarte, 45 minut, 30 punktów.
   Dane: #pt-data wstawia build.py wyłącznie z jawnych pytań quizów (te pytania nie pojawiają się na teście).
   Odpowiedzi, wyniki i szkic zostają tylko w tej przeglądarce. Błędne pytania trafiają do powtórek w Fiszkach. */
(function () {
  "use strict";
  var dataEl = document.getElementById("pt-data"), host = document.getElementById("pt-root");
  if (!dataEl || !host) return;
  var D = JSON.parse(dataEl.textContent), KLUCZ = "neo-probny-v1", SZKIC = "neo-probny-szkic", FISZKI = "neo-fiszki-v1";
  var ILE = 20, OTW = 2, MINUTY = 45;
  var SKALA = [[28, "5,0"], [26, "4,5"], [23, "4,0"], [21, "3,5"], [18, "3,0"], [0, "2,0"]];
  var zegar = null, poId = {};
  D.pytania.forEach(function (q) { poId[q.m + "/" + q.id] = q; });

  function el(t, a, tekst) {
    var n = document.createElement(t);
    if (a) for (var k in a) n.setAttribute(k, a[k]);
    if (tekst != null) n.textContent = tekst;
    return n;
  }
  function czytaj(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function pisz(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function usun(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function los(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function klucz(q) { return q.m + "/" + q.id; }
  function omowiony(m) { return !(window.NeoGra && window.NeoGra.odblokowany) || window.NeoGra.odblokowany(m).data; }
  function ocena(p) { for (var i = 0; i < SKALA.length; i++) if (p >= SKALA[i][0]) return SKALA[i][1]; }
  function odm(n, a, b, c) { return n === 1 ? a : (n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14)) ? b : c; }

  // po równo z każdego tematu; najpierw pytania, które padały w próbach najrzadziej
  function losuj(tematy) {
    var widz = czytaj(KLUCZ, {}).widziane || {}, kubki = {}, wynik = [];
    function kolejka(typ, m) {
      return los(D.pytania.filter(function (q) { return q.typ === typ && q.m === m; }))
        .sort(function (a, b) { return (widz[klucz(a)] || 0) - (widz[klucz(b)] || 0); });
    }
    tematy.forEach(function (m) { kubki[m] = kolejka("jednokrotny", m); });
    while (wynik.length < ILE) {
      var przed = wynik.length;
      los(tematy.slice()).forEach(function (m) { if (wynik.length < ILE && kubki[m].length) wynik.push(kubki[m].shift()); });
      if (wynik.length === przed) break;
    }
    var otw = los(tematy.slice()).map(function (m) { return kolejka("otwarte", m)[0]; }).filter(Boolean)
      .sort(function (a, b) { return (widz[klucz(a)] || 0) - (widz[klucz(b)] || 0); }).slice(0, OTW);
    return { zamkniete: los(wynik), otwarte: otw };
  }

  function start() {
    document.documentElement.classList.remove("test-wl");
    clearInterval(zegar); host.textContent = "";
    var tem = Object.keys(D.tematy).sort(), gotowe = tem.filter(omowiony), h = czytaj(KLUCZ, {}), sz = czytaj(SZKIC, null);
    if (!gotowe.length) gotowe = tem;
    var p = el("div", { "class": "pt-start" });
    var lab = el("label", { "for": "pt-zakres" }, "Zakres pytań"), sel = el("select", { id: "pt-zakres" });
    if (gotowe.length < tem.length) sel.appendChild(el("option", { value: "gotowe" }, "tematy już omówione (" + gotowe.length + " z " + tem.length + ")"));
    sel.appendChild(el("option", { value: "*" }, "cały kurs, jak na teście"));
    var row = el("div", { "class": "btn-row" }), b = el("button", { type: "button", "class": "btn" }, "Rozpocznij próbny test");
    b.addEventListener("click", function () {
      var z = losuj(sel.value === "*" ? tem : gotowe);
      test({ start: Date.now(), z: z.zamkniete.map(klucz), o: z.otwarte.map(klucz), odp: {}, tekst: {}, typ: "" });
    });
    row.appendChild(b);
    if (sz && sz.z && sz.z.every(function (k) { return poId[k]; }) && (sz.o || []).every(function (k) { return poId[k]; })) {
      var w = el("button", { type: "button", "class": "btn ghost" }, "Wróć do przerwanego testu");
      w.addEventListener("click", function () { test(sz); });
      row.appendChild(w);
    }
    p.appendChild(lab); p.appendChild(sel); p.appendChild(row); host.appendChild(p);
    var pr = h.proby || [];
    if (pr.length) {
      host.appendChild(el("h2", null, "Twoje próby"));
      var tb = el("table"), th = el("thead"), tr = el("tr"), bd = el("tbody");
      ["Data", "Zamknięte", "Przewidywanie", "Razem (30 pkt)"].forEach(function (x) { tr.appendChild(el("th", { scope: "col" }, x)); });
      th.appendChild(tr); tb.appendChild(th);
      pr.slice(-6).reverse().forEach(function (x) {
        var r = el("tr");
        [new Date(x.t).toLocaleDateString("pl-PL"), x.p + " / " + x.ile, x.typ === "" || x.typ == null ? "brak" : String(x.typ),
          x.suma == null ? "bez samooceny pytań otwartych" : x.suma + " · ocena " + ocena(x.suma)].forEach(function (c) { r.appendChild(el("td", null, c)); });
        bd.appendChild(r);
      });
      tb.appendChild(bd); host.appendChild(tb);
    }
  }

  function test(s) {
    document.documentElement.classList.add("test-wl");   // telefon: radio nie zasłania odpowiedzi
    clearInterval(zegar); host.textContent = "";
    var f = el("form", { "class": "quiz", novalidate: "" }), pasek = el("p", { "class": "pt-zegar" }), alarm = el("p", { "class": "muted", role: "status" });
    host.appendChild(pasek); host.appendChild(alarm);
    function zapisz() { pisz(SZKIC, s); }
    var ost = "";
    function tik() {
      var min = Math.ceil((s.start + MINUTY * 60000 - Date.now()) / 60000), n = Object.keys(s.odp).length;
      pasek.textContent = (min > 0 ? "Zostało " + min + " min" : "45 minut minęło") + " · odpowiedzi: " + n + " z " + s.z.length;
      var a = min <= 0 ? "Czas testu minął. Możesz dokończyć, ale na prawdziwym teście prace zbiera się po 45 minutach." : min <= 5 ? "Zostało 5 minut." : "";
      if (a !== ost) { alarm.textContent = a; ost = a; }
    }
    s.z.forEach(function (k, i) {
      var q = poId[k], box = el("div", { "class": "q" }), fs = el("fieldset");
      fs.appendChild(el("legend", null, (i + 1) + ". " + q.tresc));
      q.odpowiedzi.forEach(function (a, j) {
        var l = el("label"), inp = el("input", { type: "radio", name: "z" + i, value: String(j) });
        if (s.odp[k] === j) inp.checked = true;
        inp.addEventListener("change", function () { s.odp[k] = j; zapisz(); tik(); });
        l.appendChild(inp); l.appendChild(el("span", null, String.fromCharCode(97 + j) + ") " + a)); fs.appendChild(l);
      });
      box.appendChild(fs); f.appendChild(box);
    });
    s.o.forEach(function (k, i) {
      var q = poId[k], box = el("div", { "class": "q" }), id = "pt-o" + i;
      box.appendChild(el("label", { "for": id, "class": "q-text pt-blok" }, (s.z.length + i + 1) + ". Pytanie otwarte (5 pkt). " + q.tresc));
      var ta = el("textarea", { id: id, rows: "7" }); ta.value = s.tekst[k] || "";
      ta.addEventListener("input", function () { s.tekst[k] = ta.value; zapisz(); });
      box.appendChild(ta); f.appendChild(box);
    });
    var kon = el("div", { "class": "q" });
    kon.appendChild(el("label", { "for": "pt-typ", "class": "q-text pt-blok" }, "Zanim sprawdzisz: ile pytań zamkniętych masz dobrze? (nieobowiązkowe)"));
    var t = el("input", { id: "pt-typ", type: "number", min: "0", max: String(s.z.length), inputmode: "numeric" }); t.value = s.typ;
    t.addEventListener("input", function () { s.typ = t.value; zapisz(); });
    kon.appendChild(t);
    var ostrz = el("p", { role: "status", "class": "muted" }), row = el("div", { "class": "btn-row" });
    kon.appendChild(ostrz);
    row.appendChild(el("button", { type: "submit", "class": "btn" }, "Sprawdź test"));
    var por = el("button", { type: "button", "class": "btn ghost" }, "Przerwij i wróć");
    por.addEventListener("click", function () { start(); host.scrollIntoView(); });
    row.appendChild(por); kon.appendChild(row); f.appendChild(kon);
    var pytano = false;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var br = s.z.filter(function (k) { return s.odp[k] === undefined; }).length;
      if (br && !pytano) { pytano = true; ostrz.textContent = "Bez odpowiedzi " + odm(br, "zostało ", "zostały ", "zostało ") + br + " " + odm(br, "pytanie", "pytania", "pytań") + ". Kliknij „Sprawdź test” jeszcze raz, aby mimo to zakończyć."; return; }
      wynik(s);
    });
    host.appendChild(f); zapisz(); tik(); zegar = setInterval(tik, 5000);
    var c = host.querySelector("input"); if (c) c.focus({ preventScroll: true });
    host.scrollIntoView();
  }

  // błędne pytanie wraca od razu do powtórek w Fiszkach (ten sam identyfikator karty co w build.py)
  function doFiszek(bledne) {
    var st = czytaj(FISZKI, {}), now = Date.now();
    bledne.forEach(function (q) {
      var id = q.m + "-q-" + q.id, k = st[id];
      if (!k) st[id] = { s: 1, e: 2.35, n: 1, l: 1, last: now, due: now, p: now, h: [[now, 1]] };
      else { k.s = Math.max(1, (k.s || 1) * 0.25); k.l = (k.l || 0) + 1; k.last = now; k.due = now; k.h = (k.h || []).concat([[now, k.s]]).slice(-12); }
    });
    pisz(FISZKI, st);
  }

  function wynik(s) {
    document.documentElement.classList.remove("test-wl");
    clearInterval(zegar); usun(SZKIC); host.textContent = "";
    var h = czytaj(KLUCZ, {}), dobrze = 0, per = {}, bledne = [];
    h.widziane = h.widziane || {}; h.proby = h.proby || [];
    s.z.concat(s.o).forEach(function (k) { h.widziane[k] = (h.widziane[k] || 0) + 1; });
    s.z.forEach(function (k) {
      var q = poId[k], ok = s.odp[k] === q.poprawna, m = per[q.m] = per[q.m] || [0, 0];
      m[1]++; if (ok) { m[0]++; dobrze++; } else bledne.push(q);
    });
    var proba = { t: Date.now(), p: dobrze, ile: s.z.length, typ: s.typ, suma: null };
    h.proby.push(proba); h.proby = h.proby.slice(-20); pisz(KLUCZ, h); doFiszek(bledne);

    var t = el("h2", { tabindex: "-1" }, "Wynik: " + dobrze + " z " + s.z.length + " pytań zamkniętych"); host.appendChild(t);
    if (s.typ !== "" && !isNaN(+s.typ)) {
      var r = +s.typ - dobrze;
      host.appendChild(el("p", null, r === 0 ? "Przewidywanie było dokładne." : Math.abs(r) <= 2 ? "Przewidywanie było bliskie: " + s.typ + "." : r > 0 ?
        "Przewidywanie: " + s.typ + ", czyli o " + r + " za dużo. Znajomość materiału bywa złudna, gdy tylko się go czyta; pomaga odpowiadanie z pamięci." :
        "Przewidywanie: " + s.typ + ", czyli o " + -r + " za mało. Umiesz więcej, niż Ci się wydaje."));
    }
    var suma = el("p", { "class": "quiz-score", role: "status" }); host.appendChild(suma);

    if (s.o.length) host.appendChild(el("h2", null, "Pytania otwarte: samoocena"));
    var kr = {};
    function licz() {
      var pkt = 0, kompl = true;
      s.o.forEach(function (k) { var q = poId[k], n = (q.kryteria || []).length; if (kr[k] === undefined) kompl = false; else pkt += n ? Math.round(5 * kr[k] / n) : 0; });
      if (kompl && s.z.length === ILE && s.o.length === OTW) { proba.suma = dobrze + pkt; pisz(KLUCZ, h); suma.textContent = "Razem około " + proba.suma + " z 30 punktów: ocena " + ocena(proba.suma) + (proba.suma >= 18 ? "" : " (próg to 18 punktów)"); }
      else suma.textContent = "Oceń pytania otwarte według kryteriów, a zobaczysz szacowaną ocenę.";
    }
    s.o.forEach(function (k) {
      var q = poId[k], box = el("div", { "class": "q" });
      box.appendChild(el("p", { "class": "q-text" }, q.tresc));
      box.appendChild(el("p", { "class": "pt-odp" }, s.tekst[k] && s.tekst[k].trim() ? s.tekst[k] : "Bez odpowiedzi."));
      var fs = el("fieldset"); fs.appendChild(el("legend", null, "Zaznacz, co jest w Twojej odpowiedzi"));
      (q.kryteria || []).forEach(function (c) {
        var l = el("label"), i = el("input", { type: "checkbox" });
        i.addEventListener("change", function () { kr[k] = fs.querySelectorAll("input:checked").length; zero.checked = false; licz(); });
        l.appendChild(i); l.appendChild(el("span", null, c)); fs.appendChild(l);
      });
      var lz = el("label"), zero = el("input", { type: "checkbox" });
      zero.addEventListener("change", function () { if (zero.checked) { fs.querySelectorAll("input").forEach(function (x) { if (x !== zero) x.checked = false; }); kr[k] = 0; } else delete kr[k]; licz(); });
      lz.appendChild(zero); lz.appendChild(el("span", null, "żadnego z tych elementów")); fs.appendChild(lz);
      box.appendChild(fs); host.appendChild(box);
    });
    licz();

    host.appendChild(el("h2", null, "Co powtórzyć"));
    var slabe = Object.keys(per).filter(function (m) { return per[m][0] < per[m][1]; }).sort(function (a, b) { return per[a][0] / per[a][1] - per[b][0] / per[b][1] || (a < b ? -1 : 1); });
    if (!slabe.length) host.appendChild(el("p", null, "Wszystkie pytania zamknięte są dobrze. Spróbuj jeszcze raz za kilka dni: odstęp między próbami utrwala wiedzę."));
    else {
      host.appendChild(el("p", { "class": "muted" }, "Błędne pytania czekają już w dzisiejszych powtórkach w Fiszkach (w otwartych dzielnicach)."));
      var ul = el("ul");
      slabe.forEach(function (m) {
        var li = el("li", null, D.tematy[m].t + ": " + per[m][0] + " z " + per[m][1] + ". ");
        li.appendChild(el("a", { href: "moduly/" + D.tematy[m].slug + "/wiedza.html" }, "Treść zajęć")); li.appendChild(document.createTextNode(" · "));
        li.appendChild(el("a", { href: "fiszki.html?temat=" + m }, "Fiszki")); ul.appendChild(li);
      });
      host.appendChild(ul);
    }
    if (bledne.length) {
      host.appendChild(el("h2", null, "Błędne odpowiedzi z wyjaśnieniem"));
      var qz = el("div", { "class": "quiz" });
      bledne.forEach(function (q) {
        var box = el("div", { "class": "q" }), k = klucz(q), fb = el("p", { "class": "feedback" });
        box.appendChild(el("p", { "class": "q-text" }, q.tresc));
        box.appendChild(el("p", null, "Twoja odpowiedź: " + (s.odp[k] === undefined ? "brak" : q.odpowiedzi[s.odp[k]])));
        fb.appendChild(el("b", { "class": "ok" }, "Dobra odpowiedź: " + q.odpowiedzi[q.poprawna] + ". ")); if (q.wyjasnienie) fb.appendChild(document.createTextNode(q.wyjasnienie));
        box.appendChild(fb); qz.appendChild(box);
      });
      host.appendChild(qz);
    }
    var row = el("div", { "class": "btn-row" }), b = el("button", { type: "button", "class": "btn" }, "Nowy próbny test");
    b.addEventListener("click", function () { start(); host.scrollIntoView(); }); row.appendChild(b);
    row.appendChild(el("a", { "class": "btn ghost", href: "fiszki.html" }, "Przejdź do Fiszek")); host.appendChild(row);
    t.focus({ preventScroll: true }); host.scrollIntoView();
  }
  document.addEventListener("DOMContentLoaded", start);
})();
