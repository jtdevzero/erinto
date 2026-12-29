#!/usr/bin/env python3
"""Érintő – oldalgenerátor.

Használat:   python3 forras/build.py
Függőségek:  pip install pyyaml jsonschema

A forras/ mappa YAML-fájljaiból (leckék, eszközök, programok, praktikák, ajánló) felépíti a teljes statikus oldalt
a szülőmappába: HTML-oldalak, adatfájlok, kereső- és ismétlőindex, offline gyorsítótár-lista.
A kézzel írt fájlok (assets/css, assets/js, assets/fonts, assets/ikon) érintetlenek maradnak.
"""
import hashlib
import html
import json
import re
import shutil
import tempfile
import sys
import unicodedata
from pathlib import Path
from urllib.parse import quote_plus

import yaml
from jsonschema import Draft202012Validator

F = Path(__file__).resolve().parent      # forras/
KI = F.parent                            # az oldal gyökere
sys.path.insert(0, str(F))
from abrak import ABRAK  # noqa: E402

NEV = "Érintő"
JELMONDAT = "Amit a szexről tudni érdemes, forrásokkal"
import atlasz
import muhely
VERZIO = "8.5.0"

# Négy színcsalád: test (zafír), lélek (burgundi), kapcsolat (smaragd), egészség és idő (arany)
SZIN = {"test": "zafir", "technika": "zafir", "vagy": "burgundi", "melyebb": "burgundi",
        "kommunikacio": "smaragd", "sokfeleseg": "smaragd", "egeszseg": "arany", "eletszakaszok": "arany"}
GYT = {"egyeni": ("egy", "Egyéni"), "paros": ("ketto", "Páros"), "reflexio": ("toll", "Reflexió")}
KIEM = {"tipp": ("tipp", "Tipp"), "figyelem": ("figyelem", "Figyelem"), "kutatas": ("kutatas", "Kutatás")}
# Praktikák: kinek szól (felirat, szűrőérték). A „mind” mindkét szűrőnél megjelenik.
KINEK = {"egyeni": ("Egyedül", "egyeni"), "paros": ("Párban", "paros"), "mind": ("", "egyeni paros")}
# Ajánló: típusok a megjelenés sorrendjében (azonosító, csoportcím, egyes szám)
AJ_TIPUS = [("konyv", "Könyvek", "Könyv"), ("video", "Videók és előadások", "Videó"), ("podcast", "Podcastok", "Podcast"),
            ("web", "Weboldalak és cikkek", "Weboldal"), ("app", "Alkalmazások", "Alkalmazás"), ("hely", "Magyar segítő helyek", "Segítő hely")]
NYELVEK = {"hu", "en"}
KERESO_URL = "https://duckduckgo.com/?q="   # ahol nincs ellenőrzött cím, ott keresőlink készül
HONAPOK = ["január", "február", "március", "április", "május", "június", "július", "augusztus", "szeptember", "október", "november", "december"]

IK = {
    "konyv": '<path d="M12 6v14M12 6C10 4.6 7 4 4 4v14c3 0 6 .6 8 2M12 6c2-1.4 5-2 8-2v14c-3 0-6 .6-8 2"/>',
    "kerdes": '<circle cx="12" cy="12" r="9"/><path d="M9.3 9.2a2.8 2.8 0 1 1 4.2 2.5c-.9.5-1.5 1.1-1.5 2.1"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
    "eszkoz": '<line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/><circle cx="9" cy="7" r="2" fill="#faf7f1"/><circle cx="15" cy="12" r="2" fill="#faf7f1"/><circle cx="8" cy="17" r="2" fill="#faf7f1"/>',
    "naptar": '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><line x1="3.5" y1="10" x2="20.5" y2="10"/><line x1="8" y1="3" x2="8" y2="7"/><line x1="16" y1="3" x2="16" y2="7"/>',
    "kartyak": '<rect x="3.5" y="7" width="13" height="13" rx="2.5"/><path d="M8 4h10.5A2.5 2.5 0 0 1 21 6.5V17"/>',
    "abc": '<path d="M3.5 18l4-11 4 11M5 14.5h5"/><path d="M15 6v12M15 13c0-1.6 1.1-2.8 2.6-2.8S20 11.4 20 13v2.2c0 1.6-.9 2.8-2.4 2.8S15 16.8 15 15.2"/>',
    "tobb": '<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
    "kereses": '<circle cx="11" cy="11" r="6.5"/><line x1="16" y1="16" x2="20.5" y2="20.5"/>',
    "mento": '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.5"/><path d="M5.6 5.6l3.9 3.9M14.5 14.5l3.9 3.9M18.4 5.6l-3.9 3.9M9.5 14.5l-3.9 3.9"/>',
    "szem": '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="2.8"/><line x1="4" y1="4" x2="20" y2="20"/>',
    "jelzo": '<path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/>',
    "pipa": '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    "ora": '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    "egy": '<circle cx="12" cy="8" r="3.6"/><path d="M5 20c0-3.6 3.2-5.6 7-5.6s7 2 7 5.6"/>',
    "ketto": '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 20c0-3.2 2.7-5 6-5s6 1.8 6 5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 14.6c2.6.2 4.5 1.7 4.5 4.4"/>',
    "toll": '<path d="M4 20l1-4.2L15.8 5a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19z"/>',
    "figyelem": '<path d="M12 3.5l9.5 16.5h-19z"/><line x1="12" y1="10" x2="12" y2="14.5"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/>',
    "tipp": '<path d="M9 18.5h6M10 21h4M12 3a6 6 0 0 0-3.8 10.7c.6.5.9 1.3.9 2.3h5.8c0-1 .3-1.8.9-2.3A6 6 0 0 0 12 3z"/>',
    "kutatas": '<path d="M9 3.5h6M10 3.5v5.8L5.2 18a2 2 0 0 0 1.7 3h10.2a2 2 0 0 0 1.7-3L14 9.3V3.5"/><line x1="7.6" y1="15" x2="16.4" y2="15"/>',
    "nyil": '<path d="M9 6l6 6-6 6"/>',
    "vissza": '<path d="M15 6l-6 6 6 6"/>',
    "fogaskerek": '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
    "csillag": '<path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/>',
    "kulso": '<path d="M14 5h5v5M19 5l-8.5 8.5M11 6H6.5A1.5 1.5 0 0 0 5 7.5v10A1.5 1.5 0 0 0 6.5 19h10a1.5 1.5 0 0 0 1.5-1.5V13"/>',
    "lista": '<line x1="8" y1="7" x2="20" y2="7"/><line x1="8" y1="12" x2="20" y2="12"/><line x1="8" y1="17" x2="20" y2="17"/><circle cx="4.5" cy="7" r=".9" fill="currentColor"/><circle cx="4.5" cy="12" r=".9" fill="currentColor"/><circle cx="4.5" cy="17" r=".9" fill="currentColor"/>',
}
LOGO = ('<svg viewBox="0 0 26 26" aria-hidden="true"{extra}><circle cx="12" cy="15" r="7.5" fill="none" stroke="var(--sapphire)" stroke-width="2"/>'
        '<line x1="5.2" y1="4.55" x2="23.6" y2="11.25" stroke="#b8860b" stroke-width="2" stroke-linecap="round"/>'
        '<circle cx="14.57" cy="7.96" r="1.7" fill="#b8860b"/></svg>')

LOGO_JEL = LOGO.format(extra=' class="jel"')
LOGO_SIMA = LOGO.format(extra="")

NAV = [("index.html", "Kurzus", "konyv", "kurzus"), ("tudastar.html", "Tudástár", "kerdes", "tudastar"),
       ("eszkozok/index.html", "Eszközök", "eszkoz", "eszkozok"), ("programok/index.html", "Programok", "naptar", "programok")]
NAV_FO = [NAV[0], NAV[1], ("praktikak.html", "Praktikák", "tipp", "praktikak"), NAV[2], NAV[3],
          ("ajanlo.html", "Ajánló", "csillag", "ajanlo"), ("ismetles.html", "Ismétlés", "kartyak", "ismetles")]
TOBB = {"ismetles", "kereses", "segitseg", "beallitasok", "forrasok", "tobb"}
# A tudástár részei: saját fülsort kapnak, az alsó sávban a Tudástár alá tartoznak
ALNAV = [("tudastar.html", "Kérdések", "tudastar"), ("praktikak.html", "Praktikák", "praktikak"),
         ("fogalomtar.html", "Fogalmak", "fogalomtar"), ("ajanlo.html", "Ajánló", "ajanlo")]
TUDAS = {k for _, _, k in ALNAV}

FEJ_SZKRIPT = ("(function(){var d=document.documentElement;try{var a=JSON.parse(localStorage.getItem('erinto.v1')||'{}')||{},"
               "b=a.beallitasok||{};d.dataset.tema=b.tema||'auto';if(b.betu)d.setAttribute('data-betu',b.betu);"
               "if(b.diszkret===true){d.setAttribute('data-diszkret','1');document.title='" + NEV + "';}"
               "if(a.kor!==1&&a.kor!==true)d.setAttribute('data-kapu','1');}catch(e){d.setAttribute('data-kapu','1');}})();")

hibak = []
kiirt = []
AVER = "0"


def e(s):
    return html.escape(str(s), quote=True)


def ikon(n):
    return f'<svg class="ikon" viewBox="0 0 24 24" aria-hidden="true">{IK[n]}</svg>'


def norm(s):
    return "".join(c for c in unicodedata.normalize("NFD", str(s).lower()) if unicodedata.category(c) != "Mn")


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", norm(s)).strip("-")


def bekezdesek(szoveg):
    return [re.sub(r"\s*\n\s*", " ", b).strip() for b in re.split(r"\n\s*\n", str(szoveg).strip()) if b.strip()]


def ir(rel, szoveg):
    cel = KI / rel
    cel.parent.mkdir(parents=True, exist_ok=True)
    cel.write_text(szoveg, encoding="utf-8")
    kiirt.append(rel)


