const mk=require('../src/engine.js'),CAT=require('../src/catalogue.json'),LAB=require('../src/labels.json'),A=require('assert');
const E=mk(CAT,LAB);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
const st=(log=[],x={})=>({v:1,log,notes:{},muted:[],shown:[],opt:{distance:'close'},...x});
const ev=(id,a,r=[])=>({id,a,t:Date.now(),r});let n=0;// node test/engine.test.cjs        tutto;   node test/engine.test.cjs 0/3   una parte su tre (0, 1, 2 insieme = tutto)
const [PART,OF]=(process.argv[2]||'0/1').split('/').map(Number),mine=l=>l.filter((x,i)=>i%OF===PART);let seen=0;
const T=(name,f,split)=>{if(!split&&seen++%OF!==PART)return;const t0=Date.now();f();n++;console.log('ok',name,((Date.now()-t0)/1000).toFixed(1)+'s')};
const liked=['la-jetee','pedro-paramo','austerlitz','disintegration'].map(i=>ev(i,'liked'));
T('filtri arte/tempo sempre rispettati, mai opere già risposte',()=>{for(const art of mine([null,...LAB.tags.art.map(a=>a.id)]))for(const time of [null,'t10','t60','t120'])for(const feel of [null,...E.FEELS])for(const distance of E.DISTANCES)for(const S of [st(),st(liked)]){
  const r=E.recommend({art,time,feel,distance},S,rnd);if(r.fail){A(r.loosen.length||!art&&!time,JSON.stringify(r));continue}
  for(const id of [r.id,...r.alts]){A(E.fits(E.byId[id],art,time));A(!S.log.some(l=>l.id===id))}
  A(r.reasons.length>=1&&r.reasons.length<=3);A(new Set([r.id,...r.alts]).size===1+r.alts.length);
  if(feel&&!E.feels(E.byId[r.id],feel))A(r.notes.includes('feel'))}},1);
T('filtro impossibile: fallisce e suggerisce',()=>{const r=mk(CAT.filter(e=>!(e.art==='film'&&e.time==='t10')),LAB).recommend({art:'film',time:'t10'},st(),rnd);A.equal(r.fail,'filters');A.equal(r.loosen.length,2)});
T('notorietà: ogni fascia rispettata da consiglio e alternative, in ogni arte e distanza; senza scelta entrano tutte',()=>{const F={known:[4,5],mid:[3,3],hidden:[1,2]},by=Object.fromEntries(CAT.map(e=>[e.id,e]));
  for(const S of [st(),st([ev('la-jetee','liked'),ev('pedro-paramo','liked')])])for(const f in F)for(const art of [undefined,...new Set(CAT.map(e=>e.art))])for(const distance of ['close','step','leap']){const r=E.recommend({fame:f,art,distance},S,rnd);A(!r.fail);for(const i of [r.id,...r.alts]){const v=by[i].scales.fame;A(v>=F[f][0]&&v<=F[f][1],f+' '+i)}}
  const r=mk(CAT.filter(e=>e.scales.fame>2),LAB).recommend({fame:'hidden'},st(),rnd);A.equal(r.fail,'filters');A.deepEqual(r.loosen.map(x=>x.drop),[['fame']])});
T('tutto già risposto',()=>{const r=E.recommend({},st(CAT.map(e=>ev(e.id,'soso'))),rnd);A.equal(r.fail,'answered');A.equal(r.loosen.length,0)});
T('togliere una risposta annulla tutto',()=>{const a=E.taste(liked),b=E.taste([...liked,ev('great-wave','disliked',['too-slow','theme'])].slice(0,4));A.deepEqual(a,b)});
T('rifiuto: solo tratti profondi, poco; soso/notnow neutri',()=>{const t=E.taste([ev('la-jetee','disliked')]);for(const k in t.p){A(/^(method|theme|tone|sensation):/.test(k));A(t.p[k]<0&&t.p[k]>-.5)}
  for(const a of ['soso','notnow','known'])A.deepEqual(E.taste([ev('la-jetee',a)]).p,{});A.deepEqual(E.taste([ev('la-jetee','disliked',['wrong-moment'])]).p,{})});
T('motivi spostano le scale',()=>{A(E.taste([ev('la-jetee','disliked',['too-slow'])]).scales.pace>0);A(E.taste([ev('la-jetee','disliked',['too-long'])]).scales.time<0)});
T('distanza: vicino > passo > salto',()=>{const m={};for(const d of E.DISTANCES){let t=0,art=0;for(let i=0;i<60;i++){const S=st(liked);const r=E.recommend({distance:d},S,rnd);t+=Math.max(...liked.map(l=>E.sim(E.byId[l.id],E.byId[r.id])));
  if(d==='leap'){const x=r.reasons.find(q=>q.y==='leap');A(x&&x.ch.length&&/^(method|theme|tone|sensation)/.test(x.key))}}m[d]=t/60}console.log(m);A(m.close>m.step&&m.step>m.leap)});
