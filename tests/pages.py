from lxml import html
from pathlib import Path
import json,collections
from urllib.parse import urlsplit
pages={f.resolve():html.fromstring(f.read_bytes().decode()) for f in Path('.').rglob('*.html')}
bad=[];n=0;dup=[];ext=set()
for f,d in pages.items():
 ids=d.xpath('//@id')
 if len(set(ids))!=len(ids):dup.append(f)
 for u in d.xpath('//@href|//@src'):
  a=urlsplit(u)
  if a.scheme or a.netloc:ext.add(u);continue
  t=(f.parent/a.path).resolve() if a.path else f
  n+=1
  if not t.exists() or a.fragment and t in pages and a.fragment not in pages[t].xpath('//@id'):bad.append((f.name,u))
print(len(pages),n,len(bad),bad[:6],len(dup),len(ext))
l=json.load(open('tartalom/tartalom.json'))['leckek']
r=[s for x in l for s in x['forrasok']]
print(len(r),len(set(x['hivatkozas'] for x in r)),sum('url'in x for x in r),sum(not any('url'in s for s in x['forrasok']) for x in l))
assert not bad and not dup and len(pages)>=83
assert len(l)>=48
settings=pages[Path('beallitasok.html').resolve()]
for field in ('tema','jelszo','export','import','gyorsitotar','torles','muvelet','offline-allapot'):
 assert settings.xpath('//*[@id=$id]',id=field),field
for f,d in pages.items():
 if f.parent.name=='leckek':
  assert d.xpath('//textarea[@id="jegyzet"]/@maxlength')==['20000']

# A kiadás régi azonosítók mellett új alkalmazási kérdést is ad minden leckéhez.
from urllib.parse import urlparse
from collections import Counter
cases=set()
ids=set()
index=Path('assets/adat/ismetles.js').read_text()
review=json.loads(index.split('=',1)[1].strip().rstrip(';'))
assert len(review)==len(set(t['id'] for t in review))
search=Path('assets/adat/kereso.js').read_text()
for lesson in l:
 lid=lesson['id']
 page=pages[Path('leckek',lid+'.html').resolve()]
 m=lesson['melyites']
 cases.add(m['eset'])
 assert m['cim'] in search and m['alap'] in page.xpath('//*[@id="melyites"]')[0].text_content()
 assert len(page.xpath('//*[@id="melyites"]//details'))==2
 assert page.xpath('//a[@class="kutataslink"]')
 assert len(lesson['kviz'])>=4
 assert len(page.xpath('//*[@class="kviz-kerdes"]'))==len(lesson['kviz'])
 for q in lesson['kviz']:
  assert q['id'] not in ids
  ids.add(q['id'])
  assert any(t['id']==q['id'] and t['h']==q['helyes'] and t['v']==q['valaszok'] for t in review)
 for source in lesson['forrasok']:
  target=urlparse(source['url'])
  assert target.scheme=='https' and target.hostname and not target.username
  assert source['statusz'] and source['url'] in page.xpath('//*[@id="irodalom"]//a/@href')
assert len(cases)==len(l)
print('Esetek',len(cases),'Kvízek',len(ids),'Ismétlés',len(review))
print(Counter(t['statusz'] for t in r))

questions=[t for t in review if t['t']=='k']
assert len(l)==104 and len(set(t['k'] for t in questions))>=1000
assert all(len(set(t['v']))==len(t['v']) and 0<=t['h']<len(t['v']) for t in questions)
tips=json.load(open('tartalom/praktikak.json'))['tippek']
assert len({t['id'] for t in tips})==len(tips)>=500
assert len(json.load(open('tartalom/fogalomtar.json')))>=300
print('Feleletválasztós',len(questions),'Egyedi kérdésszöveg',len(set(t['k'] for t in questions)))

# A borítók, a leckék és az offline lista összhangja
art = sorted(Path('assets/art').glob('*.webp'))
assert len(art) == len({p.read_bytes() for p in art}) == 113
cache = Path('sw.js').read_text()
for p in art:
    assert p.read_bytes()[8:12] == b'WEBP' and str(p) in cache
for i in range(1,105):
    name = f'L{i:02}'
    assert f'../assets/art/{name}.webp' in Path(f'leckek/{name}.html').read_text()
