"""A nyilvános Pages kiadás ellenőrzése. A kliens nem küld személyes adatot."""
from urllib.request import urlopen
import json,re,sys
root='https://jtdevzero.github.io/erinto/'
def get(p):
    with urlopen(root+p, timeout=25) as f:
        assert f.status==200
        return f.read().decode()
version=sys.argv[1]
html=get('beallitasok.html')
print(re.findall(r'Érintő [0-9.]+',html))
assert 'Érintő '+version in html
assert 'Test, vágy és kapcsolatok' in get('')
assert len(json.loads(get('tartalom/tartalom.json'))['leckek'])==(104 if int(version.split(".")[0])>=7 else 48)
print('OK',root,version)
