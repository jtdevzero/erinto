"""Érintő – ábrák. Egyszerű, sematikus SVG-k, amelyeket a generátor a leckékbe illeszt.

ABRAK: lecke-azonosító → lista. Egy elem: {"szakasz": melyik szakasz után (0-tól), "svg": ..., "alairas": ...}
A szélesség 320 egység, így telefonon egy egység nagyjából egy képpont, és a feliratok olvashatók maradnak.
"""
import html

Z, S, B, A = "#1e40af", "#047857", "#7f1d1d", "#b8860b"   # zafír, smaragd, burgundi, arany
PALA, VONAL = "#64748b", "#e2e8f0"
W = 320


def e(s):
    return html.escape(str(s), quote=True)


def svg(h, tartalom, leiras):
    return f'<svg viewBox="0 0 {W} {h}" role="img" aria-label="{e(leiras)}">{tartalom}</svg>'


def oszlopok(sorok, max_ertek, leiras, szinek=None, alap=PALA):
    """Vízszintes oszlopdiagram. sorok: (felirat, érték, kiírt szöveg)."""
    y, r, teljes = 4, [], W - 64
    for i, (felirat, ertek, szoveg) in enumerate(sorok):
        c = (szinek or {}).get(i, alap)
        bw = max(3, teljes * min(ertek, max_ertek) / max_ertek)
        r.append(
            f'<text x="0" y="{y + 12}">{e(felirat)}</text>'
            f'<rect x="0" y="{y + 19}" width="{teljes}" height="11" rx="5.5" fill="{VONAL}"/>'
            f'<rect x="0" y="{y + 19}" width="{bw:.1f}" height="11" rx="5.5" fill="{c}"/>'
            f'<text x="{W}" y="{y + 29}" text-anchor="end" class="v">{e(szoveg)}</text>')
        y += 42
    return svg(y, "".join(r), leiras)


def orgazmusres():
    sorok = [("Heteroszexuális férfiak", 95, "95%"), ("Meleg férfiak", 89, "89%"), ("Biszexuális férfiak", 88, "88%"),
             ("Leszbikus nők", 86, "86%"), ("Biszexuális nők", 66, "66%"), ("Heteroszexuális nők", 65, "65%")]
    return oszlopok(sorok, 100, "Oszlopdiagram: orgazmus együttlétkor általában vagy mindig, hat csoportban, 95 és 65 százalék között.",
                    {0: Z, 3: S, 5: B})


def fogamzasgatlas():
    sorok = [("Implantátum", 0.1, "0,1%"), ("Vazektómia", 0.15, "0,15%"), ("Hormonális spirál", 0.4, "0,1–0,4%"),
             ("Réz spirál", 0.8, "0,8%"), ("Injekció", 4, "4%"), ("Tabletta, tapasz, gyűrű", 7, "7%"),
             ("Férfi óvszer", 13, "13%"), ("Megszakítás", 20, "kb. 20%")]
    szinek = {0: S, 1: S, 2: S, 3: S, 4: A, 5: A, 6: B, 7: B}
    return oszlopok(sorok, 25, "Oszlopdiagram: fogamzásgátló módszerek hibaaránya tipikus használat mellett, 0,1 és 20 százalék között.", szinek)


def szuresi_idovonal():
    bal, jobb = 2, W - 2

    def x(nap):
        return bal + (jobb - bal) * nap / 90

    r = []
    for nap in (0, 14, 30, 45, 60, 90):
        horgony = "start" if nap == 0 else ("end" if nap == 90 else "middle")
        r.append(f'<line x1="{x(nap):.1f}" y1="20" x2="{x(nap):.1f}" y2="222" stroke="{VONAL}"/>'
                 f'<text x="{x(nap):.1f}" y="13" text-anchor="{horgony}" class="t">{nap}{". nap" if nap == 90 else ""}</text>')
    sorok = [
        ("HIV megelőző kezelés (PEP): az első 72 órában", [(0, 3, B)]),
        ("Klamídia, gonorrhoea", [(14, 90, S)]),
        ("HIV, laborvizsgálat vénás vérből", [(18, 45, A), (45, 90, S)]),
        ("HIV, ujjbegyes gyorsteszt", [(18, 87, A), (87, 90, S)]),
        ("Szifilisz", [(30, 87, A), (87, 90, S)]),
    ]
    y = 28
    for felirat, savok in sorok:
        r.append(f'<text x="{bal}" y="{y + 12}">{e(felirat)}</text>')
        for tol, ig, c in savok:
            r.append(f'<rect x="{x(tol):.1f}" y="{y + 18}" width="{max(4, x(ig) - x(tol)):.1f}" height="10" rx="5" fill="{c}"/>')
        y += 39
    y += 6
    r.append(f'<rect x="{bal}" y="{y}" width="14" height="10" rx="5" fill="{A}"/><text x="{bal + 20}" y="{y + 9}" class="t">már kimutathatja</text>'
             f'<rect x="150" y="{y}" width="14" height="10" rx="5" fill="{S}"/><text x="170" y="{y + 9}" class="t">megbízható eredmény</text>')
    return svg(y + 16, "".join(r), "Idővonal a kockázatos helyzettől számított 90 napig: melyik teszt mikortól ad megbízható eredményt.")


ABRAK = {
    "L04": [{"szakasz": 1, "svg": orgazmusres(),
             "alairas": "Orgazmus együttlétkor általában vagy mindig. Forrás: Frederick és mtsai, 2018."}],
    "L19": [{"szakasz": 2, "svg": szuresi_idovonal(),
             "alairas": "Melyik teszt mikortól megbízható. A túl korán végzett negatív tesztet az ablakperiódus után meg kell ismételni. Források: CDC; Sexual Health London."}],
    "L20": [{"szakasz": 0, "svg": fogamzasgatlas(),
             "alairas": "Száz nőből ennyien esnek teherbe egy év alatt, tipikus használat mellett. Védekezés nélkül százból 85. Forrás: CDC."}],
}
