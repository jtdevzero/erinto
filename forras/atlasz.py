"""Tájékozódási ábrák. A jelölőpontok az adott rajz koordinátái."""
from html import escape

VULVA = ('Vulva · külső nézet',
    'A vulva a külső nemi szervek összefoglaló neve. A hüvely a hüvelybemenettől befelé húzódó csatorna.',
    '''<path d="M37 9 Q57 51 39 115 T57 231 M203 9 Q183 51 201 115 T183 231"/>
    <path d="M120 32 C49 14 49 186 105 205 Q120 213 135 205 C191 186 191 14 120 32Z" fill="#82283e"/>
    <path d="M120 48 C107 68 76 77 91 122 Q99 157 120 187 Q141 157 149 122 C164 77 133 68 120 48Z" fill="#b85a64"/>
    <path d="M107 74 Q120 51 133 74 M111 80 Q93 100 105 141 Q109 166 120 175 Q131 166 135 141 Q147 100 129 80" />
    <g fill="#391328"><circle cx="120" cy="76" r="6"/><circle cx="120" cy="102" r="3"/><ellipse cx="120" cy="141" rx="12" ry="19"/></g>''',
    [(120,76,185,43,'A csikló látható része'),(120,102,40,82,'Húgycsőnyílás'),(120,141,196,157,'Hüvelybemenet'),(91,119,38,149,'Kisajak'),(167,101,211,89,'Nagyajak')],
    'https://my.clevelandclinic.org/health/body/22469-vagina')
PENISZ = ('Pénisz · oldalnézet',
    'A húgycső a péniszben fut és a makk felszínén nyílik. Az ábrán a makk szabadon látható. A fityma fedheti a makkot.',
    '''<path d="M51 12 Q50 55 73 83 M16 220 Q27 183 49 158"/>
    <path d="M70 111 C25 158 54 202 86 199 Q131 202 121 152Z" fill="#812c42"/>
    <path d="M73 83 Q116 109 173 121 L161 166 Q100 155 63 126" fill="#ac4859"/>
    <path d="M162 115 Q139 141 153 170 Q177 166 195 170 Q216 160 204 144 Q192 124 162 115Z" fill="#c56c70"/>
    <path d="M200 150 L207 156 M60 114 Q112 143 149 147 T204 155" stroke-dasharray="3 4"/>''',
    [(113,107,134,48,'Pénisztest'),(180,135,202,94,'Makk'),(204,155,220,192,'Húgycsőnyílás'),(89,181,70,223,'Herezacskó'),(121,142,146,209,'Húgycső, szaggatott vonallal')],
    'https://my.clevelandclinic.org/health/body/22511-corpus-cavernosum')
HUVELY = ('Hüvely · belső kapcsolatok',
    'A hüvely a hüvelybemenetet köti össze a méhnyakkal. A szemből ábrázolt vázlat csak a kapcsolódó részeket mutatja.',
    '''<path d="M80 66 C32 8 16 79 32 78 M160 66 C208 8 224 79 208 78"/>
    <ellipse cx="46" cy="88" rx="15" ry="10"/><ellipse cx="194" cy="88" rx="15" ry="10"/>
    <path d="M99 207 L96 142 Q120 118 144 142 L141 207" fill="#833047"/>
    <path d="M120 47 C32 47 108 108 106 133 Q96 159 120 154 Q144 159 134 133 C132 108 208 47 120 47Z" fill="#b54d61"/>
    <path d="M93 70 Q120 80 147 70 Q120 86 120 143 Q118 88 93 70Z M105 214 H135"/>''',
    [(120,62,162,20,'Méhtest'),(129,137,188,128,'Méhnyak'),(106,179,50,157,'Hüvely'),(123,214,188,213,'Hüvelybemenet')],
    VULVA[-1])


def rajz(adat):
    cim, szoveg, alak, pontok, url = adat
    jelek = ''
    lista = ''
    for i, (x,y,a,b,nev) in enumerate(pontok,1):
        jelek += f'<path d="M{x} {y}L{a} {b}"/><circle cx="{a}" cy="{b}" r="11" fill="#421326"/><text x="{a}" y="{b+4}" fill="white" stroke="none" text-anchor="middle" font-size="12">{i}</text>'
        lista += f'<li>{nev}</li>'
    return f'''<details class="terkep kep"><summary>{cim}</summary><p>{szoveg}</p>
    <div class="metszet"><svg viewBox="0 0 240 240" role="img" aria-label="{cim}"><g fill="none" stroke="#ffdea9" stroke-linecap="round" stroke-width="1.5">{alak}{jelek}</g></svg>
    <ol>{lista}</ol></div><p class="apro">Egyszerűsített, nem méretarányos ábra. Az egyéni formák eltérhetnek.</p>
    <a target="_blank" rel="noopener noreferrer" href="{url}">Anatómiai háttér · Cleveland Clinic ↗</a></details>'''


def kepek(l, videok):
    n = int(l['id'][1:])
    alap = n if n<=48 else int(l['kapcsolodo'][0][1:])
    abrak = {1:[VULVA,HUVELY],2:[PENISZ],23:[HUVELY],26:[VULVA,PENISZ],27:[VULVA,PENISZ],28:[HUVELY]}
    resz = ''.join(rajz(data) for data in abrak.get(alap,[]))
    if resz:
        resz = '<section class="kep vonalak"><h2>Anatómiai atlasz</h2>'+resz+'</section>'
    film = {3:'the-truth',4:'tedx-',7:'the-secret',8:'the-keys',13:'a-beleegyezes',16:'how-couples',18:'the-secret',25:'a-beleegyezes',46:'rethinking'}
    if alap in film:
        v = next(x for x in videok if x.startswith(film[alap]))
        t = videok[v]
        resz += f'<aside class="film"><span class="kiadas">VIDEÓ · KÜLSŐ OLDAL</span><br><a href="{escape(t["url"])}" target="_blank" rel="noopener noreferrer">{escape(t["cim"])} ↗</a></aside>'
    return resz
