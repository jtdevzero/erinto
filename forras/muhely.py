"""Esetleckék és determinisztikus kérdésbank."""
from pathlib import Path
from random import Random
from hashlib import sha256


def sorok(nev):
    return [s.split('|') for s in Path(__file__).with_name(nev+'.txt').read_text(encoding='utf8').splitlines()]


def kerdes(kid, kerdes, jo, mas, indok):
    rng = Random(kid)
    op = [jo] + rng.sample(sorted(set(mas)-{jo}), 2)
    rng.shuffle(op)
    return dict(id=kid, kerdes=kerdes, valaszok=op, helyes=op.index(jo), magyarazat=indok)


def bovit(P, L, kat, tippek, programok):
    esetek = sorok('esetek')
    szotar = sorok('szotar')
    assert len(esetek) == len(szotar) == 56
    for p in P.values():
        kat.append(dict(id='eset-'+p['id'], piller=p['id'], cim='Műhely · '+p['cim']))
    for i, (s, fog) in enumerate(zip(esetek, szotar),49):
        n, cim, eset, cel, hiba, miert, *tip = s
        assert len(tip)==5 and all(s) and len(fog)>=3
        lid = f'L{i}'
        alap = L[f'L{int(n):02}']
        p = P[alap['piller']]
        ref = alap['melyites']
        forras = [f for f in alap['forrasok'] if f['hivatkozas']==ref['alap'] or f['statusz']=='Szakmai útmutató']
        if n=='20':
            forras.append(dict(hivatkozas='NHS • Missed or extra combined pill',statusz='Szakmai útmutató',url='https://www.nhs.uk/contraception/methods-of-contraception/combined-pill/missed-or-extra-pill/'))
        szavak=[dict(zip(('fogalom','meghatarozas'),x.split('=',1))) for x in fog]
        mas=[x for x in esetek if L[f'L{int(x[0]):02}']['piller']==p['id'] and x!=s]
        q=[kerdes(lid+'-Q1',eset+' Mi a közvetlen cél?',cel,[x[3] for x in mas],miert),
           kerdes(lid+'-Q2',f'„{cim}” – melyik tévhit kapcsolódik közvetlenül a helyzethez?',hiba,[x[4] for x in mas],miert)]
        for j, (ker, pos) in enumerate([('Melyik mondattal lehetne tisztázni a helyzetet?',7),('Mivel ellenőriznéd az eredményt?',10)],3):
            q.append(kerdes(lid+f'-Q{j}',f'„{cim}” – {ker}',s[pos],[x[pos] for x in mas],cel+'. '+miert))
        L[lid]=dict(id=lid,slug='eset-'+str(i),piller=p['id'],sorrend=len(p['leckek'])+1,cim=cim,perc=3,
            osszefoglalo='Esetműhely · '+cel, kulcspontok=[tip[0],tip[3]],abrak=[],
            szakaszok=[dict(cim='Miből indulhatunk ki?',bekezdesek=[ref['allitas']])],
            tevhitek=[dict(tevhit=hiba,teny=miert)],gyik=[dict(id=lid+'-K1',kerdes='Hogyan kezdhetném a beszélgetést?',valasz=tip[1])],
            gyakorlat=dict(tipus='reflexio',perc=5,cim='Saját megoldás',lepesek=[tip[0],tip[2],tip[4]]),
            kviz=q,szakember=alap['szakember'],fogalmak=szavak,kapcsolodo=[alap['id'],alap['kapcsolodo'][0]],
            forrasok=forras,felulvizsgalva='2026-12-27',
            melyites=dict(cim=cel,modszer='Kapcsolódó alaplecke · '+alap['cim'],allitas=ref['modszer'],eset=eset,ertelmezes=miert,feladat=tip[2],alap=ref['alap']),
            _szavak=len(' '.join(s+fog).split()))
        alap['kapcsolodo'].append(lid)
        p['leckek'].append(lid)
        k='eset-'+p['id']
        start=sum(t['kat']==k for t in tippek)
        for j, nev in enumerate(['Megfigyelés','Mondatpróba','Következő lépés','Határ','Visszatekintés']):
            tippek.append(dict(id=f'{k}-{start+j+1:02}',kat=k,kinek='mind',lecke=[lid],cim=nev+' · '+cim,szoveg=tip[j]))
    for kod, cim, sor in [('figyelem','Meghallgatás tanácsadás előtt',[95,91,104]),('ter','Tér és közelség',[73,101,96])]:
        programok.append(dict(id=kod,cim=cim,piller='kommunikacio',tipus='paros',hossz='3 alkalom',
            rovid='Három közös beszélgetés, alkalmanként tíz percben.',
            bevezeto='Olvassátok el külön az esetet. Maradhattok végig a szereplők történeténél. Bármelyikőtök lezárhatja a beszélgetést.',
            szakaszok=[dict(cim=l['cim'],cel=l['melyites']['cim'],feladatok=[
                dict(cim='Szerepcsere',leiras='Egyikőtök olvassa fel a helyzetet, a másik próbáljon saját választ adni. Utána cseréljetek.',link='leckek/'+l['id']+'.html#melyites'),
                dict(cim='Próba',leiras=l['melyites']['feladat']),
                dict(cim='Lezárás',leiras=l['gyakorlat']['lepesek'][-1])]) for l in [L['L'+str(v)] for v in sor]]))


def bank(ism,L,fog):
    def add(l,q):
        ism.append(dict(id=q['id'],t='k',l=l['id'],lc=l['cim'],k=q['kerdes'],v=q['valaszok'],h=q['helyes'],m=q['magyarazat']))
    for f in fog:
        l=L[f['leckek'][0]]
        mas=[x for x in fog if L[x['leckek'][0]]['piller']==l['piller']]
        k=l['id']+'-F'+sha256(f['fogalom'].encode()).hexdigest()[:12]
        for j,(a,b) in enumerate([('fogalom','meghatarozas'),('meghatarozas','fogalom')]):
            add(l,kerdes(k+str(j),['Mit jelent ez a kifejezés? ','Mi a meghatározott fogalom? '][j]+f[a],f[b],[x[b] for x in mas],f['fogalom']+' – '+f['meghatarozas']))
    for l in L.values():
        add(l,kerdes(l['id']+'-E1','Melyik leckében találkoztál ezzel az esettel? '+l['melyites']['eset'],l['cim'],[x['cim'] for x in L.values() if x['piller']==l['piller']],l['melyites']['ertelmezes']))
