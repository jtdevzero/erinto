# Érintő – szexuális ismeretterjesztő oldal

Statikus, többoldalas weboldal GitHub Pagesre. Szerver, fiók és látogatásmérés nincs: minden felhasználói adat a böngésző tárolójában marad, egyetlen kulcs (`erinto.v1`) alatt.

Az „Érintő” munkacím. Egy helyen írható át: `forras/build.py`, `NEV` változó, utána újraépítés.

## Mi van benne

- Kurzus: 8 pillér, 48 alaplecke és 56 rövid esetlecke, leckénként kulcspontok, tévhitek, gyakori kérdések, gyakorlat, kvíz, szakember-útmutató, fogalmak, források
- Tudástár négy füllel: kérdések és tévhitek, praktikák, fogalmak, ajánló
- Praktikák: 521 rövid, kipróbálható tipp 27 témában, kész mondatokkal és ellenőrzőlistákkal; kedvencek, „kipróbáltam” jelölés, véletlen praktika, napi praktika a kezdőlapon
- Ajánló: 69 könyv, videó, podcast, weboldal, alkalmazás és magyar segítő hely, linkkel
- Kereső minden tartalomban, időzített ismétlés
- 10 interaktív eszköz és 6 vezetett program
- Segítség oldal a sürgős helyzetekről és a magyar segélyvonalakról
- Beállítások: betűméret, diszkrét mód, adatok mentése fájlba, visszatöltés, törlés
- Telefonra telepíthető, az első megnyitás után internet nélkül is működik
- 18+ kapu, keresőmotorok elől rejtve (`noindex`)

## Feltöltés GitHub Pagesre

1. Hozz létre egy repót, vagy válassz egy meglévőt. A mappa tartalma mehet a repó gyökerébe vagy egy almappába, mert minden hivatkozás relatív.
2. Töltsd fel a mappa teljes tartalmát, a `.nojekyll` fájllal együtt.
3. A repóban: Settings → Pages → Deploy from a branch → `main` ág, `/ (root)` mappa.
4. Egy-két perc múlva az oldal él: `https://<felhasználó>.github.io/<repó>/` (almappánál a mappa nevével a végén).

Feltöltés után érdemes megnézni: megnyílik-e a kezdőlap, működik-e egy lecke kvíze, és a Beállítások oldalon az „Offline tár frissítése” gomb.

## Amit tudnod kell a nyilvánosságról

- A GitHub Pages oldalai nyilvánosak. Aki ismeri a címet, megnyithatja. Az oldal ezért 18+ kapuval indul, és minden lapon tiltja a keresőmotoros indexelést.
- A GitHub szabályzata a pornográf tartalmat tiltja, az oktatási célú, szexualitással foglalkozó tartalmat megengedi. Az oldal szövege ismeretterjesztő, az ábrák sematikusak. Ha képeket adsz hozzá, ez maradjon így.
- Ha más oldalaid is ugyanazon a `github.io` címen futnak, a böngésző tárolója közös velük. Az oldal ezért saját kulcsot és saját nevű gyorsítótárat használ, és törléskor csak ezekhez nyúl.

## Szerkezet

| Hely | Tartalom |
|---|---|
| `index.html`, `tudastar.html`, `praktikak.html`, `fogalomtar.html`, `ajanlo.html`, `kereses.html`, `ismetles.html`, `segitseg.html`, `forrasok.html`, `beallitasok.html`, `menu.html` | Főoldalak (generált) |
| `pillerek/`, `leckek/`, `eszkozok/`, `programok/` | Pillér-, lecke-, eszköz- és programoldalak (generált) |
| `tartalom/` | A teljes tartalom JSON-ban, más felhasználásra (generált) |
| `assets/css/stilus.css` | A teljes megjelenés egy fájlban. A színek és betűk a fájl elején, változókban |
| `assets/js/` | Működés: `alap.js` (tárolás, kapu, haladás), `lecke.js`, `ismetles.js`, `kereses.js`, `lista.js` (szűrhető listák), `praktikak.js`, `maitipp.js`, `beallitasok.js`, `program.js`, `eszkozok/*.js` |
| `assets/adat/` | Kereső- és ismétlőindex, a napi praktika adatai (generált) |
| `assets/fonts/`, `assets/ikon/` | Inter és Lora betűtípus (SIL Open Font License), ikonok |
| `sw.js`, `manifest.webmanifest` | Offline működés és telepíthetőség (generált) |
| `forras/` | Forrás: leckék (`tartalom/*.yaml`), praktikák (`praktikak.yaml`), ajánló (`ajanlo.yaml`), eszközök, programok, séma, ábrák, generátor |