T('100 di fila: niente ripetizioni entro 40, mai stessa arte di seguito, né stesso autore vicino',()=>{const S=st(liked);for(let i=0;i<100;i++){const r=E.recommend({distance:'close'},S,rnd);A(!S.shown.slice(-40).includes(r.id));const l=S.shown.at(-1);if(l)A(E.byId[l].art!==E.byId[r.id].art);S.shown.push(r.id)}});
T('non ora: escluso oggi, può tornare',()=>{const log=CAT.map(e=>ev(e.id,e.id==='la-jetee'?'notnow':e.id==='great-wave'?'x':'soso')).filter(x=>x.a!=='x');A.equal(E.recommend({},st(log),rnd).id,'great-wave');log.find(l=>l.a==='notnow').t-=5*864e5;const g=new Set();for(let i=0;i<40;i++)g.add(E.recommend({},st(log),rnd).id);A(g.has('la-jetee'))});
T('gusto vuoto: dice che è un tentativo',()=>{A.equal(E.recommend({},st(),rnd).reasons[0].y,'guess')});
T('vicino a questa',()=>{for(const e of mine(CAT)){const r=E.recommend({near:e.id,distance:'close'},st(),rnd);A(r.id&&r.id!==e.id);A(['link','like'].includes(r.reasons[0].y),e.id+JSON.stringify(r.reasons))}},1);
T('sensazioni: copertura',()=>{for(const f of E.FEELS){const c=CAT.filter(e=>E.feels(e,f)).length;console.log(' ',f,c);A(c>20&&c<CAT.length*.6)}});
T('equità: stessa domanda, opere diverse ma tutte vicine; nessuna opera fuori dalla rete',()=>{const ids=new Set();let v=0;for(let i=0;i<30;i++){const r=E.recommend({distance:'close'},st(liked),rnd);ids.add(r.id);v+=Math.max(...liked.map(l=>E.sim(E.byId[l.id],E.byId[r.id])))}
  console.log('  30 volte:',ids.size,'opere, vicinanza',(v/30).toFixed(2));A(ids.size>=6);const best=Math.max(...CAT.filter(e=>!liked.some(l=>l.id===e.id)).map(e=>Math.max(...liked.map(l=>E.sim(E.byId[l.id],e)))));A(v/30>best*.6,v/30+' '+best);
  const inn=new Set(CAT.flatMap(e=>e.links.map(l=>l.to)));A(CAT.filter(e=>!inn.has(e.id)).length<=CAT.length*.005)});
T('stesse categorie: ogni opera sta nel gruppo di un\'altra, quindi nessuna è irraggiungibile',()=>{const by={},hit=new Set();for(const e of CAT)(by[e.art]||=[]).push(e);
  for(const a in by)for(const r of by[a]){const top=[];for(const e of by[a]){if(e===r)continue;const v=E.sim(r,e);if(top.length<30||v>top[29][0]){let i=top.length;while(i&&top[i-1][0]<v)i--;top.splice(i,0,[v,e.id]);top.length>30&&top.pop()}}top.forEach(x=>hit.add(x[1]))}
  A.deepEqual(CAT.filter(e=>!hit.has(e.id)&&e.type!=='creator').map(e=>e.id),[])});
T('stesse categorie: stessa arte, filtri rispettati, niente doppioni in 40 pressioni, spesso opere che escono di rado',()=>{let rare=0,tot=0;for(const root of CAT.filter((e,i)=>i%1250===5)){const S=st(liked,{shown:[root.id]});
  for(let i=0;i<40;i++){const r=E.recommend({distance:'close',same:root.id},S,rnd),e=E.byId[r.id];A(!S.shown.includes(r.id),r.id);S.shown.push(r.id);A.equal(e.art,root.art);A.equal(r.reasons[0].y,'same');A(r.reasons[0].keys.every(k=>E.tags[root.id].includes(k)&&E.tags[e.id].includes(k)));tot++;if(e.rare)rare++}
  rare=tot=0;const f=E.recommend({same:root.id,fame:'hidden'},st(),rnd);A(f.fail||E.byId[f.id].scales.fame<=2)}
  for(let i=3;i<CAT.length;i+=40){const S=st([],{shown:[CAT[i].id]});for(let k=0;k<3;k++){const r=E.recommend({same:CAT[i].id},S,rnd);S.shown.push(r.id);tot++;if(E.byId[r.id].rare)rare++}}
  const c=CAT.filter(e=>e.rare).length/CAT.length;console.log('  di rado:',Math.round(rare/tot*100)+'%, nel catalogo',Math.round(c*100)+'%');A(rare/tot>c*1.2)});
