/* Moje notatki: pola na końcu treści zajęć (wiedza.html, #notatki[data-nr]) i zbiór na stronie Nauka (#notatki-zbior).
   Zapis tylko w localStorage tej przeglądarki; eksport do pliku Markdown. */
(function () {
  "use strict";
  var KLUCZ = "neo-notatki-v1", brakZapisu = false;
  function czytaj() { try { return JSON.parse(localStorage.getItem(KLUCZ)) || {}; } catch (e) { return {}; } }
  function pisz(v) { try { localStorage.setItem(KLUCZ, JSON.stringify(v)); return true; } catch (e) { brakZapisu = true; return false; } }
  function pelne(n) { return n && ((n.teza || "").trim() || (n.tekst || "").trim()); }
  function tytuly() { var d = document.getElementById("notatki-tytuly"); try { return JSON.parse(d.textContent); } catch (e) { return {}; } }
  function pobierz() {
    var n = czytaj(), t = tytuly(), w = ["# Moje notatki: Sztuczna inteligencja. Wyzwania społeczne, kulturowe i prawne", ""];
    Object.keys(n).sort().forEach(function (k) {
      if (!pelne(n[k])) return;
      w.push("## Temat " + k + ". " + ((t[k] || {}).t || ""), "");
      if ((n[k].teza || "").trim()) w.push("**Własnymi słowami:** " + n[k].teza.trim(), "");
      if ((n[k].tekst || "").trim()) w.push(n[k].tekst.trim(), "");
    });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([w.join("\n")], { type: "text/markdown;charset=utf-8" }));
    a.download = "notatki-ai-wyzwania.md"; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
  }
  document.addEventListener("DOMContentLoaded", function () {
    var s = document.getElementById("notatki"), z = document.getElementById("notatki-zbior");
    if (s && s.dataset.nr) {
      var nr = s.dataset.nr, st = s.querySelector("[data-stan]"), czas = null;
      s.querySelectorAll("textarea").forEach(function (ta) {
        ta.value = (czytaj()[nr] || {})[ta.name] || "";
        ta.addEventListener("input", function () {
          var v = czytaj(), n = v[nr] = v[nr] || {};
          n[ta.name] = ta.value; n.t = Date.now();
          if (!pelne(n)) delete v[nr];
          var ok = pisz(v);
          clearTimeout(czas); czas = setTimeout(function () { st.textContent = ok ? "Zapisano w tej przeglądarce." : "Zapis jest niedostępny w tej przeglądarce. Skopiuj notatki, zanim zamkniesz stronę."; }, 600);
        });
      });
      s.querySelector("[data-pobierz]").addEventListener("click", pobierz);
    }
    if (z) {
      var v = czytaj(), t = tytuly(), k = Object.keys(v).filter(function (x) { return pelne(v[x]) && t[x]; }).sort(), ul = z.querySelector("ul"), b = z.querySelector("[data-pobierz]");
      z.querySelector("[data-pusto]").hidden = !!k.length; b.hidden = !k.length;
      k.forEach(function (x) {
        var li = document.createElement("li"), a = document.createElement("a");
        a.href = "moduly/" + t[x].slug + "/wiedza.html#notatki"; a.textContent = "Temat " + x + ". " + t[x].t;
        li.appendChild(a);
        if ((v[x].teza || "").trim()) li.appendChild(document.createTextNode(": " + v[x].teza.trim().slice(0, 160) + (v[x].teza.trim().length > 160 ? "…" : "")));
        ul.appendChild(li);
      });
      b.addEventListener("click", pobierz);
    }
  });
})();
