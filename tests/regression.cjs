const fs = require('node:fs'), vm = require('node:vm');
const assert = require('node:assert/strict');
const test = require('node:test');
const read = f => fs.readFileSync(f,'utf8');
function tab(store) {
  const events = {};
  const window = {addEventListener:(k,fn)=>events[k]=fn};
  const document = {documentElement:{}, body:{getAttribute(){}},addEventListener(){}};
  const ctx = {localStorage:store, window,document,location:{reload(){}},setTimeout,clearTimeout};
  const code = read('assets/js/alap.js').split('  /* 18+ kapu */')[0];
  return vm.runInNewContext(code+'return {Tar,tisztit,kesleltet,azonnal};})()',ctx);
}
test('Törlés után a másik lap sem írhat vissza',()=>{
  let raw = JSON.stringify({kor:1,leckek:{L01:{jegyzet:'teszt'}}});
  const store = {getItem:()=>raw,setItem:(k,v)=>raw=v,removeItem:()=>raw=null};
  const a=tab(store), b=tab(store);
  assert.equal(a.Tar.olvas().kor,1);
  assert(b.Tar.torol());
  a.Tar.modosit(v=>v.kor=1);
  assert.equal(raw,null);
});
test('Függő mentés törlése, hibás törlés jelzése',()=>{
  const a=tab({getItem:()=>null,removeItem(){}});
  let fired=false;
  a.kesleltet(()=>fired=true,100)();
  assert(a.Tar.torol()); a.azonnal(); assert(!fired);
  assert(!tab({removeItem(){throw Error()}}).Tar.torol());
});
test('Típusok, dátumok és 1.1.1 kompatibilitás',()=>{
  const {tisztit}=tab({});
  const a=tisztit({kor:'false',leckek:{L01:{kesz:'false',keszDatum:'2026-02-29'}}});
  assert.equal(a.kor,undefined); assert.equal(Object.keys(a.leckek.L01).length,0);
  const old={kor:1,leckek:{L01:{kesz:true,keszDatum:'2024-02-29',jegyzet:'őű'}}};
  assert.deepEqual(JSON.parse(JSON.stringify(tisztit(old))),old);
});
test('Hibás offline telepítés elutasítása és teljes újrapróbálkozás',async()=>{
  const events={};let fail=true,count=0;
  const self={registration:{scope:'https://example.org/erinto/'},addEventListener:(k,f)=>events[k]=f};
  const caches={open:async()=>({addAll:async req=>{count=req.length;if(fail)throw Error('offline')}})};
  vm.runInNewContext(read('sw.js'),{self,caches,URL,Request});
  const run=()=>new Promise(resolve=>events.install({waitUntil:resolve}));
  await assert.rejects(run());fail=false;await run();assert(count>=118);
});
test('Jelszavas mentés, rossz jelszó és sérült fájl',async()=>{
  const window={};
  vm.runInNewContext(read('assets/js/mentes.js'),{window,crypto,TextEncoder,TextDecoder,atob,btoa});
  const {zar,nyit}=window.Mentes;
  const pw='teszt-jelszo-123', data={jegyzet:'árvíztűrő'};
  const file=await zar(data,pw);
  assert.equal((await nyit(file,pw)).jegyzet,data.jegyzet);
  await assert.rejects(nyit(file,'hibas'));
  await assert.rejects(nyit({...file,adat:'AA=='},pw));
});
test('3.0 haladás megőrzése és 7.0 profil szűrése',()=>{
  const {tisztit}=tab({});
  const old={kor:1,leckek:{L48:{kesz:true,kviz:{'L48-Q4':1},jegyzet:'saját'}},ismetles:{'L48-Q4':{d:3,e:'2026-12-27'}}};
  assert.deepEqual(JSON.parse(JSON.stringify(tisztit(old))),old);
  assert.equal(tisztit({...old,profil:{a:8,b:2,c:3,d:4,e:5}}).profil,undefined);
  const x=tisztit({...old,profil:{a:1,b:2,c:3,d:4,e:5,kod:'E1-123'},par:'E1-23'});
  assert.equal(x.profil.e,5);
  assert.ok(!JSON.stringify(x).includes('E1-'));
});
