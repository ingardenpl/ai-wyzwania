"""Zakładka „Badania”: pobiera dane z mapy regulacji AIQ (aiqedu.pl/mapa-regulacji-ai) i zapisuje lekki plik JSON.

Użycie:  python tools/aiq_sync.py [ŚCIEŻKA/badania_aiq.json]
Domyślnie zapisuje 04_zrodla/aiq/badania_aiq.json (kopia w repozytorium, z której build.py robi site/badania_aiq.json).
Uruchamiają go tools/publikuj.py przed budową strony i codzienna akcja GitHub (jak pasek wiadomości), więc zakładka
nadąża za aktualizacjami AIQ. Tylko biblioteka standardowa Pythona. Przy błędzie sieci zostawia poprzedni plik.

Źródła: js/data/research.js (przegląd badań nad AI i prawem) i js/data/safety.js (z niego tylko kategoria „cyber”).
Dane AIQ: licencja CC BY 4.0, zespół AIQ, WPiA UMCS (README i LICENSE-DATA.md mapy). Bierzemy tylko pola polskie.
"""
from __future__ import annotations

import datetime as dt
import json
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOMYSLNY = ROOT / "04_zrodla" / "aiq" / "badania_aiq.json"
MAPA = "https://aiqedu.pl/mapa-regulacji-ai/"
UA = {"User-Agent": "kurs-ai-wyzwania-badania/1.0 (+https://ingardenpl.github.io/ai-wyzwania/)"}


def pobierz(adres: str) -> str:
    req = urllib.request.Request(MAPA + adres, headers=UA)
    with urllib.request.urlopen(req, timeout=90) as r:
        return r.read().decode("utf-8")


def wersja() -> str:
    """Numer wydania mapy (?v=RRRRMMDDx) z jej strony. Bez niego serwer oddaje z pamięci podręcznej kopię
    sprzed nawet 30 dni (Cache-Control: immutable), więc zakładka nie nadążałaby za AIQ."""
    m = re.search(r"js/data/[\w./-]+\.js\?v=([\w.-]+)", pobierz(""))
    if not m:
        raise ValueError("brak numeru wersji na stronie mapy")
    return m.group(1)


def literal(js: str, zmienna: str):
    """Wycina literał tablicy lub obiektu przypisany do window.ZMIENNA i parsuje go jako JSON."""
    i = js.index("window." + zmienna)
    i = js.index("=", i) + 1
    while js[i] in " \t\r\n":
        i += 1
    start, glebokosc, w_napisie, ucieczka = i, 0, False, False
    for k in range(i, len(js)):
        c = js[k]
        if w_napisie:
            if ucieczka:
                ucieczka = False
            elif c == "\\":
                ucieczka = True
            elif c == '"':
                w_napisie = False
            continue
        if c == '"':
            w_napisie = True
        elif c in "[{":
            glebokosc += 1
        elif c in "]}":
            glebokosc -= 1
            if glebokosc == 0:
                return json.loads(js[start:k + 1])
    raise ValueError("niezamknięty literał " + zmienna)


def pl(x):
    return x.get("pl") or x.get("en") or "" if isinstance(x, dict) else (x or "")


def main(argv: list[str]) -> int:
    cel = Path(argv[0]) if argv else DOMYSLNY
    try:
        v = wersja()
        research = literal(pobierz(f"js/data/research.js?v={v}"), "RESEARCH")
        safety = literal(pobierz(f"js/data/safety.js?v={v}"), "SAFETY")
    except Exception as e:  # sieć, zmiana formatu: zostaje poprzedni plik
        print(f"AIQ: nie udało się pobrać danych ({e}); zostaje poprzedni plik {cel}")
        return 0
    badania = [{"id": r["id"], "kind": r.get("kind", ""), "area": r.get("area", ""), "year": r.get("year"),
                "authors": r.get("authors", ""), "title": r.get("title", ""), "venue": r.get("venue", ""),
                "url": r.get("url") or (("https://doi.org/" + r["doi"]) if r.get("doi") else ""),
                "region": r.get("region", ""), "method": r.get("method", ""), "finding": pl(r.get("finding")),
                "note": pl(r.get("note")), "tags": r.get("tags", []), "verified": r.get("verified", "")}
               for r in research]
    # bez id: strona go nie używa, a identyfikatory spraw karnych bywały tworzone od nazwisk
    cyber = [{"kind": s.get("kind", ""), "date": s.get("date", ""), "parties": s.get("parties", []),
              "title": pl(s.get("title")), "summary": pl(s.get("summary")), "url": s.get("url", ""),
              "tags": s.get("tags", []), "conf": s.get("conf", ""), "status": s.get("status", "")}
             for s in safety.get("items", []) if s.get("cat") == "cyber"]
    if len(badania) < 50:
        print(f"AIQ: podejrzanie mało badań ({len(badania)}); nie nadpisuję {cel}")
        return 0
    out = {"aktualizacja": dt.datetime.now(dt.timezone.utc).strftime("%Y-%m-%dT%H:%MZ"),
           "zrodlo": "https://aiqedu.pl/mapa-regulacji-ai/", "licencja": "CC BY 4.0, zespół AIQ, WPiA UMCS",
           "badania": badania, "cyber": cyber}
    cel.parent.mkdir(parents=True, exist_ok=True)
    cel.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8", newline="\n")
    print(f"AIQ (wydanie {v}): {len(badania)} badań i {len(cyber)} pozycji o cyberbezpieczeństwie -> {cel}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