def js_json(adat):
    return json.dumps(adat, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")


# ---------------------------------------------------------------- tartalom betöltése

def betolt():
    schema = json.loads((F / "sema" / "lecke.schema.json").read_text(encoding="utf-8"))
    validator = Draft202012Validator(schema)
    bovites = json.loads((F / "melyites.json").read_text(encoding="utf-8"))
    jegyzek = json.loads((F / "forrasjegyzek.json").read_text(encoding="utf-8"))
    pillerek, leckek = [], []
    for n, f in enumerate(sorted((F / "tartalom").glob("p*.yaml")), start=1):
        d = yaml.safe_load(f.read_text(encoding="utf-8"))
        p = d["piller"]
        if p["id"] not in SZIN:
            hibak.append(f"{f.name}: ismeretlen pillér-azonosító {p['id']}")
        pill = {"id": p["id"], "sorrend": n, "cim": p["cim"], "leiras": p["leiras"].strip(), "leckek": []}
        pillerek.append(pill)
        for i, l in enumerate(d["leckek"], start=1):
            lid = l["id"]
            rec = {"id": lid, "slug": l["slug"], "piller": p["id"], "sorrend": i, "cim": l["cim"], "perc": 0,
                   "osszefoglalo": l["osszefoglalo"].strip(), "kulcspontok": [k.strip() for k in l["kulcspontok"]], "szakaszok": []}
            for s in l["szakaszok"]:
                sz = {"cim": s["cim"], "bekezdesek": bekezdesek(s["szoveg"])}
                if "kiemeles" in s:
                    sz["kiemeles"] = {"tipus": s["kiemeles"]["tipus"], "szoveg": s["kiemeles"]["szoveg"].strip()}
                rec["szakaszok"].append(sz)
            if l.get("abrak"):
                rec["abrak"] = [{"cim": a["cim"], "leiras": a["leiras"].strip()} for a in l["abrak"]]
            rec["tevhitek"] = [{"tevhit": t["tevhit"].strip(), "teny": t["teny"].strip()} for t in l["tevhitek"]]
            rec["gyik"] = [{"id": f"{lid}-K{k}", "kerdes": g["k"].strip(), "valasz": g["v"].strip()} for k, g in enumerate(l["gyik"], start=1)]
            gy = l["gyakorlat"]
            rec["gyakorlat"] = {"cim": gy["cim"], "tipus": gy["tipus"], "perc": gy["perc"], "lepesek": [x.strip() for x in gy["lepesek"]]}
            rec["kviz"] = [{"id": f"{lid}-Q{k}", "kerdes": q["k"].strip(), "valaszok": q["v"], "helyes": q["helyes"], "magyarazat": q["m"].strip()}
                           for k, q in enumerate(l["kviz"], start=1)]
            rec["szakember"] = {"mikor": [m.strip() for m in l["szakember"]["mikor"]], "kihez": l["szakember"]["kihez"].strip()}
            rec["fogalmak"] = [{"fogalom": a, "meghatarozas": b.strip()} for a, b in l["fogalmak"]]
            rec["kapcsolodo"] = l["kapcsolodo"]
            rec["forrasok"] = []
            for fr in l["forrasok"]:
                h = fr.split(" | ")[0].strip()
                rec["forrasok"].append({"hivatkozas": h, **jegyzek[h]})
            m = bovites[lid].copy()
            if m["alap"] not in [f["hivatkozas"] for f in rec["forrasok"]]:
                hibak.append(f"{lid}: a kiemelt kutatás hiányzik a lecke forrásai közül")
            rec["forrasok"].extend(m.pop("kiegeszites"))
            for fref in rec["forrasok"]:
                if not re.fullmatch(r"https://[^\s]+", fref["url"]):
                    hibak.append(f"{lid}: hibás forráslink")
            rec["kviz"].append({"id": f"{lid}-Q{len(rec['kviz']) + 1}", **m.pop("kerdes")})
            rec["melyites"] = m
            rec["felulvizsgalva"] = "2026-12-27"
            szoveg = " ".join([rec["osszefoglalo"]] + rec["kulcspontok"] + [b for s in rec["szakaszok"] for b in s["bekezdesek"]]
                              + [s["kiemeles"]["szoveg"] for s in rec["szakaszok"] if "kiemeles" in s]
                              + [t["tevhit"] + " " + t["teny"] for t in rec["tevhitek"]]
                              + [g["kerdes"] + " " + g["valasz"] for g in rec["gyik"]] + rec["gyakorlat"]["lepesek"])
            szoveg += " " + " ".join(m[k] for k in ("cim", "allitas", "eset", "ertelmezes", "feladat"))
            rec["perc"] = max(1, round(len(szoveg.split()) / 180))
            for hiba in validator.iter_errors(rec):
                hibak.append(f"{lid}: séma – {'/'.join(map(str, hiba.path))}: {hiba.message[:110]}")
            rec["_szavak"] = len(szoveg.split())
            pill["leckek"].append(lid)
            leckek.append(rec)

    idk = [l["id"] for l in leckek]
    if len(set(idk)) != len(idk):
        hibak.append("Ismétlődő lecke-azonosító")
    for l in leckek:
        for q in l["kviz"]:
            if not 0 <= q["helyes"] < len(q["valaszok"]):
                hibak.append(f"{q['id']}: a helyes index kívül esik")
            if len(set(q["valaszok"])) != len(q["valaszok"]):
                hibak.append(f"{q['id']}: ismétlődő válasz")
        for k in l["kapcsolodo"]:
            if k not in idk or k == l["id"]:
                hibak.append(f"{l['id']}: hibás kapcsolódó lecke {k}")
        blob = json.dumps(l, ensure_ascii=False)
        if '\\"' in blob:
            hibak.append(f"{l['id']}: egyenes idézőjel a szövegben (használj „ ” jelet)")
        if "  " in blob:
            hibak.append(f"{l['id']}: dupla szóköz")
    return pillerek, leckek


def betolt_lista(nev):
    f = F / nev
    return yaml.safe_load(f.read_text(encoding="utf-8")) if f.exists() else []


def szoveg_ellenor(hol, *szovegek):
    for s in szovegek:
        if not str(s).strip():
            hibak.append(f"{hol}: üres szöveg")
        if '"' in str(s):
            hibak.append(f"{hol}: egyenes idézőjel a szövegben (használj „ ” jelet)")
        if "  " in str(s):
            hibak.append(f"{hol}: dupla szóköz")


def betolt_praktikak(L, eszkozok):
    f = F / "praktikak.yaml"
    if not f.exists():
        return [], []
    d = yaml.safe_load(f.read_text(encoding="utf-8"))
    kat, tippek = d["kategoriak"], d["tippek"]
    kid = [k["id"] for k in kat]
    if len(set(kid)) != len(kid):
        hibak.append("praktikák: ismétlődő kategória-azonosító")
    for k in kat:
        if k["piller"] not in SZIN:
            hibak.append(f"praktikák: a(z) {k['id']} kategória ismeretlen pillérre mutat")
    eid, latott = {x["id"] for x in eszkozok}, set()
    for t in tippek:
        tid = str(t.get("id", "?"))
        if tid in latott or not re.fullmatch(r"[a-z-]+-\d\d", tid):
            hibak.append(f"praktika {tid}: hibás vagy ismétlődő azonosító")
        latott.add(tid)
        if t.get("kat") not in kid or not tid.startswith(str(t.get("kat")) + "-"):
            hibak.append(f"praktika {tid}: hibás kategória")
        if t.get("kinek") not in KINEK:
            hibak.append(f"praktika {tid}: a „kinek” mező egyeni, paros vagy mind lehet")
        t["lecke"] = [t["lecke"]] if isinstance(t.get("lecke"), str) else list(t.get("lecke") or [])
        for x in t["lecke"]:
            if x not in L:
                hibak.append(f"praktika {tid}: ismeretlen lecke {x}")
        if t.get("eszkoz") and t["eszkoz"] not in eid:
            hibak.append(f"praktika {tid}: ismeretlen eszköz {t['eszkoz']}")
        szoveg_ellenor(f"praktika {tid}", t.get("cim", ""), t.get("szoveg", ""), *t.get("lepesek", []))
    for k in kat:
        if not any(t.get("kat") == k["id"] for t in tippek):
            hibak.append(f"praktikák: üres kategória {k['id']}")
    return kat, tippek


def betolt_ajanlo(pillerek):
    f = F / "ajanlo.yaml"
    if not f.exists():
        return [], ""
    d = yaml.safe_load(f.read_text(encoding="utf-8"))
    tetelek, pid, latott, tipusok = d["tetelek"], {p["id"] for p in pillerek}, set(), {t[0] for t in AJ_TIPUS}
    for a in tetelek:
        hol = f"ajánló „{a.get('cim', '?')}”"
        a["id"] = slug(a.get("cim", ""))
        if not a["id"] or a["id"] in latott:
            hibak.append(f"{hol}: hiányzó vagy ismétlődő cím")
        latott.add(a["id"])
        if a.get("tipus") not in tipusok:
            hibak.append(f"{hol}: ismeretlen típus")
        if a.get("nyelv") not in NYELVEK:
            hibak.append(f"{hol}: a nyelv hu vagy en lehet")
        if not a.get("tema"):
            hibak.append(f"{hol}: nincs téma")
        for x in a.get("tema") or []:
            if x not in pid:
                hibak.append(f"{hol}: ismeretlen téma {x}")
        if bool(a.get("url")) == bool(a.get("kereses")):
            hibak.append(f"{hol}: pontosan egy kell az „url” és a „kereses” mező közül")
        if a.get("url") and not re.fullmatch(r"https://[^\s\"<>]+", a["url"]):
            hibak.append(f"{hol}: hibás webcím")
        szoveg_ellenor(hol, a.get("cim", ""), a.get("leiras", ""), a.get("szerzo", "–"), a.get("ev", "–"), *a.get("jelzok", []))
    return tetelek, str(d.get("ellenorizve", ""))


def szep_datum(s):
    try:
        ev, ho, nap = (int(x) for x in str(s).split("-"))
        return f"{ev}. {HONAPOK[ho - 1]} {nap}."
    except (ValueError, IndexError):
        return str(s)


# ---------------------------------------------------------------- oldalkeret

def oldal(cim, torzs, root="", aktiv="", szkriptek=(), body_attr=""):
    teljes = f"{cim} · {NEV}" if cim else f"{NEV} – {JELMONDAT}"
    fo = "".join(f'<a href="{root}{h}"' + (' aria-current="page"' if (k == aktiv or (k == "tudastar" and aktiv == "fogalomtar")) else "")
                 + f">{f}</a>" for h, f, _, k in NAV_FO)
    also = "".join(
        f'<a href="{root}{h}"' + (' aria-current="page"' if (k == aktiv or (k == "tobb" and aktiv in TOBB) or (k == "tudastar" and aktiv in TUDAS)) else "")
        + f">{ikon(i)}<span>{f}</span></a>" for h, f, i, k in NAV + [("menu.html", "Több", "tobb", "tobb")])
    js = "".join(f'<script src="{root}assets/{s}?v={AVER}"></script>\n' for s in ("js/alap.js",) + tuple(szkriptek))
    return f"""<!doctype html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#2c0e18">
<title>{e(teljes)}</title>
<link rel="manifest" href="{root}manifest.webmanifest">
<link rel="icon" href="{root}assets/ikon/ikon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{root}assets/ikon/ikon-180.png">
<link rel="stylesheet" href="{root}assets/css/stilus.css?v={AVER}">
<script>{FEJ_SZKRIPT}</script>
</head>
<body data-root="{root}" data-nev="{e(NEV)}"{body_attr}>
<a class="ugras" href="#tartalom">Ugrás a tartalomra</a>
<div class="kapu" id="kapu" role="dialog" aria-modal="true" aria-labelledby="kapu-cim">
<div class="kapu-doboz">
{LOGO_JEL}
<div class="kapu-kerdes">
<h1 id="kapu-cim">Ez a felület felnőtteknek szól</h1>
<p>Szexuális ismeretterjesztő tartalmat találsz itt, érzéki illusztrációkkal és anatómiai rajzokkal. Elmúltál 18 éves?</p>
<div class="gombsor" style="justify-content:center"><button type="button" class="gomb" data-kapu-igen>Igen, elmúltam</button><button type="button" class="gomb masodlagos" data-kapu-nem>Nem</button></div>
<p class="apro">A válaszodat csak ez az eszköz jegyzi meg.</p>
</div>
<div class="kapu-nem" hidden><h1>Ez az oldal nem neked készült</h1><p>Gyere vissza, ha elmúltál 18 éves.</p></div>
</div>
</div>
<header class="fejlec">
<a class="marka" href="{root}index.html">{LOGO_SIMA}<span>{e(NEV)}</span></a>
<nav class="fonav" aria-label="Fő navigáció">{fo}</nav>
<a class="fej-gomb" href="{root}kereses.html" aria-label="Keresés">{ikon("kereses")}</a>
<a class="fej-gomb sos" href="{root}segitseg.html" aria-label="Segítség és segélyvonalak">{ikon("mento")}</a>
<button type="button" class="fej-gomb" id="elrejt" aria-label="Képernyő elrejtése">{ikon("szem")}</button>
</header>
<main id="tartalom">
{torzs}
</main>
<footer class="lablec">
<p>Ismeretterjesztő tartalom. Vizsgálatot, diagnózist és kezelést nem pótol. <a href="{root}segitseg.html">Sürgős helyzetek és segélyvonalak</a></p>
<p>{e(NEV)} {VERZIO} · <a href="{root}forrasok.html">Források</a> · <a href="{root}beallitasok.html">Beállítások</a></p>
</footer>
<nav class="alsonav" aria-label="Alsó navigáció">{also}</nav>
<div class="takaro" id="takaro" hidden><h2>Jegyzetek</h2><div class="ures"></div><button type="button" class="gomb masodlagos kicsi">Vissza</button></div>
{js}</body>
</html>
"""


def leckesor(l, root, szam=None):
    ik, nev = GYT[l["gyakorlat"]["tipus"]]
    return (f'<li><a class="leckesor p-{SZIN[l["piller"]]}" href="{root}leckek/{l["id"]}.html" data-lecke="{l["id"]}">'
            f'<span class="sorszam">{szam if szam is not None else int(l["id"][1:])}</span>'
            f'<div><h3>{e(l["cim"])}</h3><p>{e(l["osszefoglalo"])}</p>'
            f'<div class="meta">{l["perc"]} perc olvasás · {nev.lower()} gyakorlat</div></div>'
            f'<span class="allapot">{ikon("pipa")}</span><span class="sr allapot-szoveg"></span></a></li>')


def eszkozkartya(es, root, felirat=None):
    ik, nev = GYT[es["tipus"]]
    return (f'<a class="kartya p-{SZIN[es["piller"]]}" href="{root}eszkozok/{es["id"]}.html">'
            f'<span class="cimke p">{ikon(ik)} {e(felirat or nev)}</span><h3>{e(es["cim"])}</h3><p>{e(es["rovid"])}</p></a>')


def programkartya(pr, root):
    ik, nev = GYT[pr["tipus"]]
    return (f'<a class="kartya p-{SZIN[pr["piller"]]}" href="{root}programok/{pr["id"]}.html">'
            f'<span class="cimke p">{ikon(ik)} {e(nev)} · {e(pr["hossz"])}</span><h3>{e(pr["cim"])}</h3><p>{e(pr["rovid"])}</p></a>')


IDEZETEK = json.loads((F / "idezetek.json").read_text(encoding="utf-8"))


def torzs_bekezdes(b, hivatkozasok, forrasok):
    nevek = hivatkozasok.pop(b[:52], [])
    linkek = []
    for nev in nevek:
        f = next(f for f in forrasok if f["hivatkozas"] == nev)
        nev_rovid = nev.split(" ")[0].rstrip(",.")
        ev = re.search(r"\((\d{4})\)", nev)
        cimke = nev_rovid + (" · " + ev[1] if ev else "")
        if nev.startswith("Centers for"): cimke = "CDC"
        if nev.startswith("World Health"): cimke = "WHO"
        if nev.startswith("Nemzeti Népegészségügyi"): cimke = "NNGYK"
        if nev.startswith("CDC •"): cimke = "CDC · " + nev.split()[-1]
        if nev.startswith("Emergency contraception"): cimke = "WHO"
        linkek.append(f'<a class="kutataslink" href="{e(f["url"])}" target="_blank" rel="noopener noreferrer" aria-label="Forrás – {e(nev)}">{e(cimke)} ↗</a>')
    return f'<p>{e(b)} {" ".join(linkek)}</p>'


def hatokor(lid):
    n = int(lid[1:])
    if n >= 49: return "Szerkesztett eset. A hivatkozás az alaplecke hátterére vonatkozik."
    if n in (19,20,27): return "Intézményi ajánlás · az egyéni teendőket az ellátó pontosítja"
    if n in (7,8,11,31): return "Értelmezési modell · egyéni előrejelzésre nem alkalmas"
    if n in (22,24,40): return "Szakmai konszenzus · a feltételek és a célcsoport számítanak"
    if n in (1,25,32): return "Közvetlen mérés · korlátozott általánosíthatóság"
    if n in (33,44): return "Dokumentált lehetőség · gyakoriság nem becsülhető"
    if n in (2,3,5,10,12,34,35): return "Kutatási összegzés · az alapvizsgálatok korlátai érvényesek"
    if n == 48: return "Kísérleti eredmény · rövid távú hatás"
    return "Megfigyelés · önmagában nem igazol ok-okozati kapcsolatot"


def forras_li(f):
    link = e(f["url"])
    return (f'<li><span class="forrastipus">{e(f["statusz"])}</span>'
            f'<a href="{link}" target="_blank" rel="noopener noreferrer">{e(f["hivatkozas"])}</a></li>')


def melyites(l):
    m = l["melyites"]
    alap = next(f for f in l["forrasok"] if f["hivatkozas"] == m["alap"])
    utmutatok = [f for f in l["forrasok"] if f["statusz"] == "Szakmai útmutató"]
    adatok = "".join(forras_li(f) for f in [alap] + utmutatok)
    return f"""<section class="muhely" id="melyites" aria-labelledby="muhely-cim">
    <span class="kiadas">KUTATÁS ÉS GYAKORLAT · {e(l["id"])}</span>
    <h2 id="muhely-cim">{e(m["cim"])}</h2>
    <p class="modszertan">{e(m["modszer"])}</p><p>{e(m["allitas"])}</p>
    <p class="korlat">{e(hatokor(l["id"]))}</p>
    <details class="hatter"><summary>A megállapítás háttere</summary><ul class="forraslista">{adatok}</ul>
    <a href="../forrasok.html#jeloles">Hogyan értelmezzem a forrásokat?</a></details>
    <h3>Mit gondolsz erről a helyzetről?</h3><p>{e(m["eset"])}</p>
    <details class="eset"><summary>Megnézem a magyarázatot</summary><p>{e(m["ertelmezes"])}</p></details>
    <aside class="proba"><h3>Próbáld ki gondolatban</h3><p>{e(m["feladat"])}</p></aside>
    <p class="apro">Szerkesztett példa és választható gyakorlat. A válaszodat nem kell megadnod.</p></section>"""


def alnav(aktiv):
    return ('<nav class="alnav" aria-label="A tudástár részei">'
            + "".join(f'<a href="{h}"' + (' aria-current="page"' if k == aktiv else "") + f">{f}</a>" for h, f, k in ALNAV) + "</nav>")


def tipp_kartya(t, K, L, ES):
    felirat, szuro = KINEK[t["kinek"]]
    lab = []
    if felirat:
        lab.append(f'<span class="cimke">{felirat}</span>')
    if t["lecke"]:
        x = t["lecke"][0]
        lab.append(f'<a href="leckek/{x}.html">Lecke: {e(L[x]["cim"].split(":")[0])}</a>')
    if t.get("eszkoz"):
        lab.append(f'<a href="eszkozok/{t["eszkoz"]}.html">Eszköz: {e(ES[t["eszkoz"]]["cim"])}</a>')
    lista = ""
    if t.get("lepesek"):
        lista = ('<ul class="tipp-lista">'
                 + "".join(f'<li><label><input type="checkbox"><span>{e(x)}</span></label></li>' for x in t["lepesek"]) + "</ul>")
    lecke_attr = f' data-l="{" ".join(t["lecke"])}"' if t["lecke"] else ""
    return (f'<article class="tetel tipp p-{SZIN[K[t["kat"]]["piller"]]}" id="t-{t["id"]}" data-tipp="{t["id"]}" data-kat="{t["kat"]}"'
            f' data-kinek="{szuro}"{lecke_attr} data-jel=""><h3>{e(t["cim"])}</h3><p>{e(t["szoveg"])}</p>{lista}'
            f'<div class="tipp-lab"><span class="tipp-meta">{"".join(lab)}</span><span class="tipp-gombok" data-nem-keres>'
            f'<button type="button" class="jelolo" data-jelol="k" aria-pressed="false" title="Kedvenc">{ikon("csillag")}<span>Kedvenc</span></button>'
            f'<button type="button" class="jelolo" data-jelol="p" aria-pressed="false" title="Kipróbáltam">{ikon("pipa")}<span>Kipróbáltam</span></button>'
            '</span></div></article>')


def lecke_tippek(l, tippek):
    sajat = sorted((t for t in tippek if l["id"] in t["lecke"]), key=lambda t: t["lecke"].index(l["id"]))
    if not sajat:
        return ""
    mutat = [t for t in sajat if not t.get("lepesek")][:5]
    gomb = f"Mind a {len(sajat)} praktika ehhez a leckéhez" if len(sajat) > len(mutat) else "Megnyitás a Praktikák között"
    lista = ('<ul class="tippsor">' + "".join(f'<li><strong>{e(t["cim"])}</strong><span>{e(t["szoveg"])}</span></li>' for t in mutat) + "</ul>") if mutat else ""
    return (f'<section id="praktikak"><h2>Praktikák ehhez a leckéhez</h2>{lista}'
            f'<div class="gombsor"><a class="gomb masodlagos kicsi" href="../praktikak.html?l={l["id"]}">{gomb}</a></div></section>')


def ajanlo_kartya(a):
    jelzok = list(a.get("jelzok") or [])
    if a["nyelv"] == "hu" and "magyarul is megjelent" not in jelzok:
        jelzok.insert(0, "magyar nyelvű")
    cimkek = "".join(f'<span class="cimke">{e(j)}</span>' for j in jelzok)
    if a.get("url"):
        link = (f'<a class="gomb masodlagos kicsi" href="{e(a["url"])}" target="_blank" rel="noopener noreferrer">{ikon("kulso")}'
                '<span>Megnyitás</span><span class="sr"> (új lapon)</span></a>')
    else:
        link = (f'<a class="gomb masodlagos kicsi" href="{KERESO_URL}{quote_plus(a["kereses"])}" target="_blank" rel="noopener noreferrer">'
                f'{ikon("kereses")}<span>Keresés</span><span class="sr"> a weben (új lapon)</span></a>')
    alcim = " · ".join(str(x) for x in (a.get("szerzo"), a.get("ev")) if x)
    return (f'<article class="tetel tipp ajanlat p-{SZIN[a["tema"][0]]}" id="a-{a["id"]}" data-tipus="{a["tipus"]}" data-nyelv="{a["nyelv"]}"'
            f' data-tema="{" ".join(a["tema"])}"><h3>{e(a["cim"])}</h3>' + (f'<p class="szerzo">{e(alcim)}</p>' if alcim else "")
            + f'<p>{e(a["leiras"])}</p><div class="tipp-lab" data-nem-keres><span class="tipp-meta">{cimkek}</span><span class="tipp-gombok">{link}</span></div></article>')


# ---------------------------------------------------------------- oldalak

def lecke_oldal(l, p, elozo, kov, L, eszkozok, tippek, videok):
    root, szin = "../", SZIN[l["piller"]]
    ik, nev = GYT[l["gyakorlat"]["tipus"]]
    r = ['<div class="olvasosav" aria-hidden="true"><span></span></div>', f'<article class="olvaso p-{szin}">',
         f'<p class="morzsa"><a href="{root}pillerek/{p["id"]}.html">{ikon("vissza")} {p["sorrend"]}. pillér: {e(p["cim"])}</a></p>',
         f'<div class="nyitany"><img class="kep" src="../assets/art/{l["id"]}.webp" width="300" height="300" alt=""><div><span class="kiadas">{l["id"]} / {"Alaplecke" if int(l["id"][1:])<=48 else "Esetműhely"}</span><h1>{e(l["cim"])}</h1></div></div>',
         f'<div class="lecke-meta"><span class="cimke">{ikon("ora")} {l["perc"]} perc olvasás</span>'
         f'<span class="cimke">{ikon(ik)} {nev} gyakorlat</span>'
         f'<button type="button" class="gomb masodlagos kicsi" id="konyvjelzo" aria-pressed="false">{ikon("jelzo")}<span>Könyvjelző</span></button></div>',
         f'<p class="osszefoglalo">{e(l["osszefoglalo"])}</p>',
         '<details id="muvek"><summary>Leckegaléria · képek és mozgóképek</summary></details><script type="module" src="../assets/tarlat.mjs"></script>',
         '<nav class="leckeugras" aria-label="A lecke részei"><a href="#kp">Lényeg</a><a href="#melyites">Eset és kutatás</a><a href="#kviz">Kvíz</a><a href="#irodalom">Források</a></nav>',
         '<section class="kartya kulcspontok" aria-labelledby="kp"><h2 id="kp">Kulcspontok</h2><ol>'
         + "".join(f"<li>{e(k)}</li>" for k in l["kulcspontok"]) + "</ol></section>", '<div class="torzs">']
    jeloles = IDEZETEK.get(l["id"], {l["szakaszok"][0]["bekezdesek"][0][:52]:[l["melyites"]["alap"]]}).copy()
    abrak = ABRAK.get(l["id"], [])
    for i, s in enumerate(l["szakaszok"]):
        r.append(f'<h2>{e(s["cim"])}</h2>' + "".join(torzs_bekezdes(b, jeloles, l["forrasok"]) for b in s["bekezdesek"]))
        if "kiemeles" in s:
            kik, knev = KIEM[s["kiemeles"]["tipus"]]
            r.append(f'<aside class="kiemeles {s["kiemeles"]["tipus"]}">{ikon(kik)}<span class="fej">{knev}</span><p>{e(s["kiemeles"]["szoveg"])}</p></aside>')
        for a in abrak:
            if a.get("szakasz", len(l["szakaszok"]) - 1) == i:
                r.append(f'<figure class="abra">{a["svg"]}<figcaption>{e(a["alairas"])}</figcaption></figure>')
    r.append("</div>")

    if jeloles:
        hibak.append(f"{l['id']}: elmozdult forráshivatkozás {list(jeloles)}")
    r.append(atlasz.kepek(l,videok))
    r.append(melyites(l))
    r.append('<section class="kartya ut" id="dontes"></section>')
    r.append('<section id="tevhitek"><h2>Tévhitek</h2>' + "".join(
        f'<details class="tevhit"><summary><span class="jel">Tévhit</span><span>{e(t["tevhit"])}</span></summary>'
        f'<div class="bent"><span class="teny-jel">Tény</span><p>{e(t["teny"])}</p></div></details>' for t in l["tevhitek"]) + "</section>")
    r.append('<section id="gyik"><h2>Gyakori kérdések</h2>' + "".join(
        f'<details><summary>{e(g["kerdes"])}</summary><div class="bent"><p>{e(g["valasz"])}</p></div></details>' for g in l["gyik"]) + "</section>")

    gy = l["gyakorlat"]
    r.append(f'<section class="kartya gyakorlat" id="gyakorlat"><h2>Gyakorlat: {e(gy["cim"])}</h2>'
             f'<div class="lecke-meta"><span class="cimke">{ikon(ik)} {nev}</span><span class="cimke">{ikon("ora")} {gy["perc"]} perc</span></div><ol>'
             + "".join(f'<li><label><input type="checkbox"><span>{e(x)}</span></label></li>' for x in gy["lepesek"]) + "</ol></section>")
    for es in eszkozok:
        if l["id"] in es.get("leckek", []):
            r.append(f'<section>{eszkozkartya(es, root, "Eszköz ehhez a leckéhez")}</section>')
    if lecke_tippek(l, tippek):
        r.append(lecke_tippek(l, tippek))

    kv = ['<section id="kviz"><h2>Kvíz</h2>']
    for n, q in enumerate(l["kviz"], start=1):
        kv.append(f'<div class="kviz-kerdes" data-id="{q["id"]}" data-helyes="{q["helyes"]}"><p class="kviz-k">{n}. {e(q["kerdes"])}</p><div class="kviz-valaszok">'
                  + "".join(f'<button type="button" class="kviz-v" data-i="{i}">{e(v)}</button>' for i, v in enumerate(q["valaszok"]))
                  + f'</div><p class="kviz-magy" hidden>{e(q["magyarazat"])}</p></div>')
    kv.append('<p class="kviz-eredmeny" hidden aria-live="polite"></p>'
              '<button type="button" class="gomb masodlagos kicsi" id="kviz-ujra" hidden>Újra kitöltöm</button></section>')
    r.append("".join(kv))

    r.append('<section class="kartya szakember"><h2>Mikor fordulj szakemberhez</h2><ul>'
             + "".join(f"<li>{e(m)}</li>" for m in l["szakember"]["mikor"])
             + f'</ul><p class="kihez"><strong>Kihez:</strong> {e(l["szakember"]["kihez"])}</p></section>')
    if l["fogalmak"]:
        r.append('<section><h2>Fogalmak</h2><dl class="fogalmak">'
                 + "".join(f'<dt>{e(f["fogalom"])}</dt><dd>{e(f["meghatarozas"])}</dd>' for f in l["fogalmak"]) + "</dl></section>")
    r.append('<section><details class="jegyzet"><summary>Saját jegyzet</summary><div class="bent">'
             '<label class="sr" for="jegyzet">Saját jegyzet ehhez a leckéhez</label><textarea id="jegyzet" maxlength="20000" placeholder="Amit ebből megjegyeznél vagy kipróbálnál"></textarea>'
             '<p class="apro">Csak ezen az eszközön tárolódik.</p></div></details></section>')
    r.append(f'<div class="gombsor"><button type="button" class="gomb" id="kesz-gomb" aria-pressed="false">{ikon("pipa")}<span>Késznek jelölöm</span></button></div>')
    lep = '<nav class="lepteto" aria-label="Előző és következő lecke">'
    if elozo:
        lep += f'<a href="{elozo["id"]}.html"><small>Előző</small>{e(elozo["cim"])}</a>'
    if kov:
        lep += f'<a class="kov" href="{kov["id"]}.html"><small>Következő</small>{e(kov["cim"])}</a>'
    r.append(lep + "</nav>")
    if l["kapcsolodo"]:
        r.append('<section><h2>Kapcsolódó leckék</h2><ul class="leckelista">' + "".join(leckesor(L[k], root) for k in l["kapcsolodo"]) + "</ul></section>")
    r.append('<section id="irodalom"><h2>Források</h2><p class="apro">Szerkesztői forrásellenőrzés · Független szakmai lektorálás még nem történt.</p><details><summary>A lecke teljes jegyzéke</summary><div class="bent"><ul class="forraslista">'
             + "".join(forras_li(f) for f in l["forrasok"])
             + f'</ul><p class="apro">Szerkesztői frissítés: {e(l["felulvizsgalva"])}</p></div></details></section>')
    r.append("</article>")
    return oldal(l["cim"], "\n".join(r), root, "kurzus", ("js/lecke.js","js/utak.js"),
                 f' data-lecke-id="{l["id"]}" data-lecke-cim="{e(l["cim"])}"')


def piller_oldal(p, pillerek, L):
    root = "../"
    i = pillerek.index(p)
    r = [f'<div class="olvaso p-{SZIN[p["id"]]}">', f'<p class="morzsa"><a href="{root}index.html">{ikon("vissza")} Kurzus</a></p>',
         f'<img class="kep fejezet" src="../assets/art/P{i}.webp" width="380" height="380" alt=""><p class="cimke p">{p["sorrend"]}. pillér</p><h1>{e(p["cim"])}</h1><p class="osszefoglalo">{e(p["leiras"])}</p>',
         f'<div data-leckek="{",".join(p["leckek"])}"><div class="sav"><span></span></div><p class="sav-szoveg"></p></div>',
         '<ol class="leckelista">' + "".join(leckesor(L[x], root, n) for n, x in enumerate(p["leckek"], start=1)) + "</ol>",
         '<nav class="lepteto" aria-label="Előző és következő pillér">']
    if i > 0:
        r.append(f'<a href="{pillerek[i - 1]["id"]}.html"><small>Előző pillér</small>{e(pillerek[i - 1]["cim"])}</a>')
    if i < len(pillerek) - 1:
        r.append(f'<a class="kov" href="{pillerek[i + 1]["id"]}.html"><small>Következő pillér</small>{e(pillerek[i + 1]["cim"])}</a>')
    r.append("</nav></div>")
    return oldal(p["cim"], "\n".join(r), root, "kurzus")


def kezdolap(pillerek, leckek, eszkozok, programok, kat, tippek, ajanlo):
    r = [f'<section class="hos"><div><span class="kiadas">ÉRINTŐ 8.5  /  KURZUS  •  18+</span><h1>Test, vágy és kapcsolatok</h1>'
         f'<p class="bev">{len(leckek)} lecke saját esettanulmánnyal, {len(tippek)} praktika, {len(eszkozok)} eszköz és {len(programok)} vezetett program. '
         'Haladj a saját tempódban, vagy indulj el egy kérdésből.</p>'
         '<div class="gombsor"><a class="gomb" href="#kurzus">Témát választok</a><a class="gomb masodlagos" href="kereses.html">Keresés</a></div></div>'
         '<img class="kep portada" src="assets/art/cover.webp" width="1280" height="853" alt=""></section>',
         '<style>\n#tartalom .hos,#salon{background:radial-gradient(ellipse at 90% 15%,#912844,transparent 58%),linear-gradient(120deg,#190d19,#500f2b);color:#fff3e7;padding:clamp(18px,4vw,48px);border-radius:26px;margin:18px 0}\n#tartalom .hos :is(h1,.bev),#salon :is(h2,h3,p,label,summary){color:inherit}\n#tartalom .hos :is(.kiadas,.rozetta),#salon a,#salon small{color:#ffd29b}\n.hos .rozetta circle:first-child{fill:#450e25}\n#salon summary{cursor:pointer;font:1.55rem Georgia;padding:8px 0}\n#salon :is(input,select,button){font:inherit;background:#351527;color:#fff4ea;border:1px solid #bf8387;border-radius:14px;padding:10px;max-width:100%;margin:4px 3px 4px 0}\n#salon button{cursor:pointer}#salon button:hover,#salon button[aria-pressed=true]{background:#ffd39e;color:#32101b}\n#salon :is(article,details){background:#210f1c;color:#ffeedd;border:1px solid #814258;border-radius:18px;padding:14px;overflow-wrap:anywhere;margin:12px 0}\n#salon :is(img,svg,video){width:100%;max-height:420px;object-fit:contain;border-radius:12px}\n#salon .tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,245px),1fr));gap:12px}\n#salon .tiles article{margin:0}#salon h3{font:1.45rem Georgia;margin:12px 0}\nhtml[data-diszkret] #salon,html[data-kapu] #salon{display:none}\n</style>\n<details id="salon"><summary>Éjszakai tárlat\u3000·\u3000Médiatár 18+</summary><div id="collection">Betöltés…</div></details>\n<script type="module">\nconst salon=document.querySelector(\'#salon\')\nsalon.ontoggle=async()=>{if(salon.open)try{await import(\'./assets/media.mjs\')}catch(e){document.querySelector(\'#collection\').textContent=\'A médiatár nem érhető el. Frissítsd az oldalt.\'}}\nif(location.hash===\'#salon\')salon.open=true\n</script>',
         '<div class="gombsor"><a class="gomb" href="utak.html">Saját tanulási út</a><a class="gomb masodlagos" href="utak.html#par">Páros műhely</a><a class="gomb masodlagos" href="ismetles.html">Ismétlés</a></div>',
         '<div class="kartya" id="folytatom" hidden><span class="cimke">Itt tartottál</span><h3 class="folytatom-cim"></h3>'
         '<div class="gombsor" style="margin-bottom:0"><a class="gomb" href="#">Folytatom</a></div></div>',
         '<section class="kartya maitipp" id="maitipp" aria-labelledby="maitipp-fej"><span class="cimke" id="maitipp-fej">Mai praktika</span>'
         '<div aria-live="polite"><h2></h2><p></p></div><div class="gombsor" style="margin-bottom:0">'
         '<button type="button" class="gomb masodlagos kicsi" id="masik-tipp">Másik</button>'
         '<a class="gomb masodlagos kicsi" href="praktikak.html" data-tipp-link>Megnyitás a listában</a></div></section>',
         f'<div class="szakaszfej"><h2 id="kurzus">Kurzus</h2></div><div data-leckek="{",".join(l["id"] for l in leckek)}" style="max-width:26rem">'
         '<div class="sav"><span></span></div><p class="sav-szoveg"></p></div>', '<div class="racs">']
    for p in pillerek:
        r.append(f'<a class="kartya pillerkartya p-{SZIN[p["id"]]}" href="pillerek/{p["id"]}.html" data-leckek="{",".join(p["leckek"])}">'
                 f'<img class="kep panel" src="assets/art/P{p["sorrend"]-1}.webp" width="380" height="380" loading="lazy" alt=""><span class="szam">{p["sorrend"]:02d}</span><h3>{e(p["cim"])}</h3><p>{e(p["leiras"])}</p>'
                 '<div class="sav"><span></span></div><span class="sav-szoveg"></span></a>')
    r.append("</div>")
    if tippek or ajanlo:
        r.append('<div class="szakaszfej"><h2>Praktikák és ajánló</h2></div><div class="racs">'
                 f'<a class="kartya p-zafir" href="praktikak.html"><span class="cimke p">{ikon("tipp")} {len(tippek)} tipp</span><h3>Praktikák</h3>'
                 f'<p>Rövid, kipróbálható tippek {len(kat)} témában, kész mondatokkal és ellenőrzőlistákkal.</p></a>'
                 f'<a class="kartya p-smaragd" href="ajanlo.html"><span class="cimke p">{ikon("csillag")} {len(ajanlo)} ajánlás</span><h3>Ajánló</h3>'
                 '<p>Könyvek, videók, podcastok, weboldalak és magyar segítő helyek, linkkel.</p></a></div>')
    if eszkozok:
        r.append('<a class="kartya" style="display:block;padding:1.5rem;background:linear-gradient(115deg,#260f21,#812a42);color:#fff4ea;border-radius:22px;text-decoration:none" href="eszkozok/labor.html"><small style="letter-spacing:.16em;color:#ffcca7">✧　FELFEDEZŐMŰHELY</small><br><strong style="font:1.8rem Georgia;display:block;margin:.5rem 0">A test belülről　→</strong>3D atlasz · 200 páros téma · 30 napos program · Mozgó ábrák</a><div class="gombsor"><a class="gomb masodlagos" href="eszkozok/labor.html#atlasz">3D atlasz</a><a class="gomb masodlagos" href="eszkozok/labor.html#paros">Páros vágyfelmérő</a><a class="gomb masodlagos" href="eszkozok/labor.html#napok">30 nap kettesben</a><a class="gomb masodlagos" href="beallitasok.html#privat">Privát napló</a></div>')
        r.append(f'<div class="szakaszfej"><h2>Eszközök</h2><a href="eszkozok/index.html">Mind a {len(eszkozok)}</a></div><div class="racs harom">'
                 + "".join(eszkozkartya(x, "") for x in eszkozok[:3]) + "</div>")
    if programok:
        r.append(f'<div class="szakaszfej"><h2>Programok</h2><a href="programok/index.html">Mind a {len(programok)}</a></div><div class="racs">'
                 + "".join(programkartya(x, "") for x in programok[:2]) + "</div>")
    r.append('<section id="konyvjelzok" hidden><div class="szakaszfej"><h2>Könyvjelzők</h2></div><ul></ul></section>')
    return oldal("", "\n".join(r), "", "kurzus", ("adat/tippek.js", "js/maitipp.js") if tippek else ())


def tudastar_oldal(pillerek, leckek):
    P = {p["id"]: p for p in pillerek}
    r = ['<div class="olvaso">' + alnav("tudastar") + "<h1>Kérdések és tévhitek</h1>",
         f'<p class="osszefoglalo">{sum(len(l["gyik"]) + len(l["tevhitek"]) for l in leckek)} kérdés és tévhit a leckékből. Mindegyik válasz alatt ott a lecke, ahol többet olvashatsz róla.</p>',
         '<div class="mezo"><label for="szuro">Keresés a tudástárban</label><input type="search" id="szuro" placeholder="például: síkosító, vágy, szűrés" autocomplete="off"></div>',
         '<div class="chipek" role="group" aria-label="Szűrés típus szerint"><button type="button" class="chip" data-szuro="tipus" data-ertek="" aria-pressed="true">Mind</button>'
         '<button type="button" class="chip" data-szuro="tipus" data-ertek="gyik" aria-pressed="false">Kérdések</button>'
         '<button type="button" class="chip" data-szuro="tipus" data-ertek="tevhit" aria-pressed="false">Tévhitek</button></div>',
         '<div class="chipek" role="group" aria-label="Szűrés pillér szerint"><button type="button" class="chip" data-szuro="piller" data-ertek="" aria-pressed="true">Minden pillér</button>'
         + "".join(f'<button type="button" class="chip" data-szuro="piller" data-ertek="{p["id"]}" aria-pressed="false">{e(p["cim"])}</button>' for p in pillerek)
         + "</div>", '<p class="talalat-szam" id="talalat-szam" aria-live="polite"></p>']
    for l in leckek:
        link = f'<p class="apro">Lecke: <a href="leckek/{l["id"]}.html">{e(l["cim"])}</a> · {e(P[l["piller"]]["cim"])}</p>'
        for g in l["gyik"]:
            r.append(f'<details class="tetel" data-tipus="gyik" data-piller="{l["piller"]}"><summary>{e(g["kerdes"])}</summary>'
                     f'<div class="bent"><p>{e(g["valasz"])}</p>{link}</div></details>')
        for t in l["tevhitek"]:
            r.append(f'<details class="tetel tevhit" data-tipus="tevhit" data-piller="{l["piller"]}"><summary><span class="jel">Tévhit</span><span>{e(t["tevhit"])}</span></summary>'
                     f'<div class="bent"><span class="teny-jel">Tény</span><p>{e(t["teny"])}</p>{link}</div></details>')
    r.append('<p id="nincs-talalat" hidden>Erre nincs találat. Próbáld rövidebb szóval, vagy nézd meg a <a href="kereses.html">teljes keresőt</a>.</p></div>')
    return oldal("Kérdések és tévhitek", "\n".join(r), "", "tudastar", ("js/lista.js",))


def fogalmak_gyujt(leckek):
    fog = {}
    for l in leckek:
        for f in l["fogalmak"]:
            k = f["fogalom"].lower()
            if k in fog:
                fog[k]["leckek"].append(l["id"])
            else:
                fog[k] = {"fogalom": f["fogalom"], "meghatarozas": f["meghatarozas"], "leckek": [l["id"]]}
    return sorted(fog.values(), key=lambda x: norm(x["fogalom"]))


def fogalomtar_oldal(fogalmak, L):
    betuk = []
    for f in fogalmak:
        b = norm(f["fogalom"])[0].upper()
        if b not in betuk:
            betuk.append(b)
    r = ['<div class="olvaso">' + alnav("fogalomtar") + "<h1>Fogalomtár</h1>", f'<p class="osszefoglalo">{len(fogalmak)} fogalom rövid magyarázattal.</p>',
         '<div class="mezo"><label for="szuro">Keresés a fogalmak között</label><input type="search" id="szuro" autocomplete="off"></div>',
         '<nav class="betusor" aria-label="Ugrás betűre">' + "".join(f'<a href="#b-{b}">{b}</a>' for b in betuk) + "</nav>",
         '<p class="talalat-szam" id="talalat-szam" aria-live="polite"></p>']
    for b in betuk:
        r.append(f'<section data-csoport id="b-{b}"><h2>{b}</h2><dl class="fogalmak">')
        for f in fogalmak:
            if norm(f["fogalom"])[0].upper() == b:
                linkek = ", ".join(f'<a href="leckek/{x}.html">{e(L[x]["cim"])}</a>' for x in f["leckek"])
                r.append(f'<div class="tetel" id="f-{slug(f["fogalom"])}"><dt>{e(f["fogalom"])}</dt><dd>{e(f["meghatarozas"])}'
                         f'<br><span class="apro">Lecke: {linkek}</span></dd></div>')
        r.append("</dl></section>")
    r.append('<p id="nincs-talalat" hidden>Erre nincs találat.</p></div>')
    return oldal("Fogalomtár", "\n".join(r), "", "fogalomtar", ("js/lista.js",))


def praktikak_oldal(kat, tippek, L, eszkozok):
    K, ES = {k["id"]: k for k in kat}, {x["id"]: x for x in eszkozok}
    db = {k["id"]: sum(1 for t in tippek if t["kat"] == k["id"]) for k in kat}
    cimek = {x: L[x]["cim"] for t in tippek for x in t["lecke"]}
    r = ['<div class="olvaso">' + alnav("praktikak") + "<h1>Praktikák</h1>",
         f'<p class="osszefoglalo">{len(tippek)} rövid, kipróbálható tipp {len(kat)} témában, kész mondatokkal és ellenőrzőlistákkal.</p>',
         '<div class="szurosor ket"><div class="mezo"><label for="szuro">Keresés</label>'
         '<input type="search" id="szuro" placeholder="például: síkosító" autocomplete="off" aria-label="Keresés a praktikák között"></div>'
         '<div class="mezo"><label for="pr-kat">Téma</label><select id="pr-kat" data-szuro="kat"><option value="">Minden téma</option>'
         + "".join(f'<option value="{k["id"]}">{e(k["cim"])} ({db[k["id"]]})</option>' for k in kat) + "</select></div></div>",
         '<div class="chipek" role="group" aria-label="Szűrők">'
         '<button type="button" class="chip" data-szuro="kinek" data-ertek="egyeni" aria-pressed="false">Egyedül</button>'
         '<button type="button" class="chip" data-szuro="kinek" data-ertek="paros" aria-pressed="false">Párban</button>'
         f'<button type="button" class="chip ikonos" data-szuro="jel" data-ertek="k" aria-pressed="false">{ikon("csillag")}<span>Kedvencek <span data-szam="k"></span></span></button>'
         f'<button type="button" class="chip ikonos" data-szuro="jel" data-ertek="p" aria-pressed="false">{ikon("pipa")}<span>Kipróbált <span data-szam="p"></span></span></button></div>',
         '<p class="szuro-jelzes" id="lecke-szuro" hidden><span>Szűrés leckére: <strong></strong></span> <a href="praktikak.html">Minden praktika</a></p>',
         '<div class="talalatsor"><p class="talalat-szam" id="talalat-szam" data-egyseg="praktika" aria-live="polite"></p>'
         '<button type="button" class="gomb masodlagos kicsi" id="veletlen">Véletlen praktika</button></div>']
    for k in kat:
        r.append(f'<section data-csoport id="k-{k["id"]}"><h2>{e(k["cim"])}</h2>'
                 + "".join(tipp_kartya(t, K, L, ES) for t in tippek if t["kat"] == k["id"]) + "</section>")
    r.append('<p id="nincs-talalat" hidden>Erre nincs találat. Próbáld rövidebb szóval, vagy kapcsold ki a szűrőket.</p>')
    r.append('<p class="apro">Mindegyik praktika alatt ott a lecke, amely a hátterét adja. A csillaggal a kedvenceidet, a pipával a kipróbáltakat jelölheted, '
             'a jelölés csak ezen az eszközön tárolódik. '
             'A praktikák ismeretterjesztő tanácsok. Ha valami fáj vagy tartósan nem működik, a <a href="segitseg.html">Segítség</a> oldal megmutatja, kihez fordulj.</p>')
    r.append(f'<script type="application/json" id="lecke-cimek">{js_json(cimek)}</script></div>')
    return oldal("Praktikák", "\n".join(r), "", "praktikak", ("js/praktikak.js", "js/lista.js"))


def ajanlo_oldal(ajanlo, ellenorizve, pillerek):
    temak = [p for p in pillerek if any(p["id"] in a["tema"] for a in ajanlo)]
    r = ['<div class="olvaso">' + alnav("ajanlo") + "<h1>Ajánló</h1>",
         f'<p class="osszefoglalo">{len(ajanlo)} könyv, videó, podcast, weboldal és magyar segítő hely azoknak, akik egy-egy témában továbbmennének.</p>',
         '<details><summary>A linkekről és a nyelvről</summary><div class="bent"><p>A legtöbb forrás angol nyelvű, a magyarul is elérhetőket címke jelzi.</p>'
         f'<p>A „Megnyitás” gomb ellenőrzött címre visz (az ellenőrzés napja: {e(szep_datum(ellenorizve))}). Ahol „Keresés” áll, ott biztos címet nem találtunk, '
         'ezért a gomb egy keresőt nyit meg a megfelelő kifejezéssel. Minden link új lapon nyílik.</p></div></details>',
         '<div class="szurosor harom"><div class="mezo"><label for="szuro">Keresés az ajánlóban</label>'
         '<input type="search" id="szuro" placeholder="például: vágy, podcast, szűrés" autocomplete="off"></div>'
         '<div class="mezo"><label for="aj-tipus">Típus</label><select id="aj-tipus" data-szuro="tipus"><option value="">Minden típus</option>'
         + "".join(f'<option value="{t}">{egy} ({sum(1 for a in ajanlo if a["tipus"] == t)})</option>' for t, _, egy in AJ_TIPUS if any(a["tipus"] == t for a in ajanlo))
         + '</select></div><div class="mezo"><label for="aj-tema">Téma</label><select id="aj-tema" data-szuro="tema"><option value="">Minden téma</option>'
         + "".join(f'<option value="{p["id"]}">{e(p["cim"])}</option>' for p in temak) + "</select></div></div>",
         '<div class="chipek" role="group" aria-label="Szűrés nyelv szerint">'
         '<button type="button" class="chip" data-szuro="nyelv" data-ertek="hu" aria-pressed="false">Magyarul is elérhető</button></div>',
         '<p class="talalat-szam" id="talalat-szam" data-egyseg="tétel" aria-live="polite"></p>']
    for t, cim, _ in AJ_TIPUS:
        lista = [a for a in ajanlo if a["tipus"] == t]
        if lista:
            r.append(f'<section data-csoport id="cs-{t}"><h2>{cim}</h2>' + "".join(ajanlo_kartya(a) for a in lista) + "</section>")
    r.append('<p id="nincs-talalat" hidden>Erre nincs találat. Próbáld rövidebb szóval, vagy kapcsold ki a szűrőket.</p>')
    r.append('<p class="apro">Az ajánlott tartalmak külső oldalak, a szerzőik felelnek értük. A weboldalak címe és tartalma idővel változhat. '
             'A linkre kattintva a céloldal nem kapja meg, honnan érkeztél.</p></div>')
    return oldal("Ajánló", "\n".join(r), "", "ajanlo", ("js/lista.js",))


def forrasok_oldal(pillerek, L):
    n = len({f["hivatkozas"] for l in L.values() for f in l["forrasok"]})
    r = ['<div class="olvaso"><h1>Források</h1>',
         f'<p class="osszefoglalo">{n} forrás, leckénként. A leckék kiemelt megállapításai mellett közvetlenül elérheted a kapcsolódó forrást.</p>',
         """<section class="kartya" id="jeloles"><h2>Mit ellenőriztünk?</h2>
         <p>2026. december 27. · A forrásazonosítás nem független orvosi lektorálás. A linkek egy része csak kivonatot vagy kiadói adatlapot nyit meg.</p>
         <dl><dt>Megnyitott rekord</dt><dd>A közleményhez vagy kiadványhoz tartozó oldalon olvasható adatok voltak elérhetők.</dd>
         <dt>Bibliográfiai találat</dt><dd>A címet keresőben vagy katalógusban azonosítottuk. A teljes szöveg és a link működése nem minden esetben volt ellenőrizhető.</dd>
         <dt>Háttéroldal</dt><dd>A kapcsolódó mű, témakör vagy másik kiadás oldala. A konkrét fejezethez szükség lehet az eredeti kiadásra.</dd>
         <dt>Szakmai útmutató</dt><dd>A gyakorlati kérdéshez kiválasztott intézményi vagy segítői tájékoztató. Az ellátás országonként eltérhet.</dd></dl>
         <h3>Mekkora súlyt adjak egy eredménynek?</h3>
         <p>A kutatás típusa önmagában kevés a bizonyosság megítéléséhez. Először nézd meg, kiket kérdeztek, milyen eredményt mértek és mihez viszonyították.</p>
         <details><summary>Modell vagy esettanulmány</summary><p>Ezek segíthetnek magyarázatot vagy lehetséges veszélyt felismerni. Egyetlen esetből gyakoriságot becsülni olyan lenne, mintha csak a számlálót ismernénk, a nevezőt nem.</p></details>
         <details><summary>Felmérés vagy követés</summary><p>Az egyszeri felmérés együttjárást mutathat. A követés az időrendet is segít megérteni, de a lemorzsolódás és más tényezők torzíthatják a képet.</p></details>
         <details><summary>Kísérlet vagy összesítés</summary><p>Egy jól tervezett kísérlet erősebb érvet adhat az okság mellett a vizsgált feltételek között. Egy metaanalízis ereje attól függ, mennyire megbízhatók és összehasonlíthatók az alapjául szolgáló vizsgálatok.</p></details></section>"""]
    for p in pillerek:
        r.append(f'<h2>{p["sorrend"]}. {e(p["cim"])}</h2>')
        for x in p["leckek"]:
            l = L[x]
            r.append(f'<details><summary>{e(l["cim"])}</summary><div class="bent"><a href="leckek/{l["id"]}.html#melyites">A lecke esete és kutatása</a><ul class="forraslista">'
                     + "".join(forras_li(f) for f in l["forrasok"]) + "</ul></div></details>")
    r.append("</div>")
    return oldal("Források", "\n".join(r), "", "forrasok")


SURGOS = [
    ("Négy óránál tovább tartó, fájdalmas merevedés", "Azonnal sürgősségi osztály. A pangó vér órák alatt maradandó kárt okoz."),
    ("Hirtelen, erős herefájdalom", "Herecsavarodás lehet. Hat órán belül műteni kell, ezért azonnal indulj."),
    ("Roppanás és éles fájdalom a merev péniszen, utána gyors duzzanat", "A barlangos test szakadása. Sürgős műtétet igényel."),
    ("HIV-kockázattal járó együttlét", "A megelőző kezelést 72 órán belül kell elkezdeni. Infektológiai ügyelet vagy sürgősségi osztály."),
    ("Védekezés nélküli együttlét, ha nem szeretnétek terhességet", "A sürgősségi tabletta fajtától függően 72 vagy 120 óráig, a réz spirál öt napig alkalmazható. Minél előbb, annál jobb."),
    ("Szexuális erőszak", "Orvosi ellátás 72 órán belül, a sérülések, a fertőzések és a terhesség megelőzése miatt. Az Áldozatsegítő Vonal éjjel-nappal segít."),
    ("Beszorult tárgy a végbélben vagy a hüvelyben", "Ne próbáld erővel eltávolítani. A sürgősségi osztályon ez rutinellátás."),
    ("Erős fájdalom, láz vagy erős vérzés együttlét után", "Ügyelet vagy sürgősségi osztály."),
]
TELEFON = [
    ("Mentők, rendőrség, tűzoltók", "Életveszély vagy azonnali segítség", "112", "112"),
    ("Áldozatsegítő Vonal", "Bűncselekmény áldozatainak. Ingyenes, éjjel-nappal hívható.", "06 80 225 225", "+3680225225"),
    ("NANE segélyvonal", "Bántalmazott nőknek és gyerekeknek. Ingyenes, az ügyeleti idő a nane.hu oldalon található.", "06 80 505 101", "+3680505101"),
    ("Kríziskezelő és Információs Telefonszolgálat", "Kapcsolati erőszak és emberkereskedelem esetén. Ingyenes.", "06 80 205 520", "+3680205520"),
    ("Lelki elsősegély", "Krízisben, bármilyen témában. Ingyenes, éjjel-nappal hívható.", "116 123", "116123"),
    ("Háttér Társaság lelkisegély-szolgálata", "LMBTQ embereknek és hozzátartozóiknak. Ingyenes, naponta 18 és 23 óra között.", "137 37", "13737"),
]
SZAKEMBEREK = [
    ("Háziorvos", "Első lépés, ha nem tudod, hova fordulj. Laborvizsgálatot kér, átnézi a gyógyszereidet, beutal."),
    ("Urológus, andrológus", "Merevedés, magömlés, here, prosztata, férfi hormonok, fájdalom. Beutaló nélkül felkereshető."),
    ("Nőgyógyász", "Fájdalom, szárazság, vérzés, fogamzásgátlás, változókor. Beutaló nélkül felkereshető."),
    ("Bőr- és nemibeteg-gondozó", "Fertőzések szűrése és kezelése. Beutaló nélkül felkereshető."),
    ("Endokrinológus", "Hormonális eltérések."),
    ("Medencefenék-gyógytornász", "Izomfeszülés, vaginizmus, szülés utáni állapot, a medencefenék erősítése és lazítása mindkét nemnél."),
    ("Szexuálpszichológus, szexuálterapeuta", "Vágy, szorongás, orgazmus, szégyen, kényszeres viselkedés. Egyénnel és párral is dolgozik."),
    ("Párterapeuta", "Ha a szexuális gond a kapcsolat egészéből fakad."),
    ("Pszichiáter", "Ha depresszió, szorongásos zavar vagy a gyógyszerelés a kérdés."),
]


def segitseg_oldal(pillerek, L):
    r = ['<div class="olvaso"><h1>Segítség</h1>',
         '<p class="osszefoglalo">Sürgős helyzetek, segélyvonalak, és az, hogy mivel melyik szakemberhez érdemes fordulni.</p>',
         '<h2>Amikor órák számítanak</h2>']
    r += [f'<aside class="kiemeles figyelem">{ikon("figyelem")}<span class="fej">{e(c)}</span><p>{e(s)}</p></aside>' for c, s in SURGOS]
    r.append("<h2>Segélyvonalak</h2>")
    r += [f'<div class="telefon"><strong>{e(n)}</strong><span>{e(le)}</span><a href="tel:{t}">{e(sz)}</a></div>' for n, le, sz, t in TELEFON]
    r.append('<p class="apro">A számok 2026 decemberében ellenőrzött adatok. A szolgálatok ügyeleti ideje változhat.</p>')
    r.append("<h2>Ki mivel foglalkozik</h2><dl class=\"fogalmak\">" + "".join(f"<dt>{e(a)}</dt><dd>{e(b)}</dd>" for a, b in SZAKEMBEREK) + "</dl>")
    r.append("<h2>Témák szerint: mikor kell szakember</h2>")
    for p in pillerek:
        r.append(f'<h3>{p["sorrend"]}. {e(p["cim"])}</h3>')
        for x in p["leckek"]:
            l = L[x]
            r.append(f'<details><summary>{e(l["cim"])}</summary><div class="bent"><ul>' + "".join(f"<li>{e(m)}</li>" for m in l["szakember"]["mikor"])
                     + f'</ul><p><strong>Kihez:</strong> {e(l["szakember"]["kihez"])}</p><p class="apro"><a href="leckek/{x}.html">A teljes lecke</a></p></div></details>')
    r.append("</div>")
    return oldal("Segítség", "\n".join(r), "", "segitseg")


def beallitasok_oldal():
    t = f"""<div class="olvaso" id="beallitasok"><h1>Beállítások</h1>
<section class="kartya"><h2>Megjelenés</h2><label for="tema">Színséma</label>
<select id="tema"><option value="auto">A rendszer szerint</option><option value="vilagos">Világos</option><option value="sotet">Sötét</option></select></section>
<section class="kartya"><h2>Betűméret</h2><div class="chipek" role="group" aria-label="Betűméret">
<button type="button" class="chip" data-betu-ertek="kicsi">Kisebb</button><button type="button" class="chip" data-betu-ertek="">Alap</button><button type="button" class="chip" data-betu-ertek="nagy">Nagyobb</button></div></section>
<section class="kartya"><h2>Diszkrét mód</h2>
<label class="pipa"><input type="checkbox" id="diszkret"><span>A borítók és az atlasz rajzai rejtve maradnak. A böngészőfülön csak az „{e(NEV)}” név látszik, a lecke címe nem.</span></label>
<p class="apro">A fejlécben lévő szem ikon bármikor egy semleges, üres jegyzetlapot tesz az oldal elé. A leckék webcíme csak sorszámot tartalmaz.</p></section>
<section id="privat" class="kartya"><h2>Privát napló</h2>
<p>Ez az egy lap titkosítva marad a böngésződben. A régi közérzetnapló és a leckejegyzetek külön maradnak. A fájlmentés nem tartalmazza ezt a lapot vagy a médiatár válogatását. A teljes törlés mindkettőt eltávolítja.</p>
<p>Legalább 12 karakteres jelszót használj. Elveszett jelszót nem tudunk pótolni. Lapváltáskor és öt perc tétlenség után a napló mentés nélkül bezárul.</p>
<label>Jelszó a megnyitáshoz és a mentéshez<input id="kulcs" type="password" autocomplete="off"></label>
<button id="nyitas" class="gomb">Új lap vagy megnyitás</button>
<p id="allapot" role="status"></p><div id="szerkeszto" hidden>
<label>Privát feljegyzés<textarea id="lap" rows="9" maxlength="40000" spellcheck="false" autocomplete="off"></textarea></label>
<label>Írd be újra a fenti jelszót<input id="megerosit" type="password" autocomplete="off"></label>
<div class="gombsor"><button id="zaras" class="gomb">Mentés és zárolás</button><button id="eldob" class="gomb masodlagos">Bezárás mentés nélkül</button></div></div></section>
<section class="kartya"><h2>Adataid</h2><p id="adat-osszesito"></p>
<p class="apro">Minden adat csak ezen az eszközön, a böngésző tárolójában van. Fiók, szerver és látogatásmérés nincs. Ha törlöd a böngésző adatait, ezek is törlődnek, ezért érdemes időnként fájlba menteni.</p>
<p class="apro">A jegyzetek és a napló érzékeny adatok: aki ezt az eszközt és böngészőt használja, láthatja őket, és az előzményekben az oldal webcíme is megmarad. Közös eszközön használj privát ablakot, vagy a végén töröld az adatokat.</p>
<label for="jelszo">Jelszó a fájlhoz (opcionális)</label>
<input id="jelszo" type="password" autocomplete="off" aria-describedby="jelszo-sugo">
<p id="jelszo-sugo" class="apro">Titkosításhoz adj meg legalább 12 karaktert. Visszatöltés előtt ide írd be ugyanazt a jelszót. Elfelejtett jelszó esetén a fájl nem állítható helyre. Üresen hagyva olvasható fájl készül. A böngésző helyi adatait ez nem titkosítja.</p>
<p id="muvelet" role="status"></p><div class="gombsor"><button type="button" class="gomb masodlagos" id="export">Mentés fájlba</button>
<label class="gomb masodlagos">Visszatöltés fájlból<input type="file" id="import" accept="application/json,.json" class="sr"></label>
<button type="button" class="gomb veszely" id="torles">Minden adat törlése</button></div></section>
<section class="kartya"><h2>Offline működés</h2><p>A teljes csomag sikeres letöltése után az oldal internet nélkül is működik. Telefonon a böngésző menüjéből a kezdőképernyőre teheted.</p>
<div class="gombsor"><button type="button" class="gomb masodlagos" id="gyorsitotar">Offline tár frissítése</button></div><p role="status" id="offline-allapot"></p></section>
<section class="kartya"><h2>Névjegy</h2><p>{e(NEV)} {VERZIO}. Ismeretterjesztő tartalom felnőtteknek. Vizsgálatot, diagnózist és kezelést nem pótol.</p>
<p class="apro">A tartalmat szakember nem lektorálta. A források a <a href="forrasok.html">Források</a> oldalon találhatók.</p></section></div>"""
    return oldal("Beállítások", t, "", "beallitasok", ("js/mentes.js", "js/beallitasok.js", "js/privat.js"))


def menu_oldal():
    elemek = [("utak.html","ketto","Saját út és páros műhely","Önértékelés, beszélgetőkártyák és közös témák"), ("praktikak.html", "tipp", "Praktikák", "Rövid, kipróbálható tippek, kész mondatok, ellenőrzőlisták"),
              ("ajanlo.html", "csillag", "Ajánló", "Könyvek, videók, podcastok, weboldalak, magyar segítő helyek"),
              ("ismetles.html", "kartyak", "Ismétlés", "Időzített ismétlés a kvízkérdésekből és a tévhitekből"),
              ("fogalomtar.html", "abc", "Fogalomtár", "Minden szakszó rövid magyarázattal"),
              ("kereses.html", "kereses", "Keresés", "Leckék, kérdések, praktikák, fogalmak, eszközök egy helyen"),
              ("segitseg.html", "mento", "Segítség", "Sürgős helyzetek, segélyvonalak, szakemberek"),
              ("forrasok.html", "lista", "Források", "A leckék mögötti kutatások és irányelvek"),
              ("beallitasok.html", "fogaskerek", "Beállítások", "Betűméret, diszkrét mód, adatok mentése és törlése")]
    t = '<div class="olvaso"><h1>Több</h1><div class="racs">' + "".join(
        f'<a class="kartya" href="{h}"><h3>{ikon(i)} {c}</h3><p>{le}</p></a>' for h, i, c, le in elemek) + "</div></div>"
    return oldal("Több", t, "", "tobb")


def ismetles_oldal():
    t = ('<div class="olvaso"><h1>Ismétlés</h1><p class="osszefoglalo">Rövid körök a kvízkérdésekből és a tévhitekből. '
         'Amit tudsz, az egyre ritkábban jön elő, amit elrontasz, az hamar visszatér.</p>'
         '<div id="ismetles"><noscript><p>Az ismétléshez JavaScript kell.</p></noscript></div></div>')
    return oldal("Ismétlés", t, "", "ismetles", ("adat/ismetles.js", "js/ismetles.js"))


def kereses_oldal():
    t = ('<div class="olvaso"><h1>Keresés</h1><div class="mezo"><label for="kereso">Keresés minden tartalomban</label>'
         '<input type="search" id="kereso" autocomplete="off" placeholder="például: óvszer, orgazmus, féltékenység, podcast"></div>'
         '<p class="talalat-szam" id="kereses-allapot" aria-live="polite"></p><div id="talalatok" class="racs" style="grid-template-columns:1fr"></div>'
         '<noscript><p>A kereséshez JavaScript kell.</p></noscript></div>')
    return oldal("Keresés", t, "", "kereses", ("adat/kereso.js", "js/kereses.js"))


def eszkoz_index(eszkozok):
    r = ['<h1>Eszközök</h1><p class="osszefoglalo" style="max-width:44rem">Interaktív segédeszközök a leckékhez. Amit beírsz, csak ezen az eszközön tárolódik.</p>']
    r.append('<a class="kartya" style="display:block;padding:1.5rem;background:linear-gradient(115deg,#260f21,#812a42);color:#fff4ea;border-radius:22px;text-decoration:none" href="labor.html"><small style="letter-spacing:.16em;color:#ffcca7">✧　FELFEDEZŐMŰHELY</small><br><strong style="font:1.8rem Georgia;display:block;margin:.5rem 0">A test belülről　→</strong>3D atlasz · 200 páros téma · 30 napos program · Mozgó ábrák</a><div class="gombsor"><a class="gomb masodlagos" href="labor.html#atlasz">3D atlasz</a><a class="gomb masodlagos" href="labor.html#paros">Páros vágyfelmérő</a></div>')
    for tip, cim in (("paros", "Páros eszközök"), ("egyeni", "Egyéni eszközök")):
        lista = [x for x in eszkozok if x["tipus"] == tip]
        if lista:
            r.append(f'<div class="szakaszfej"><h2>{cim}</h2></div><div class="racs harom">' + "".join(eszkozkartya(x, "../") for x in lista) + "</div>")
    return oldal("Eszközök", "\n".join(r), "../", "eszkozok")


def eszkoz_oldal(es, L):
    root = "../"
    ik, nev = GYT[es["tipus"]]
    r = [f'<div class="olvaso p-{SZIN[es["piller"]]}">', f'<p class="morzsa"><a href="index.html">{ikon("vissza")} Eszközök</a></p>',
         f'<h1>{e(es["cim"])}</h1>', f'<div class="eszkozfej"><span class="cimke p">{ikon(ik)} {nev}</span><span class="cimke">{ikon("ora")} {e(es["ido"])}</span></div>']
    r += [f"<p>{e(b)}</p>" for b in bekezdesek(es["bevezeto"])]
    r.append('<div id="eszkoz"><noscript><p>Ehhez az eszközhöz JavaScript kell.</p></noscript></div>')
    r.append(f'<script type="application/json" id="eszkoz-adat">{js_json(es.get("adat", {}))}</script>')
    if es.get("megjegyzes"):
        r.append(f'<p class="apro">{e(es["megjegyzes"])}</p>')
    if es.get("leckek"):
        r.append('<section><h2>Kapcsolódó leckék</h2><ul class="leckelista">' + "".join(leckesor(L[x], root) for x in es["leckek"]) + "</ul></section>")
    r.append("</div>")
    return oldal(es["cim"], "\n".join(r), root, "eszkozok", (f'js/eszkozok/{es["id"]}.js',))


def program_index(programok):
    r = ['<h1>Programok</h1><p class="osszefoglalo" style="max-width:44rem">Többhetes, lépésekre bontott programok. A leckékre és az eszközökre épülnek, a saját tempótokban haladhattok.</p>',
         '<div class="racs">' + "".join(programkartya(x, "../") for x in programok) + "</div>"]
    return oldal("Programok", "\n".join(r), "../", "programok")


def program_oldal(pr):
    root = "../"
    ik, nev = GYT[pr["tipus"]]
    r = [f'<div class="olvaso p-{SZIN[pr["piller"]]}" data-program="{pr["id"]}">', f'<p class="morzsa"><a href="index.html">{ikon("vissza")} Programok</a></p>',
         f'<h1>{e(pr["cim"])}</h1>', f'<div class="eszkozfej"><span class="cimke p">{ikon(ik)} {nev}</span><span class="cimke">{ikon("naptar")} {e(pr["hossz"])}</span></div>']
    r += [f"<p>{e(b)}</p>" for b in bekezdesek(pr["bevezeto"])]
    if pr.get("szabalyok"):
        r.append('<section class="kartya"><h2>Mielőtt elkezded</h2><ul>' + "".join(f"<li>{e(x)}</li>" for x in pr["szabalyok"]) + "</ul></section>")
    r.append('<div class="sav program-sav"><span></span></div><p class="sav-szoveg program-sav-szoveg"></p><p class="apro" id="program-kezdes"></p>')
    for i, sz in enumerate(pr["szakaszok"]):
        r.append(f'<section class="kartya program-het"><h2>{e(sz["cim"])}</h2><p class="cel">{e(sz["cel"])}</p><ul>')
        for j, fe in enumerate(sz["feladatok"]):
            link = f' <a href="{root}{e(fe["link"])}">{e(fe.get("linkszoveg", "Megnyitás"))}</a>' if fe.get("link") else ""
            r.append(f'<li><label><input type="checkbox" data-f="{i}-{j}"><span><strong>{e(fe["cim"])}</strong><small>{e(fe["leiras"])}{link}</small></span></label></li>')
        r.append("</ul></section>")
    r.append('<div class="gombsor"><button type="button" class="gomb masodlagos" id="program-ujra">Újrakezdem</button></div></div>')
    return oldal(pr["cim"], "\n".join(r), root, "programok", ("js/program.js",))


# ---------------------------------------------------------------- futtatás

def general():
    global AVER
    pillerek, leckek = betolt()
    L = {l["id"]: l for l in leckek}
    P = {p["id"]: p for p in pillerek}
    eszkozok = betolt_lista("eszkozok.yaml") or []
    programok = betolt_lista("programok.yaml") or []
    kat, tippek = betolt_praktikak(L, eszkozok)
    muhely.bovit(P,L,kat,tippek,programok)
    leckek = list(L.values())
    ajanlo, ellenorizve = betolt_ajanlo(pillerek)
    videok = {v["id"]:v for v in ajanlo if v["tipus"]=="video" and v.get("url")}
    for es in eszkozok:
        for x in es.get("leckek", []):
            if x not in L:
                hibak.append(f"eszköz {es['id']}: ismeretlen lecke {x}")
        if not (KI / "assets" / "js" / "eszkozok" / f"{es['id']}.js").exists():
            hibak.append(f"eszköz {es['id']}: hiányzik az assets/js/eszkozok/{es['id']}.js")
    for pr in programok:
        for sz in pr["szakaszok"]:
            for fe in sz["feladatok"]:
                cel = fe.get("link", "").split("#")[0]
                if cel and not (cel.startswith("leckek/") and cel[7:-5] in L) and not (cel.startswith("eszkozok/") and cel[9:-5] in {x["id"] for x in eszkozok}):
                    hibak.append(f"program {pr['id']}: hibás link {cel}")

    statisztika = [(l["id"], l.pop("_szavak"), l["perc"], l["cim"]) for l in leckek]

    # adatfájlok
    fogalmak = fogalmak_gyujt(leckek)
    tartalom = {"meta": {"nev": NEV, "nyelv": "hu", "verzio": VERZIO, "megszolitas": "tegező", "celkozonseg": "felnőttek (18+)",
                         "megjegyzes": "Ismeretterjesztő tartalom. Nem helyettesít orvosi vagy pszichológiai vizsgálatot."},
                "pillerek": pillerek, "leckek": leckek}
    ir("tartalom/tartalom.json", json.dumps(tartalom, ensure_ascii=False, indent=1) + "\n")
    ir("tartalom/fogalomtar.json", json.dumps(fogalmak, ensure_ascii=False, indent=1) + "\n")
    ir("tartalom/praktikak.json", json.dumps({"kategoriak": kat, "tippek": tippek}, ensure_ascii=False, indent=1) + "\n")
    ir("tartalom/ajanlo.json", json.dumps({"ellenorizve": ellenorizve, "tetelek": ajanlo}, ensure_ascii=False, indent=1) + "\n")

    kereso = []
    for l in leckek:
        kereso.append({"t": "lecke", "c": l["cim"], "u": f"leckek/{l['id']}.html",
                       "s": " ".join([l["osszefoglalo"]] + l["kulcspontok"] + [s["cim"] for s in l["szakaszok"]] + [l["melyites"][k] for k in ("cim", "allitas", "eset", "modszer")])})
        kereso += [{"t": "kerdes", "c": g["kerdes"], "s": g["valasz"], "u": f"leckek/{l['id']}.html#gyik"} for g in l["gyik"]]
        kereso += [{"t": "tevhit", "c": t["tevhit"], "s": t["teny"], "u": f"leckek/{l['id']}.html#tevhitek"} for t in l["tevhitek"]]
    kereso += [{"t": "fogalom", "c": f["fogalom"], "s": f["meghatarozas"], "u": f"fogalomtar.html#f-{slug(f['fogalom'])}"} for f in fogalmak]
    kereso += [{"t": "eszkoz", "c": x["cim"], "s": x["rovid"], "u": f"eszkozok/{x['id']}.html"} for x in eszkozok]
    kereso += [{"t": "program", "c": x["cim"], "s": x["rovid"], "u": f"programok/{x['id']}.html"} for x in programok]
    kereso += [{"t": "tipp", "c": t["cim"], "s": " ".join([t["szoveg"]] + t.get("lepesek", [])), "u": f"praktikak.html#t-{t['id']}"} for t in tippek]
    kereso += [{"t": "ajanlo", "c": a["cim"], "s": " ".join(str(x) for x in (a.get("szerzo"), a["leiras"]) if x), "u": f"ajanlo.html#a-{a['id']}"} for a in ajanlo]
    ir("assets/adat/kereso.js", "window.ERINTO_KERESO=" + js_json(kereso) + ";\n")

    ism = []
    for l in leckek:
        ism += [{"id": q["id"], "l": l["id"], "lc": l["cim"], "t": "k", "k": q["kerdes"], "v": q["valaszok"], "h": q["helyes"], "m": q["magyarazat"]} for q in l["kviz"]]
        ism += [{"id": f"{l['id']}-T{n}", "l": l["id"], "lc": l["cim"], "t": "t", "k": t["tevhit"], "m": t["teny"]} for n, t in enumerate(l["tevhitek"], start=1)]
    muhely.bank(ism,L,fogalmak)
    ir("assets/adat/ismetles.js", "window.ERINTO_ISM=" + js_json(ism) + ";\n")
    # a kezdőlap „Mai praktika” kártyájához: az ellenőrzőlisták kimaradnak
    ir("assets/adat/tippek.js", "window.ERINTO_TIPPEK=" + js_json([{"i": t["id"], "c": t["cim"], "s": t["szoveg"]} for t in tippek if not t.get("lepesek")]) + ";\n")

    # az eszközfájlok verziója: a css, js és adat tartalmából
    h = hashlib.sha1()
    for f in sorted((KI / "assets").rglob("*")):
        if f.is_file() and f.suffix in (".css", ".js"):
            h.update(f.read_bytes())
    AVER = h.hexdigest()[:8]

    # oldalak
    ir("index.html", kezdolap(pillerek, leckek, eszkozok, programok, kat, tippek, ajanlo))
    for p in pillerek:
        ir(f"pillerek/{p['id']}.html", piller_oldal(p, pillerek, L))
    for i, l in enumerate(leckek):
        ir(f"leckek/{l['id']}.html", lecke_oldal(l, P[l["piller"]], leckek[i - 1] if i else None,
                                               leckek[i + 1] if i + 1 < len(leckek) else None, L, eszkozok, tippek, videok))
    ir("tudastar.html", tudastar_oldal(pillerek, leckek))
    ir("fogalomtar.html", fogalomtar_oldal(fogalmak, L))
    ir("praktikak.html", praktikak_oldal(kat, tippek, L, eszkozok))
    ir("ajanlo.html", ajanlo_oldal(ajanlo, ellenorizve, pillerek))
    ir("forrasok.html", forrasok_oldal(pillerek, L))
    ir("segitseg.html", segitseg_oldal(pillerek, L))
    ir("beallitasok.html", beallitasok_oldal())
    ir("utak.html",oldal("Saját tanulási út", '<div class="olvaso ut"><h1>Saját tanulási út</h1><section id="profil" class="kartya"></section><section id="par" class="kartya"></section></div>', szkriptek=("js/utak.js",)))
    ir("menu.html", menu_oldal())
    ir("ismetles.html", ismetles_oldal())
    ir("kereses.html", kereses_oldal())
    lab = '<div id="elab"><small>ÉRINTŐ　 /　 FELFEDEZŐMŰHELY</small><h1>A test belülről</h1><span id="atlasz"></span><span id="paros"></span><span id="napok"></span><div id="labnav"></div><section id="labview"></section></div>'
    lab_page = oldal("A test belülről", lab, "../", "eszkozok")
    for tag, name in (("style", "labor.css"), ("script", "labor.js")):
        end = "</head>" if tag == "style" else "</body>"
        lab_page = lab_page.replace(end, f"<{tag}>" + (F / name).read_text(encoding="utf-8") + f"</{tag}>" + end)
    def kartyak(nev):
        return [row.split("|") for row in (F / nev).read_text(encoding="utf-8").splitlines() if row]
    csomagok = kartyak("paros.txt")
    napok = kartyak("napok.txt")
    assert len(csomagok)==20 and len(napok)==30
    assert len({q for *_,r in csomagok for q in r.split(";")})==200
    assert all(len(r.split(";"))==10 and f"L{int(i):02}" in L for _,i,_,r in csomagok)
    assert all(1<=int(r[0])<=20 for r in napok)
    lab_page = lab_page.replace("/*CSOMAGOK*/null", js_json(csomagok)).replace("/*NAPOK*/null",js_json(napok))
    ir("eszkozok/labor.html", lab_page)
    ir("eszkozok/index.html", eszkoz_index(eszkozok))
    for es in eszkozok:
        ir(f"eszkozok/{es['id']}.html", eszkoz_oldal(es, L))
    ir("programok/index.html", program_index(programok))
    for pr in programok:
        ir(f"programok/{pr['id']}.html", program_oldal(pr))

    ir("manifest.webmanifest", json.dumps({
        "name": NEV, "short_name": NEV, "description": "Ismeretterjesztő kurzus felnőtteknek", "lang": "hu",
        "start_url": "./index.html", "scope": "./", "display": "standalone", "background_color": "#faf7f1", "theme_color": "#faf7f1",
        "icons": [{"src": "assets/ikon/ikon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
                  {"src": "assets/ikon/ikon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
                  {"src": "assets/ikon/ikon-maszk-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}]},
        ensure_ascii=False, indent=1) + "\n")
    ir("robots.txt", "User-agent: *\nDisallow: /\n")
    ir(".nojekyll", "")

    # offline gyorsítótár: minden oldal és minden eszközfájl
    fajlok = ["./"] + sorted(x for x in kiirt if x.endswith((".html", ".webmanifest")))
    fajlok += sorted(str(f.relative_to(KI)).replace("\\", "/") for f in (KI / "assets").rglob("*") if f.is_file())
    h = hashlib.sha1()
    h.update((F / "sw.sablon.js").read_bytes())
    for x in fajlok[1:]:
        h.update(x.encode())
        h.update((KI / x).read_bytes())
    sver = h.hexdigest()[:10]
    sw = (F / "sw.sablon.js").read_text(encoding="utf-8").replace("__VERZIO__", sver).replace("__FAJLOK__", json.dumps(fajlok, ensure_ascii=False))
    ir("sw.js", sw)

    print(f"{NEV} {VERZIO} · {len(pillerek)} pillér, {len(leckek)} lecke, {len(eszkozok)} eszköz, {len(programok)} program, "
          f"{len(tippek)} praktika, {len(ajanlo)} ajánlás ({sum(1 for a in ajanlo if a.get('url'))} közvetlen linkkel), "
          f"{len(fogalmak)} fogalom, {len(kereso)} keresőtétel, {len(ism)} ismétlőtétel")
    print(f"szavak összesen: {sum(s[1] for s in statisztika)}, leckénként {min(s[1] for s in statisztika)}–{max(s[1] for s in statisztika)}; "
          f"{len(kiirt)} fájl kiírva; eszközverzió {AVER}, offline tár {sver}")
    if "-v" in sys.argv:
        for s in statisztika:
            print(f"  {s[0]} {s[1]:>4} szó {s[2]} perc  {s[3]}")
    if hibak:
        print(f"\n{len(hibak)} HIBA:")
        for x in hibak:
            print("  -", x)
        sys.exit(1)
    print("Nincs hiba.")


def main():
    global KI
    root = KI
    # A hibás bemenet nem érintheti az utolsó működő kiadást.
    with tempfile.TemporaryDirectory(dir=root.parent) as tmp:
        KI = Path(tmp)
        try:
            shutil.copytree(root / "assets", KI / "assets", ignore=shutil.ignore_patterns("adat"))
            general()
            for name in sorted(kiirt, key=lambda x: x == "sw.js"):
                target = root / name
                target.parent.mkdir(parents=True, exist_ok=True)
                (KI / name).replace(target)
            for folder in ("leckek", "pillerek", "eszkozok", "programok"):
                for file in (root / folder).glob("*.html"):
                    if file.relative_to(root).as_posix() not in kiirt:
                        file.unlink()
        finally:
            KI = root


if __name__ == "__main__":
    main()
