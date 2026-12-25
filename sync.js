/* Elo · sincronia entre dois aparelhos (Julio e Raquel)
   - Cada registro leva um carimbo de tempo (u). Vale a alteração mais recente (por registro).
   - Registros apagados viram "lápides" para o apagamento chegar ao outro aparelho.
   - Tudo é criptografado aqui (AES-GCM) antes de sair. O relé só vê blocos ilegíveis.
   - A chave de pareamento só existe nos dois aparelhos (e dentro do cofre de cada um). */
const SYNC_COLL=['churches','contacts','gifts','tasks','history','events','campaigns','requests','groupsCustom','series','logins','presL','anexos','prayers','praySess','evSeries','campo','campoIg'];
const SYNC_CFG=['goal','phases','userStatuses','taskTypes','purposes','contactDays','requestTypes','fields','fieldsIgr','accounts','users','responsaveis','grupos','nos','cargos','feriados','frentes','autos','respRules','respSel','taskDur','relacoes','religioes'];
let SK=null,syncing=false,syncT=null,pollT=null,qT=null;

function newSync(){return{on:false,primary:false,key:'',url:'',h:{},tomb:{},pushed:{},seq:0,cfgU:0,last:0,err:''}}
const me=()=>(S&&S.settings&&S.settings.me)||'';

/* ---- carimbos ---- */
function cyrb(s){let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);return (4294967296*(2097151&b)+(a>>>0)).toString(36)+s.length}
function hashRec(r){const x=Object.assign({},r);delete x.u;return cyrb(JSON.stringify(x))}
function cfgObj(){const o={};SYNC_CFG.forEach(k=>{o[k]=S[k]});return o}
const hashCfg=()=>cyrb(JSON.stringify(cfgObj()));
/* marca o que mudou desde a última vez; devolve quantos registros mudaram */
function stamp(){
 const sy=S.sync,now=Date.now();let n=0;
 SYNC_COLL.forEach(cn=>{
  const seen=new Set();
  (S[cn]||[]).forEach(r=>{
   if(!r.id)r.id=uid();seen.add(r.id);
   const key=cn+':'+r.id,h=hashRec(r);
   if(sy.h[key]!==h){r.u=now;sy.h[key]=h;delete sy.tomb[key];n++}
   else if(!r.u){r.u=now}});
  Object.keys(sy.h).forEach(key=>{if(key.startsWith(cn+':')&&!seen.has(key.slice(cn.length+1))){sy.tomb[key]=now;delete sy.h[key];n++}})});
 const ch=hashCfg();if(sy.h.cfg!==ch){sy.cfgU=now;sy.h.cfg=ch;n++}
 return n}

/* ---- criptografia ---- */
const sEnc=new TextEncoder(),sDec=new TextDecoder();
const toB64=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const fromB64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
const b64u=u=>toB64(u).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
async function syncKeys(keyB32){
 const base=await crypto.subtle.importKey('raw',b32dec(keyB32),'HKDF',false,['deriveBits','deriveKey']);
 const salt=sEnc.encode('elo-sync-v1'),P=(info)=>({name:'HKDF',hash:'SHA-256',salt,info:sEnc.encode(info)});
 return{
  room:b64u(await crypto.subtle.deriveBits(P('room'),base,128)),
  auth:b64u(await crypto.subtle.deriveBits(P('auth'),base,256)),
  enc:await crypto.subtle.deriveKey(P('enc'),base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']),
  mac:await crypto.subtle.deriveKey(P('id'),base,{name:'HMAC',hash:'SHA-256',length:256},false,['sign'])}}
async function recKey(K,key){const m=new Uint8Array(await crypto.subtle.sign('HMAC',K.mac,sEnc.encode(key)));return [...m.slice(0,16)].map(b=>b.toString(16).padStart(2,'0')).join('')}
async function pack(K,o){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},K.enc,sEnc.encode(JSON.stringify(o))));const all=new Uint8Array(12+ct.length);all.set(iv);all.set(ct,12);return toB64(all)}
async function unpack(K,b){const all=fromB64(b);return JSON.parse(sDec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:all.slice(0,12)},K.enc,all.slice(12))))}

/* ---- aplicar o que veio do outro aparelho ---- */
/* ---- versões substituídas: guarda a cópia local antes de a sincronia sobrescrever (não sincroniza; 14 dias) ---- */
function verTrim(){const L=S.vers||[],lim=Date.now()-14*864e5;let a=L.filter(e=>e.at>lim);const cf=a.filter(e=>e.c==='cfg');if(cf.length>3){const drop=new Set(cf.slice(0,cf.length-3));a=a.filter(e=>!drop.has(e))}
 while(a.length>120)a.shift();let t=a.reduce((n,e)=>n+JSON.stringify(e.x).length,0);while(t>8e6&&a.length>1){t-=JSON.stringify(a.shift().x).length}S.vers=a}
