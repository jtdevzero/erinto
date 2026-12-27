"""Reprodukálható leltár a leckék szövegéről, képeiről és hivatkozásairól."""
from pathlib import Path
import json

lessons = json.loads(Path('tartalom/tartalom.json').read_text())['leckek']
rows = []
for lesson in lessons:
    key = lesson['id']
    page = Path(f'leckek/{key}.html').read_text()
    assert f'assets/art/{key}.webp' in page
    assert all(lesson.get(k) for k in ('gyakorlat','melyites','forrasok','kviz','szakaszok'))
    words = sum(len(p.split()) for s in lesson['szakaszok'] for p in s['bekezdesek'])
    refs = lesson['forrasok']
    direct = sum(r['statusz'] in ('Megnyitott rekord','Szakmai útmutató') for r in refs)
    rows.append((words, key, lesson['cim'], len(refs), direct, len(lesson['gyakorlat']['lepesek']),
                 page.count('<svg'), 'igen' if 'class="film"' in page else '–'))
print('# Érintő 8.5 – leckeaudit\n')
print(f'{len(rows)} leckében van borító, gyakorlat, eset, kvíz és forráshivatkozás. '
      f'{sum(not row[4] for row in rows)} leckénél nincs megnyitott rekordként vagy szakmai útmutatóként jelölt tétel. '
      'Ezeknél érdemes elsőként ellenőrizni az állításokat az eredeti közleményben.\n')
print('A főszöveg szószáma csak a szakaszok bekezdéseit méri. A rövid esetleckéket a kapcsolódó alapleckével együtt kell értékelni. '
      'A forrástípus a katalógus korábbi besorolása. Ez a vizsgálat nem igazolja az állítások szakmai helyességét vagy a külső webhelyek elérhetőségét.\n')
print('| Lecke | Cím | Főszöveg (szó) | Forrás | Rekord vagy útmutató | Lépés | Videó |')
print('|---|---|---:|---:|---:|---:|---|')
for w,k,t,r,d,g,_,v in sorted(rows,key=lambda x:(bool(x[4]),x[0])):
    print(f'| [{k}](leckek/{k}.html) | {t} | {w} | {r} | {d} | {g} | {v} |')
