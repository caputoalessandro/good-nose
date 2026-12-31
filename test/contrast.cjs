const fs=require('fs'),A=require('assert');const {LOOK,C,PAPER,INK}=new Function(fs.readFileSync(__dirname+'/../src/collage.js','utf8')+';return{LOOK,C,PAPER,INK}')();
const l=h=>{const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(c=>c<=.03928?c/12.92:((c+.055)/1.055)**2.4);return .2126*v[0]+.7152*v[1]+.0722*v[2]},k=(a,b)=>{const[x,y]=[l(a),l(b)].sort((p,q)=>q-p);return(x+.05)/(y+.05)};
const ck=(n,a,b,m)=>{const r=k(a,b);console.log(n,r.toFixed(1));A(r>=m,n)};
for(const a in LOOK){const[g,t,x]=LOOK[a];ck(a+' testo',x,g,7);ck(a+' titolo',t,g,3)}
ck('home titolo',C.rosa,C.verde,3);ck('home testo',PAPER,C.verde,7);ck('carta',INK,PAPER,7);ck('etichetta',INK,C.giallo,7);for(const g of Object.values(C).concat(PAPER))ck('barra '+g,Math.max(k(INK,g),k(PAPER,g))===k(INK,g)?INK:PAPER,g,7);ck('taccuino titolo',C.blu,C.rosa,3);ck('errore','#A3170B',PAPER,4.5);ck('segnaposto','#5f5a50','#ffffff',4.5);