## Tartalom módosítása

```
pip install pyyaml jsonschema
python3 forras/build.py        # -v kapcsolóval leckénkénti szószámot is kiír
```

- Lecke szövege: `forras/tartalom/p*.yaml`. A generátor a sémát, a kvízindexeket, a kapcsolódó leckéket és az idézőjeleket is ellenőrzi.
- Új lecke: új blokk a megfelelő pillérfájlban, egyedi `id` mezővel (L49-től). Az `id` soha ne változzon, a haladás erre épül.
- Új eszköz: bejegyzés a `forras/eszkozok.yaml` fájlban és egy szkript az `assets/js/eszkozok/` mappában.
- Új program: bejegyzés a `forras/programok.yaml` fájlban.
- Új praktika: egy sor a `forras/praktikak.yaml` fájl megfelelő témájában. Mezők: `id` (téma-sorszám, például `oralis-16`), `kat`, `kinek` (`egyeni`, `paros` vagy `mind`), `cim`, `szoveg`, választhatóan `lecke`, `eszkoz`, és ellenőrzőlistánál `lepesek`. Az `id` soha ne változzon, a kedvencek erre épülnek. Új témához a fájl elején a `kategoriak` listát kell bővíteni.
- Új ajánlás: egy sor a `forras/ajanlo.yaml` fájlban. Közvetlen link (`url`) csak akkor kerüljön bele, ha megnézted, hogy él. Ha nincs biztos cím, a `kereses` mezőbe írt kifejezésből keresőlink készül. A kettő közül pontosan egy kell.
- Ábra: `forras/abrak.py`.
- A generált fájlokat (HTML, `tartalom/`, `assets/adat/`, `sw.js`) ne szerkeszd kézzel, a következő építés felülírja őket.
- Minden építés új verziót ad az offline gyorsítótárnak, így a látogatók a következő megnyitáskor a friss változatot kapják.

## A tartalom megbízhatósága

- A tartalmat szakember nem lektorálta. Saját használatra készült. Szélesebb körű megosztás előtt szexuálpszichológus, urológus és nőgyógyász nézze át.
- Friss forrásból ellenőrzött adatok (2026. december 25.): fogamzásgátlási hibaarányok, a tesztek ablakperiódusai, a HPV-oltás magyar programja, a sürgősségi fogamzásgátló vénykötelessége, a magyar segélyvonalak, a korai magömlés szakmai meghatározása, az érintési preferenciák és a behatolási technikák felmérései, a szülés utáni fájdalom és a szülés utáni fogamzásgátlás adatai, a BDSM-gyakoriság belga felmérése, az LMBT+ önazonosítás nemzetközi felmérése, a nem-monogám kapcsolatok gyakorisága, a szívbetegeknek szóló ajánlás, az első alkalmi együttlétek orgazmusadatai, a szülés utáni újrakezdés időzítése, a gyerekszületés utáni elégedettség, a változókori tünetek és a férfi tesztoszteronhiány gyakorisága, az idősek szexuális életének felmérése, a szakítás utáni szex és a szexuális gyász vizsgálata, a lefagyás gyakorisága, a féltékenység és a kapcsolati minőség összefüggése, a hűtlenség gyakorisága, indítékai és a párterápiás követés.
- A 3.0 kiadáshoz a korábbi 186 bibliográfiai tételt cím alapján kerestük vissza. A megnyitott rekordot, a keresőből azonosítható bibliográfiai találatot és az általános háttéroldalt külön jelöljük. Az elérhetőség időben és hálózatonként változhat. Az azonosítás nem jelenti minden idézett szám, évfolyam, oldalszám vagy teljes tanulmány független ellenőrzését. A módszertani megjegyzések nem formális GRADE-minősítések.
- A praktikák a leckék anyagára és általános szexuálpedagógiai ismeretekre épülnek. Ezeket sem lektorálta szakember. A biztonsági szabályok (síkosító és óvszer összeférhetősége, péniszgyűrű időkorlátja, talpas eszköz, sürgősségi határidők) a leckékkel egyeznek.
- Az ajánló linkjei (2026. december 26.): a 69 tételből 45 kapott közvetlen linket, ezek 42 különböző címre mutatnak. A címek a december 25–26-i webes keresések találataiból származnak. A 42 címből 41-et meg is nyitottam, és a leírást az oldalon látottakhoz igazítottam. A lekérő szolgáltatás több oldalról néhány napos tárolt másolatot adott. Egy címet nem tudtam megnyitni: Laurie Mintz TEDx-előadását a YouTube-on, a lekérő szolgáltatás korlátja miatt. Egy másik oldal megnyitása hibát adott (Betty Martin háromperces játéka), az ezért keresőlinket kapott.
- 24 tételnél nem találtam biztos, tartós címet (főleg könyveknél). Ezeknél a „Keresés” gomb a DuckDuckGo keresőt nyitja meg a megfelelő kifejezéssel.
- A könyvek magyar kiadását csak ott jeleztem, ahol megerősítést találtam rá: Esther Perel (Affér), Bessel van der Kolk (A test mindent számontart), Sophia Smith-Galer. A többi könyvnek is lehet magyar kiadása, ezt nem ellenőriztem.
- A könyvek és előadások leírása saját összefoglaló, a megjelenési évek szakirodalmi ismeretre épülnek.
- A magyar jogi és ellátási adatok változhatnak. Minden lecke forráslistája alatt ott az utolsó átnézés dátuma.