T('dove vederle: ogni indirizzo appartiene a un\'opera e ha la forma giusta',()=>{const D=require('../src/dove.json'),F={img:/^[^\/<>|]+\.\w{3,4}$/,yt:/^[\w-]{11}$/,sp:/^[A-Za-z0-9]{22}$/,gut:/^\d+$/};for(const i in D){A(E.byId[i],i);for(const k in D[i])A(F[k].test(D[i][k]),i+' '+k+' '+D[i][k])}A(Object.keys(D).length>2000)});
T('da un\'opera all\'altra: strada corta, senza ripetizioni, ogni passaggio regge, un\'altra strada è davvero un\'altra',()=>{const W=CAT.filter(e=>e.type==='work');let t=0,n=0,weak=0,hops=0;
  for(let i=0;i<40;i++){const a=W[rnd()*W.length|0].id,b=W[rnd()*W.length|0].id;if(a===b)continue;const t0=Date.now(),p=E.path(a,b);t+=Date.now()-t0;n++;A(p,a+' '+b);A.equal(p[0],a);A.equal(p.at(-1),b);A(p.length>=3&&p.length<=5);A.equal(new Set(p).size,p.length);
    p.slice(1).forEach((x,k)=>{hops++;const v=E.sim(E.byId[p[k]],E.byId[x]);A(v>.1,p[k]+' '+x+' '+v);if(v<.25)weak++;A(E.shared(E.byId[p[k]],E.byId[x]).length,p[k]+x)});
    const q=E.path(a,b,p.slice(1,-1));A(q);A(!q.slice(1,-1).some(x=>p.slice(1,-1).includes(x)))}
  console.log('  '+Math.round(t/n)+' ms a strada, passaggi deboli',weak,'su',hops);A(weak/hops<.15)});
T('stanze e cartina: opere esistenti, almeno quattro arti, due lingue; ogni zona del catalogo è disegnata',()=>{const R=require('../src/rooms.json'),M=require('../src/map.json');A(R.length>=12);A.equal(new Set(R.map(r=>r.id)).size,R.length);
  for(const r of R){A.equal(r.o.length,8,r.id);A.equal(new Set(r.o).size,8);for(const i of r.o)A(E.byId[i]&&E.byId[i].type==='work',i);A(new Set(r.o.map(i=>E.byId[i].art)).size>=4,r.id);for(const l of ['en','it'])A(r.t[l]&&r.s[l])}
  const z=new Set(CAT.flatMap(e=>E.arr(e.scene)));A.deepEqual([...z].filter(x=>!M.G[x]),[]);A.deepEqual(Object.keys(M.G).filter(x=>!z.has(x)),[])});
T('coppie',()=>{for(let i=0;i<50;i++){const p=E.pairs(st(),rnd);A.equal(p.length,6);A.equal(new Set(p.flat()).size,12);p.forEach(([a,b])=>A(E.byId[a].art!==E.byId[b].art))}});
T('identikit: conti giusti, tratti che tornano, tolti che non compaiono, soglia di tre opere',()=>{A.deepEqual(E.portrait(liked.slice(0,2)),{n:2,need:1});const p=E.portrait([...liked,ev('nighthawks','totry'),ev('naruto','disliked',['too-fast']),ev('titanic','disliked',['too-fast'])]);
  A.equal(p.n,5);A.equal(Object.values(p.arts).reduce((a,b)=>a+b),5);A(p.eras.reduce((a,b)=>a+b)<=5);A.deepEqual(p.no,['too-fast']);const W=['la-jetee','pedro-paramo','austerlitz','disintegration','nighthawks'];for(const k of [...p.tones,...p.feels,...p.themes])A(W.filter(i=>E.tags[i].includes(k)).length>1,k);
  for(const x of p.scales){A(x.you>=1&&x.you<=5&&x.all>1&&x.all<5);A(Math.abs(x.you-W.reduce((a,i)=>a+E.byId[i].scales[x.s],0)/5)<1e-9)}A(W.includes(p.heart)&&W.includes(p.odd)&&p.heart!==p.odd);const k=p.themes[0];A(!E.portrait(liked,[k]).themes.includes(k));A(!E.portrait(liked,['scale:pace']).scales.some(x=>x.s==='pace'))});
