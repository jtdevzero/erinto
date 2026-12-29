const mount=document.querySelector('#muvek')
const home=!document.body.dataset.leckeId
const sheet=document.createElement('style')
sheet.textContent=`
#muvek{background:linear-gradient(130deg,#210f20,#591c35);color:#fff3e4;border-radius:20px;padding:clamp(14px,3vw,30px);margin:18px 0;overflow-wrap:anywhere}
[data-diszkret="1"] #muvek,[data-kapu="1"] #muvek{display:none!important}
#muvek summary{color:#ffd39e;font:1.35rem Georgia;cursor:pointer;line-height:1.5}
#muvek :is(h3,p){color:inherit}#muvek a{color:#ffd69f}
#muvek :is(select,button){border:1px solid #ca8892;color:#fff4ea;background:#40192b;max-width:100%;padding:11px;border-radius:10px;font:inherit;cursor:pointer;margin:4px 0}
#muvek button:hover{background:#71304a}
#muvek .wall{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,233px),1fr));gap:14px}
#muvek figure{background:#210f1c;padding:15px;margin:0;border:1px solid #91546a;border-radius:15px;min-width:0}
#muvek :is(img,video){display:block;width:100%;max-height:430px;object-fit:contain;background:#140c12}
#muvek figcaption{font-size:.92rem;color:#ffe1c1;line-height:1.55;margin-top:8px}
#muvek strong{font:1.3rem Georgia;display:block;margin:10px 0}
#muvek small{letter-spacing:.08em;color:#ffbeac}
`
document.head.append(sheet)
function el(parent,tag,txt=''){
 const e=document.createElement(tag);e.textContent=txt;parent.append(e);return e
}
function link(p,name,url){const a=el(p,'a',name);a.href=url;a.rel='noreferrer';return a}
function button(p,name,f){const b=el(p,'button',name);b.type='button';b.onclick=f;return b}
const headings=['Test és önkép','Vágy és képzelet','Közeledés és határok','Döntés és gondoskodás','Mozdulat és figyelem','Szerepek és közösségek','Idő és változás','Közelség és különállás']
const questions=['Milyen testtartást látsz? Mi az, amit a kép alapján csak feltételezel?','Melyik részlet vonzza először a tekinteted? Mit változtat a hangulaton a fény?','Képzelj el két különböző mondatot a jelenethez. Hogyan kérdeznél rá a másik szándékára?','Mi az, amit biztosan megfigyelhetsz? Mihez kellene még információ?','Figyeld a súlypontot és a támaszokat. Melyik apró változás hozna több kényelmet?','Melyik részletet értelmeznéd másként egy másik korszakban?','Miből érzékeled az idő múlását? Mit tennél a következő képkockára?','Mekkora teret hagy a kompozíció az egyedüllétnek és a találkozásnak?']
function paint(data,titles){
 const {art,video,gif,diagram}=data
 const n=art.flat().length
 const panel=el(mount,'div')
 el(panel,'p',n+' műalkotás · '+video.length+' videó · '+gif.length+' animáció · '+diagram.length+' anatómiai rajz')
 let current=Number(document.body.dataset.leckeId?.slice(1)||1)-1
 if(home){
  const list=el(panel,'select');list.setAttribute('aria-label','A tárlat leckéje')
  titles.forEach((s,i)=>list.add(new Option((i+1)+'. '+s,i)))
  list.onchange=()=>{current=Number(list.value);draw()}
 }
 const area=el(panel,'div')
 function draw(){
  area.replaceChildren()
  const topic=current<96?current%48:[1,5,12,23,24,30,39,47][current-96]
  const section=Math.floor(topic/6)
  el(area,'small',headings[section].toUpperCase())
  if(home)link(el(area,'p'),titles[current]+' ↗','leckek/L'+String(current+1).padStart(2,'0')+'.html#muvek')
  el(area,'p',questions[section])
  el(area,'p','A műalkotások beszélgetésindítók. Az előnézetek kérésre töltődnek be a National Gallery of Art vagy a Wikimedia szerveréről. A videók angol nyelvűek.')
  const grid=el(area,'div');grid.className='wall'
  function tile([title,url,page,author,license,terms],kind){
   const f=el(grid,'figure');el(f,'small',kind);el(f,'strong',title)
   const frame=el(f,'div')
   const caption=el(f,'figcaption',author+' · ');link(caption,license,terms);caption.append(' · ');link(caption,'Forrás ↗',page)
   const toggle=button(frame,'Megnyitás',()=>{
    if(frame.children.length>1){frame.lastChild.remove();toggle.textContent='Megnyitás';return}
    const m=el(frame,kind==='VIDEÓ'?'video':'img');m.alt=title;m.controls=true;m.playsInline=true;m.preload='metadata'
    m.onerror=()=>{m.remove();el(frame,'p','Nem tölthető be. Nyisd meg a forrást.')}
    toggle.textContent='Bezárás';m.src=url
   })
  }
  for(const [uuid,title,author,date,id] of art[current]){
   const src='https://api.nga.gov/iiif/'+uuid+'/full/!600,600/0/default.jpg'
   tile([title,src,'https://www.nga.gov/collection/art-object-page.'+id+'.html',[author,date,'National Gallery of Art'].filter(Boolean).join(' · '),'Open Access','https://www.nga.gov/artworks/free-images-and-open-access'],'MŰALKOTÁS')
  }
  if([1,20,25,28].includes(topic))tile(diagram[0],'ANATÓMIA')
  const focus={2:0,3:1,5:4,10:6,20:0,22:3,24:5,25:5,26:6,27:4,34:2,37:4,40:1}
  if(topic in focus)tile(video[focus[topic]],'VIDEÓ')
  else {
   el(area,'p','Választható szünet a beszélgetés előtt. Figyeld meg a légzőmozgást a rajzon, a saját tempódban.')
   tile(gif[current%gif.length],'ANIMÁCIÓ')
  }
  const extras=el(area,'details');el(extras,'summary','Anatómiai videók és légzésanimációk')
  const group=el(extras,'div');group.className='wall'
  for(const [arr,label] of [[video,'VIDEÓ'],[gif,'ANIMÁCIÓ'],[diagram,'ANATÓMIA']]){
   for(const item of arr){tile(item,label);group.append(grid.lastChild)}
  }
 }
 draw()
}
let loaded=false
async function start(){
 if(loaded||!mount.open)return
 loaded=true
 const msg=el(mount,'p','Katalógus betöltése…')
 try{
  const response=await fetch(new URL('tarlat.json',import.meta.url))
  const data=await response.json()
  paint(data,home?JSON.parse(mount.dataset.names):null);msg.remove()
 }catch{loaded=false;msg.textContent='A katalógus nem érhető el. Ellenőrizd a kapcsolatot és nyisd ki újra.';mount.addEventListener('toggle',()=>msg.remove(),{once:true})}
}
mount.addEventListener('toggle',start)
mount.addEventListener('toggle',()=>{if(!mount.open)mount.querySelectorAll('video').forEach(v=>v.pause())})
if(location.hash==='#muvek')mount.open=true
start()