function verKeep(cn,local,next,why){try{if(!local||cn==='anexos')return;if(next&&hashRec(local)===hashRec(next))return;
 (S.vers||(S.vers=[])).push({id:uid(),c:cn,rid:local.id,at:Date.now(),why,x:JSON.parse(JSON.stringify(local))});verTrim()}catch(e){}}
function verKeepCfg(){try{(S.vers||(S.vers=[])).push({id:uid(),c:'cfg',rid:'cfg',at:Date.now(),why:'configurações substituídas por outro aparelho',x:JSON.parse(JSON.stringify(cfgObj()))});verTrim()}catch(e){}}
function applyRemote(o){
 const sy=S.sync;
 if(o.c==='cfg'){if(o.u>(sy.cfgU||0)){verKeepCfg();Object.assign(S,o.x);try{if(typeof cfg172==='function')cfg172()}catch(e){}sy.cfgU=o.u;sy.h.cfg=hashCfg();return true}return false}
 if(!SYNC_COLL.includes(o.c))return false;
 const arr=S[o.c]||(S[o.c]=[]),key=o.c+':'+o.i,i=arr.findIndex(x=>x.id===o.i),local=i>=0?arr[i]:null;
 const lu=local?(local.u||0):(sy.tomb[key]||0);
 if(o.u<=lu)return false;
 if(o.d){if(i>=0){verKeep(o.c,local,null,'apagado em outro aparelho');arr.splice(i,1)}delete sy.h[key];sy.tomb[key]=o.u}
 else{const rec=Object.assign({},o.x,{u:o.u});if(i>=0)verKeep(o.c,local,rec,'substituído por versão de outro aparelho');if(i>=0)arr[i]=rec;else arr.push(rec);sy.h[key]=hashRec(rec);delete sy.tomb[key]}
 return true}

async function post(K,url,since,recs){
 const ac=new AbortController(),t=setTimeout(()=>ac.abort(),20000);
 try{const r=await fetch(url.replace(/\/+$/,'')+'/v1/sync',{method:'POST',signal:ac.signal,headers:{'content-type':'application/json','x-elo-room':K.room,'x-elo-auth':K.auth},body:JSON.stringify({since,recs})});
  if(r.status===403)throw new Error('Chave de pareamento não confere com a sala.');
  if(!r.ok)throw new Error('Relé respondeu '+r.status);
  return await r.json()}finally{clearTimeout(t)}}

async function syncNow(manual){
 if(!S||!S.sync||!S.sync.on||syncing||!U.auth)return;
 syncing=true;const sy=S.sync;let changed=false,sent=0,skipped=0;
 try{
  SK=SK||await syncKeys(sy.key);const K=SK;
  stamp();
  /* 1) buscar */
  let since=Math.max(0,(sy.seq||0)-50),guard=0;
  for(;;){
   const j=await post(K,sy.url,since,[]);
   for(const rec of j.recs){try{const o=await unpack(K,rec.b);if(applyRemote(o))changed=true;const key=o.c==='cfg'?'cfg':o.c+':'+o.i;sy.pushed[key]=Math.max(sy.pushed[key]||0,o.u)}catch(e){}}
   if(j.more&&++guard<200){since=j.seq;continue}
   sy.seq=j.seq;break}
  /* 2) enviar o que é mais novo aqui */
  const out=[];
  SYNC_COLL.forEach(cn=>(S[cn]||[]).forEach(r=>{const key=cn+':'+r.id;if((r.u||0)>(sy.pushed[key]||0))out.push({key,o:{c:cn,i:r.id,u:r.u,d:0,x:r}})}));
  Object.keys(sy.tomb).forEach(key=>{if(sy.tomb[key]>(sy.pushed[key]||0)){const k=key.indexOf(':');out.push({key,o:{c:key.slice(0,k),i:key.slice(k+1),u:sy.tomb[key],d:1}})}});
  if(sy.cfgU>(sy.pushed.cfg||0))out.push({key:'cfg',o:{c:'cfg',i:'cfg',u:sy.cfgU,d:0,x:cfgObj()}});
  while(out.length){
   const batch=[];let size=0;
   while(out.length&&batch.length<30&&size<1500000){const it=out.shift(),b=await pack(K,it.o);if(b.length>1900000){skipped++;S.sync.pushed[it.key]=it.o.u;continue}size+=b.length;batch.push({it,b})}
   if(!batch.length)continue;
   const recs=[];for(const x of batch)recs.push({k:await recKey(K,x.it.key),u:x.it.o.u,b:x.b});
   const j=await post(K,sy.url,sy.seq,recs);
   batch.forEach(x=>{sy.pushed[x.it.key]=x.it.o.u;sent++});
   for(const rec of j.recs){try{const o=await unpack(K,rec.b);if(applyRemote(o))changed=true}catch(e){}}
   sy.seq=j.seq}
  sy.last=Date.now();sy.err=skipped?skipped+' registro(s) grande(s) demais (fotos?) não foram enviados.':'';
  if(changed)renew2();await Vault.save(S);
  if(changed){try{if(typeof alCheck==='function')alCheck();if(typeof pushSoon==='function')pushSoon()}catch(e){}const rr=()=>{if(!U.auth||$('#modal').innerHTML)return;if(Date.now()-(window.__lt||0)<1500)return setTimeout(rr,900);render()};rr()}
  else if(manual&&U.view==='config')render();
  if(manual)toast(changed||sent?'Sincronizado.':'Já estava tudo igual.');
 }catch(e){sy.err=(e&&e.name==='AbortError')?'Sem resposta do relé.':(e.message||'Falha ao sincronizar.');if(manual)toast(sy.err);if(U.view==='config'&&U.sub.config==='sincronia'&&!$('#modal').innerHTML)render()}
 finally{syncing=false}}
