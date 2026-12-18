/* Elo · relé mínimo (Cloudflare Worker + D1).
   Guarda só blocos criptografados que o servidor não consegue ler. Não há contas, e-mails nem nomes:
   a "sala" e a "senha da sala" são derivadas de uma chave que só os aparelhos de vocês têm. */
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-elo-room,x-elo-auth','access-control-allow-methods':'GET,POST,OPTIONS','access-control-max-age':'86400'};
const ID=/^[A-Za-z0-9_-]{16,64}$/;
const PAGE=15;
const out=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...CORS,'content-type':'application/json'}});
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
export default{
 async fetch(req,env){
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
  const url=new URL(req.url);
  if(url.pathname==='/'||url.pathname==='/health')return new Response('Elo relay ok',{headers:CORS});
  if(url.pathname.startsWith('/push/'))return push(req,env,url);
  if(url.pathname!=='/v1/sync'||req.method!=='POST')return new Response('not found',{status:404,headers:CORS});
  const room=req.headers.get('x-elo-room')||'',auth=req.headers.get('x-elo-auth')||'';
  if(!ID.test(room)||!ID.test(auth))return out({error:'bad headers'},400);
  let body;try{body=await req.json()}catch(e){return out({error:'bad json'},400)}
  const since=Math.max(0,parseInt(body.since)||0);
  const recs=Array.isArray(body.recs)?body.recs.slice(0,60):[];
  const ah=await sha(auth);
  let row=await env.DB.prepare('SELECT auth,seq FROM rooms WHERE id=?').bind(room).first();
  if(!row){
   await env.DB.prepare('INSERT OR IGNORE INTO rooms(id,auth,seq,created) VALUES(?,?,0,?)').bind(room,ah,Date.now()).run();
   row=await env.DB.prepare('SELECT auth,seq FROM rooms WHERE id=?').bind(room).first();
  }
  if(!row||row.auth!==ah)return out({error:'forbidden'},403);
  let seq=row.seq;const st=[];
  for(const r of recs){
   if(!r||typeof r.k!=='string'||r.k.length>64||typeof r.b!=='string'||r.b.length>1900000||!Number.isFinite(r.u))continue;
   seq++;
   st.push(env.DB.prepare('INSERT INTO recs(room,k,u,seq,b) VALUES(?,?,?,?,?) ON CONFLICT(room,k) DO UPDATE SET u=excluded.u,seq=excluded.seq,b=excluded.b WHERE excluded.u>recs.u').bind(room,r.k,Math.floor(r.u),seq,r.b));
  }
  if(st.length){st.push(env.DB.prepare('UPDATE rooms SET seq=MAX(seq,?) WHERE id=?').bind(seq,room));await env.DB.batch(st)}
  const head=(await env.DB.prepare('SELECT seq FROM rooms WHERE id=?').bind(room).first()).seq;
  const rs=await env.DB.prepare('SELECT k,u,seq,b FROM recs WHERE room=? AND seq>? ORDER BY seq LIMIT ?').bind(room,since,PAGE).all();
  const rows=rs.results||[];
  const more=rows.length===PAGE;
  return out({seq:more?rows[rows.length-1].seq:head,recs:rows,more});
 }
 ,
 async scheduled(ev,env,ctx){ctx.waitUntil(runDue(env))}
};

/* ================= avisos no celular (Web Push) =================
   O servidor guarda só: o endereço de entrega do celular e os HORÁRIOS dos avisos (números).
   Nunca recebe títulos, nomes ou textos. O aviso enviado é vazio; o app mostra o texto genérico. */
const b64u=u=>btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const u8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');return Uint8Array.from(atob(s+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))};
async function roomOk(req,env){
 const room=req.headers.get('x-elo-room')||'',auth=req.headers.get('x-elo-auth')||'';
 if(!ID.test(room)||!ID.test(auth))return null;
 const row=await env.DB.prepare('SELECT auth FROM rooms WHERE id=?').bind(room).first();
 return row&&row.auth===await sha(auth)?room:null}
