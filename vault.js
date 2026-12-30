/* Elo · cofre criptografado
   - Senha  -> PBKDF2-SHA256 (600 mil voltas, sal aleatório) -> chave AES-256-GCM.
   - Os dados ficam no IndexedDB do aparelho, sempre cifrados. Nada é enviado a servidor algum.
   - A senha não é guardada em lugar nenhum. A chave só existe na memória enquanto o app está aberto. */
const Vault=(()=>{
 const ITER=600000,MIN_ITER=100000,MAX_ITER=5000000;
 const enc=new TextEncoder(),dec=new TextDecoder();
 let key=null,salt=null,iter=ITER,chain=Promise.resolve();

 const b64=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
 const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));

 const openDb=()=>new Promise((res,rej)=>{const r=indexedDB.open('elo',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)});
 const idbGet=async k=>{const d=await openDb();return new Promise((res,rej)=>{const q=d.transaction('kv').objectStore('kv').get(k);q.onsuccess=()=>{d.close();res(q.result)};q.onerror=()=>{d.close();rej(q.error)}})};
 const idbPut=async(k,v)=>{const d=await openDb();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').put(v,k);t.oncomplete=()=>{d.close();res()};t.onerror=()=>{d.close();rej(t.error)};t.onabort=()=>{d.close();rej(t.error)}})};
 const idbDel=async k=>{const d=await openDb();return new Promise((res,rej)=>{const t=d.transaction('kv','readwrite');t.objectStore('kv').delete(k);t.oncomplete=()=>{d.close();res()};t.onerror=()=>{d.close();rej(t.error)}})};

 async function derive(pw,s,n,ext){
  const base=await crypto.subtle.importKey('raw',enc.encode(String(pw).normalize('NFKC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:s,iterations:n},base,{name:'AES-GCM',length:256},!!ext,['encrypt','decrypt']);
 }
 async function seal(obj,k){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,enc.encode(JSON.stringify(obj)));
  return{iv:b64(iv),ct:b64(ct)};
 }
 async function unseal(box,k){
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(box.iv)},k,unb64(box.ct));
  return JSON.parse(dec.decode(pt));
 }

 const rnd=n=>crypto.getRandomValues(new Uint8Array(n));
 const slotsGet=async()=>(await idbGet('slots'))||{};
 async function rawOf(pw){const v=await idbGet('vault');const k=await derive(pw,unb64(v.salt),saneIter(v.iter),true);await unseal(v,k);return crypto.subtle.exportKey('raw',k)}
 async function wrap(raw,wk){const iv=rnd(12);return{iv:b64(iv),ct:b64(await crypto.subtle.encrypt({name:'AES-GCM',iv},wk,raw))}}
 async function unwrap(box,wk){const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(box.iv)},wk,unb64(box.ct));return crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt'])}
 async function prfGet(id,salt){
  const a=await navigator.credentials.get({publicKey:{challenge:rnd(32),allowCredentials:[{type:'public-key',id}],userVerification:'required',extensions:{prf:{eval:{first:salt}}}}});
  const r=a.getClientExtensionResults().prf;if(!r||!r.results||!r.results.first)throw new Error('Este aparelho não oferece biometria com chave segura (PRF).');
  return crypto.subtle.importKey('raw',r.results.first,'AES-GCM',false,['encrypt','decrypt']);
 }
 const norm=c=>String(c).toUpperCase().replace(/[^A-Z0-9]/g,'');
 const A32='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
 const genCode=()=>{const b=rnd(25);let t='';for(let i=0;i<25;i++){t+=A32[b[i]&31];if(i%5===4&&i<24)t+='-'}return t};
 async function openWith(k){const v=await idbGet('vault');const data=await unseal(v,k);key=k;salt=unb64(v.salt);iter=saneIter(v.iter);return data}
 const saneIter=n=>{n=+n;if(!(n>=MIN_ITER&&n<=MAX_ITER))throw new Error('Arquivo inválido.');return n};

 return{
  ITER,
  exists:async()=>!!(await idbGet('vault')),
  isOpen:()=>!!key,
  async create(pw,data){
   await idbDel('slots');salt=crypto.getRandomValues(new Uint8Array(16));iter=ITER;key=await derive(pw,salt,iter);
   await this.save(data);
  },
  /* lança erro se a senha estiver errada */
  async unlock(pw){
   const v=await idbGet('vault');if(!v)throw new Error('Sem cofre.');
   const n=saneIter(v.iter),s=unb64(v.salt),k=await derive(pw,s,n);
   const data=await unseal(v,k);
   key=k;salt=s;iter=n;return data;
  },
  /* gravações em fila: a última sempre vence */
  save(data){
   if(!key)return Promise.resolve();
   const k=key,s=salt,n=iter;
   chain=chain.then(async()=>{
    if(key!==k)return;
    const box=await seal(data,k);
    await idbPut('vault',{v:1,kdf:'PBKDF2-SHA256',iter:n,salt:b64(s),iv:box.iv,ct:box.ct});
   }).catch(e=>{console.error('Falha ao gravar',e)});
   return chain;
  },
  lock(){key=null},
  /* arquivo de backup: mesma senha e mesmo sal do cofre, IV novo */
  async backup(data){
   if(!key)throw new Error('Cofre fechado.');
   const box=await seal(data,key);
   return JSON.stringify({app:'elo',format:1,kdf:'PBKDF2-SHA256',iter,salt:b64(salt),iv:box.iv,ct:box.ct,created:new Date().toISOString()});
  },
  /* lê um backup com a senha dele (que pode ser diferente da atual) */
  async readBackup(text,pw){
   let o;try{o=JSON.parse(text)}catch(e){throw new Error('Este arquivo não é um backup do Elo.')}
   if(!o||o.app!=='elo'||!o.salt||!o.iv||!o.ct)throw new Error('Este arquivo não é um backup do Elo.');
   const n=saneIter(o.iter),s=unb64(o.salt),k=await derive(pw,s,n);
   const data=await unseal(o,k);
   return{data,created:o.created,key:k,salt:s,iter:n};
  },
  /* aparelho novo: adota a senha do backup como senha do cofre */
  async adopt(r){await idbDel('slots');key=r.key;salt=r.salt;iter=r.iter;await this.save(r.data)},
  async changePassword(oldPw,newPw,data){
   const v=await idbGet('vault');
   await unseal(v,await derive(oldPw,unb64(v.salt),saneIter(v.iter)));   /* confere a senha atual */
   const s=crypto.getRandomValues(new Uint8Array(16)),k=await derive(newPw,s,ITER);
   salt=s;iter=ITER;key=k;await idbDel('slots');await this.save(data);
  },
  async wipe(){key=null;await idbDel('vault');await idbDel('slots');try{localStorage.removeItem('elo.cofre')}catch(e){}},
  /* ---- biometria (WebAuthn + PRF) e código de recuperação ---- */
  bioSupported:()=>!!(window.PublicKeyCredential&&navigator.credentials),
  async hasBio(){return !!(await slotsGet()).bio},
  async hasRec(){return !!(await slotsGet()).rec},
  async enableBio(pw){
   const raw=await rawOf(pw),prfSalt=rnd(32);
   const cred=await navigator.credentials.create({publicKey:{rp:{name:'Elo'},user:{id:rnd(16),name:'elo',displayName:'Elo'},challenge:rnd(32),pubKeyCredParams:[{type:'public-key',alg:-7},{type:'public-key',alg:-257}],authenticatorSelection:{authenticatorAttachment:'platform',userVerification:'required',residentKey:'preferred'},extensions:{prf:{}}}});
   const ext=cred.getClientExtensionResults();
   if(!ext.prf||!ext.prf.enabled)throw new Error('Este aparelho não oferece biometria com chave segura (PRF).');
   const id=new Uint8Array(cred.rawId),wk=await prfGet(id,prfSalt),box=await wrap(raw,wk);
   const sl=await slotsGet();sl.bio={id:b64(id),salt:b64(prfSalt),iv:box.iv,ct:box.ct};await idbPut('slots',sl);
  },
  async unlockBio(){const b=(await slotsGet()).bio;if(!b)throw new Error('Biometria não ativada.');const wk=await prfGet(unb64(b.id),unb64(b.salt));return openWith(await unwrap(b,wk))},
  async disableBio(){const sl=await slotsGet();delete sl.bio;await idbPut('slots',sl)},
  async createRec(pw){
   const raw=await rawOf(pw),code=genCode(),rs=rnd(16),n=200000,wk=await derive(norm(code),rs,n),box=await wrap(raw,wk);
   const sl=await slotsGet();sl.rec={salt:b64(rs),iter:n,iv:box.iv,ct:box.ct};await idbPut('slots',sl);return code},
  async unlockRec(code){const r=(await slotsGet()).rec;if(!r)throw new Error('Não há código de recuperação neste aparelho.');const wk=await derive(norm(code),unb64(r.salt),saneIter(r.iter));return openWith(await unwrap(r,wk))},
  async disableRec(){const sl=await slotsGet();delete sl.rec;await idbPut('slots',sl)},
  /* depois de entrar por biometria ou código: nova senha sem pedir a antiga */
  async setPassword(newPw,data){const s=rnd(16),k=await derive(newPw,s,ITER);salt=s;iter=ITER;key=k;await idbDel('slots');await this.save(data)}
 };
})();