function renew2(){try{if(typeof dupRelink==='function')dupRelink()}catch(e){}/* depois de receber dados, garante que tarefas apagadas por engano não dependam daqui */}

function queueSync(){clearTimeout(qT);qT=setTimeout(()=>syncNow(),2000)}
function startSync(){stopSync();if(!(S&&S.sync&&S.sync.on))return;syncNow();pollT=setInterval(()=>{if(document.visibilityState==='visible')syncNow()},30000)}
function stopSync(){clearInterval(pollT);clearTimeout(qT);SK=null}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&U.auth)syncNow()});
addEventListener('online',()=>{if(U.auth)syncNow()});

/* ---- pareamento ---- */
const pairCode=sy=>'ELO1|'+sy.key+'|'+sy.url;
function parsePair(t){const p=String(t).trim().split('|');if(p.length<3||p[0]!=='ELO1')return null;const key=p[1].replace(/\s/g,'').toUpperCase(),url=p.slice(2).join('|').trim();if(!/^[A-Z2-7]{40,60}$/.test(key)||!/^https:\/\/[A-Za-z0-9.-]+\.workers\.dev\/?$/.test(url))return null;return{key,url}}
async function pingRelay(key,url){const K=await syncKeys(key);await post(K,url,0,[])}
function descSync(){const sy=S.sync;return sy.on?'ligada':'desligada'}

function syncTab(){
 const sy=S.sync,users=S.users||['Julio','Raquel'],ago=t=>{if(!t)return 'ainda não';const m=Math.round((Date.now()-t)/60000);return m<1?'agora há pouco':m<60?'há '+m+' min':m<1440?'há '+Math.round(m/60)+' h':'há '+Math.round(m/1440)+' dia(s)'};
 return `<div class="stack">
 <div class="card"><h3>${ic('users')} Quem usa este aparelho</h3><div class="row"><select data-c="me" style="max-width:240px"><option value="">Escolha…</option>${users.map(u=>`<option${me()===u?' selected':''}>${esc(u)}</option>`).join('')}</select></div><div class="sml mut" style="margin-top:8px">Os registros de histórico saem por padrão com este nome em “Quem conversou”. Só existem vocês dois neste app.</div></div>
 ${sy.on?`<div class="card"><h3>${ic('msg')} Sincronia com o outro aparelho</h3><div class="stack">
  <div class="row">${chip('ligada','var(--mint)')}${chip('última: '+ago(sy.last),'var(--sky)')}${sy.primary?chip('gera as tarefas automáticas','var(--sun)'):''}</div>
  ${sy.err?`<div class="note">${esc(sy.err)}</div>`:''}
  <div class="sml mut">Tudo que um de vocês muda aparece no outro em poucos segundos, quando os dois têm internet. Sem internet o app continua funcionando e sincroniza quando voltar. Se os dois mudarem o mesmo registro ao mesmo tempo, vale a alteração mais recente.</div>
  <div class="row">${btn('syncNow','Sincronizar agora','','soft')}${btn('showPair','Mostrar código de pareamento','','ghost')}${btn('togglePrimary',sy.primary?'Deixar de gerar tarefas automáticas aqui':'Este aparelho gera as tarefas automáticas','','ghost')}</div>
  <div class="row">${btn('syncOff','Desligar sincronia neste aparelho','','danger sm')}</div>
  <div class="sml mut">Relé: ${esc(sy.url)}. Só um aparelho deve gerar as tarefas automáticas (contato regular e aniversários), para não duplicar.</div></div></div>`
 :`<div class="card"><h3>${ic('msg')} Criar a sincronia (primeiro aparelho)</h3><div class="stack">
  <div class="sml mut">Antes, instale o relé gratuito (passo a passo na pasta <b>relay</b> do projeto, arquivo LEIA-ME.md). Depois cole aqui o endereço que ele deu.</div>
  <div class="fld"><label for="rurl">Endereço do relé</label><input id="rurl" placeholder="https://elo-relay.seu-usuario.workers.dev" autocapitalize="off" spellcheck="false"></div>
  <div class="row">${btn('syncCreate','Criar e gerar código','','soft')}</div></div></div>
 <div class="card"><h3>${ic('users')} Entrar numa sincronia existente (segundo aparelho)</h3><div class="stack">
  <div class="sml mut">No primeiro aparelho: Configurações → Sincronia → Mostrar código de pareamento. Envie o código para você mesmo(a) por um canal seguro (Bitwarden Send, por exemplo) e cole aqui. Os dados que já existirem neste aparelho serão juntados aos do outro.</div>
  <div class="fld"><label for="rcode">Código de pareamento</label><textarea id="rcode" rows="3" autocapitalize="off" spellcheck="false" placeholder="ELO1|…"></textarea></div>
  <div class="row">${btn('syncJoin','Entrar','','soft')}</div></div></div>`}
 </div>`}

