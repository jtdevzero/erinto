(() => {
  'use strict';
  const E = window.Erinto, el = E.el, one = s => document.querySelector(s);
  const title = text => el('h2',{text});
  const para = text => el('p',{text});
  const link = (text,href) => el('a',{text,href});
  const btn = (text,onclick) => el('button',{type:'button',class:'gomb masodlagos',text,onclick});
  const live = () => el('div',{'aria-live':'polite'});
  const box = one('#dontes');
  if (box) {
    const q = [...document.querySelectorAll('.kviz-kerdes')];
    const scene = one('#melyites h3 + p').textContent;
    const goal = one('#melyites .proba p').textContent;
    const feedback = one('#melyites .eset p').textContent;
    const stage = live();
    const map = el('div',{class:'agak'});
    map.innerHTML = '<svg viewBox="0 0 320 96" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><path d="M40 48 C100 48 100 18 160 18 S220 48 280 48"/><path d="M40 48 C100 48 100 78 160 78 S220 48 280 48"/></g><g fill="currentColor"><circle cx="40" cy="48" r="7"/><circle cx="280" cy="48" r="7"/></g><g text-anchor="middle" fill="currentColor" font-size="12"><text x="40" y="71">Eset</text><text x="160" y="36">Alkalmazás</text><text x="160" y="68">Újragondolás</text><text x="280" y="71">Próba</text></g></svg>';
    function ask(question) {
      stage.replaceChildren(para(question.querySelector('.kviz-k').textContent.slice(3)));
      [...question.querySelectorAll('button')].forEach((b,i) => {
        stage.append(btn(b.textContent,() => {
          const ok = i === Number(question.dataset.helyes);
          map.dataset.path = ok ? 'yes' : 'retry';
          stage.replaceChildren(para(ok ? 'Alkalmazás' : 'Gondold át újra'),para(question.querySelector('.kviz-magy').textContent));
          if (ok) stage.append(para(feedback),btn('Gondolatkísérlet',() => {
            stage.replaceChildren(para(goal),link('A gyakorlat lépései','#gyakorlat'),btn('Másik döntést próbálok',start));
          }));
          else stage.append(btn('Újra próbálom',()=>ask(question)),btn('Alapozó kérdés',()=>ask(q[0])),link('Vissza az esethez','#melyites'));
        }));
      });
    }
    function start() {
      delete map.dataset.path;
      stage.replaceChildren(para(scene),btn('Döntök',()=>ask(q[Number(document.body.dataset.leckeId.slice(1))>48 ? 2 : 3])));
    }
    box.append(title('Döntési út'),map,stage,link('Saját tanulási út','../utak.html'));
    start();
    return;
  }
  // Stabil sorrend a témakód első változatában.
  const themes = [
    ['Kérések','Ki tudom mondani, mire lenne szükségem.',[14,62,64],'Miből vennéd észre, hogy pontosan értettem a kérésed?','figyelem'],
    ['Határok','Tudok nemet mondani és egy nemet elfogadni.',[13,61,99],'Hogyan jelezzük, ha valamelyikünk meggondolta magát?','ter'],
    ['Közelség','Meg tudom nevezni, milyen közelség esne jól.',[25,73,101],'Milyen közös idő esne jól érintés nélkül is?','ter'],
    ['Figyelem','Tanács előtt rákérdezek, milyen segítség esne jól.',[47,95,104],'Mikor segít, ha csak végighallgatlak?','figyelem'],
    ['Saját idő','Tudok pihenőidőt kérni és adni.',[48,96,103],'Melyik feladat átadásával jutna időd valódi pihenésre?','ter']
  ];
  const profile = one('#profil'), pair = one('#par'), state = E.Tar.olvas();
  const result = live(), keys = 'abcde', saved = state.profil || {};
  profile.append(title('Közelség és kommunikáció'),para('Mennyire könnyű ez most neked? 1 = nehéz, 5 = könnyű. A térkép pillanatnyi önértékelés. Csak a Mentés gombbal kerül a profil a böngészőbe és az innen készített mentésekbe.'));
  const inputs = themes.map(([name,question],i) => {
    const input = el('select',{'aria-label':question},['Válassz',1,2,3,4,5].map((x,j)=>el('option',{text:x,value:j})));
    input.value = saved[keys[i]] || 0;
    input.onchange = show;
    profile.append(el('label',{class:'skala'},[question,input]));
    return input;
  });
  const lesson = n => 'L'+String(n).padStart(2,'0');
  function show() {
    result.replaceChildren();
    const values = inputs.map(x=>Number(x.value));
    if (values.includes(0)) return;
    result.append(title('Intimitástérkép'));
    const order = themes.map((_,i)=>i).sort((a,b)=>values[a]-values[b]);
    for (const i of order) {
      const [name,,path,card] = themes[i];
      result.append(el('p',{class:'skala'},[name+' · '+values[i]+'/5',el('meter',{min:0,max:5,value:values[i],'aria-label':name})]));
      if (i===order[0]) {
        result.append(para('Ezt jelölted a legnehezebbek közé. Kezdő kérdés magadnak vagy kettesben'),para(card));
        const steps = path.map(lesson);
        const next = steps.find(id=>!(state.leckek||{})[id]?.kesz);
        result.append(el('ol',{},steps.map((id,j)=>el('li',{},[link(['Alapok','Eset','Átültetés'][j]+' · '+id,'leckek/'+id+'.html'),id===next?' ← innen folytasd':(state.leckek||{})[id]?.kesz?' ✓':'']))));
      }
    }
    result.append(link('Ismétlés a hibák alapján','ismetles.html'));
  }
  const msg = live();
  profile.append(result,btn('Profil mentése',()=>{
    if (inputs.some(x=>x.value==='0')) { msg.textContent='Mind az öt sorban válassz értéket.'; return; }
    if (E.Tar.modosit(a=>{a.profil=Object.fromEntries(inputs.map((x,i)=>[keys[i],+x.value]));})) msg.textContent='Elmentve ezen az eszközön.';
  }),btn('Profil törlése',()=>{
    if(E.Tar.modosit(a=>{delete a.profil;})){
      inputs.forEach(x=>x.value=0); show(); msg.textContent='A helyi profilt töröltem.';
    }
  }),msg);
  show();
  const out = live(), code = el('input',{autocomplete:'off',maxlength:8,'aria-label':'Kapott kód',placeholder:'E1-…'});
  pair.append(title('Páros műhely'),para('Két külön eszközön jelöljétek meg, miről beszélnétek szívesen. A kód a kijelölt témákat nyíltan tartalmazza, bárki visszaolvashatja. Pontszámot nem tartalmaz. Csak önként mutassátok meg egymásnak. A beszélgetés bármikor leállítható.'));
  const checks=themes.map(([name])=>{
    const c=el('input',{type:'checkbox',autocomplete:'off',onchange:invalidate});
    pair.append(el('label',{class:'pipa'},[c,' '+name]));
    return c;
  });
  const share=live();
  function invalidate(){share.replaceChildren();out.replaceChildren();}
  function reset(){invalidate();checks.forEach(c=>c.checked=false);code.value='';}
  code.oninput=()=>out.replaceChildren();
  pair.append(btn('Kijelölt témáim megosztása',()=>{
    invalidate();
    const digits=checks.map((x,i)=>x.checked?i+1:'').join('');
    if (!digits){share.textContent='Előbb jelölj ki legalább egy témát.';return;}
    share.append(para('Saját kódod · E1-'+digits),para('A másik fél engedélyével írd be az ő kódját.'),code,btn('Közös témák megmutatása',()=>{
      out.replaceChildren();
      const other=code.value.trim().toUpperCase();
      if(!/^E1-[1-5]{1,5}$/.test(other)||[...new Set(other.slice(3))].sort().join('')!==other.slice(3)){out.textContent='Ellenőrizd a kódot.';return;}
      themes.forEach(([name,,,card,program],i)=>{
        if(digits.includes(i+1)&&other.slice(3).includes(i+1)) out.append(el('h3',{text:name}),para(card),link(program==='ter'?'Tér és közelség':'Meghallgatás tanácsadás előtt','programok/'+program+'.html'));
      });
      if(!out.children.length) out.textContent='Most nincs közös téma. Itt meg is állhattok.';
    }));
  }),share,out,btn('Páros adatok ürítése',reset));
  window.addEventListener('pagehide',reset);
  reset();
  if(location.hash==='#par') pair.scrollIntoView();
})();