T('ricerca',()=>{const q=(x,f)=>E.search(x,f).map(e=>e.id);A(q('JETEE marker').includes('la-jetee'));{const w=CAT.filter(e=>e.creator&&/Brâncuși/.test(e.creator.name)).map(e=>e.id);A(w.length>=3);A.deepEqual(q('brancusi').sort(),w.sort())};A(q('la jetée')[0]==='la-jetee');A.equal(E.byId[q('monet')[0]].creator.name,'Claude Monet');A(q('monet').indexOf('impression-sunrise')<8);A.equal(E.byId[q('titanic')[0]].title.en,'Titanic');A.equal(q('zzzz').length,0);A.equal(q('').length,CAT.length);A(q('memoria film').length>0);A(q('Тарковский').includes('tarkovsky'));A(q('giappone',{art:'photo'}).every(i=>E.byId[i].art==='photo'))});
T('schede doppie unite: voti e note passano su quella rimasta, il resto non cambia',()=>{
  const S=st([ev('la-jetee','liked'),ev('harvest-death','liked'),ev('heavy-metal','soso'),ev('heavy-metal-2','liked')],{notes:{'harvest-death':'nebbia','heavy-metal':'uno','heavy-metal-2':'due'},shown:['harvest-death','la-jetee']});
  const r=E.parseBackup(E.makeBackup(S)).ok;A(r);A.deepEqual(r.log.map(x=>[x.id,x.a]),[['la-jetee','liked'],['a-harvest-of-death','liked'],['heavy-metal','soso']]);
  A.deepEqual(r.notes,{'heavy-metal':'uno\ndue','a-harvest-of-death':'nebbia'});A.deepEqual(r.shown,['a-harvest-of-death','la-jetee']);
  for(const i of ['harvest-death','heavy-metal-2'])A(!E.byId[i])});
T('backup',()=>{const S=st(liked,{notes:{'la-jetee':'ciao "x"'},muted:['theme:love','scale:pace']});A.deepEqual(E.parseBackup(E.makeBackup(S)).ok,S);
  for(const bad of ['','{}','[]','null','ciao','{"app":"goodnose","v":9}',E.makeBackup({...S,log:[{id:'opera-che-non-esiste',a:'liked',t:1,r:[]}]}),E.makeBackup({...S,log:[{id:'constructor',a:'liked',t:1,r:[]}]}),E.makeBackup({...S,log:[...liked,liked[0]]}),E.makeBackup({...S,notes:[]}),E.makeBackup({...S,muted:['x:y']}),E.makeBackup(S).slice(0,-5)])A(E.parseBackup(bad).err,bad)});
T('tratto rimosso',()=>{A(!('theme:memory' in E.taste(liked,['theme:memory']).p));A(E.traits(E.taste(liked)).length>3)});
T('catalogo: identificativi unici, etichette valide, due lingue, epoca giusta, legami vivi',()=>{const ids=new Set(),wd=new Set(),W=Object.fromEntries(Object.entries(LAB.tags).map(([f,l])=>[f,new Set(l.map(t=>t.id))]));
  const per=y=>y<1800?'pre1800':y<1900?'1800s':y<1919?'1900-18':y<1946?'1919-45':y<1960?'1946-59':y<2000?Math.floor(y/10)*10+'s':y<2015?'2000-14':'2015on';
  for(const e of CAT){A(!ids.has(e.id),e.id);ids.add(e.id);const w=e.source.wikidata;A(/^Q\d+$/.test(w),e.id);A(!wd.has(w),e.id+w);wd.add(w);A(W.art.has(e.art));A(W.time.has(e.time));for(const f of ['scene','genre','movement','tone','sensation','goal','theme','context','method'])E.arr(e[f]).forEach(t=>A(W[f].has(t),e.id+f+t));
    for(const l of ['it','en']){A(e.title[l].trim(),e.id);A(e.hook[l].trim(),e.id)}for(const k of E.SCALES)A(e.scales[k]>=1&&e.scales[k]<=5,e.id);if(e.type==='work'&&!e.year_label)A.equal(e.period,per(e.year),e.id);A(e.links.length);for(const l of e.links){A(E.byId[l.to]&&l.to!==e.id,e.id+l.to);A(l.it&&l.en)}}});
T('testi: stesse chiavi e stessi segnaposto in inglese e italiano',()=>{const S=new Function(require('fs').readFileSync(__dirname+'/../src/strings.js','utf8')+';return STR')();const k=(o,p='')=>Object.entries(o).flatMap(([a,b])=>typeof b==='object'?k(b,p+a+'.'):[p+a+' '+(b.match(/\{\w+\}/g)||[]).sort()]).sort();A.deepEqual(k(S.en),k(S.it))});
console.log(n,'test superati');
