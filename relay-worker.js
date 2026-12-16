/* Elo · relé mínimo (Cloudflare Worker + D1).
   Guarda só blocos criptografados que o servidor não consegue ler. Não há contas, e-mails nem nomes:
   a "sala" e a "senha da sala" são derivadas de uma chave que só os aparelhos de vocês têm. */
const CORS={'access-control-allow-origin':'*','access-control-allow-headers':'content-type,x-elo-room,x-elo-auth','access-control-allow-methods':'POST,OPTIONS','access-control-max-age':'86400'};
const ID=/^[A-Za-z0-9_-]{16,64}$/;
const PAGE=15;
const out=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{...CORS,'content-type':'application/json'}});
const sha=async t=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(t)))].map(b=>b.toString(16).padStart(2,'0')).join('');
export default{
 async fetch(req,env){
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:CORS});
  const url=new URL(req.url);
  if(url.pathname==='/'||url.pathname==='/health')return new Response('Elo relay ok',{headers:CORS});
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
};