function askMe(){
 const us=S.users||['Julio','Raquel'];
 openForm({title:'Quem usa este aparelho?',defs:[{k:'me',label:'Este aparelho é de',type:'select',opts:us}],vals:{me:us[0]},saveLabel:'Confirmar',
  save:v=>{S.settings.me=v.me;commit()}})}
function showPair(){
 const sy=S.sync;
 openForm({title:'Código de pareamento',defs:[],saveLabel:'Fechar',extra:`<div class="note" style="margin-top:10px">Quem tiver este código e o endereço do relé consegue ler os dados sincronizados. Envie só para o outro aparelho, por canal seguro, e apague depois.</div><div class="card" style="margin-top:10px"><div style="font-size:13px;font-weight:700;word-break:break-all">${esc(pairCode(sy))}</div></div><div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="copyRec" data-code="${esc(pairCode(sy))}">Copiar</button></div>`,save:()=>{}})}

Object.assign(A,{
 syncNow(){syncNow(true)},
 showPair(){showPair()},
 togglePrimary(){S.sync.primary=!S.sync.primary;save();toast(S.sync.primary?'Este aparelho gera as tarefas automáticas.':'Este aparelho não gera mais tarefas automáticas.');render()},
 async syncCreate(){
  const url=($('#rurl').value||'').trim();
  if(!/^https:\/\/[A-Za-z0-9.-]+\.workers\.dev\/?$/.test(url)){toast('Use o endereço https://….workers.dev do seu relé.');return}
  const key=b32enc(crypto.getRandomValues(new Uint8Array(32)));
  toast('Conectando ao relé…');
  try{await pingRelay(key,url)}catch(e){toast('Não consegui falar com o relé: '+(e.message||'erro')+'. Confira o endereço e a internet.');return}
  const sy=newSync();Object.assign(sy,{on:true,primary:true,key,url});S.sync=sy;sy.cfgU=Date.now();sy.h.cfg=hashCfg();
  save();startSync();showPair();render()},
 async syncJoin(){
  const p=parsePair($('#rcode').value);if(!p){toast('Código inválido. Cole o código inteiro, começando com ELO1|.');return}
  toast('Conectando ao relé…');
  try{await pingRelay(p.key,p.url)}catch(e){toast('Não consegui falar com o relé: '+(e.message||'erro'));return}
  const sy=newSync();Object.assign(sy,{on:true,primary:false,key:p.key,url:p.url});S.sync=sy;sy.h.cfg=hashCfg();sy.cfgU=0;
  save();toast('Entrando na sincronia…');await syncNow(true);startSync();render()},
 syncOff(){ask('Desligar a sincronia neste aparelho? Os dados daqui ficam, mas deixam de acompanhar o outro aparelho.',()=>{stopSync();S.sync=newSync();commit();toast('Sincronia desligada.')})}
});
Object.assign(C,{me(el){S.settings.me=el.value;commit()}});
