/* A privát napló elkülönül a sima jegyzetektől. A kulcs csak az aktuális művelethez kell. */
(() => {
  const box=document.querySelector('#privat');
  if (!box) return;
  const key='erinto.privat.v1', field=id=>box.querySelector('#'+id);
  const pw=field('kulcs'), text=field('lap'), state=field('allapot');
  const open=field('nyitas'), save=field('zaras'), close=field('eldob');
  let version, epoch=0, timer;
  function lock(message='Zárva. A nem mentett szerkesztések elvesztek.') {
    epoch++;
    clearTimeout(timer);
    pw.value=text.value=field('megerosit').value='';
    version=undefined;
    field('szerkeszto').hidden=true;
    open.disabled=false;
    save.disabled=false;
    state.textContent=message;
  }
  function renew(){
    clearTimeout(timer);
    timer=setTimeout(()=>lock(),300000);
  }
  open.onclick=async()=>{
    if (pw.value.length<12) {state.textContent='Legalább 12 karaktert írj be.';return}
    const current=++epoch;
    open.disabled=true;
    try {
      const raw=localStorage.getItem(key);
      const note=raw===null?'':(await Mentes.nyit(JSON.parse(raw),pw.value)).note;
      if(current!==epoch)return;
      if(typeof note!=='string'||raw!==localStorage.getItem(key))throw Error();
      version=raw;
      text.value=note;
      field('szerkeszto').hidden=false;
      state.textContent=raw===null?'Új lap. A mentéskor megadott jelszóval tudod majd megnyitni.':'Megnyitva. Mentéshez add meg ismét a jelszót.';
      renew();
      text.focus();
    }catch{
      if(current===epoch)lock('Nem sikerült megnyitni. Ellenőrizd a jelszót és a tárhelyet.');
    }finally{if(current===epoch)pw.value=''}
  };
  save.onclick=async()=>{
    if(version===undefined||save.disabled)return;
    const current=epoch, secret=pw.value;
    if(secret.length<12||secret!==field('megerosit').value){
      state.textContent='A mentéshez kétszer írd be ugyanazt a legalább 12 karakteres jelszót.';
      return;
    }
    pw.value=field('megerosit').value='';
    save.disabled=true;
    text.readOnly=true;
    try{
      if(version!==null)await Mentes.nyit(JSON.parse(version),secret);
      const encrypted=await Mentes.zar({note:text.value},secret);
      if(current!==epoch)return;
      if(localStorage.getItem(key)!==version)throw Error();
      localStorage.setItem(key,JSON.stringify(encrypted));
      lock('Titkosítva mentve és lezárva.');
    }catch{
      if(current===epoch)state.textContent='Nem mentettük. Ellenőrizd a korábbi jelszót, a tárhelyet és a többi lapot.';
    }finally{if(current===epoch)save.disabled=false;text.readOnly=false}
  };
  close.onclick=()=>lock();
  box.oninput=renew;
  window.addEventListener('pagehide',()=>lock());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)lock()});
  window.addEventListener('storage',e=>{if(!e.key||e.key===key)lock('Másik lapon változott a napló. Zárva.')});
  lock('Zárva.');
})();