## Amit valódi telefonon érdemes kipróbálni

- Telepítés a kezdőképernyőre (Androidon a böngésző menüjéből, iPhone-on a megosztás menüből), majd megnyitás repülőgép módban.
- A medencefenék-edző és az érzéki fókusz időzítője lezárt képernyő mellett megáll. A rezgés iPhone-on nem működik.
- A páros eszközök kódjának másolása és beillesztése üzenetküldő alkalmazáson át.
- A szűrési kalkulátor dátum- és időmezője.
- Praktikák: kedvenc és „kipróbáltam” jelölés, a szűrők, a „Véletlen praktika” gomb görgetése.
- Ajánló: telepített alkalmazásként megnyitva a külső linkek a telefon böngészőjében nyílnak-e meg.

## A 7.0 karbantartása

Az első 48 lecke azonosítói és a korábbi kvízválaszok változatlanok. A forras/esetek.txt és forras/szotar.txt sorai páronként az L49–L104 esetleckékhez tartoznak. Az azonosítók megőrzéséhez tartsd meg a sorok sorrendjét. A forras/muhely.py kapcsolja össze a szerkesztett példákat az alapleckékkel. A hivatkozások az elméleti háttérre vonatkoznak. A párbeszédek gyakorlópéldák.

Az öt önértékelési pontszám külön menthető. A mentett profil a fájlos exportba is bekerül. A páros műhely kódja nyílt, az E1- után a kiválasztott témák sorszáma áll. A kód és a kapott témák nem kerülnek a helyi adatbázisba. A másik fél hozzájárulását az alkalmazás nem tudja igazolni. A megnyitott leckék és programok haladása a megszokott módon mentődik.

## A 3.0 tananyagainak karbantartása

A forras/melyites.json tartalmazza a 48 egyedi esetet, a megállapítások értelmezését és az új kvízkérdéseket. A hivatkozások ellenőrzési szintje a forras/forrasjegyzek.json állományban szerepel. A forras/idezetek.json a bekezdések első 52 karakteréhez köti a szövegközi linkeket. Ha ezek a bekezdések változnak, a generátor ellenőrzi a kötéseket, hibánál megőrzi a korábbi kiadást.

A nyilvános kiadás külön ellenőrizhető a „Pages smoke” munkafolyamattal vagy a python tests/live.py 8.5.0 paranccsal a közzététel után.

## Változások

**8.5.0**

[Leckeaudit](AUDIT-8.5.md), 20 választható páros témakör 200 kártyával, 30 napos program és részletek elkülönítése a 3D atlaszban. A páros válaszok a lap elhagyásakor törlődnek. Az audit újragenerálása a python tests/audit.py paranccsal lehetséges.

