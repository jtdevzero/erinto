(()=>{
'use strict';
const $=s=>document.querySelector('#elab '+s), view=$('#labview');
const names=['3D atlasz','Páros vágyfelmérő','Orgazmusélettan','Mozgó ábrák','30 nap kettesben'];
let cancel=()=>{},mode=0;
function choices(list,i,fn,box){
 box.replaceChildren();
 list.forEach((v,j)=>{
  const b=document.createElement('button');
  b.textContent=v;
  if(i>=0)b.setAttribute('aria-pressed',j===i);
  b.onclick=()=>fn(j);
  box.append(b);
 });
}
const clinic='https://my.clevelandclinic.org/health/body/';
const refs=['22823-clitoris','22511-corpus-cavernosum','9119-sexual-response-cycle'];
function foot(n){
 return '<footer><a href="../leckek/L0'+(n+1)+'.html">Kapcsolódó lecke ↗</a>　·　<a href="'+clinic+refs[Math.min(2,n)]+'">Cleveland Clinic ↗</a></footer>';
}
function show(i){
 cancel();cancel=()=>{};mode=i;
 choices(names,i,j=>{
  history.replaceState(null,'',['#atlasz','#paros','#elet','#mozgas','#napok'][j]);
  show(j);
 },$('#labnav'));
 [atlas,pair,cycle,motion,day][i]();
}
const parts=[
 [['Makk','A csikló kívülről elérhető, érzőidegekben gazdag része. A csiklófedő részben vagy teljesen takarhatja.','Mennyit látsz ebből nyugalomban? A látható méretből nem lehet az érzékenységre következtetni.'],
 ['Test','A makk mögött a test a szeméremcsont felé hajlik. Két barlangos test alkotja, amelyek vérrel telődhetnek.','Fordítsd oldalra a modellt. A hajlat segít megérteni, miért csak kis rész látható kívülről.'],
 ['Szárak','A páros szárak a szeméremcsont ágai mellett futnak. A test két oldalának folytatásai.','Elölnézetben keresd meg az elágazást. A két szár a mélyben helyezkedik el.'],
 ['Előcsarnoki hagymák','A hüvelybemenet két oldalán fekvő, a csiklóhoz szorosan kapcsolódó merevedő szövetek. Izgalomban megduzzadhatnak.','A két telt ív és a külső szárak külön képletek. A hüvely és a húgycső itt nincs ábrázolva.']],
 [['Makk','A pénisz végén a szivacsos test kiszélesedése alkotja a makkot. A húgycső a végén nyílik.','A makk és a szár teltsége eltérhet. A bőrt és a fitymát a modell elhagyja.'],
 ['Barlangos testek','Két párhuzamos henger a pénisz háti oldalán. A vér beáramlása és a kiáramlás csökkenése együtt segíti a merevedést.','Forgasd körbe a modellt. A két henger a tövénél külön szárban folytatódik.'],
 ['Szivacsos test','A húgycsövet körülvevő merevedő szövet az alsó oldalon. Általában kevésbé merev, mint a barlangos testek.','Kövesd a középvonalat a tőtől a makkig. A húgycső belül fut, külön nem látszik.'],
 ['Szárak','A barlangos testek a medencében szétválnak, a csontos medencéhez rögzülnek.','A két szárat hasonlítsd össze a csikló száraival. A hasonló felépítés közös fejlődési eredetükre utal.']]
];
function atlas(k=0){
 view.innerHTML='<div id="models"></div><div class="split"><div><div class="plate"><canvas width="840" height="700" role="img"></canvas></div><label>Forgatás · húzd oldalra az ábrát<input type="range" min="-180" max="180" value="18"></label><label>Nagyítás<input type="range" min="75" max="135" value="100"></label></div><div><small>01　/　KIEMELHETŐ RÉSZEK</small><div id="parts"></div><button id="solo" aria-pressed="false">Csak a kiválasztott rész</button><button id="resetView">Alaphelyzet</button><div id="desc" aria-live="polite"></div></div></div><small>Sematikus térmodell, egyes szövetek kiemelve. Az arányok és színek szemléltető jellegűek.</small>'+foot(k);
 choices(['Csikló és környezete','Pénisz'],k,atlas,$('#models'));
 const c=$('canvas'),ctx=c.getContext('2d'),[rot,zoom]=view.querySelectorAll('input'),points=[];
 function tube(id,...path){
  for(let i=1;i<path.length;i++)for(let j=0;j<=32;j++)
   points.push([id,...path[i].map((v,d)=>path[i-1][d]+(v-path[i-1][d])*j/32)]);
 }
 for(const s of [-1,1]){
  if(!k){
   tube(2,[s*5,-45,-16,11],[s*42,-9,-30,10],[s*77,38,-42,8],[s*96,85,-57,4]);
   tube(3,[s*11,-25,2,6],[s*28,12,8,15],[s*34,48,1,20],[s*29,75,-12,13]);
   tube(1,[s*5,-45,-16,11],[s*6,-77,9,10],[s*4,-70,38,8]);
  }else{
   tube(3,[s*15,49,-7,14],[s*48,79,-32,12],[s*70,98,-48,5]);
   tube(1,[s*15,49,-7,14],[s*15,-76,-8,14]);
  }
 }
 if(k){
  tube(2,[0,76,6,16],[0,42,15,10],[0,-78,15,10]);
  tube(0,[0,-75,2,29],[0,-92,2,21],[0,-105,3,10]);
 }else tube(0,[0,-70,39,12],[0,-64,49,10]);
 let selected=0,solo=false;
 $('#solo').onclick=()=>{solo=!solo;$('#solo').setAttribute('aria-pressed',solo);draw()};
 $('#resetView').onclick=()=>{rot.value=18;zoom.value=100;solo=false;$('#solo').setAttribute('aria-pressed',false);pick(0)};
 function draw(){
  const a=rot.value*Math.PI/180,u=Math.cos(a),v=Math.sin(a);
  ctx.setTransform(1,0,0,1,420,350);ctx.clearRect(-420,-350,840,700);
  ctx.strokeStyle='#ffdfbc26';ctx.lineWidth=2;
  for(let i=1;i<=5;i++){ctx.beginPath();ctx.arc(0,0,i*64,0,7);ctx.stroke()}
  ctx.scale(zoom.value*.023,zoom.value*.023);
  const cloud=points.map(([id,x,y,z,r])=>[id,x*u+z*v,y,z*u-x*v,r]).sort((a,b)=>a[3]-b[3]);
  for(const [id,x,y,z,r] of cloud){
   if(solo&&selected!==id)continue;
   const h=[18,344,275,177][id],l=(selected===id?67:42)+z*.09;
   const g=ctx.createRadialGradient(x-r*.32,y-r*.25,0,x,y,r);
   [19,0,-23].forEach((m,j)=>g.addColorStop(j*.5,'hsl('+h+' 68% '+(l+m)+'%)'));
   ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.fill();
  }
  const p=cloud.filter(t=>t[0]===selected).at(-1);
  ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(p[1],p[2],5,0,7);ctx.stroke();
 }
 function pick(j){
  selected=j;choices(parts[k].map(p=>p[0]),j,pick,$('#parts'));
  const [name,info,task]=parts[k][j];
  c.ariaLabel=(k?'Pénisz':'Csikló')+' – '+name;
  $('#desc').innerHTML='<h2>'+name+'</h2><p>'+info+'</p><div class="note">'+task+'</div>';draw();
 }
 rot.oninput=zoom.oninput=draw;
 c.onpointerdown=e=>{
  c.setPointerCapture(e.pointerId);
  const x=e.clientX,b=+rot.value;
  c.onpointermove=t=>{rot.value=((b+(t.clientX-x)*360/c.clientWidth+1980)%360)-180;draw()};
 };
 c.onlostpointercapture=()=>c.onpointermove=null;
 pick(0);
}
const sets=/*CSOMAGOK*/null, days=/*NAPOK*/null;
function lesson(index){
 return '<a href="../leckek/L'+sets[index][1].padStart(2,'0')+'.html">Kapcsolódó lecke · '+sets[index][0]+' →</a>';
}
function day(i=0){
 const [group,title,prompt,task]=days[i], index=Number(group)-1;
 view.innerHTML='<small>30 NAP KETTESBEN · '+(i+1)+'. NAP</small><h2>'+title+'</h2><div class="note"><h3>'+prompt+'</h3><p>'+task+'</p></div><p>Bármelyik nap kihagyható. A válasz maradhat privát.</p><div id="next"></div><label>Nap kiválasztása<select id="day"></select></label><p>'+lesson(index)+'</p><button id="match">Páros kérdések · '+sets[index][0]+'</button>';
 days.forEach((d,j)=>$('#day').add(new Option((j+1)+'. '+d[1],j,false,i===j)));
 $('#day').onchange=e=>day(Number(e.target.value));
 choices(['Előző nap','Következő nap'],-1,j=>day(i+(j?1:-1)),$('#next'));
 $('#next').firstChild.disabled=i===0;
 $('#next').lastChild.disabled=i===29;
 $('#match').onclick=()=>{$('#labnav').children[1].click();$('#set').value=index};
}
function pair(){
 let topics=[],group=0;
 const common=new Set();
 cancel=()=>{common.clear();view.replaceChildren()};
 function screen(html,labels,fn){
  view.innerHTML='<div tabindex="-1">'+html+'</div><div id="actions"></div><hr><button id="wipe">Törlés és újrakezdés</button>';
  choices(labels,-1,fn,$('#actions'));$('#wipe').onclick=()=>show(1);
  view.firstChild.focus({preventScroll:true});
 }
 function ask(who,i){
  if(i===topics.length){
   if(!who)screen('<h2>Add át a készüléket</h2><p>Az első kör lezárult. Most a második fél válaszoljon önállóan.</p>',['Második kör indítása'],()=>ask(1,0));
   else screen('<h2>Mindketten készen álltok?</h2><p>Csak a közösen választott témák jelennek meg.</p>',['Eredmény együtt'],result);
   return;
  }
  const [category,q]=topics[i];
  screen('<small>'+ (who+1)+'. kör　 /　'+(i+1)+' · '+topics.length+'</small><progress aria-label="Haladás" value="'+i+'" max="'+topics.length+'"></progress><p>'+category+'</p><h2>'+q+'</h2><p>Szívesen beszélnél erről ma?</p>',['Igen','Talán','Nem','Kihagyom'],j=>{
   if(!who&&j===0)common.add(i);
   if(who&&j!==0)common.delete(i);
   ask(who,i+1);
  });
 }
 function result(){
  screen('<h2>Közös beszélgetéseitek</h2><p>A közös igen csak beszélgetésre szól. Bármikor megállhattok.</p>'+
   ([...common].map(i=>'<div class="note"><strong>'+topics[i][1]+'</strong><br>'+topics[i][2]+'</div>').join('')||'<p>Ma nincs közös igen. Ez rendben van. Nem kell indokolni vagy újratárgyalni a döntést.</p>'),[],()=>{});
  view.insertAdjacentHTML('beforeend','<p>'+lesson(group)+'</p>');
  common.clear();
 }
 screen('<small>02　/　KÉT KÜLÖN KÖR</small><h2>Miről beszélnénk szívesen?</h2><p>Ugyanazon az eszközön, egymás után válaszoljatok a kiválasztott blokk tíz témájára. Hagyjatok egymásnak privát teret.</p><div class="note">Csak két igenből lesz közös téma. A többi választ nem mutatjuk meg. A saját igenedből viszont következtethetsz arra, hogy a másik nem jelölt igent.</div><p>Nincs mentés vagy beküldés. Modulváltáskor és az oldal elhagyásakor a kitöltés törlődik. Közös eszközön ez nem véd a képernyő megfigyelése ellen.</p>',['Első kör indítása'],()=>{
  group=Number($('#set').value);
  const [name,,question,items]=sets[group];
  topics=items.split(';').map(t=>[name,t,question]);
  ask(0,0);
 });
 $('#actions').insertAdjacentHTML('beforebegin','<label>20 témakör · 200 kártya<select id="set"></select></label>');
 sets.forEach(([name],i)=>$('#set').add(new Option((i+1)+'. '+name,i)));
}
window.addEventListener('pagehide',()=>{if(mode===1)show(1)});
const phases=[
 ['Vágy','Az érdeklődés indulhat magától, de kellemes közelségre válaszul is megjelenhet. A figyelmet a fáradtság és a biztonságérzet is befolyásolja.','Lehet-e vágy azonnali testi változás nélkül?','Igen. A szubjektív élmény és a testi válasz nem mindig egyszerre jelenik meg.'],
 ['Izgalom','Fokozódhat a nemi szervek vérellátása, megjelenhet nedvesedés vagy merevedés. Gyorsulhat a légzés, nőhet az izomfeszülés. A változások hullámozhatnak.','Jelent-e a testi válasz beleegyezést?','Nem. Akaratlan reakció is lehet. Kérdezz rá, és csak szabadon adott, aktuális igen mellett folytasd.'],
 ['Orgazmus','Az izgalom rövid csúcspontján a medencefenék izmai akaratlanul, ritmikusan összehúzódhatnak. Az érzékelt intenzitás változó. Az orgazmus és az ondó kilövellése külön folyamat, bár gyakran együtt történik.','Kötelező állomás ez minden együttlétben?','Nem. Az öröm és elégedettség orgazmus nélkül is teljes lehet. A görbe csak egy lehetséges lefutás.'],
 ['Oldódás','Az izmok ellazulhatnak, a légzés és keringés fokozatosan nyugalmi állapotba térhet vissza. Átmeneti túlérzékenység vagy újabb izgalom is előfordulhat.','Mennyi ideig tart a regenerálódás?','Nincs egységes idő. Van, akinél átmenetileg nehéz újabb orgazmust átélni. A közelség és a pihenés igénye is eltérhet.']
];
function cycle(i=2){
 const [title,body,q,a]=phases[i];
 view.innerHTML='<div id="phase"></div><div class="split"><div><div class="plate"><svg viewBox="0 0 400 240" role="img" aria-label="Példagörbe az izgalom változásáról, kiemelve a következő szakasz: '+title+'"><defs><linearGradient id="wave"><stop stop-color="#87e6d9"/><stop offset="1" stop-color="#ffac84"/></linearGradient></defs><path stroke="#ffffff30" d="M25 50H375 M25 100H375 M25 150H375 M25 200H375"/><path fill="none" stroke="url(#wave)" stroke-width="5" d="M25 195 Q80 193 110 144 T180 109 Q210 132 240 36 C263 154 310 187 375 197"/><circle cx="'+[25,110,240,375][i]+'" cy="'+[195,144,36,197][i]+'" r="10" stroke="#fff" stroke-width="3" fill="#b74568"/><text x="20" y="24" fill="#fff">Izgalom</text><text x="330" y="227" fill="#fff">Idő →</text></svg></div><small>Szemléltető példa. A szakaszok átfedhetik egymást, kimaradhatnak vagy ismétlődhetnek.</small></div><div><h2>'+title+'</h2><p>'+body+'</p><details class="note"><summary>'+q+'</summary>'+a+'</details></div></div>'+foot(i<2?2:3);
 choices(phases.map(p=>p[0]),i,cycle,$('#phase'));
}
const scenes=[
 ['Véráramlás','A merevedő szövet','A világos pontok a beáramlást, a táguló üregek a vérrel telődést szemléltetik. A valóságban sok apró, összekapcsolódó tér található a szövetben.','Figyeld meg a térfogat változását. A telődés fokozatos, és a kiáramlás is befolyásolja.'],
 ['Izommunka','A medencefenék','Az ívek a medence alját támasztó izomrétegeket jelölik. Összehúzódáskor emelkedhetnek, majd visszaengednek.','Orgazmuskor akaratlan összehúzódások követhetik egymást. A rajz ritmusa nem edzésterv vagy mérce.'],
 ['Légzés','A mellkas mozgása','Belégzéskor a rekeszizom lejjebb mozdul, a tüdő kitágul. Kilégzéskor a rekesz visszaemelkedik.','Izgalomban a légzés gyorsulhat. A légzésszámból önmagában nem olvasható ki, mit érez a másik.']
];
function motion(i=0){
 cancel();
 const [,title,body,note]=scenes[i];
 view.innerHTML='<div id="scene"></div><div class="split"><div><div class="plate"><svg viewBox="0 0 400 270" role="img" aria-label="'+title+'"></svg></div><label>Idővonal<input type="range" min="0" max="1000" value="0"></label><button class="primary" id="play">Lejátszás</button><button id="reset">Elejére</button></div><div><h2>'+title+'</h2><p>'+body+'</p><div class="note">'+note+'</div><small>Lassított, sematikus ábra. A csúszkával képkockánként haladhatsz.</small></div></div>'+foot(i===0?1:2);
 choices(scenes.map(x=>x[0]),i,motion,$('#scene'));
 const slider=$('input'),play=$('#play'),svg=$('svg');
 let frame=0,start;
 function paint(){
  const t=slider.value/1000,f=Math.sin(Math.PI*t)**2,r=f*Math.sin(4*Math.PI*t)**2;
  let art='';
  if(i===0){
   art='<path d="M20 135H380" stroke="#f49784" stroke-width="24"/>';
   for(let j=0;j<12;j++)art+='<circle fill="#fff0b2" cx="'+(22+((j*30+720*t)%360))+'" cy="135" r="4"/>';
   for(let j=0;j<6;j++)art+='<ellipse cx="'+(112+j%3*88)+'" cy="'+(j<3?90:180)+'" rx="'+(22+18*f)+'" ry="'+(34+10*f)+'" fill="#e6768a99" stroke="#ffbea0"/>';
  }else if(i===1){
   art='<path d="M55 32 Q20 121 97 164 M345 32 Q380 121 303 164" stroke="#ffe0bf" stroke-width="22" fill="none"/>';
   for(let j=0;j<7;j++)art+='<path d="M65 '+(95+j*8)+' Q200 '+(255+j*9-135*r)+' 335 '+(95+j*8)+'" fill="none" stroke="'+(j%2?'#f89783':'#efc1aa')+'" stroke-width="6"/>';
  }else{
   art='<path d="M200 14V75L150 121M200 75L250 121" fill="none" stroke="#93e8dd" stroke-width="12"/>';
   for(const s of [-1,1])art+='<ellipse cx="'+(200+s*69)+'" cy="'+(115+15*f)+'" rx="'+(49+14*f)+'" ry="'+(68+16*f)+'" stroke="#ffcba3" fill="#e7818888"/>';
   art+='<path d="M60 230 Q200 '+(127+95*f)+' 340 230" fill="none" stroke="#93e8dd" stroke-width="9"/>';
  }
  svg.innerHTML='<g stroke-linecap="round">'+art+'</g>';
 }
 function stop(){cancelAnimationFrame(frame);frame=0;play.textContent='Lejátszás'}
 cancel=stop;
 function tick(now){
  slider.value=Math.min(1000,(now-start)/8);paint();
  if(+slider.value===1000)stop();else frame=requestAnimationFrame(tick);
 }
 play.onclick=()=>{
  if(frame)return stop();
  if(+slider.value===1000)slider.value=0;
  start=performance.now()-slider.value*8;play.textContent='Szünet';frame=requestAnimationFrame(tick);
 };
 slider.oninput=()=>{stop();paint()};
 $('#reset').onclick=()=>{stop();slider.value=0;paint()};
 paint();
}
function openPanel(){
 const tab=['#atlasz','#paros','#elet','#mozgas','#napok'].indexOf(location.hash);
 show(Math.max(0,tab));
}
window.addEventListener('hashchange',openPanel);
openPanel();
})();