async function vapid(env){
 let r=await env.DB.prepare("SELECT v FROM kv WHERE k='vapid'").first();
 if(!r){
  const kp=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
  const priv=await crypto.subtle.exportKey('jwk',kp.privateKey),pub=b64u(await crypto.subtle.exportKey('raw',kp.publicKey));
  await env.DB.prepare("INSERT OR IGNORE INTO kv(k,v) VALUES('vapid',?)").bind(JSON.stringify({priv,pub})).run();
  r=await env.DB.prepare("SELECT v FROM kv WHERE k='vapid'").first()}
 return JSON.parse(r.v)}
async function push(req,env,url){
 const room=await roomOk(req,env);if(!room)return out({error:'forbidden'},403);
 const p=url.pathname;
 if(p==='/push/key'&&req.method==='GET'){const v=await vapid(env);return out({key:v.pub})}
 if(req.method!=='POST')return out({error:'not found'},404);
 let b;try{b=await req.json()}catch(e){return out({error:'bad json'},400)}
 const dev=String(b.dev||'');if(!/^[A-Za-z0-9]{6,40}$/.test(dev))return out({error:'bad dev'},400);
 if(p==='/push/sub'){
  const s=b.sub;if(!s||typeof s.endpoint!=='string'||!s.endpoint.startsWith('https://')||s.endpoint.length>1000)return out({error:'bad sub'},400);
  await env.DB.prepare('INSERT INTO push_subs(room,dev,sub,updated) VALUES(?,?,?,?) ON CONFLICT(room,dev) DO UPDATE SET sub=excluded.sub,updated=excluded.updated').bind(room,dev,JSON.stringify({endpoint:s.endpoint}),Date.now()).run();
  return out({ok:1})}
 if(p==='/push/times'){
  const ts=(Array.isArray(b.times)?b.times:[]).map(Number).filter(Number.isFinite).slice(0,2000);
  const st=[env.DB.prepare('DELETE FROM push_times WHERE room=? AND dev=?').bind(room,dev)];
  for(const t of ts)st.push(env.DB.prepare('INSERT OR IGNORE INTO push_times(room,dev,t) VALUES(?,?,?)').bind(room,dev,Math.floor(t)));
  for(let i=0;i<st.length;i+=90)await env.DB.batch(st.slice(i,i+90));
  return out({ok:1,n:ts.length})}
 return out({error:'not found'},404)}
async function jwt(env,aud,sub){
 const v=await vapid(env),k=await crypto.subtle.importKey('jwk',v.priv,{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const h=b64u(new TextEncoder().encode(JSON.stringify({typ:'JWT',alg:'ES256'}))),c=b64u(new TextEncoder().encode(JSON.stringify({aud,exp:Math.floor(Date.now()/1000)+12*3600,sub})));
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},k,new TextEncoder().encode(h+'.'+c));
 return {auth:'vapid t='+h+'.'+c+'.'+b64u(sig)+', k='+v.pub}}
async function runDue(env){
 const now=Math.floor(Date.now()/1000);
 await env.DB.prepare('DELETE FROM push_times WHERE t<?').bind(now-3600).run();
 const due=(await env.DB.prepare('SELECT room,dev,t FROM push_times WHERE t<=? ORDER BY t LIMIT 200').bind(now+20).all()).results||[];
 if(!due.length)return;
 const by={};due.forEach(r=>{const k=r.room+'|'+r.dev;(by[k]=by[k]||[]).push(r.t)});
 for(const k of Object.keys(by)){
  const [room,dev]=k.split('|');
  const sr=await env.DB.prepare('SELECT sub FROM push_subs WHERE room=? AND dev=?').bind(room,dev).first();
  await env.DB.prepare('DELETE FROM push_times WHERE room=? AND dev=? AND t<=?').bind(room,dev,now+20).run();
  if(!sr)continue;
  const ep=JSON.parse(sr.sub).endpoint,aud=new URL(ep).origin,j=await jwt(env,aud,aud);
  const n=Math.min(by[k].length,5);
  for(let i=0;i<n;i++){
   try{const r=await fetch(ep,{method:'POST',headers:{Authorization:j.auth,TTL:'3600',Urgency:'high','Content-Length':'0'}});
    if(r.status===404||r.status===410){await env.DB.prepare('DELETE FROM push_subs WHERE room=? AND dev=?').bind(room,dev).run();break}}catch(e){}}}}