**8.0.0**

104 különböző leckekép, nyolc fejezetkép és egy borító. A képek hangulati illusztrációk. A nagyítható anatómiai rajzok sematikusak. A videók külső hivatkozásként nyílnak meg. Diszkrét módban a képek és az atlasz rejtve maradnak.

**7.0.0 (2026. december 27.)**

- 4.0 – döntési út minden leckénél, hibák szerinti ismétlési sorrend.
- 5.0 – önértékelés öt területen, tanulási javaslat és térkép.
- 6.0 – kézi témakód két eszköz között, öt beszélgetőkártya és két új program.
- 7.0 – 104 lecke, 303 fogalom, 521 praktika. Az 1126 feleletválasztós kérdésből 416 leckekvíz, 606 kétirányú fogalomgyakorlat és 104 esetfelismerés. Külön 152 tévhitkártya érhető el.

**3.0.0 (2026. december 27.)**

- 48 új eset és hozzájuk kapcsolódó gyakorlat, 192 kvízkérdés, 288 ismétlőtétel.
- 133 szövegközi forráslink, kutatásmódszertani magyarázat és szerkesztői státuszok.
- Pontosítások többek között a HIV-vizsgálatok, a sürgősségi fogamzásgátlás, a fájdalom és a hormonális kivizsgálás kapcsán.
- A böngészőteszt az új eseteket, a kvízeket és a válasz mentését is ellenőrzi mindkét motorral.


**2.0.0 (2026. december 27.)**

- Új kezdőlap, egységes kártyák és navigáció, automatikus, világos és sötét téma.
- Mentési állapot, 20 000 karakteres jegyzetmező, többlapos törlés, szigorúbb visszatöltés.
- A letöltött JSON választhatóan jelszóval védhető (PBKDF2-SHA256, 600 000 iteráció, AES-GCM 256). A böngésző helyi tárolója továbbra is olvasható azonos originen. Közös eszközön használj privát ablakot. A helyi törlés a letöltött fájlokat nem törli.
- Teljes offline csomag frissítése egy műveletben. Új verzió telepítésekor zárd be a régi lapokat.
- A generátor ideiglenes mappában dolgozik. Csak sikeres ellenőrzés után cserél kimenetet.
- Ellenőrzés a gyökérből Python 3.12 és Node 24 mellett

```sh
pip install pyyaml jsonschema lxml playwright
python forras/build.py
python tests/pages.py
node --test tests/regression.cjs
python -m playwright install chromium webkit
python tests/browser.py
```


**1.1.1 (2026. december 27.)**

- Biztonság: a visszatöltött és tárolt adatok típus- és formátumszűrőn mennek át (egy preparált mentésfájl korábban kódot futtathatott).
- A jegyzet mező elhagyásakor azonnal mentődik; hibás vagy túl nagy fájlt nem tölt vissza.
- A 18+ kapu és az elrejtő takaró mögé nem lehet billentyűzettel kijutni; a takaró Esc-re is bezárul.
- Kisebb javítások: ugráló elrendezés, keresés, napló törlés előtti kérdés, adatvédelmi figyelmeztetés.

**1.1.0 (2026. december 26.)**

- Új: Praktikák oldal (241 praktika, 19 téma), napi praktika a kezdőlapon, a leckék alján a hozzájuk tartozó praktikák.
- Új: Ajánló oldal (69 tétel).
- A Tudástár fülsort kapott: Kérdések, Praktikák, Fogalmak, Ajánló. A felső menü hét elemű, ezért a telefonos alsó sáv 1088 képpont szélességig marad.
- A kereső a praktikákat és az ajánlót is megtalálja.
- A szűrhető listák közös szkriptje (`lista.js`) legördülő szűrőt, ki-be kapcsolható címkét és webcímből érkező szűrést is kezel (például `praktikak.html?kat=oralis` vagy `?l=L27`).
- Javítás: elírás az 5. leckében.
- Új tárolt adat az `erinto.v1` kulcs alatt: `praktikak.k` (kedvencek) és `praktikak.p` (kipróbáltak). A korábbi adatokhoz nem nyúl.

**1.0.0 (2026. december 25.)**: 48 lecke, 10 eszköz, 4 program, tudástár, fogalomtár, kereső, ismétlés.

