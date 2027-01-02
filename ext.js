/* Elo · extensão: campos configuráveis (pessoas e igrejas), tipos de parceria,
   ofertas com gráfico, mapa com filtro/tabela e painel de histórico da igreja.
   Carrega depois de app.js e antes de sync.js. */

/* ---------- migração de dados e campos (uma vez, sem perder nada) ---------- */
function migrateModel(){
 if(!S.meta)S.meta={};
 lote3Defaults();
 if(!S.fieldsIgr)S.fieldsIgr=defFields().igreja;
 if((S.meta.fv||0)<2){
  const D=defFields().contato,P=D.parceria,par=S.fields.parceria||(S.fields.parceria=[]);
  Object.values(S.fields).forEach(a=>a.forEach(f=>{f.vis=true}));
  const get=k=>P.find(f=>f.k===k);
  const i=par.findIndex(f=>f.k==='proxPedidoData');
  if(i>=0)par.splice(i,1,get('parceiroDesde'));else if(!par.some(f=>f.k==='parceiroDesde'))par.push(get('parceiroDesde'));
  S.fields.parceria=par.filter(f=>f.k!=='newsletter'&&f.k!=='revista');
  const par2=S.fields.parceria;
  if(!par2.some(f=>f.k==='informe'))par2.push(get('informe'));
  if(!par2.some(f=>f.k==='tipos'))par2.unshift(get('tipos'));
  par2.forEach(f=>{if(f.k==='proxPedidoValor')f.prospect=1});
  if(!S.fields.basico.some(f=>f.k==='fase'))S.fields.basico.push(D.basico.find(f=>f.k==='fase'));
  S.meta.fv=2}
 if(!S.accounts)S.accounts=[{id:'a1',name:'Nubank'},{id:'a2',name:'Bradesco'},{id:'a3',name:'Itaú'},{id:'a4',name:'APMT'}];
 if((S.meta.fv||0)<3){
  const D=defFields(),rec=D.contato.parceria.find(f=>f.k==='recebimento'),fix=(arr,withVia)=>{
   const i=arr.findIndex(f=>f.k==='debito');if(i>=0)arr.splice(i,1,Object.assign({},rec));else if(!arr.some(f=>f.k==='recebimento'))arr.push(Object.assign({},rec));
   if(withVia&&!arr.some(f=>f.k==='via')){const j=Math.max(0,arr.findIndex(f=>f.k==='tipos')+1);arr.splice(j,0,...D.contato.parceria.filter(f=>f.k==='via'||f.k==='viaIgrejaId'))}};
  fix(S.fields.parceria,true);fix(S.fieldsIgr.parceria,false);S.meta.fv=3}
 if((S.meta.fv||0)<4){
  const drop=a=>(a||[]).filter(f=>f.builtin||!['sociedade','sociedades','cargo','cargos'].includes(nrmG(f.label)));
  Object.keys(S.fields).forEach(t=>S.fields[t]=drop(S.fields[t]));Object.keys(S.fieldsIgr).forEach(t=>S.fieldsIgr[t]=drop(S.fieldsIgr[t]));
  const en=S.fields.endereco;['lat','lng'].forEach((k,i)=>{if(!en.some(f=>f.k===k))en.push({k,label:i?'Longitude':'Latitude',type:'number',vis:true,builtin:true})});S.meta.fv=4}
 S.tasks=S.tasks.filter(t=>!(String(t.auto||'').startsWith('gift:')&&!t.done&&isUnk(t.contactId)));
 if((S.meta.fv||0)<5){if(S.fieldsIgr&&S.fieldsIgr.parceria)S.fieldsIgr.parceria=S.fieldsIgr.parceria.filter(f=>f.k!=='falecido');S.churches.forEach(ch=>{delete ch.falecido});S.meta.fv=5}
 S.churches.forEach(ch=>(ch.societies||[]).forEach(x=>{if(!x.roles)x.roles={}}));
 migrateA13();migrateA14();migrateA15();migrateA16();if(typeof loginsEnsure==='function')loginsEnsure();
 const fase1=(S.phases.filter(p=>!p.partner).pop()||{}).id;
 S.contacts.concat(S.churches).forEach(c=>{
  if(!Array.isArray(c.tipos)){const t=tiposOf(c);c.tipos=t;if(t.length&&fase1)c.fase=fase1}
  if(!c.parceiroDesde&&c.proxPedidoData)c.parceiroDesde=c.proxPedidoData;
  if(c.informe===undefined&&c.newsletter)c.informe='E-mail'})}

/* ---------- utilidades ---------- */
function viaCh(c){return c&&c.via==='Parceria via igreja'&&c.viaIgrejaId?chById(c.viaIgrejaId):null}
const isFinPh=id=>/financ/i.test((S.phases.find(p=>p.id===id)||{}).name||'');
const MONEYK=['promessaValor','promessaFreq','recebimento','debito'];
const ctxChurch=()=>U.view==='contatos'&&(U.sub.contatos==='igrejas'||(U.sub.contatos==='campo'&&U.fs==='igrejas'))&&U.chid&&chById(U.chid);
const ctxEnt=()=>ctxChurch()||pById(U.cid);
const isCh=c=>!!chById(c.id);
const FA=()=>(U.cfgEnt==='igreja'?S.fieldsIgr:S.fields)[U.cfgTab]||[];
const ESSENCIAL={contato:'nome',igreja:'name'};
const tipoNames=c=>tiposOf(c).map(id=>S.phases.find(p=>p.id===id).name);
const ymAdd=(ym,n)=>{const d=new Date(+ym.slice(0,4),+ym.slice(5,7)-1+n,1);return d.getFullYear()+'-'+z(d.getMonth()+1)};
const ymLab=ym=>MES[+ym.slice(5)-1]+(ym.slice(2,4)!==TODAY.slice(2,4)?'/'+ym.slice(2,4):'');
const sumG=a=>a.reduce((s,g)=>s+(+g.amount||0),0);
const PRESENCIAL=/visit|presenc|encontro|culto|reuni/i;

/* ---------- campos configuráveis: pessoas e igrejas ---------- */
const TYPE_PT={text:'texto',number:'número',date:'data',check:'caixa',select:'lista',tel:'telefone',email:'e-mail',textarea:'texto longo',multi:'seleção múltipla'};
function fieldsCard(){
 const ig=U.cfgEnt==='igreja';
 const T=[['basico','Dados básicos'],['endereco','Endereço'],['parceria','Parceria']].concat(ig?[]:[['familia','Família']]);
 if(!T.some(t=>t[0]===U.cfgTab))U.cfgTab='basico';
 const ess=ESSENCIAL[U.cfgEnt];
 return `<div class="card"><h3>Campos de ${ig?'igrejas':'pessoas'}</h3>
 <div class="sml mut" style="margin-bottom:8px">Crie, renomeie, mude a ordem ou exclua qualquer campo. Excluir só esconde o campo: os valores já preenchidos continuam guardados.</div>
 <div class="seg">${[['contato','Pessoas'],['igreja','Igrejas']].map(t=>`<button class="${U.cfgEnt===t[0]?'on':''}" data-a="cfgEnt" data-s="${t[0]}">${t[1]}</button>`).join('')}</div>
 <div class="seg">${T.map(t=>`<button class="${U.cfgTab===t[0]?'on':''}" data-a="cfgTab" data-s="${t[0]}">${t[1]}</button>`).join('')}</div>
 <div class="seg">${blkNames(U.cfgTab).map((n,b)=>`<button class="${(U.cfgBlk||0)===b?'on':''}" data-a="cfgBlk" data-b="${b}">${n}</button>`).join('')}</div>
 ${FA().map((f,i)=>blkOf(f)!==(U.cfgBlk||0)?'':`<div class="li drow" data-i="${i}"><span class="dh" data-drag="field" title="Arraste para reordenar">⠿</span><div class="grow"><b>${esc(f.label)}</b><span class="mut sml">${TYPE_PT[f.type]||f.type}${f.k===ess?' · obrigatório':''}</span></div>${ibtn('fmv','up','data-i="'+i+'" data-d="-1"','Subir')}${ibtn('fmv','down','data-i="'+i+'" data-d="1"','Descer')}${ibtn('fren','edit','data-i="'+i+'"','Renomear')}<button class="ib" data-a="fblk" data-i="${i}" title="Mover para ${blkNames(U.cfgTab)[1-blkOf(f)]}" aria-label="Mover para ${blkNames(U.cfgTab)[1-blkOf(f)]}">⇄</button>${f.k===ess?'':ibtn('fdel','trash','data-i="'+i+'"','Excluir')}</div>`).join('')||empty('Sem campos nesta aba.')}
 <div class="row" style="margin-top:8px">${btn('fadd','+ Novo campo nesta aba','','soft')}${btn('fres','Restaurar campos padrão excluídos','','ghost sm')}</div></div>`}

/* ---------- valores e telas de campos ---------- */
function ftxt(d,c){
 const v=c[d.k];
 if(d.type==='fam')return (c.fam||[]).map(m=>m.nome).join(', ');
 if(d.type==='filhos')return (c.fam||[]).filter(isKid).map(m=>nmOf(m)).join(', ');
 if(d.type==='parentes')return (c.fam||[]).filter(m=>!isKid(m)).map(m=>nmOf(m)+(m.rel?' ('+m.rel+')':'')).join(', ');
 if(d.type==='conj')return String(c.conjuge||'');
 if(d.type==='tels')return telsOf(c,isCh(c)).map(x=>(x.l?x.l+': ':'')+x.n).join(' · ');
 if(d.type==='multi')return tipoNames(c).join(', ');
 if(d.type==='check')return v?'Sim':'Não';
 if(v===''||v==null)return '';
 if(d.type==='date')return fd(v);
 if(d.money)return R$(v);
 if(d.type==='select'){const o=optList(d).find(x=>x.v==v);return o?o.l:(d.src?'':String(v))}
 return String(v)}
function fval(d,c){
 if(d.type==='filhos'||d.type==='parentes')return kinView(c,d.type==='filhos');
 if(d.type==='conj')return conjView(c);
 if(d.type==='tels')return telsView(c);
 if(d.type==='date'&&c[d.k]&&(d.k==='aniv'||d.k==='anivConjuge'||d.k==='anivCasamento')){const x=d.k==='anivCasamento'?wedTxt(c[d.k]):ageTxt(c[d.k]);return esc(fd(c[d.k]))+(x?' <span class="mut">· '+x+'</span>':'')}
 if(d.type==='fam'){const a=c.fam||[];return a.length?`<div class="famL">${a.map(m=>`<div>${esc(m.nome||'')}${m.rel?' · <span class="mut">'+esc(m.rel)+'</span>':''}${m.aniv?' · '+ic('cake')+' '+fdm(m.aniv):''}</div>`).join('')}</div>`:'<span class="mut">—</span>'}
 if(d.type==='multi'){const t=tiposOf(c);return t.length?t.map(id=>{const i=S.phases.findIndex(p=>p.id===id);return chip(S.phases[i].name,pc(i))}).join(' '):'<span class="mut">—</span>'}
 const v=c[d.k];
 if(d.type==='check')return v?'Sim':'Não';
 if(v===''||v==null)return '<span class="mut">—</span>';
 if(d.type==='textarea')return isRich(v)?txHtml(v):esc(ftxt(d,c));
 return esc(ftxt(d,c))}
function fieldsView(tab,c){
 const ch=isCh(c),fs=fsOf(c,tab),partner=isPartner(c);
 const vc=viaCh(c);const list=fs.filter(f=>f.vis!==false&&f.k!=='tipos'&&!(f.prospect&&partner)&&!(vc&&tab==='parceria'&&!['via','viaIgrejaId','informe'].includes(f.k))&&!(f.k==='viaIgrejaId'&&!vc));
 return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="mut sml">Os campos desta aba podem ser mudados em Configurações.</span>${btn('editTab',ic('edit')+' Editar','data-t="'+tab+'"','soft sm')}</div>${blkHtml(tab,list,d=>`<div class="fcell"${['fam','filhos','parentes','conj'].includes(d.type)?' style="grid-column:1/-1"':''} data-fk="${esc(d.k)}" data-ft="${tab}" data-fe="${ch?'ig':'ct'}"><small><span class="fdh" title="Arraste para mudar a ordem do campo">⋮⋮</span>${esc(d.label)}</small>${fval(d,c)}</div>`)}${tab==='familia'?famExtra(c):''}`}

/* ---------- parceria: fases exclusivas + vários tipos ---------- */
function tParceria(c){
 const fases=S.phases.filter(p=>!p.partner),tipos=S.phases.filter(p=>p.partner),t=tiposOf(c);
 return `<h3 style="margin-bottom:6px">Situação do contato</h3><div class="sml mut" style="margin-bottom:6px">Só uma por vez. Escolher uma delas desmarca os tipos de parceria.</div>
 <div class="steps">${fases.map(p=>{const i=S.phases.indexOf(p);return `<button class="step ${!t.length&&c.fase===p.id?'on':''}" style="--c:${pc(i)}" data-a="setPhase" data-id="${p.id}">${esc(p.name)}</button>`}).join('')}<button class="step ${t.length?'on':''}" style="--c:${pc(S.phases.length)}" data-a="setParc">Parceiro</button></div>
 <h3 style="margin:14px 0 6px">Tipos de parceria</h3><div class="sml mut" style="margin-bottom:6px">${t.length?'Marque todos os tipos que valem para '+(isCh(c)?'esta igreja':'este parceiro')+'.':'Para ser Parceiro, marque aqui o tipo (Financeiro, Oração, Mobilizador) ou toque em “Parceiro” acima.'}</div>
 <div class="row">${tipos.map(p=>{const i=S.phases.indexOf(p);return `<button class="chip chipb ${t.includes(p.id)?'on':''}" style="--c:${pc(i)};padding:9px 14px;font-size:14px" data-a="toggleTipo" data-id="${p.id}">${t.includes(p.id)?ic('check')+' ':''}${esc(p.name)}</button>`}).join('')||'<span class="mut sml">Cadastre tipos em Configurações › Fases e tipos de parceria.</span>'}</div>
 ${viaBlock(c)}
 <div style="margin-top:14px">${fieldsView('parceria',c)}</div>
 ${freqCard(c)}
 ${viaCh(c)?`<div class="note blue" style="margin-top:16px">Os valores, o recebimento e as ofertas deste parceiro aparecem na página da igreja <b>${esc(viaCh(c).name)}</b>. ${btn('openChurch','Abrir a igreja','data-id="'+viaCh(c).id+'"','soft sm')}</div>`:giftPanel(c)}
 `}
function viaBlock(c){const v=viaCh(c);if(isCh(c)||!tiposOf(c).some(isFinPh))return '';
 return `<div class="note" style="margin-top:12px">${v?`Parceiro financeiro <b>via igreja</b>: <span class="tag" data-a="openChurch" data-id="${v.id}">${esc(v.name)}</span>`:'Parceiro financeiro <b>direto</b>'} ${btn('editVia','Mudar','','ghost sm')}</div>`}
function viaMembers(ch){const m=S.contacts.filter(p=>viaCh(p)&&p.viaIgrejaId===ch.id);
 return `<h3 style="margin:18px 0 6px">Parceiros via esta igreja</h3>${m.length?`<table class="tbl"><thead><tr><th>Nome</th><th>Promessa mensal</th><th>Recebimento</th></tr></thead><tbody>${m.map(p=>`<tr class="clk" data-a="selP" data-id="${p.id}"><td>${esc(p.nome)}</td><td>${pm(p)?R$(pm(p)):''}</td><td>${esc((S.accounts.find(a=>a.id===p.recebimento)||{}).name||'')}</td></tr>`).join('')}</tbody></table><div class="sml mut" style="margin-top:6px">Total mensal via igreja: <b>${R$(m.reduce((a,p)=>a+pm(p),0)+pm(ch))}</b> (inclui o que a própria igreja promete).</div>`:'<div class="mut sml">Nenhum parceiro marcado como “via igreja” aponta para esta igreja.</div>'}`}

/* ---------- ofertas: gráfico 3 / 6 / 12 / completo / personalizado ---------- */
/* giftPanel: ver Atualização 17.5 */

/* ---------- cabeçalho do contato ---------- */
/* (banner "Parceiro desde" já vem de app.js) */

/* ---------- igreja: abas, parceria, histórico em painel ---------- */
const CTABS=[['resumo','Resumo'],['dados','Dados'],['parceria','Parceria'],['tarefas','Tarefas'],['historico','Histórico'],['fotos','Fotos']];
function churchDetail(ch){
 const people=W.contacts.filter(p=>p.igrejaId===ch.id),reqs=S.requests.filter(r=>r.churchId===ch.id);
 if(!CTABS.some(t=>t[0]===U.ctab)||(isF(ch.id)&&U.ctab==='parceria'))U.ctab='resumo';
 const resumo=()=>`<div class="stack">
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Sociedades internas</h3>${btn('newSociety','+ Sociedade','data-id="'+ch.id+'"','soft sm')}</div>
 <div class="stack">${(ch.societies||[]).map(s=>socCard(ch,s)).join('')||empty('Nenhuma sociedade cadastrada. Ex.: SAF, UMP, Conselho.')}</div></div>
 ${isF(ch.id)?'':`<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${ic('flag')} Pedidos desta igreja</h3>${btn('newReq','+ Pedido','data-id="'+ch.id+'"','soft sm')}</div>${reqs.map(r=>reqRow(r,false)).join('')||empty('Nenhum pedido.')}</div>
 <div class="card"><h3>Campanhas</h3>${S.campaigns.map(k=>`<div class="li"><div class="grow"><b>${esc(k.name)}</b><span class="mut sml">${k.sent[ch.id]?'Enviada em '+fd(k.sent[ch.id]):'Ainda não enviada'}</span></div>${btn('toggleSent',k.sent[ch.id]?'Desmarcar':'Marcar enviada','data-k="'+k.id+'" data-id="'+ch.id+'"','soft sm')}</div>`).join('')}</div>`}
 <div class="card"><h3>${ic('users')} Contatos desta igreja</h3>${people.map(p=>`<div class="li clk" data-a="selP" data-id="${p.id}">${avatar(p)}<div class="grow"><b>${esc(nmS(p))}</b>${kinLine(p)}</div>${phChipS(p)}</div>`).join('')||empty('Nenhum contato ligado a esta igreja.')}<div style="margin-top:8px">${btn('newContact','+ Novo contato nesta igreja','data-ch="'+ch.id+'"','soft sm')}</div></div></div>`;
 const body={resumo,dados:()=>`<div class="card">${fieldsView('basico',ch)}<div style="margin-top:12px">${fieldsView('endereco',ch)}</div></div>`,parceria:()=>`<div class="card">${tParceria(ch)}</div>`,tarefas:()=>`<div class="card">${tTarefas(ch)}</div>`,historico:()=>churchHist(ch),fotos:()=>`<div class="card">${tFotos(ch)}</div>`,oracao:()=>`<div class="card">${tOracao(ch)}</div>`}[U.ctab]();
 return `<div class="stack"><div class="card"><button class="btn ghost sm back" data-a="back" style="margin-bottom:10px">${ic('chev')} Voltar</button>
 <div class="row" style="gap:14px">${avatar(ch,'lg')}<div style="flex:1"><div class="h2">${esc(ch.name)}</div><div class="mut">${esc([ch.city,ch.state].filter(Boolean).join('/'))}${isF(ch.id)?fPais(ch):''}${ch.pastor?' · Pastor '+esc(ch.pastor):''}</div><div class="row" style="margin-top:4px">${phChip(ch)}</div></div>${btn('editChurch',ic('edit')+' Editar','data-id="'+ch.id+'"','soft')}</div>
 ${(ch.parceiroDesde)?`<div class="note" style="margin-top:12px">Parceira desde: ${fd(ch.parceiroDesde)}</div>`:''}
 <div class="tabs" role="tablist">${CTABS.filter(t=>!isF(ch.id)||t[0]!=='parceria').map(t=>`<button class="${U.ctab===t[0]?'on':''}" data-a="ctab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div></div>${body}</div>`}

function churchForm(id){
 const c=id?chById(id):null;
 openForm({title:c?'Editar igreja':'Nova igreja',vals:c||{pais:'Brasil'},defs:sectionDefs(['basico','endereco','parceria'],S.fieldsIgr),
  extra:`<div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="geoChurch">${ic('map')} Localizar pelo endereço</button><span class="sml mut">Usa o OpenStreetMap (precisa de internet). Você também pode digitar latitude e longitude.</span></div>`,
  save:v=>{if(c)Object.assign(c,v);else{const n=Object.assign({id:'c'+uid(),societies:[],tipos:[]},v);if(!n.tipos)n.tipos=[];S.churches.push(n);U.chid=n.id;U.view='contatos';U.sub.contatos='igrejas'}
   if(v.tipos&&v.tipos.length){const t=c||S.churches[S.churches.length-1];if(!t.parceiroDesde)t.parceiroDesde=TODAY}commit()},
  del:c?()=>{S.churches=S.churches.filter(x=>x.id!==id);S.contacts.forEach(p=>{if(p.igrejaId===id)p.igrejaId=''});S.tasks=S.tasks.filter(t=>t.contactId!==id);S.history=S.history.filter(h=>h.contactId!==id);S.gifts=S.gifts.filter(g=>g.contactId!==id);U.chid=null;commit()}:null})}

/* histórico: agora pode ser de uma igreja, e com nº de pessoas e visita presencial */
function histForm(id,preset={}){
 const h=id?S.history.find(x=>x.id===id):null;
 openForm({title:h?'Editar registro':'Registrar histórico',vals:h||Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],by:me()},preset),
  defs:[{k:'contactId',label:'Parceiro ou igreja',type:'select',src:'contacts'},{k:'by',label:'Quem conversou',type:'select',opts:S.users},{k:'date',label:'Data',type:'date'},{k:'type',label:'Canal',type:'select',src:'taskTypes'},{k:'result',label:'Resultado',type:'select',opts:['Concluído','Atendeu','Não atendeu','Respondido','Enviado','Pendente']},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'O que aconteceu: o que falei, como falei, histórias',type:'textarea',rows:6}],
  save:v=>{if(h)Object.assign(h,v);else S.history.push(Object.assign({id:uid()},v));commit()},
  del:h?()=>{S.history=S.history.filter(x=>x.id!==id);commit()}:null})}

function churchHist(ch){
 const st=U.hr[ch.id]||(U.hr[ch.id]={r:'6'});
 const people=W.contacts.filter(p=>p.igrejaId===ch.id),ids=new Set([ch.id].concat(people.map(p=>p.id)));
 const cur=TODAY.slice(0,7),n=st.r==='all'?0:+st.r;
 let from='';if(n)from=ymAdd(cur,1-n)+'-01';
 const inP=d=>!from||d>=from;
 const hs=S.history.filter(h=>ids.has(h.contactId)&&inP(h.date)).sort((a,b)=>b.date.localeCompare(a.date));
 const evs=S.events.filter(e=>e.churchId===ch.id&&e.date<=TODAY&&!e.done&&inP(e.date)&&/visita|culto|reuni/i.test(e.kind||''));
 const pres=hs.filter(h=>h.presencial||PRESENCIAL.test(h.type||''));
 const visitasN=pres.length+evs.length;
 const gs=S.gifts.filter(g=>ids.has(g.contactId)&&inP(g.date));
 const pessoas=new Set(hs.filter(h=>h.contactId!==ch.id).map(h=>h.contactId));
 const qtd=hs.reduce((a,h)=>a+(+h.qtd||0),0);
 const all=S.history.filter(h=>ids.has(h.contactId)).sort((a,b)=>b.date.localeCompare(a.date));
 const lastD=all[0]&&all[0].date,ago=lastD?Math.round((new Date(TODAY+'T12:00')-new Date(lastD+'T12:00'))/864e5):null;
 let ms=[];
 if(n)ms=Array.from({length:n},(_,i)=>ymAdd(cur,i-n+1));
 else{const f=hs.length?hs[hs.length-1].date.slice(0,7):cur;for(let m=f;m<=cur;m=ymAdd(m,1))ms.push(m)}
 const perM=ms.map(m=>({l:ymLab(m),v:hs.filter(h=>ymOf(h.date)===m).length+evs.filter(e=>ymOf(e.date)===m).length,c:'#A8D5BA'}));
 const chart=n||ms.length<=14?bars(perM,{h:110}):lines(perM.map((x,i)=>i%Math.ceil(perM.length/8)===0?x.l:''),[{vals:perM.map(x=>x.v),c:'#6FAE8A',area:1}],{h:150});
 const byType=S.taskTypes.map((t,i)=>({l:t,v:hs.filter(h=>h.type===t).length,c:pc(i)})).filter(x=>x.v);
 const byWho=(S.users||[]).map((u,i)=>({l:u,v:hs.filter(h=>h.by===u).length,c:pc(i)})).filter(x=>x.v);
 const byP=[...ids].map(id=>({id,v:hs.filter(h=>h.contactId===id).length})).filter(x=>x.v).sort((a,b)=>b.v-a.v).slice(0,6).map((x,i)=>({l:id2n(x.id),v:x.v,c:pc(i+3)}));
 const opts=[['3','3 meses'],['6','6 meses'],['12','12 meses'],['all','Período completo']];
 const lab=({3:'3 meses',6:'6 meses',12:'12 meses',all:'período completo'})[st.r];
 return `<div class="stack"><div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">${ic('clock')} Histórico desta igreja</h3>${btn('newHist','Registrar','data-cid="'+ch.id+'"','soft sm')}</div>
 <div class="row" style="margin-bottom:10px">${opts.map(o=>`<button class="chip chipb ${st.r===o[0]?'on':''}" style="--c:var(--sky)" data-a="hrange" data-id="${ch.id}" data-r="${o[0]}">${o[1]}</button>`).join('')}</div>
 <div class="kpis"><div class="kpi" style="--c:var(--mint)"><b>${visitasN}</b><span>Visitas presenciais (${lab})</span></div><div class="kpi" style="--c:var(--sky)"><b>${hs.length}</b><span>Contatos oficiais registrados</span></div><div class="kpi" style="--c:var(--lav)"><b>${pessoas.size}</b><span>Pessoas cadastradas contactadas</span></div><div class="kpi" style="--c:var(--peach)"><b>${qtd||'—'}</b><span>Pessoas contactadas (informado)</span></div><div class="kpi" style="--c:var(--sun)"><b>${ago==null?'—':ago===0?'hoje':ago+' d'}</b><span>Último contato${lastD?' · '+fd(lastD):''}</span></div><div class="kpi" style="--c:var(--rose)"><b>${R$(sumG(gs))}</b><span>Ofertas no período (${gs.length})</span></div></div></div>
 <div class="grid2" style="align-items:start"><div class="card"><h3>Interações por mês</h3>${chart}</div><div class="card"><h3>Por canal</h3>${byType.length?`<div class="row" style="gap:16px">${donut(byType,{center:hs.length+' contatos'})}${legend(byType)}</div>`:empty('Sem registros no período.')}</div>
 <div class="card"><h3>Quem conversou</h3>${byWho.length?hbars(byWho):empty('Sem registros.')}</div><div class="card"><h3>Com quem da igreja</h3>${byP.length?hbars(byP):empty('Sem registros.')}</div></div>
 <div class="card"><h3>Visitas presenciais</h3>${pres.map(h=>histRow(h,true)).join('')}${evs.map(e=>`<div class="li"><div class="av" style="--c:var(--mint);border-radius:14px;font-size:11px;line-height:1.1;text-align:center">${fdm(e.date)}</div><div class="grow"><b>${esc(e.title)}</b><span class="mut sml">${esc(e.kind)} · agenda</span></div></div>`).join('')||''}${!pres.length&&!evs.length?empty('Nenhuma visita presencial no período.'):''}</div>
 <div class="card"><h3>Histórico dos contatos oficiais</h3>${chBar(ch)}</div></div>`}
function id2n(id){return nameOf(id)}

/* ---------- mapa: filtro por região/estado/cidade + tabela ---------- */
const UF2REG={AC:'Norte',AP:'Norte',AM:'Norte',PA:'Norte',RO:'Norte',RR:'Norte',TO:'Norte',AL:'Nordeste',BA:'Nordeste',CE:'Nordeste',MA:'Nordeste',PB:'Nordeste',PE:'Nordeste',PI:'Nordeste',RN:'Nordeste',SE:'Nordeste',DF:'Centro-Oeste',GO:'Centro-Oeste',MT:'Centro-Oeste',MS:'Centro-Oeste',ES:'Sudeste',MG:'Sudeste',RJ:'Sudeste',SP:'Sudeste',PR:'Sul',RS:'Sul',SC:'Sul'};
const UFNAME={acre:'AC',amapa:'AP',amazonas:'AM',para:'PA',rondonia:'RO',roraima:'RR',tocantins:'TO',alagoas:'AL',bahia:'BA',ceara:'CE',maranhao:'MA',paraiba:'PB',pernambuco:'PE',piaui:'PI','rio grande do norte':'RN',sergipe:'SE','distrito federal':'DF',goias:'GO','mato grosso':'MT','mato grosso do sul':'MS','espirito santo':'ES','minas gerais':'MG','rio de janeiro':'RJ','sao paulo':'SP',parana:'PR','rio grande do sul':'RS','santa catarina':'SC'};
const noAcc=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
function regionOf(c){
 const pais=noAcc(c.pais||'brasil');if(pais&&pais!=='brasil'&&pais!=='br')return 'Exterior';
 const st=String(c.state||c.estado||'').trim();const uf=st.length===2?st.toUpperCase():UFNAME[noAcc(st)];
 return UF2REG[uf]||'Sem região'}
function stateOf(c){return String(c.state||c.estado||'').trim()}
function cityOf(c){return String(c.city||c.cidade||'').trim()}
function passRF(c){const f=U.rf;if(!f||f.mode==='todas'||!f.val)return true;
 return f.mode==='regiao'?regionOf(c)===f.val:f.mode==='estado'?stateOf(c)===f.val:cityOf(c)===f.val}
function rfSel(ents){
 const f=U.rf,vals=[...new Set(ents.map(c=>f.mode==='regiao'?regionOf(c):f.mode==='estado'?stateOf(c):cityOf(c)).filter(Boolean))].sort();
 return `<div class="fgrid"><div class="fld"><label>Escolher por</label><select data-c="rfm"><option value="todas"${f.mode==='todas'?' selected':''}>Todas</option><option value="regiao"${f.mode==='regiao'?' selected':''}>Região</option><option value="estado"${f.mode==='estado'?' selected':''}>Estado</option><option value="cidade"${f.mode==='cidade'?' selected':''}>Cidade</option></select></div>
 ${f.mode!=='todas'?`<div class="fld"><label>${({regiao:'Região',estado:'Estado',cidade:'Cidade'})[f.mode]}</label><select data-c="rfv"><option value="">— escolha —</option>${vals.map(v=>`<option${f.val===v?' selected':''}>${esc(v)}</option>`).join('')}</select></div>`:''}</div>`}

function vMapa(){
 const sw=`<div class="seg">${[['mapa','Mapa'],['tabela','Tabela']].map(t=>`<button class="${U.mv===t[0]?'on':''}" data-a="mv" data-s="${t[0]}">${t[1]}</button>`).join('')}</div>`;
 if(U.mv==='tabela')return `<div class="stack">${sw}${tabelaView()}</div>`;
 const pts=geoChurches(),all=S.churches.length,sel=U.mapSel&&chById(U.mapSel);
 return `<div class="stack">${sw}${pts.length<all?`<div class="note">${all-pts.length} igreja(s) sem localização. Abra a igreja, toque em Editar e use “Localizar pelo endereço”.</div>`:''}
 <div class="grid2" style="align-items:start"><div class="card"><div id="lmap" role="application" aria-label="Mapa dos parceiros"></div><div class="sml mut" style="margin-top:6px">© colaboradores do OpenStreetMap. Os pedaços de mapa já vistos ficam guardados no aparelho para gastar menos dados.</div></div><div class="stack">
 <div class="card">${sel?`<h3>${ic('church')} ${esc(sel.name)}</h3><div class="mut sml">${esc(sel.address||'')} · ${esc(sel.city)}/${esc(sel.state)}</div><div class="row" style="margin:10px 0">${btn('openChurch','Ver igreja','data-id="'+sel.id+'"','soft sm')}</div>${S.contacts.filter(p=>p.igrejaId===sel.id).map(p=>`<div class="li clk" data-a="selP" data-id="${p.id}">${avatar(p)}<div class="grow"><b>${esc(p.nome)}</b>${kinLine(p)}</div>${phChipS(p)}</div>`).join('')}`:`<div class="empty">Toque num ponto do mapa para ver os parceiros daquela igreja.</div>`}</div>
 ${routeCard(pts)}</div></div></div>`}

function routeCard(pts){
 const R=U.route,list=pts.filter(passRF);
 let body='';
 if(R&&R.stops.length){
  let lastDay=0;
  body=`<div style="margin-top:12px">${R.legs.map((l,i)=>{const st=R.stops[i];const head=l.day!==lastDay?`<div class="sml" style="font-weight:800;margin:10px 0 4px">Dia ${l.day} · ${WD[wdOf(l.date)]} ${fd(l.date)}</div>`:'';lastDay=l.day;
   const nav=hasGeo(st)?`<a class="btn ghost sm" href="geo:${st.lat},${st.lng}?q=${st.lat},${st.lng}(${encodeURIComponent(st.name)})">Navegar</a>`:'';
   return head+`<div class="li"><div class="av" style="--c:var(--peach)">${i+1}</div><div class="grow"><b>${esc(st.name)}</b><span class="mut sml">${esc(st.city)} · ${Math.round(l.km)} km · chegada ${l.t}</span></div>${nav}</div>`}).join('')}
   <div class="sml mut" style="margin:8px 0">Total estimado: ${Math.round(R.total)} km em ${R.days} dia(s). Ordem pelo vizinho mais próximo, 70 km/h de média e 90 min por visita, dias de 9h às 19h. Distância em linha reta ×1,3: confira no app de mapas antes de sair.</div>${btn('saveRoute','Salvar no calendário','','soft')}</div>`}
 return `<div class="card"><h3>${ic('route')} Bolar visita</h3>
 <div class="fgrid"><div class="fld"><label>Data da visita</label><input type="date" id="rdate" value="${U.rdate||R?.date||addD(7)}"></div><div class="fld"><label>Ponto de partida</label><select id="rstart">${pts.slice().sort((a,b)=>String(a.city||'').localeCompare(String(b.city||''),'pt')||byNm(a,b)).map(c=>`<option value="${c.id}"${(U.rstart||R?.startId)===c.id?' selected':''}>${esc(c.city)} · ${esc(c.name)}</option>`).join('')}</select></div></div>
 <div style="margin-top:8px">${rfSel(pts)}</div>
 <div class="fld" style="margin-top:8px"><label>Igrejas a visitar (${list.length})</label><div style="max-height:170px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:6px 10px">${list.map(c=>`<label class="chk" style="padding:3px 0"><input type="checkbox" name="rv" value="${c.id}"${(R?.ids||[]).includes(c.id)?' checked':''}> ${esc(c.name)} <span class="mut sml">${esc(c.city)} · ${esc(regionOf(c))}</span></label>`).join('')||'<span class="mut sml">Nenhuma igreja com localização neste filtro.</span>'}</div></div>
 <div class="row" style="margin-top:10px">${btn('rvAll','Marcar todas da lista','','ghost sm')}${btn('rvNone','Limpar','','ghost sm')}${btn('makeRoute',ic('route')+' Montar roteiro')}</div>${body}</div>`}

/* ---------- tabela (igrejas ou pessoas, colunas à escolha, ordenável) ---------- */
function tbCols(ent){
 const fs=(ent==='igrejas'?S.fieldsIgr:S.fields),seen=new Set(),out=[];
 Object.values(fs).forEach(a=>a.forEach(f=>{if(f.type!=='fam'&&!seen.has(f.k)){seen.add(f.k);out.push(f)}}));
 out.push({k:'_reg',label:'Região',type:'text'},{k:'_prom',label:'Compromisso mensal (R$)',type:'number',money:1});
 if(ent==='igrejas')out.push({k:'_n',label:'Nº de contatos',type:'number'});
 return out}
function tbVal(d,c){
 if(d.k==='_reg')return regionOf(c);
 if(d.k==='_prom')return pm(c)||0;
 if(d.k==='_n')return S.contacts.filter(p=>p.igrejaId===c.id).length;
 if(d.type==='number'&&!d.money&&c[d.k]!==''&&c[d.k]!=null&&isFinite(+c[d.k]))return +c[d.k];
 if(d.type==='number'&&c[d.k]!==''&&c[d.k]!=null)return +c[d.k];
 return ftxt(d,c)}
function tabelaView(){
 const T=U.tb,ig=T.ent==='igrejas',cols=tbCols(T.ent);
 const defK=ig?['name','city','state','pastor','_reg','tipos','_n']:['nome','igrejaId','cidade','estado','tipos','_prom'];
 const selK=(T.cols&&T.cols[T.ent])||defK;
 const shown=selK.map(k=>cols.find(c=>c.k===k)).filter(Boolean);
 const base=ig?S.churches:S.contacts,q=noAcc(T.q);
 let rows=base.filter(passRF).map(c=>({c,v:shown.map(d=>tbVal(d,c))})).filter(r=>!q||noAcc(r.v.join(' ')).includes(q));
 const si=shown.findIndex(d=>d.k===T.sort);
 if(si>=0)rows.sort((a,b)=>{const x=a.v[si],y=b.v[si];const r=(typeof x==='number'&&typeof y==='number')?x-y:String(x).localeCompare(String(y),'pt-BR',{numeric:true});return r*T.dir});
 const dataEnt=base.filter(passRF);
 return `<div class="card"><div class="seg">${[['igrejas','Igrejas'],['pessoas','Pessoas']].map(t=>`<button class="${T.ent===t[0]?'on':''}" data-a="tbent" data-s="${t[0]}">${t[1]}</button>`).join('')}</div>
 ${rfSel(base)}
 <div class="fgrid" style="margin-top:8px"><div class="fld"><label>Ordenar por</label><select data-c="tbsort"><option value="">— sem ordem —</option>${shown.map(d=>`<option value="${d.k}"${T.sort===d.k?' selected':''}>${esc(d.label)}</option>`).join('')}</select></div><div class="fld"><label>Sentido</label><select data-c="tbdir"><option value="1"${T.dir===1?' selected':''}>A → Z / menor → maior</option><option value="-1"${T.dir===-1?' selected':''}>Z → A / maior → menor</option></select></div></div>
 <div class="fld" style="margin-top:8px"><label>Buscar na tabela</label><input data-c="tbq" value="${esc(T.q)}" placeholder="Digite e saia do campo"></div>
 <details style="margin-top:8px"><summary style="cursor:pointer;font-weight:800">Escolher colunas (${shown.length})</summary><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:2px 10px;margin-top:6px">${cols.map(d=>`<label class="chk"><input type="checkbox" data-c="tbcol" data-k="${d.k}"${selK.includes(d.k)?' checked':''}> ${esc(d.label)}</label>`).join('')}</div></details>
 <div class="sml mut" style="margin:8px 0">${rows.length} de ${dataEnt.length} registro(s). Toque no título da coluna para ordenar.</div>
 <div style="overflow:auto;max-height:70vh"><table class="tbl"><thead><tr>${shown.map(d=>`<th data-a="tbh" data-k="${d.k}">${esc(d.label)}${T.sort===d.k?(T.dir===1?' ▲':' ▼'):''}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr class="clk" data-a="${ig?'openChurch':'selP'}" data-id="${r.c.id}">${r.v.map((v,i)=>`<td>${esc(typeof v==='number'&&shown[i].money?R$(v):v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`}

/* ---------- ações e mudanças ---------- */
['freqPreset','freqCustom','freqBal','freqExact','freqStop','editTab','setPhase_old'].forEach(k=>{
 const o=A[k];if(!o)return;
 A[k]=function(d,e){const sv=U.cid,ch=ctxChurch();if(ch)U.cid=ch.id;try{return o.call(A,d,e)}finally{U.cid=sv}}});
Object.assign(A,{
 cfgEnt(d){U.cfgEnt=d.s;U.cfgTab='basico';U.cfgBlk=0;render()},cfgTab(d){U.cfgTab=d.s;U.cfgBlk=0;render()},cfgBlk(d){U.cfgBlk=+d.b;render()},fblk(d){const f=FA()[+d.i];if(!f)return;f.blk=blkOf(f)?0:1;commit()},
 fmv(d){const a=FA(),i=+d.i,j=i+ +d.d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];commit()},
 fren(d){const f=FA()[+d.i];openForm({title:'Renomear campo',defs:[{k:'n',label:'Novo nome',type:'text',full:1}],vals:{n:f.label},save:v=>{if(v.n.trim()){f.label=v.n.trim();commit()}}})},
 fdel(d){const f=FA()[+d.i];if(!f||f.k===ESSENCIAL[U.cfgEnt])return;ask('Excluir o campo “'+f.label+'”? Os valores já preenchidos ficam guardados, mas o campo deixa de aparecer.',()=>{FA().splice(+d.i,1);commit()})},
 fadd(){openForm({title:'Novo campo',defs:[{k:'label',label:'Nome do campo',type:'text',full:1},{k:'type',label:'Tipo',type:'select',opts:[{v:'text',l:'Texto'},{v:'number',l:'Número'},{v:'date',l:'Data'},{v:'check',l:'Caixa sim/não'},{v:'select',l:'Lista de opções'},{v:'textarea',l:'Texto longo'}]},{k:'opts',label:'Opções da lista (separe por vírgula)',type:'text',full:1}],vals:{type:'text'},
  save:v=>{if(!v.label.trim())return;const f={k:'x_'+uid(),label:v.label.trim(),type:v.type||'text',vis:true,builtin:false,blk:U.cfgBlk||0};if(f.type==='select')f.opts=(v.opts||'').split(',').map(s=>s.trim()).filter(Boolean);FA().push(f);commit()}})},
 fres(){const D=defFields()[U.cfgEnt],cur=U.cfgEnt==='igreja'?S.fieldsIgr:S.fields;const have=new Set();Object.values(cur).forEach(a=>a.forEach(f=>have.add(f.k)));let n=0;
  Object.keys(D).forEach(t=>D[t].forEach(f=>{if(!have.has(f.k)){(cur[t]||(cur[t]=[])).push(f);n++}}));commit();toast(n?n+' campo(s) restaurado(s).':'Nenhum campo padrão excluído.')},
 setPhase(d){const c=ctxEnt();if(!c)return;c.fase=d.id;c.tipos=[];commit()},
 toggleTipo(d){const c=ctxEnt();if(!c)return;const t=tiposOf(c).slice(),i=t.indexOf(d.id);if(i>=0)t.splice(i,1);else{t.push(d.id);if(!c.parceiroDesde)c.parceiroDesde=TODAY}c.tipos=t;commit()},
 ctab(d){U.ctab=d.t;render()},
 grange(d){const s=U.gr[d.id]||(U.gr[d.id]={});s.r=d.r;if(!s.from)s.from=addD(-90);if(!s.to)s.to=TODAY;render()},
 hrange(d){(U.hr[d.id]||(U.hr[d.id]={})).r=d.r;render()},
 mv(d){U.mv=d.s;render()},
 tbent(d){U.tb.ent=d.s;U.tb.sort='';render()},
 tbh(d){const T=U.tb;if(T.sort===d.k)T.dir=-T.dir;else{T.sort=d.k;T.dir=1}render()},
 rvAll(){document.querySelectorAll('input[name=rv]').forEach(i=>i.checked=true)},
 rvNone(){document.querySelectorAll('input[name=rv]').forEach(i=>i.checked=false)},
 openChurch(d){closeM();U.view='contatos';U.sub.contatos='igrejas';U.chid=d.id;U.ctab='resumo';U.q='';render();scrollTo(0,0)},
 selC(d){U.chid=d.id;U.ctab='resumo';render();scrollTo(0,0)},selC2(d){U.chid=d.id;U.ctab='resumo';render()}
});
const keepRoute=()=>{const a=document.getElementById('rdate'),b=document.getElementById('rstart');if(a)U.rdate=a.value;if(b)U.rstart=b.value};
Object.assign(C,{
 grfrom(el){(U.gr[el.dataset.id]||(U.gr[el.dataset.id]={})).from=el.value;render()},
 grto(el){(U.gr[el.dataset.id]||(U.gr[el.dataset.id]={})).to=el.value;render()},
 rfm(el){keepRoute();U.rf={mode:el.value,val:''};render()},
 rfv(el){keepRoute();U.rf.val=el.value;render()},
 tbsort(el){U.tb.sort=el.value;render()},tbdir(el){U.tb.dir=+el.value;render()},tbq(el){U.tb.q=el.value;render()},
 tbcol(el){const T=U.tb;T.cols=T.cols||{};const ig=T.ent==='igrejas';const cur=(T.cols[T.ent]||(ig?['name','city','state','pastor','_reg','tipos','_n']:['nome','igrejaId','cidade','estado','tipos','_prom'])).slice();const i=cur.indexOf(el.dataset.k);if(el.checked&&i<0)cur.push(el.dataset.k);if(!el.checked&&i>=0)cur.splice(i,1);T.cols[T.ent]=cur;render()}
});

/* =====================================================================
   Parceria direta / via igreja, departamentos, nome com sugestões,
   foto, contas de recebimento, arrastar para ordenar
   ===================================================================== */
function askVia(cur,apply){
 if(!S.churches.length){toast('Cadastre a igreja primeiro para usar “via igreja”.');apply&&apply({via:'Parceria direta',viaIgrejaId:''});return}
 const d=$('#dlg'),isIg=cur&&cur.via==='Parceria via igreja',def=(cur&&(cur.viaIgrejaId||cur.igrejaId))||'';
 d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>Parceria financeira</b></div><div class="stack">
 <label class="chk"><input type="radio" name="vo" value="Parceria direta"${isIg?'':' checked'}> <b>Parceria direta</b> <span class="mut sml">(a pessoa contribui diretamente)</span></label>
 <label class="chk"><input type="radio" name="vo" value="Parceria via igreja"${isIg?' checked':''}> <b>Parceria via igreja</b> <span class="mut sml">(os valores aparecem na página da igreja)</span></label>
 <div class="fld" id="vcw" style="${isIg?'':'display:none'}"><label>Qual igreja?</label><select id="vch">${S.churches.slice().sort(byNm).map(c=>`<option value="${c.id}"${c.id===def?' selected':''}>${esc(c.name)} · ${esc(c.city)}</option>`).join('')}</select></div></div>
 <div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeD">Cancelar</button><button type="button" class="btn" id="vok">Confirmar</button></div></div>`;
 d.classList.add('on');
 d.querySelectorAll('input[name=vo]').forEach(r=>r.onchange=()=>{$('#vcw').style.display=d.querySelector('input[name=vo]:checked').value==='Parceria via igreja'?'':'none'});
 $('#vok').onclick=()=>{const v=d.querySelector('input[name=vo]:checked').value;const ch=v==='Parceria via igreja'?$('#vch').value:'';closeD();apply&&apply({via:v,viaIgrejaId:ch})}}
const setSel=(frm,n,v)=>{const el=frm.elements[n];if(el)el.value=v||''};

/* departamentos da igreja dentro do formulário de contato */
const cargoOpts=cur=>{const a=(S.cargos||[]).slice(),c=cur||'Membro';if(!a.includes(c))a.push(c);return a.map(x=>`<option${x===c?' selected':''}>${esc(x)}</option>`).join('')};
function depRow(ch,sid,cargo){return `<div class="row dprow" style="margin:4px 0;flex-wrap:nowrap"><select name="dps" style="flex:1;min-width:0">${(ch.societies||[]).map(x=>`<option value="${x.id}"${x.id===sid?' selected':''}>${esc(x.name)}</option>`).join('')}</select><select name="dpc" style="flex:1;min-width:0">${cargoOpts(cargo)}</select><button type="button" class="ib sm" data-a="depDel" aria-label="Tirar">${ic('trash')}</button></div>`}
function depBox(frm,cid){
 const box=frm.querySelector('#depBox');if(!box)return;
 const sel=frm.elements['f_igrejaId'],ch=sel&&chById(sel.value);
 if(!ch){box.innerHTML='';box.dataset.ch='';return}
 let rows=[];
 if(box.dataset.ch===ch.id)rows=[...box.querySelectorAll('.dprow')].map(r=>({s:r.querySelector('[name=dps]').value,c:r.querySelector('[name=dpc]').value}));
 else(ch.societies||[]).forEach(x=>{if(cid&&x.leaders.includes(cid))String((x.roles||{})[cid]||'Membro').split(/\s*,\s*/).filter(Boolean).forEach(c=>rows.push({s:x.id,c}))});
 box.dataset.ch=ch.id;
 box.innerHTML=`<h4 class="fsec" style="margin-top:14px">Sociedades de ${esc(ch.name)}</h4><div class="sml mut" style="margin-bottom:6px">Escolha a sociedade e, ao lado, o cargo nela. Use + para mais de uma sociedade ou mais de um cargo.</div>
 <div id="dpRows">${rows.map(r=>depRow(ch,r.s,r.c)).join('')}</div><div class="row" style="margin:6px 0"><button type="button" class="btn soft sm" data-a="depAdd">+ Sociedade / cargo</button></div>
 <div class="row" style="margin-top:6px;flex-wrap:nowrap"><input name="ndn" placeholder="+ Criar nova sociedade nesta igreja" style="flex:1;min-width:0"><select name="ndc" style="flex:1;min-width:0">${cargoOpts('')}</select></div>`}
function applyDeps(frm,pid){
 const box=frm.querySelector('#depBox');if(!box||!box.dataset.ch)return;const ch=chById(box.dataset.ch);if(!ch)return;
 const m={};box.querySelectorAll('.dprow').forEach(r=>{const sid=r.querySelector('[name=dps]').value,c=r.querySelector('[name=dpc]').value;if(!sid)return;(m[sid]=m[sid]||[]);if(c&&!m[sid].includes(c))m[sid].push(c)});
 (ch.societies||[]).forEach(x=>{x.roles=x.roles||{};
  if(m[x.id]){if(!x.leaders.includes(pid))x.leaders.push(pid);x.roles[pid]=m[x.id].join(', ')||'Membro'}
  else{x.leaders=x.leaders.filter(l=>l!==pid);delete x.roles[pid]}});
 const nn=(box.querySelector('[name=ndn]')||{}).value;
 if(nn&&nn.trim())ch.societies.push({id:'s'+uid(),name:nn.trim(),leaders:[pid],roles:{[pid]:(box.querySelector('[name=ndc]')||{}).value||'Membro'}})}
function viaToggle(frm){
 const v=frm.elements['f_via'];if(!v)return;const via=v.value==='Parceria via igreja';
 ['parceiroDesde','proxPedidoValor','promessaValor','promessaFreq','recebimento','referencia','falecido'].forEach(k=>{const el=frm.elements['f_'+k];const w=el&&el.closest('.fld');if(w)w.style.display=via?'none':''})}

/* foto ao cadastrar */
function shrink(file,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,800/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=im.width*k;cv.height=im.height*k;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0,cv.width,cv.height);cb(cv.toDataURL('image/jpeg',.7))};im.onerror=fotoErr;im.src=r.result};r.onerror=fotoErr;r.readAsDataURL(file)}
const fotoErr=()=>toast('Não consegui abrir esta imagem. Escolha uma foto em JPG ou PNG.');

function contactForm(id,preset={},onSaved){
 const c=id?cById(id):null;U.pendFoto=null;
 const extra=`<div id="depBox"></div><div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="geoChurch">${ic('map')} Localizar pelo endereço (para o mapa)</button></div><div class="row" style="margin-top:12px"><label class="btn soft sm" style="cursor:pointer">${ic('camera')} ${c?'Adicionar foto':'Foto do contato'}<input type="file" accept="image/*" hidden id="nfoto"></label><img id="nfprev" alt="" style="display:none;width:56px;height:56px;border-radius:14px;object-fit:cover"></div>`;
 openForm({title:c?'Editar contato':'Novo contato',defs:sectionDefs(['basico','endereco','parceria','familia']),extra,vals:c||Object.assign({fase:(S.phases.find(p=>!p.partner)||{}).id,userStatus:S.userStatuses[0],pais:'Brasil'},preset),
  save:(v,frm)=>{let tg=c;if(c)Object.assign(c,v);else{const n=Object.assign({id:'p'+uid(),fotos:[],groups:[],notas:''},v);S.contacts.push(n);tg=n;U.cid=n.id;goV('pessoas');onSaved&&onSaved(n.id)}
   if(!tiposOf(tg).some(isFinPh)){tg.via='';tg.viaIgrejaId=''}else if(tg.via!=='Parceria via igreja')tg.viaIgrejaId='';
   if(tiposOf(tg).length&&!tg.parceiroDesde)tg.parceiroDesde=TODAY;
   if(U.pendFoto){(tg.fotos=tg.fotos||[]).push(U.pendFoto);U.pendFoto=null}
   applyDeps(frm,tg.id);spouseSync(tg);syncDates(tg);commit()},
  del:c?()=>{S.contacts=S.contacts.filter(x=>x.id!==id);S.contacts.forEach(x=>{if(x.conjugeId===id)x.conjugeId=''});S.tasks=S.tasks.filter(t=>t.contactId!==id);S.history=S.history.filter(h=>h.contactId!==id);S.gifts=S.gifts.filter(g=>g.contactId!==id);if(S.prayers)S.prayers=S.prayers.filter(p=>p.contactId!==id);S.churches.forEach(ch=>ch.societies.forEach(s=>{s.leaders=s.leaders.filter(l=>l!==id);if(s.roles)delete s.roles[id]}));U.cid=null;commit()}:null});
 const frm=$('#frm');if(!c)frm.dataset.sug=U.leadCtx?'lider':'contato';frm.dataset.cid=id||'';depBox(frm,id||'');viaToggle(frm)}

function churchForm(id){
 const c=id?chById(id):null;
 openForm({title:c?'Editar igreja':'Nova igreja',vals:c||{pais:'Brasil'},defs:sectionDefs(['basico','endereco','parceria'],S.fieldsIgr),
  extra:`<div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="geoChurch">${ic('map')} Localizar pelo endereço</button><span class="sml mut">Usa o OpenStreetMap (precisa de internet). Você também pode digitar latitude e longitude.</span></div>`,
  save:v=>{if(c)Object.assign(c,v);else{const n=Object.assign({id:'c'+uid(),societies:[],tipos:[]},v);if(!n.tipos)n.tipos=[];S.churches.push(n);U.chid=n.id;U.view='contatos';U.sub.contatos='igrejas'}
   if(v.tipos&&v.tipos.length){const t=c||S.churches[S.churches.length-1];if(!t.parceiroDesde)t.parceiroDesde=TODAY}commit()},
  del:c?()=>{S.churches=S.churches.filter(x=>x.id!==id);S.contacts.forEach(p=>{if(p.igrejaId===id)p.igrejaId='';if(p.viaIgrejaId===id){p.viaIgrejaId='';p.via=''}});S.tasks=S.tasks.filter(t=>t.contactId!==id);S.history=S.history.filter(h=>h.contactId!==id);S.gifts=S.gifts.filter(g=>g.contactId!==id);U.chid=null;commit()}:null});
 if(!c)$('#frm').dataset.sug='igreja'}

/* sociedade: linhas arrastáveis com cargo */
function socRow(p,cargo){return `<div class="li drow" data-id="${p.id}"><span class="dh" data-drag="dom" title="Arraste para reordenar">⠿</span><div class="grow"><b>${esc(p.nome)}</b></div><input class="cg" list="dlCargos" placeholder="Cargo" value="${esc(cargo||'')}" style="max-width:140px">${ibtn('sfDel','trash','','Tirar da lista')}</div>`}
function societyForm(chId,sid){
 socReconcile();const ch=chById(chId),s=sid?ch.societies.find(x=>x.id===sid):null;
 const rows=(s?s.leaders:[]).map(l=>S.contacts.find(x=>x.id===l)).filter(Boolean);
 const extra=`<div class="fld" style="margin-top:10px"><label>Responsáveis e cargos (arraste ⠿ para ordenar)</label><datalist id="dlCargos">${(S.cargos||[]).map(c=>`<option value="${esc(c)}">`).join('')}</datalist><div id="sfRows">${rows.map(p=>socRow(p,(s.roles||{})[p.id])).join('')}</div>
 <div class="row" style="margin-top:8px"><select id="sfPick" style="flex:1"></select>${btn('sfAdd','+ Adicionar','','soft sm')}</div>
 <div class="row" style="margin-top:6px">${btn('sfNew','Cadastrar pessoa nova agora','','ghost sm')}</div></div>`;
 const fillPick=()=>{const used=new Set([...document.querySelectorAll('#sfRows .drow')].map(r=>r.dataset.id));const a=pplAZ(S.contacts.filter(c=>!used.has(c.id)));const mine=a.filter(c=>c.igrejaId===chId),oth=a.filter(c=>c.igrejaId!==chId);
  $('#sfPick').innerHTML='<option value="">— escolher pessoa —</option>'+(mine.length?`<optgroup label="Desta igreja">${mine.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</optgroup>`:'')+(oth.length?`<optgroup label="Outras">${oth.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</optgroup>`:'')};
 U.sfFill=fillPick;U.sfCtx={chId,sid};
 openForm({title:s?'Editar sociedade interna':'Nova sociedade interna',vals:s||{},defs:[{k:'name',label:'Nome (ex.: SAF, UMP, Conselho, Diaconia, Escola Dominical)',type:'text',full:1}],extra,
  save:(v,frm)=>{const st=readSoc(frm);if(s){s.name=v.name;s.leaders=st.leaders;s.roles=st.roles}else ch.societies.push({id:'s'+uid(),name:v.name,leaders:st.leaders,roles:st.roles});commit()},
  del:s?()=>{ch.societies=ch.societies.filter(x=>x.id!==sid);commit()}:null});
 fillPick()}
function readSoc(frm){const leaders=[],roles={};frm.querySelectorAll('#sfRows .drow').forEach(r=>{leaders.push(r.dataset.id);roles[r.dataset.id]=r.querySelector('.cg').value.trim()});return{leaders,roles}}

/* ---------- contas de recebimento + nova aba em Configurações ---------- */
function contasTab(){return `<div class="stack"><div class="note">Cadastre as contas onde as ofertas chegam. Elas aparecem no campo “Recebimento” da aba Parceria. Arraste ⠿ para mudar a ordem.</div>${listEd('Contas de recebimento','accounts','Ex.: Nubank, Bradesco, Itaú, APMT.')}</div>`}
function vConfig(){const cur=U.sub.config||'geral';return `<div class="stack">${seg([['geral','Geral'],['frentes','Frentes'],['paginas','Páginas'],['contas','Contas'],['acessos','Acessos'],['seguranca','Segurança'],['sincronia','Sincronia']],cur)}${cur==='paginas'?paginasTab():cur==='contas'?contasTab():cur==='acessos'?acessosTab():cur==='seguranca'?securityTab():cur==='frentes'?frentesTab():cur==='sincronia'?syncTab()+pushCard()+versionCard():vConfigGeral()}</div>`}

/* ---------- Painel: via igreja x diretos ---------- */
function pVisao(){
 const pl=totalPledge(),ser=monthsSeries(6),partners=allEnts().filter(isPartner);
 const ph=S.phases.map((p,i)=>({l:p.name,v:S.contacts.filter(c=>inPhase(c,p)).length,c:pc(i)}));
 const via=S.churches.map((c,i)=>{const v=pm(c)+S.contacts.filter(p=>viaCh(p)&&p.viaIgrejaId===c.id).reduce((a,p)=>a+pm(p),0);return{l:c.name,v,c:pc(i+2),t:R$(v)}}).filter(x=>x.v>0);
 const dir=S.churches.map((c,i)=>{const v=S.contacts.filter(p=>p.igrejaId===c.id&&!viaCh(p)).reduce((a,p)=>a+pm(p),0);return{l:c.name,v,c:pc(i+4),t:R$(v)}}).filter(x=>x.v>0);
 return `<div class="grid2"><div class="card mcard"><h3>Meta de sustento</h3><div class="row" style="gap:20px">${ring(S.goal?pl/S.goal*100:0,{size:140,label:'prometido'})}<div><div class="h2">${R$(pl)}</div><div class="mut">de ${R$(S.goal)} por mês</div><div class="sml" style="margin-top:6px">${partners.length} parceiros ativos</div></div></div></div>
 <div class="card"><h3>Recebido nos últimos 6 meses</h3>${bars(ser.map(s=>({l:s.l,v:s.v,c:'#A8D5BA'})),{fmt:v=>v?Math.round(v):''})}</div>
 <div class="card"><h3>Contatos por fase</h3><div class="row" style="gap:18px">${donut(ph,{center:S.contacts.length+' contatos'})}${legend(ph)}</div></div>
 <div class="card"><h3>Promessa mensal via igreja</h3>${via.length?`<div class="sml mut" style="margin-bottom:6px">Parceiros que contribuem por meio da igreja.</div>${donut(via,{center:R$(via.reduce((a,x)=>a+x.v,0))})}${legend(via)}`:empty('Nenhum parceiro “via igreja” ainda.')}</div>
 <div class="card"><h3>Parceiros diretos por igreja de origem</h3>${dir.length?`<div class="sml mut" style="margin-bottom:6px">Pessoas que ofertam diretamente, agrupadas pela igreja que frequentam.</div>${donut(dir,{center:R$(dir.reduce((a,x)=>a+x.v,0))})}${legend(dir)}`:empty('Nenhum parceiro direto ligado a uma igreja.')}</div></div>`}

/* ---------- ações ---------- */
Object.assign(A,{
 toggleTipo(d){const c=ctxEnt();if(!c)return;const t=tiposOf(c).slice(),i=t.indexOf(d.id);
  if(i>=0)t.splice(i,1);else{t.push(d.id);if(!c.parceiroDesde)c.parceiroDesde=TODAY}
  c.tipos=t;
  if(!t.some(isFinPh)){c.via='';c.viaIgrejaId=''}
  if(i<0&&isFinPh(d.id)&&!isCh(c)){commit();askVia({igrejaId:c.igrejaId},r=>{if(r){c.via=r.via;c.viaIgrejaId=r.viaIgrejaId}commit()});return}
  commit()},
 editVia(){const c=ctxEnt();if(!c)return;askVia({via:c.via,viaIgrejaId:c.viaIgrejaId,igrejaId:c.igrejaId},r=>{if(r){c.via=r.via;c.viaIgrejaId=r.viaIgrejaId;commit()}})},
 sugLeader(d){const L=U.leadCtx;U.leadCtx=null;closeM();const ch=L&&chById(L.chId),x=ch&&ch.societies.find(y=>y.id===L.sid);if(!x){A.selP({id:d.id});return}
  if(!x.leaders.includes(d.id))x.leaders.push(d.id);x.roles=x.roles||{};if(x.roles[d.id]===undefined)x.roles[d.id]='';
  save();U.chid=L.chId;goV('igrejas');societyForm(L.chId,L.sid);toast('Adicionado. Escreva o cargo e salve.')},
 sugOpen(d){closeM();if(chById(d.id))A.openChurch({id:d.id});else A.selP({id:d.id})},
 sfDel(d,e){const r=e.target.closest('.drow');if(r){r.remove();U.sfFill&&U.sfFill()}},
 sfAdd(){const v=$('#sfPick').value;if(!v)return;const p=cById(v);$('#sfRows').insertAdjacentHTML('beforeend',socRow(p,''));U.sfFill()},
 sfNew(){const frm=$('#frm'),c=U.sfCtx,ch=chById(c.chId),st=readSoc(frm),nm=(frm.elements['f_name'].value||'').trim();
  if(!nm){toast('Escreva o nome da sociedade primeiro.');return}
  let s=c.sid?ch.societies.find(x=>x.id===c.sid):null;
  if(s){s.name=nm;s.leaders=st.leaders;s.roles=st.roles}else{s={id:'s'+uid(),name:nm,leaders:st.leaders,roles:st.roles};ch.societies.push(s)}
  save();A.newLeader({id:c.chId,s:s.id})}
});

/* ---------- listeners globais: formulário, sugestões, foto, arrastar ---------- */
document.addEventListener('change',e=>{
 const el=e.target,frm=el.closest&&el.closest('#frm');
 if((el.id==='nfoto'||el.id==='nfcam')&&el.files[0]){shrink(el.files[0],u=>{U.pendFoto=u;const im=$('#nfprev');if(im){im.src=u;im.style.display=''}});return}
 if(!frm)return;
 if(el.name==='f_igrejaId')depBox(frm,frm.dataset.cid||'');
 if(el.name==='f_tipos'&&isFinPh(el.value)&&frm.elements['f_via']){
  if(el.checked)askVia({via:frm.elements['f_via'].value,viaIgrejaId:frm.elements['f_viaIgrejaId']&&frm.elements['f_viaIgrejaId'].value,igrejaId:frm.elements['f_igrejaId']&&frm.elements['f_igrejaId'].value},r=>{if(r){setSel(frm,'f_via',r.via);setSel(frm,'f_viaIgrejaId',r.viaIgrejaId);viaToggle(frm)}});
  else{setSel(frm,'f_via','');setSel(frm,'f_viaIgrejaId','');viaToggle(frm)}}
 if(el.name==='f_via')viaToggle(frm)});
document.addEventListener('input',e=>{
 const el=e.target,frm=el.closest&&el.closest('#frm');if(!frm||!frm.dataset.sug)return;
 if(el.name!=='f_nome'&&el.name!=='f_name')return;
 let box=frm.querySelector('#sug');if(!box){box=document.createElement('div');box.id='sug';box.className='sug';el.closest('.fld').appendChild(box)}
 const q=noAcc(el.value);if(q.length<1){box.innerHTML='';return}
 const ig=frm.dataset.sug==='igreja',ld=frm.dataset.sug==='lider';
 const hits=(ig?W.churches:W.contacts).map(c=>[c,fzScore(q,ig?c.name:(c.nome+' '+(c.conjuge||'')))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,6);
 box.innerHTML=hits.length?`<div class="sml mut" style="margin:4px 0">${ld?'Já cadastrado: toque para adicionar como responsável desta sociedade':'Já cadastrado: toque para abrir (evita duplicar)'}</div>${hits.map(c=>`<div class="li clk" data-a="${ld?'sugLeader':'sugOpen'}" data-id="${c.id}"><div class="grow"><b>${esc(ig?c.name:c.nome+(c.conjuge?' & '+c.conjuge:''))}</b><span class="mut sml">${esc(ig?c.city||'':(chById(c.igrejaId)||{}).name||'')}</span></div></div>`).join('')}`:(q.length>=2?`<div class="sml" style="margin:4px 0;color:var(--mint-d,#3f7f5c)">Nenhum igual: será criado um ${ig?'nova igreja':'novo contato'}.</div>`:'')});

/* arrastar linhas (mouse e toque) */
document.addEventListener('pointerdown',e=>{
 const h=e.target.closest&&e.target.closest('.dh');if(!h)return;
 const row=h.closest('.drow'),cont=row&&row.parentElement;if(!row)return;
 e.preventDefault();row.classList.add('dragging');
 const mv=ev=>{const sib=[...cont.children].filter(x=>x.classList.contains('drow')&&x!==row);if(!sib.length)return;let t=null;for(const x of sib){const r=x.getBoundingClientRect();if(ev.clientY<r.top+r.height/2){t=x;break}}if(t)cont.insertBefore(row,t);else sib[sib.length-1].after(row)};
 const up=()=>{document.removeEventListener('pointermove',mv);document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',up);row.classList.remove('dragging');
  const kind=h.dataset.drag;if(kind==='dom')return;
  const order=[...cont.children].filter(x=>x.classList.contains('drow')).map(x=>+x.dataset.i);
  const arr=kind==='field'?FA():S[h.dataset.k];if(!arr)return;
  if(order.length!==arr.length){if(kind!=='field')return;const slots=order.slice().sort((a,b)=>a-b),cp=arr.slice();slots.forEach((sl,n)=>{cp[sl]=arr[order[n]]});arr.splice(0,arr.length,...cp);commit();return}
  const neu=order.map(i=>arr[i]);arr.splice(0,arr.length,...neu);commit()};
 document.addEventListener('pointermove',mv);document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)});

{const _nl=A.newLeader,_nc=A.newContact;
 A.newLeader=function(d){U.leadCtx={chId:d.id,sid:d.s};return _nl.call(A,d)};
 A.newContact=function(d){U.leadCtx=null;return _nc.call(A,d)}}

/* ================= LOTE 3 ================= */
/* --- padrões novos --- */
function lote3Defaults(){
 if(!S.feriados)S.feriados=[];
 if(!S.responsaveis)S.responsaveis=(S.users&&S.users.length?S.users:['Julio','Raquel']).slice();
 if(!S.grupos)S.grupos=[];
 if(!S.nos)S.nos=[];
 if(!S.cargos)S.cargos=['Membro','Presidente','Vice-presidente','Secretário(a)','Tesoureiro(a)','Conselheiro(a)'];
 if(!U.orig)U.orig={}}

/* --- histórico em formato de conversa (só na tela; o original fica guardado) --- */
function parseChat(txt){
 const A1=/^\s*\[?(\d{1,4}[\/.\-]\d{1,2}(?:[\/.\-]\d{1,4})?),?\s+(\d{1,2}[:.]\d{2}(?::\d{2})?(?:\s*[APap]\.?[Mm]\.?)?)\]?\s*(?:[-–—]\s*)?([^:\n]{1,120}?):\s?(.*)$/;
 const A2=/^\s*\[?(\d{1,2}[:.]\d{2}(?::\d{2})?(?:\s*[APap]\.?[Mm]\.?)?),?\s+(\d{1,4}[\/.\-]\d{1,2}(?:[\/.\-]\d{1,4})?)\]?\s*(?:[-–—]\s*)?([^:\n]{1,120}?):\s?(.*)$/;
 const ms=[];let hit=0;
 String(txt||'').replace(/\r/g,'').split('\n').forEach(ln=>{const m=A1.exec(ln)||A2.exec(ln);
  if(m){hit++;ms.push({n:m[3].trim(),t:m[4]})}
  else if(ms.length)ms[ms.length-1].t+='\n'+ln;
  else if(ln.trim())ms.push({n:'',t:ln})});
 return hit?ms:null}
function isNos(n){const k=nrmG(n);if(!k)return false;return (S.responsaveis||[]).some(x=>{x=nrmG(x);return x&&(k===x||k.startsWith(x+' '))})}
function chatHtml(txt){
 const ms=parseChat(txt);if(!ms)return null;const g=[];
 ms.forEach(m=>{const L=g[g.length-1],t=m.t.trim();if(!t)return;if(L&&L.n===m.n)L.t.push(t);else g.push({n:m.n,nos:isNos(m.n),t:[t]})});
 return `<div class="chat">${g.map(x=>`<div class="cg ${x.nos?'r':'l'}">${x.n?`<div class="cn">${esc(x.n)}</div>`:''}${x.t.map(t=>`<div class="cb">${esc(t)}</div>`).join('')}</div>`).join('')}</div>`}
function histRow(h,showName){
 const raw=U.orig&&U.orig[h.id],ch=raw?null:chatHtml(h.desc),can=!!parseChat(h.desc);
 const body=ch?ch+`<button class="btn ghost sm" style="margin-top:6px" data-a="verOrig" data-id="${h.id}">Ver original</button>`
  :`${txBlock(h.desc,'mut sml')}${can?`<button class="btn ghost sm" style="margin-top:6px" data-a="verOrig" data-id="${h.id}">Ver como conversa</button>`:''}`;
 return `<div class="li" style="align-items:flex-start"><div class="av" style="--c:var(--sky);border-radius:14px;font-size:11px;text-align:center;line-height:1.1">${fdm(h.date)}</div><div class="grow"><b style="white-space:normal">${esc(h.type)}${showName?' · '+esc(hName(h)):''} ${h.result?chip(h.result,'var(--mint)'):''}${h.by?chip(h.by,h.by===(S.users||[])[0]?'var(--sky)':'var(--peach)'):''}${h.iniciou?chip('Iniciou: '+h.iniciou,'var(--rose)'):''}</b>${body}<div class="row" style="margin-top:4px">${h.purpose?chip(h.purpose,'var(--lav)'):''}${h.campaignId?chip(campName(h.campaignId),'var(--sun)'):''}</div></div>${ibtn('editHist','edit','data-id="'+h.id+'"','Editar registro')}</div>`}

/* --- histórico: caixa Tarefa --- */
function histForm(id,preset={}){
 const h=id?S.history.find(x=>x.id===id):null;
 const base=h?Object.assign({},h):Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],by:me()},preset);const md=h?modoOf(base):(preset.modo||'online');base.modo=md;
 openForm({title:h?'Editar registro':'Registrar histórico',vals:base,
  defs:[{k:'modo',label:'Como foi o contato?',type:'modo'},{k:'contactId',label:'Parceiro ou igreja',type:'select',src:'contacts'},{k:'by',label:'Quem conversou',type:'select',opts:S.users},{k:'date',label:'Data',type:'date'},{k:'type',label:'Canal',type:'select',src:'taskTypes'},{k:'result',label:'Resultado',type:'select',opts:['Concluído','Atendeu','Não atendeu','Respondido','Enviado','Pendente']},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'O que aconteceu: o que falei, como falei, histórias (pode colar a conversa do WhatsApp)',type:'textarea',rows:6},{k:'mkTask',label:'Tarefa',type:'check'}],
  extra:'<div class="sml mut" style="margin-top:6px">Marque “Tarefa” para abrir a tela de Nova tarefa logo depois de salvar. Sem marcar, só fecha.</div>',
  save:v=>{const mk=v.mkTask;delete v.mkTask;const _f=$('#frm'),_p=!!(_f&&_f.elements['f_mPres']&&_f.elements['f_mPres'].checked);v.modo=_p?'presencial':'online';v.presencial=_p;if(h)Object.assign(h,v);else S.history.push(Object.assign({id:uid()},v));commit();
   if(mk)setTimeout(()=>taskForm(null,{contactId:v.contactId,type:v.type,purpose:v.purpose}),0)},
  del:h?()=>{S.history=S.history.filter(x=>x.id!==id);commit()}:null});
 const fr=$('#frm');if(fr)['mOnline','mPres'].forEach(k=>{const e=fr.elements['f_'+k];if(e)e.onchange=()=>{if(e.checked){const o=fr.elements['f_'+(k==='mOnline'?'mPres':'mOnline')];if(o)o.checked=false}}})}

/* --- tarefa com Responsável --- */
function taskForm(id,preset={}){
 const t=id?S.tasks.find(x=>x.id===id):null;
 openForm({title:t?'Editar tarefa':'Nova tarefa',vals:t||Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],rec:'',resp:me()},preset),
  defs:[{k:'contactId',label:'Parceiro ou contato (vazio = envio em massa)',type:'select',src:'contacts'},{k:'resp',label:'Responsável',type:'select',src:'responsaveis'},{k:'type',label:'Canal',type:'select',src:'taskTypes'},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'date',label:'Data',type:'date'},{k:'time',label:'Hora',type:'time'},{k:'rec',label:'Repetir',type:'select',opts:['Semanal','Mensal','Anual']},{k:'desc',label:'Descrição',type:'textarea'}],
  save:v=>{if(t)Object.assign(t,v);else S.tasks.push(Object.assign({id:uid(),done:false},v));commit()},
  del:t?()=>{S.tasks=S.tasks.filter(x=>x.id!==id);commit()}:null})}
function taskRow(t,showName){
 const late=!t.done&&t.date<TODAY;
 return `<div class="li"><button class="chkbox ${t.done?'on':''}" data-a="toggleTask" data-id="${t.id}" aria-label="Concluir">${t.done?ic('check'):''}</button><div class="grow ${t.done?'done':''}"><b>${esc(t.type)}${showName||!t.contactId?' · '+esc(nameOf(t.contactId)):''}</b></div><div style="text-align:right"><div class="sml" style="color:${late?'#B24A62':'var(--mut)'};font-weight:700">${late?'Atrasada ':''}${fdm(t.date)} ${esc(t.time||'')}</div>${t.resp?chip(t.resp,'var(--sky)'):''}${t.purpose?chip(t.purpose,'var(--lav)'):''}${t.rec?chip('↻ '+t.rec,'var(--sun)'):''}</div>${ibtn('editTask','edit','data-id="'+t.id+'"','Editar tarefa')}</div>`}

/* --- grupos de opções --- */
function gruposCards(){
 const lab=new Set();[S.fields,S.fieldsIgr].forEach(F2=>Object.values(F2||{}).forEach(a=>a.forEach(f=>lab.add(nrmG(f.label)))));
 ['Parceiro','Tipo','Canal','Propósito','Resultado','Campanha','Forma','Repetir','Responsável','Quem conversou'].forEach(x=>lab.add(nrmG(x)));
 return S.grupos.map((g,i)=>`<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${esc(g.name)}</h3><span>${ibtn('grpEdit','edit','data-i="'+i+'"','Editar lista')}${ibtn('grpDel','trash','data-i="'+i+'"','Apagar lista')}</span></div>
 <div class="row" style="margin-bottom:6px">${lab.has(nrmG(g.name))?chip('ligada a um campo de mesmo nome','var(--mint)'):chip('nenhum campo com este nome ainda','#EFEAE0')}</div>
 ${g.opts.map(o=>`<div class="li"><div class="grow"><b>${esc(o)}</b></div></div>`).join('')||'<div class="mut sml">Sem opções.</div>'}</div>`).join('')}
function grpForm(i){
 const g=i==null?null:S.grupos[i];
 openForm({title:g?'Editar lista de opções':'Nova lista de opções',vals:{name:g?g.name:'',o:g?g.opts.join('\n'):''},
  defs:[{k:'name',label:'Nome da lista (igual ao nome do campo que vai usá-la)',type:'text',full:1},{k:'o',label:'Opções (uma por linha, na ordem desejada)',type:'textarea',rows:8}],
  save:v=>{const name=(v.name||'').trim();if(!name){toast('Dê um nome ao grupo.');return}
   const opts=[...new Set((v.o||'').split('\n').map(x=>x.trim()).filter(Boolean))];
   if(g){g.name=name;g.opts=opts}else S.grupos.push({id:'g'+uid(),name,opts});commit()},
  del:g?()=>{S.grupos.splice(i,1);commit()}:null})}

/* --- Dados: exemplo, apagar tudo, restaurar --- */
function dadosCard2(){const pk=S.meta&&S.meta.pairKeep;
 return `<div class="card"><h3>Dados</h3><div class="sml mut" style="margin-bottom:8px">“Carregar exemplo” abre o <b>Ambiente Teste</b>: o mesmo app com parceiros inventados e as suas configurações. Nada do teste vai para os seus dados reais. “Apagar tudo” remove contatos, igrejas, ofertas e registros só deste aparelho (a Raquel e o relé não são tocados); as configurações ficam.</div><div class="row">${btn('demo','Carregar exemplo','','ghost')}${btn('wipe','Apagar tudo','','danger')}</div></div>
 ${pk?`<div class="card" style="margin-top:12px"><h3>Recuperar os dados neste aparelho</h3><div class="sml mut" style="margin-bottom:8px">Este aparelho foi apagado. Você pode copiar de volta tudo que está no relé (que é o que o aparelho da Raquel mantém atualizado). Também dá para restaurar de um backup .elo na aba Segurança.</div><div class="row">${btn('restoreRelay','Copiar do relé / aparelho da Raquel','','soft')}${btn('dropKeep','Não quero recuperar','','ghost sm')}</div></div>`:''}`}

const BLOCK_TEST=['changePw','backup','backupShare','backupDrive','restoreOpen','doRestoreFresh','syncCreate','syncJoin','syncOff','showPair','syncNow','togglePrimary','enableBio','disableBio','totpSetup','totpOff','trustOn','trustOff','makeRec','revokeRec','restoreRelay'];
const SYS_KEYS=['relacoes','religioes','frentes','autos','respRules','respSel','taskDur','goal','phases','userStatuses','taskTypes','purposes','contactDays','requestTypes','fields','fieldsIgr','accounts','users','responsaveis','grupos','nos','feriados'];
const DATA_KEYS=['churches','contacts','gifts','tasks','history','events','campaigns','requests','groupsCustom','anexos','prayers','praySess','evSeries','campo','campoIg'];
function testBars(on){
 ['tbT','tbB'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});
 document.body.classList.toggle('test',on);if(!on)return;
 ['tbT','tbB'].forEach(i=>{const d=document.createElement('div');d.id=i;d.className='tbar '+(i==='tbT'?'t':'b');d.innerHTML='<span class="tsair" data-a="testExit">Sair</span><b>AMBIENTE TESTE</b><span class="tnote">dados de mentira · nada é salvo</span>';document.body.appendChild(d)})}
function enterTest(){
 if(U.test)return;
 const real=S,t=JSON.parse(JSON.stringify(S)),d=demo();
 DATA_KEYS.forEach(k=>t[k]=d[k]||[]);t.sync=newSync();t.security={};
 U.test={real,view:U.view,sub:JSON.parse(JSON.stringify(U.sub))};
 stopSync();S=t;lote3Defaults();migrateModel();
 const ok=new Set(S.phases.map(p=>p.id)),f0=(S.phases.find(p=>!p.partner)||S.phases[0]||{}).id;
 S.contacts.forEach(c=>{if(!ok.has(c.fase))c.fase=f0;if(Array.isArray(c.tipos))c.tipos=c.tipos.filter(x=>ok.has(x))});
 S.contacts.forEach(syncDates);
 U.cid=null;U.chid=null;U.kid=null;U.view='inicio';closeM();closeD();testBars(true);render();toast('Ambiente Teste: nada aqui é real.')}
function testExit(save,silent){
 const T=U.test;if(!T)return;
 if(save)SYS_KEYS.forEach(k=>{if(S[k]!==undefined)T.real[k]=JSON.parse(JSON.stringify(S[k]))});
 S=T.real;U.test=null;testBars(false);U.view=T.view;U.sub=T.sub;U.cid=null;U.chid=null;U.kid=null;closeM();closeD();
 if(silent)return;
 startSync();if(save){commit();toast('Alterações do sistema salvas. Os dados de teste foram descartados.')}else{render();toast('Alterações descartadas.')}}
function wipeAsk(n){
 const m=['Apagar todos os dados DESTE aparelho (contatos, igrejas, ofertas, tarefas e histórico)? Pergunta 1 de 3.','Pergunta 2 de 3: a Raquel e o relé NÃO serão apagados, mas este aparelho ficará vazio e sem sincronia. Continuar?','Pergunta 3 de 3: última chance. Depois você ainda precisará da senha'+(S.security&&S.security.totp?' e do código do Autenticador':'')+'. Apagar mesmo?'];
 ask(m[n],()=>{if(n<2)wipeAsk(n+1);else wipePw()})}
function wipePw(){
 const tot=S.security&&S.security.totp;
 openForm({title:'Confirmar com a senha',defs:[],saveLabel:'Apagar tudo',extra:`<div class="fld" style="margin-top:10px"><label for="wpw">Senha do app</label><input id="wpw" type="password" autocomplete="off"></div>${tot?`<div class="fld" style="margin-top:10px"><label for="wtc">Código atual do Autenticador (6 dígitos)</label><input id="wtc" inputmode="numeric" maxlength="6" autocomplete="off"></div>`:''}`,
  save:async()=>{
   try{await Vault.unlock(($('#wpw')||{}).value||'')}catch(e){toast('Senha incorreta.');setTimeout(wipePw,150);return}
   if(tot){const c=(($('#wtc')||{}).value||'').replace(/\D/g,'');const st=await totpCheck(tot.secret,c,tot.lastStep||0);if(st<0){toast('Código incorreto ou já usado.');setTimeout(wipePw,150);return}tot.lastStep=st}
   doWipe()}})}
function doWipe(){
 if(S.sync&&S.sync.on)S.meta.pairKeep={key:S.sync.key,url:S.sync.url};
 stopSync();S.sync=newSync();DATA_KEYS.forEach(k=>S[k]=[]);
 U.cid=null;U.chid=null;U.kid=null;commit();toast('Este aparelho foi apagado.')}

Object.assign(A,{
 verOrig(d){U.orig[d.id]=!U.orig[d.id];render()},
 grpNew(){grpForm(null)},grpEdit(d){grpForm(+d.i)},
 demo(){enterTest()},
 testExit(){const dl=$('#dlg');dl.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>Sair do Ambiente Teste</b></div><p class="sml">“Salvar alterações” guarda só as mudanças de sistema que você fez aqui (campos, fases, listas, grupos, contas, meta…). Os parceiros e registros de teste nunca são salvos.</p><div class="sh-f" style="flex-wrap:wrap;gap:8px"><button class="btn" data-a="testSave">Salvar alterações</button><button class="btn danger" data-a="testDiscard">Deletar alterações</button><button class="btn ghost" data-a="closeD">Continuar no teste</button></div></div>`;dl.classList.add('on')},
 testSave(){testExit(true)},testDiscard(){testExit(false)},
 wipe(){wipeAsk(0)},
 dropKeep(){delete S.meta.pairKeep;commit()},
 async restoreRelay(){
  const p=S.meta&&S.meta.pairKeep;if(!p){toast('Não há pareamento guardado. Use a aba Sincronia.');return}
  toast('Conectando ao relé…');
  try{await pingRelay(p.key,p.url)}catch(e){toast('Não consegui falar com o relé: '+(e.message||'erro'));return}
  const sy=newSync();Object.assign(sy,{on:true,primary:false,key:p.key,url:p.url});S.sync=sy;sy.h.cfg=hashCfg();sy.cfgU=0;
  delete S.meta.pairKeep;save();toast('Copiando os dados do relé…');await syncNow(true);startSync();render()}
});
BLOCK_TEST.forEach(n=>{const o=A[n];if(!o)return;A[n]=function(){if(U.test){toast('Não disponível no Ambiente Teste.');return}return o.apply(this,arguments)}});


/* ================= LOTE 4 (etapa 1) ================= */
const HS=()=>U.hs||(U.hs={v:'conv',o:'novo',t:'',c:'',q:'',r:'all',from:'',to:'',open:{}});
function hInRange(d,st){
 if(st.r==='all')return true;
 if(st.r==='custom')return (!st.from||d>=st.from)&&(!st.to||d<=st.to);
 const x=new Date(TODAY+'T12:00');x.setMonth(x.getMonth()-(+st.r));return d>=iso(x)}
function histBody(h){
 const raw=U.orig&&U.orig[h.id],ch=raw?null:chatHtml(h.desc),can=!!parseChat(h.desc);
 return ch?ch+`<button class="btn ghost sm" style="margin-top:6px" data-a="verOrig" data-id="${h.id}">Ver original</button>`
  :`${txBlock(h.desc,'mut sml')}${can?`<button class="btn ghost sm" style="margin-top:6px" data-a="verOrig" data-id="${h.id}">Ver como conversa</button>`:''}`}
function snippet(h,q){const t=txPlain(h.desc).replace(/\s+/g,' '),k=nrmG(t).indexOf(nrmG(q));if(k<0)return '';const a=Math.max(0,k-35);return `<div class="sml mut" style="margin:2px 0 0 52px">…${esc(t.slice(a,k+q.length+50))}…</div>`}
function histCompact(h,showName,st){
 const open=st.open[h.id];
 return `<div class="hc${open?' open':''}"><div class="hl" data-a="hOpen" data-id="${h.id}"><div class="av" style="--c:var(--sky);border-radius:12px;font-size:11px;text-align:center;line-height:1.1;flex:none">${fdm(h.date)}</div><b class="hlt">${esc(h.type)}${showName?' · '+esc(hName(h)):''}</b>${h.by?chip(h.by,h.by===(S.users||[])[0]?'var(--sky)':'var(--peach)'):''}${h.time?`<span class="sml mut">${esc(h.time)}</span>`:''}<span class="sp"></span>${ic(open?'down':'chev')}</div>${!open&&st.q?snippet(h,st.q):''}
 ${open?`<div class="hbody">${histBody(h)}<div class="row" style="margin-top:6px">${h.result?chip(h.result,'var(--mint)'):''}${h.purpose?chip(h.purpose,'var(--lav)'):''}${h.campaignId?chip(campName(h.campaignId),'var(--sun)'):''}${h.iniciou?chip('Iniciou: '+h.iniciou,'var(--rose)'):''}<span class="sp"></span>${btn('editHist',ic('edit')+' Editar','data-id="'+h.id+'"','soft sm')}</div></div>`:''}</div>`}
function histFilter(hs,st){const q=nrmG(st.q);return hs.filter(h=>hInRange(h.date,st)&&(!q||nrmG(txPlain(h.desc)+' '+(h.type||'')+' '+(h.purpose||'')+' '+(h.by||'')+' '+nameOf(h.contactId)).includes(q)))}
const modoByType=ty=>/online|virtual|v[ií]deo|zoom|meet|whats|lig/i.test(ty||'')?'online':(PRESENCIAL.test(ty||'')?'presencial':'online');
const modoOf=h=>h.modo||((h.presencial&&!/online|virtual/i.test(h.type||''))?'presencial':modoByType(h.type));
const isPres=h=>modoOf(h)==='presencial';
function tHistorico(c){
 const st=HS(),all=S.history.filter(h=>h.contactId===c.id).sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
 const f=histFilter(all,st),pry=f.filter(h=>h.pray),pres=f.filter(h=>!h.pray&&isPres(h)),out=f.filter(h=>!h.pray&&!isPres(h)),list=st.v==='pres'?pres:st.v==='pray'?pry:out;
 return `<div class="row" style="justify-content:space-between;margin-bottom:8px"><h3>Histórico com este parceiro</h3>${btn('newHist','Registrar','data-cid="'+c.id+'"','soft sm')}</div>
 <div class="seg" style="margin-bottom:8px"><button class="${st.v==='out'?'on':''}" data-a="hv" data-v="out">Online (${out.length})</button><button class="${st.v==='pres'?'on':''}" data-a="hv" data-v="pres">Presencial (${pres.length})</button><button class="${st.v==='pray'?'on':''}" data-a="hv" data-v="pray">Oração (${pry.length})</button></div>
 <div class="row" style="margin-bottom:8px"><input type="search" data-c="hq" placeholder="Buscar assunto (ex.: reunião, horário)" value="${esc(st.q)}" style="flex:2;min-width:160px"><select data-c="hr" style="flex:1;min-width:130px">${[['all','Todo o período'],['3','Últimos 3 meses'],['6','Últimos 6 meses'],['9','Últimos 9 meses'],['custom','Por período…']].map(o=>`<option value="${o[0]}"${st.r===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></div>
 ${st.r==='custom'?`<div class="row" style="margin-bottom:8px"><label class="sml">De <input type="date" data-c="hfrom" value="${st.from}"></label><label class="sml">até <input type="date" data-c="hto" value="${st.to}"></label></div>`:''}
 ${list.map(h=>histCompact(h,false,st)).join('')||empty(st.q||st.r!=='all'?'Nada encontrado com esses filtros.':'Nada registrado ainda. Registre encontros, ligações e o que foi conversado.')}`}

/* --- Contatos › Grupos: estado › cidade › igreja com tabela --- */
function igTable(list){
 const U2=U.gview||'tabela';
 if(U2==='cards')return `<div class="grid2">${list.map(c=>`<div class="card clk" data-a="selC2" data-id="${c.id}"><b>${esc(c.name)}</b><div class="mut sml">${esc(c.city)}/${esc(c.state)}</div><div class="sml">${esc(c.pastor||'')}</div></div>`).join('')}</div>`;
 return `<div style="overflow:auto"><table class="tbl"><thead><tr><th>Igreja</th><th>Cidade</th><th>Pastor</th><th>Telefone</th><th>WhatsApp</th><th>E-mail</th><th>Contatos</th><th>Situação</th></tr></thead><tbody>${list.map(c=>`<tr class="clk" data-a="selC2" data-id="${c.id}"><td><b>${esc(c.name)}</b></td><td>${esc(c.city||'')}</td><td>${esc(c.pastor||'')}</td><td>${c.phone?`<a href="tel:${esc(c.phone)}">${esc(c.phone)}</a>`:''}</td><td>${esc(c.whatsapp||'')}</td><td>${esc(c.email||'')}</td><td>${S.contacts.filter(p=>p.igrejaId===c.id).length}</td><td>${phChip(c)}</td></tr>`).join('')}</tbody></table></div>`}
function vGrupos(){
 const states=[...new Set(S.churches.map(c=>c.state))].sort(),G=U.gsel;
 const sel=U.chid&&chById(U.chid);
 const tree=states.map(st=>{const cities=[...new Set(S.churches.filter(c=>c.state===st).map(c=>c.city))].sort();const ks='s:'+st;const open=U.gexp[ks]!==false;
  return `<li><div class="tn ${G&&G.t==='s'&&G.st===st?'sel':''}"><span data-a="gx" data-k="${ks}">${ic(open?'down':'chev')}</span> <span data-a="gsel" data-t="s" data-st="${esc(st)}">${esc(st)} <span class="mut sml">${S.churches.filter(c=>c.state===st).length}</span></span></div>${open?'<ul>'+cities.map(ci=>{const kc='c:'+st+ci;const o2=U.gexp[kc]!==false;return `<li><div class="tn ${G&&G.t==='c'&&G.st===st&&G.ci===ci?'sel':''}"><span data-a="gx" data-k="${kc}">${ic(o2?'down':'chev')}</span> <span data-a="gsel" data-t="c" data-st="${esc(st)}" data-ci="${esc(ci)}">${esc(ci)}</span></div>${o2?'<ul>'+S.churches.filter(c=>c.state===st&&c.city===ci).map(c=>`<li><div class="tn ${U.chid===c.id?'sel':''}" data-a="selC2" data-id="${c.id}">${ic('church')} ${esc(c.name)} <span class="mut sml">${S.contacts.filter(p=>p.igrejaId===c.id).length}</span></div></li>`).join('')+'</ul>':''}</li>`}).join('')+'</ul>':''}</li>`}).join('');
 let det;
 if(sel)det=churchDetail(sel);
 else if(G){const list=S.churches.filter(c=>c.state===G.st&&(G.t==='s'||c.city===G.ci)).sort((a,b)=>a.name.localeCompare(b.name));
  det=`<div class="card"><button class="btn ghost sm back" data-a="gback" style="margin-bottom:8px">${ic('chev')} Voltar</button><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">${esc(G.st)}${G.ci?' › '+esc(G.ci):''} <span class="mut sml">${list.length} igreja(s)</span></h3><div class="seg"><button class="${(U.gview||'tabela')==='tabela'?'on':''}" data-a="gview" data-v="tabela">Tabela</button><button class="${U.gview==='cards'?'on':''}" data-a="gview" data-v="cards">Cards</button></div></div>${igTable(list)}</div>`}
 else det=`<div class="card empty">${ic('church')}<br>Toque num estado ou numa cidade para ver a lista de igrejas.</div>`;
 return `<div class="md ${sel||G?'has-sel':''}"><div class="list-pane stack"><div class="card"><h3>Por estado, cidade e igreja</h3><div class="tree"><ul>${tree}</ul></div><div class="sml mut" style="margin-top:6px">Toque no nome do estado ou da cidade para ver a tabela. Toque numa igreja para abrir.</div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Meus grupos</h3>${btn('newGroup','+ Novo','','soft sm')}</div>${S.groupsCustom.filter(g=>!g.fld).map(g=>{const m=S.contacts.filter(c=>(c.groups||[]).includes(g.id));return `<div class="li"><div class="grow"><b>${esc(g.name)}</b><span class="mut sml">${m.map(x=>esc(x.nome.split(' ')[0])).join(', ')||'Sem membros'}</span></div>${chip(m.length+'', 'var(--lav)')}${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</div>`}).join('')}</div></div>
 <div class="detail-pane">${det}</div></div>`}

/* --- Mapa: pessoas, igrejas ou ambos --- */
const geoPeople=()=>S.contacts.filter(hasGeo).map(c=>({...c,lat:+c.lat,lng:+c.lng}));
function vMapa(){
 U.mshow=U.mshow||'ambos';
 const sw='';
 
 const f=`<div class="seg">${[['pessoas','Só pessoas'],['igrejas','Só igrejas'],['ambos','Ambos']].map(t=>`<button class="${U.mshow===t[0]?'on':''}" data-a="mshow" data-s="${t[0]}">${t[1]}</button>`).join('')}</div>`;
 const pts=geoChurches(),all=S.churches.length,sel=U.mapSel&&chById(U.mapSel),selP=U.mapSelP&&S.contacts.find(x=>x.id===U.mapSelP);
 const semGeoP=S.contacts.filter(p=>!hasGeo(p)).length;
 return `<div class="stack"><div class="row">${sw}${f}</div>${pts.length<all?`<div class="note">${all-pts.length} igreja(s) sem localização. Abra a igreja, toque em Editar e use “Localizar pelo endereço”.</div>`:''}${U.mshow!=='igrejas'&&semGeoP?`<div class="note blue">${semGeoP} pessoa(s) sem localização: entram como número dentro da igreja delas. Para colocar a pessoa na casa dela, edite o contato e use “Localizar pelo endereço”.</div>`:''}
 <div class="grid2" style="align-items:start"><div class="card"><div id="lmap" role="application" aria-label="Mapa dos parceiros"></div><div class="sml mut" style="margin-top:6px">© colaboradores do OpenStreetMap. Os pedaços de mapa já vistos ficam guardados no aparelho para gastar menos dados.</div></div><div class="stack">
 <div class="card">${selP?`<h3>${esc(selP.nome)}</h3><div class="mut sml">${esc([selP.rua,selP.cidade,selP.estado].filter(Boolean).join(', '))}</div><div class="row" style="margin:10px 0">${btn('selP','Abrir contato','data-id="'+selP.id+'"','soft sm')}</div>`
 :sel?`<h3>${ic('church')} ${esc(sel.name)}</h3><div class="mut sml">${esc(sel.address||'')} · ${esc(sel.city)}/${esc(sel.state)}</div><div class="row" style="margin:10px 0">${btn('openChurch','Ver igreja','data-id="'+sel.id+'"','soft sm')}</div>${S.contacts.filter(p=>p.igrejaId===sel.id).map(p=>`<div class="li clk" data-a="selP" data-id="${p.id}">${avatar(p)}<div class="grow"><b>${esc(p.nome)}</b>${kinLine(p)}</div>${phChipS(p)}</div>`).join('')}`:`<div class="empty">Toque num ponto do mapa para ver os detalhes.</div>`}</div>
 ${routeCard(pts)}</div></div></div>`}
function initMap(){
 if(LM){LM.remove();LM=null}
 const el=$('#lmap');if(!el||typeof L==='undefined')return;
 const m=U.mshow||'ambos',pts=geoChurches(),pp=geoPeople();
 LM=L.map(el,{worldCopyJump:true});
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,crossOrigin:true,attribution:'© OpenStreetMap'}).addTo(LM);
 const bounds=[];
 if(m!=='pessoas')pts.forEach(c=>{const ppl=S.contacts.filter(p=>p.igrejaId===c.id),n=m==='igrejas'?ppl.length:ppl.filter(p=>!hasGeo(p)).length,on=U.mapSel===c.id;bounds.push([c.lat,c.lng]);
  L.marker([c.lat,c.lng],{title:c.name,icon:L.divIcon({className:'',html:`<div class="pinb${on?' on':''}"><b>${n}</b></div><div class="pinl">${esc(c.city)}</div>`,iconSize:[34,34],iconAnchor:[17,17]})}).addTo(LM).on('click',()=>{U.mapSel=c.id;U.mapSelP=null;render()})});
 if(m!=='igrejas')pp.forEach(c=>{bounds.push([c.lat,c.lng]);const ini=(c.nome||'?').trim().slice(0,1).toUpperCase();
  L.marker([c.lat,c.lng],{title:c.nome,icon:L.divIcon({className:'',html:`<div class="pinb pp${U.mapSelP===c.id?' on':''}"><b>${esc(ini)}</b></div><div class="pinl">${esc((c.nome||'').split(' ')[0])}</div>`,iconSize:[28,28],iconAnchor:[14,14]})}).addTo(LM).on('click',()=>{U.mapSelP=c.id;U.mapSel=null;render()})});
 const R=U.route;
 if(R&&R.stops.length){const ll=[R.start,...R.stops].filter(hasGeo).map(s=>[+s.lat,+s.lng]);L.polyline(ll,{color:'#E7A07C',weight:4,dashArray:'9 7'}).addTo(LM)}
 if(U.mapView){LM.setView(U.mapView.c,U.mapView.z)}
 else if(bounds.length>1){LM.fitBounds(bounds,{padding:[40,40],maxZoom:10})}
 else if(bounds.length===1){LM.setView(bounds[0],9)}
 else LM.setView([-15.8,-47.9],4);
 LM.on('moveend',()=>{const c=LM.getCenter();U.mapView={c:[c.lat,c.lng],z:LM.getZoom()}})}

/* --- Concluído (data obrigatória, hora opcional) e Apagar --- */
function taskRow(t,showName){
 const late=!t.done&&t.date<TODAY;
 return `<div class="li"><button class="chkbox ${t.done?'on':''}" data-a="toggleTask" data-id="${t.id}" aria-label="Concluído">${t.done?ic('check'):''}</button><div class="grow ${t.done?'done':''}"><b>${esc(t.type)}${showName||!t.contactId?' · '+esc(nameOf(t.contactId)):''}</b></div><div style="text-align:right"><div class="sml" style="color:${late?'#B24A62':'var(--mut)'};font-weight:700">${t.done&&t.doneDate?'Feito '+fdm(t.doneDate)+' '+esc(t.doneTime||''):(late?'Atrasada ':'')+fdm(t.date)+' '+esc(t.time||'')}</div>${t.resp?chip(t.resp,'var(--sky)'):''}${t.purpose?chip(t.purpose,'var(--lav)'):''}${t.rec?chip('↻ '+t.rec,'var(--sun)'):''}</div>${ibtn('editTask','edit','data-id="'+t.id+'"','Editar tarefa')}${ibtn('delTask','trash','data-id="'+t.id+'"','Apagar tarefa')}</div>`}
function doneForm(title,def,ok){
 openForm({title,vals:{date:def<=TODAY?def:TODAY,time:'',narr:''},saveLabel:'Concluído',defs:[{k:'date',label:'Data em que foi feito (obrigatória)',type:'date'},{k:'time',label:'Hora (opcional)',type:'time'},{k:'narr',label:'Texto do encontro (opcional, sem limite: cole aqui a conversa ou o relato)',type:'textarea',full:1,rows:12}],
  save:v=>{if(!v.date){toast('A data é obrigatória.');setTimeout(()=>doneForm(title,def,ok),150);return}ok(v)}})}
Object.assign(A,{
 hv(d){HS().v=d.v;render()},hOpen(d){const o=HS().open;o[d.id]=!o[d.id];render()},
 gsel(d){U.gsel={t:d.t,st:d.st,ci:d.ci};U.chid=null;render();scrollTo(0,0)},gback(){U.gsel=null;U.chid=null;render()},gview(d){U.gview=d.v;render()},
 mshow(d){U.mshow=d.s;render()},
 depAdd(){const box=$('#depBox'),ch=box&&chById(box.dataset.ch);if(!ch||!(ch.societies||[]).length){toast('Esta igreja ainda não tem sociedade. Crie uma logo abaixo.');return}
  $('#dpRows').insertAdjacentHTML('beforeend',depRow(ch,ch.societies[0].id,'Membro'))},
 depDel(d,e){const r=e.target.closest('.dprow');if(r)r.remove()},
 grpDel(d){const g=S.grupos[+d.i];ask('Apagar a lista “'+g.name+'”? Os campos que a usavam voltam a ser campos comuns.',()=>{S.grupos.splice(+d.i,1);commit()})},
 toggleTask(d){const t=S.tasks.find(x=>x.id===d.id);if(!t)return;
  if(t.done){t.done=false;delete t.doneDate;delete t.doneTime;S.history=S.history.filter(h=>h.fromTask!==t.id);commit();toast('Desmarcada.');return}
  doneForm('Concluir tarefa',t.date,v=>{t.done=true;t.doneDate=v.date;t.doneTime=v.time||'';
   if(t.contactId)S.history.push({id:uid(),contactId:t.contactId,date:v.date,time:v.time||'',type:t.type,purpose:t.purpose||'',by:t.resp||me(),desc:(v.narr&&v.narr.trim())?v.narr:(t.desc||''),result:'Concluído',fromTask:t.id,modo:modoByType(t.type),presencial:modoByType(t.type)==='presencial'});
   if(t.rec){const n=new Date(t.date+'T12:00');t.rec==='Semanal'?n.setDate(n.getDate()+7):t.rec==='Mensal'?n.setMonth(n.getMonth()+1):n.setFullYear(n.getFullYear()+1);S.tasks.push({...t,id:uid(),done:false,doneDate:undefined,doneTime:undefined,date:iso(n)});toast('Próxima repetição agendada.')}
   commit();if(!t.rec)toast(t.contactId?'Concluída e registrada no histórico.':'Concluída.')})},
 delTask(d){ask('Apagar esta tarefa?',()=>{S.tasks=S.tasks.filter(x=>x.id!==d.id);commit()})},
 evDone(d){const e=S.events.find(x=>x.id===d.id);if(!e)return;
  doneForm('Concluir '+(e.kind||'evento').toLowerCase(),e.date,v=>{e.done=true;e.date=v.date;if(v.time)e.time=v.time;
   const who=e.contactId||e.churchId;
   if(who)S.history.push({id:uid(),contactId:who,date:v.date,time:v.time||'',type:e.kind||'Visita',purpose:'',by:me(),desc:(v.narr&&v.narr.trim())?v.narr:e.title+(e.notes?'\n'+e.notes:''),result:'Concluído',fromEvent:e.id,modo:(/online|virtual/i.test((e.kind||'')+' '+(e.title||''))?'online':(/visita|culto|reuni|encontro/i.test(e.kind||'')?'presencial':'online')),presencial:!/online|virtual/i.test((e.kind||'')+' '+(e.title||''))&&/visita|culto|reuni/i.test(e.kind||'')});
   commit();toast(who?'Concluído e registrado no histórico.':'Concluído.')})},
 delEvent(d){ask('Apagar este evento?',()=>{S.events=S.events.filter(x=>x.id!==d.id);commit()})}
});
Object.assign(C,{
 hq(el){HS().q=el.value;render()},hr(el){HS().r=el.value;render()},hfrom(el){HS().from=el.value;render()},hto(el){HS().to=el.value;render()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.c==='hq')e.target.blur()});


/* ================= ETAPA 2 ================= */
const APP_VER='Atualização 4.7',APP_DATE='02/01/2027';
function versionCard(){return `<div class="card" style="margin-top:12px"><h3>Versão do app</h3><div class="row"><b style="font-size:20px">${APP_VER}</b><span class="mut">${APP_DATE}</span></div><div class="sml mut" style="margin:6px 0">É o número da atualização que está rodando neste aparelho agora. Se o número for menor que o da última atualização que você subiu no GitHub, toque em “Atualizar agora”. A numeração mudou: a 17.6 equivale à 4.3, e depois dela vem a 4.4.</div>${btn('forceUpdate','Atualizar agora (baixar arquivos novos)','','soft')}</div>`}

/* --- Editar parceria: via igreja esconde o que não é da pessoa --- */
function tabForm(tab,c){
 const ch=!!chById(c.id);
 let defs=blkDefs(tab,fsOf(c,tab).filter(f=>f.vis!==false));
 openForm({title:'Editar '+({basico:'dados básicos',endereco:'endereço',parceria:'parceria',familia:'família'}[tab]),defs,vals:c,save:v=>{Object.assign(c,v);if(!ch){if(tab==='basico'||tab==='familia')spouseSync(c);syncDates(c)}commit()}});
 if(!ch&&tab==='parceria')viaToggle($('#frm'))}
const MONEYALL=['parceiroDesde','proxPedidoValor','promessaValor','promessaFreq','recebimento','referencia','falecido'];

/* --- Mapa: sem tabela --- */

/* --- tabela estilo Excel (Grupos) --- */
const FUN='<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/></svg>';
const XT=()=>U.xt||(U.xt={});
const xState=e=>XT()[e]||(XT()[e]={sorts:[],lock:null,f:{}});
const xAll=e=>tbCols(e);
const xDefault=e=>e==='igrejas'?['name','city','state','pastor','tels','_n','fase']:['nome','igrejaId','cidade','estado','tels','tipos','fase'];
function xShown(e){const all=xAll(e),ks=((S.tbCfg||{})[e]||{}).cols||xDefault(e);return ks.map(k=>all.find(c=>c.k===k)).filter(Boolean)}
const pLoc=p=>{const ch=chById(p.igrejaId)||{};return {st:p.estado||ch.state||'Sem estado',ci:p.cidade||ch.city||'Sem cidade'}};
function xScope(e){const G=U.gsel;if(!G)return [];
 if(e==='igrejas')return S.churches.filter(c=>(c.state||'Sem estado')===G.st&&(G.t==='s'||(c.city||'Sem cidade')===G.ci));
 return S.contacts.filter(p=>{const l=pLoc(p);return l.st===G.st&&(G.t==='s'||l.ci===G.ci)})}
const xKey=(d,c)=>{const v=tbVal(d,c);return v===''||v==null?'(vazio)':String(v)};
function xPass(d,c,f){
 const isN=d.type==='number',v=tbVal(d,c);
 if(f.sel&&!f.sel.includes(xKey(d,c)))return false;
 if(f.op&&f.val!==''&&f.val!=null){
  if(isN){if(v===''||v==null)return false;const a=+v,b=+f.val;return {gt:a>b,ge:a>=b,lt:a<b,le:a<=b,eq:a===b,ne:a!==b}[f.op]}
  const a=nrmG(v),b=nrmG(f.val);return {eq:a===b,ne:a!==b,sw:a.startsWith(b),ew:a.endsWith(b),ct:a.includes(b),nc:!a.includes(b)}[f.op]}
 return true}
function xRows(e,rows){
 const st=xState(e),cols=xAll(e);
 let out=rows.filter(c=>Object.keys(st.f).every(k=>{const d=cols.find(x=>x.k===k);return !d||xPass(d,c,st.f[k])}));
 if(st.sorts.length)out=out.slice().sort((a,b)=>{for(const s of st.sorts){const d=cols.find(x=>x.k===s.k);if(!d)continue;const va=tbVal(d,a),vb=tbVal(d,b),ea=va===''||va==null,eb=vb===''||vb==null;
  if(ea&&eb)continue;if(ea)return 1;if(eb)return -1;
  const r=d.type==='number'?(+va)-(+vb):nrmG(va).localeCompare(nrmG(vb));if(r)return r*s.dir}return 0});
 return out}
function setSort(st,k,dir){const L=st.lock&&st.sorts.find(s=>s.k===st.lock);
 if(L&&k!==st.lock)st.sorts=[L,{k,dir}];else st.sorts=[{k,dir}]}
function xTable(e,rows){
 const st=xState(e),cols=xShown(e),out=xRows(e,rows),nf=Object.keys(st.f).filter(k=>st.f[k]&&(st.f[k].sel||st.f[k].op)).length;
 const th=d=>{const s=st.sorts.find(x=>x.k===d.k),on=st.f[d.k]&&(st.f[d.k].sel||st.f[d.k].op);
  return `<th class="xcol" data-k="${esc(d.k)}"><span class="xdrag" data-xd="${esc(d.k)}" title="Arraste para mudar a ordem da coluna">⋮⋮</span><span class="xtl" data-a="xsort" data-e="${e}" data-k="${esc(d.k)}">${esc(d.label)}${s?(s.dir>0?' ▲':' ▼'):''}${st.lock===d.k?' 🔒':''}</span><button class="xf${on?' on':''}" data-a="xfilt" data-e="${e}" data-k="${esc(d.k)}" aria-label="Filtrar ${esc(d.label)}">${FUN}</button></th>`};
 const cell=(d,c)=>{const v=tbVal(d,c);if(v===''||v==null)return '';if(d.money&&d.k!=='_n')return R$(v);if(d.type==='tel')return `<a href="tel:${esc(v)}">${esc(v)}</a>`;return esc(v)};
 return `<div class="row" style="justify-content:space-between;margin:6px 0"><span class="sml mut">${out.length} de ${rows.length} · toque no título para ordenar</span><span>${nf?btn('xclear','Limpar filtros','data-e="'+e+'"','ghost sm')+' ':''}${btn('xcols',ic('edit')+' Colunas','data-e="'+e+'"','soft sm')}</span></div>
 <div class="xtop"><div></div></div><div class="xwrap"><table class="xt" data-e="${e}"><thead><tr>${cols.map(th).join('')}</tr></thead><tbody>${out.map(c=>`<tr class="clk" data-a="${e==='igrejas'?'selC2':'selPg'}" data-id="${c.id}">${cols.map(d=>`<td>${cell(d,c)}</td>`).join('')}</tr>`).join('')||`<tr><td colspan="${cols.length}" class="mut">Nenhuma linha passa nos filtros.</td></tr>`}</tbody></table></div>`}
function xDlg(e,k){
 const st=xState(e),d=xAll(e).find(c=>c.k===k);if(!d)return;const f=st.f[k]||{},isN=d.type==='number',cur=st.sorts.find(s=>s.k===k);
 const vals=[...new Set(xScope(e).map(c=>xKey(d,c)))].sort((a,b)=>isN&&!isNaN(a)&&!isNaN(b)?a-b:nrmG(a).localeCompare(nrmG(b)));
 const ops=isN?[['gt','>'],['ge','≥'],['lt','<'],['le','≤'],['eq','='],['ne','≠']]:[['eq','é igual a'],['ne','é diferente de'],['sw','começa com'],['ew','termina com'],['ct','contém'],['nc','não contém']];
 const da=`data-e="${e}" data-k="${esc(k)}"`,dl=$('#dlg');
 dl.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>Filtrar: ${esc(d.label)}</b><button type="button" class="ib sm" data-a="closeD" aria-label="Fechar">${ic('x')}</button></div>
 <h4 class="fsec">1. Ordenar</h4><div class="row"><button class="btn ${cur&&cur.dir>0?'':'ghost'}" data-a="xdSort" ${da} data-dir="1">${isN?'Menor → maior':'A → Z'}</button><button class="btn ${cur&&cur.dir<0?'':'ghost'}" data-a="xdSort" ${da} data-dir="-1">${isN?'Maior → menor':'Z → A'}</button></div>
 <h4 class="fsec">2. Travar a ordem</h4><div class="row"><button class="btn ${st.lock===k?'':'ghost'}" data-a="xdLock" ${da}>${st.lock===k?'🔒 Destravar esta ordem':'🔓 Travar esta ordem'}</button></div><div class="sml mut">Travada, esta coluna vira o critério principal. Ordenar outra coluna só reorganiza as linhas que empatam nela.</div>
 <h4 class="fsec">3. Condição</h4><div class="row" style="flex-wrap:nowrap"><select id="xop" style="flex:1">${ops.map(o=>`<option value="${o[0]}"${f.op===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select><input id="xval" type="${isN?'number':'text'}" step="any" value="${esc(f.val==null?'':f.val)}" style="flex:1"></div><div class="row" style="margin-top:6px"><button class="btn soft" data-a="xdCond" ${da}>Aplicar</button><button class="btn ghost" data-a="xdUncond" ${da}>Tirar</button></div>
 <h4 class="fsec">4. Lista de valores</h4><div class="row" style="margin-bottom:6px"><button class="btn ghost sm" data-a="xdAll">Selecionar todas</button><button class="btn ghost sm" data-a="xdNone">Limpar tudo</button></div>
 <div id="xvals" style="max-height:170px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:6px 10px">${vals.map(v=>`<label class="chk" style="padding:3px 0"><input type="checkbox" class="xv" value="${esc(v)}"${!f.sel||f.sel.includes(v)?' checked':''}> ${esc(v)}</label>`).join('')}</div>
 <div class="sh-f"><span class="sp"></span><button class="btn" data-a="xdVals" ${da}>Aplicar valores</button></div></div>`;
 dl.classList.add('on')}
function xcolsDlg(){
 const X=U.xce,all=xAll(X.e),m=$('#modal');
 m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>Colunas da tabela</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div><div class="sml mut" style="margin-bottom:6px">Marque os campos da ficha que quer ver e use ▲ ▼ para mudar a ordem. Dá para arrastar ⋮⋮ no título da coluna também.</div>
 ${X.order.map(k=>{const d=all.find(c=>c.k===k);return d?`<div class="li"><label class="chk grow"><input type="checkbox" data-c="xcchk" data-k="${esc(k)}"${X.on.has(k)?' checked':''}> ${esc(d.label)}</label>${ibtn('xcmv','up','data-k="'+esc(k)+'" data-d="-1"','Subir')}${ibtn('xcmv','down','data-k="'+esc(k)+'" data-d="1"','Descer')}</div>`:''}).join('')}
 <div class="sh-f"><button type="button" class="btn ghost" data-a="xcreset">Padrão</button><span class="sp"></span><button type="button" class="btn" data-a="xcok">Aplicar</button></div></div>`;
 m.classList.add('on')}
let xdg=null;
document.addEventListener('pointerdown',ev=>{const h=ev.target.closest&&ev.target.closest('.xdrag');if(!h)return;xdg={k:h.dataset.xd,e:h.closest('table').dataset.e};ev.preventDefault()});
document.addEventListener('pointermove',ev=>{if(!xdg)return;document.querySelectorAll('.xcol.drop').forEach(x=>x.classList.remove('drop'));const t=document.elementFromPoint(ev.clientX,ev.clientY),th=t&&t.closest&&t.closest('.xcol');if(th&&th.dataset.k!==xdg.k)th.classList.add('drop')});
document.addEventListener('pointerup',ev=>{if(!xdg)return;const g=xdg;xdg=null;const t=document.elementFromPoint(ev.clientX,ev.clientY),th=t&&t.closest&&t.closest('.xcol');document.querySelectorAll('.xcol.drop').forEach(x=>x.classList.remove('drop'));if(!th||th.dataset.k===g.k)return;
 const ks=xShown(g.e).map(c=>c.k),a=ks.indexOf(g.k),b=ks.indexOf(th.dataset.k);if(a<0||b<0)return;ks.splice(b,0,ks.splice(a,1)[0]);(S.tbCfg=S.tbCfg||{})[g.e]={cols:ks};save();render()});
function xSync(){document.querySelectorAll('.xwrap').forEach(w=>{const top=w.previousElementSibling;if(!top||!top.classList.contains('xtop'))return;const t=w.querySelector('table');top.firstElementChild.style.width=t.scrollWidth+'px';top.onscroll=()=>{w.scrollLeft=top.scrollLeft};w.onscroll=()=>{top.scrollLeft=w.scrollLeft}})}
function afterRender(){if(U.view==='contatos'&&U.sub.contatos==='mapa')initMap();else if(LM){LM.remove();LM=null}xSync();pgApplyCards()}

/* --- Contatos › Grupos: estado › cidade › igreja OU pessoas --- */
function vGrupos(){
 const mode=U.gmode||'igrejas',G=U.gsel,pe=mode==='pessoas';
 const items=pe?S.contacts.map(p=>({id:p.id,name:p.nome,...pLoc(p)})):S.churches.map(c=>({id:c.id,name:c.name,st:c.state||'Sem estado',ci:c.city||'Sem cidade'}));
 const states=[...new Set(items.map(i=>i.st))].sort();
 const sel=pe?(U.cid&&S.contacts.find(c=>c.id===U.cid)):(U.chid&&chById(U.chid));
 const leaf=pe?'selPg':'selC2',isSel=id=>pe?U.cid===id:U.chid===id;
 const tree=states.map(st=>{const cities=[...new Set(items.filter(i=>i.st===st).map(i=>i.ci))].sort();const ks='s:'+st;const open=U.gexp[ks]!==false;
  return `<li><div class="tn ${G&&G.t==='s'&&G.st===st?'sel':''}"><span data-a="gx" data-k="${esc(ks)}">${ic(open?'down':'chev')}</span> <span data-a="gsel" data-t="s" data-st="${esc(st)}">${esc(st)} <span class="mut sml">${items.filter(i=>i.st===st).length}</span></span></div>${open?'<ul>'+cities.map(ci=>{const kc='c:'+st+ci;const o2=U.gexp[kc]!==false;return `<li><div class="tn ${G&&G.t==='c'&&G.st===st&&G.ci===ci?'sel':''}"><span data-a="gx" data-k="${esc(kc)}">${ic(o2?'down':'chev')}</span> <span data-a="gsel" data-t="c" data-st="${esc(st)}" data-ci="${esc(ci)}">${esc(ci)}</span></div>${o2?'<ul>'+items.filter(i=>i.st===st&&i.ci===ci).map(i=>`<li><div class="tn ${isSel(i.id)?'sel':''}" data-a="${leaf}" data-id="${i.id}">${ic(pe?'users':'church')} ${esc(i.name)}${pe?'':` <span class="mut sml">${S.contacts.filter(p=>p.igrejaId===i.id).length}</span>`}</div></li>`).join('')+'</ul>':''}</li>`}).join('')+'</ul>':''}</li>`}).join('');
 let det;
 if(sel)det=pe?contactDetail(sel):churchDetail(sel);
 else if(G){const rows=xScope(pe?'pessoas':'igrejas'),e=pe?'pessoas':'igrejas';
  const cards=`<div class="grid2">${rows.map(c=>`<div class="card clk" data-a="${leaf}" data-id="${c.id}"><b>${esc(pe?c.nome:c.name)}</b><div class="mut sml">${esc(pe?(chById(c.igrejaId)||{}).name||'':(c.city||'')+'/'+(c.state||'')+(c.pastor?' · '+c.pastor:''))}</div></div>`).join('')}</div>`;
  det=`<div class="card"><button class="btn ghost sm back" data-a="gback" style="margin-bottom:8px">${ic('chev')} Voltar</button><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${esc(G.st)}${G.ci?' › '+esc(G.ci):''} <span class="mut sml">${rows.length} ${pe?'pessoa(s)':'igreja(s)'}</span></h3><div class="seg"><button class="${(U.gview||'tabela')==='tabela'?'on':''}" data-a="gview" data-v="tabela">Tabela</button><button class="${U.gview==='cards'?'on':''}" data-a="gview" data-v="cards">Cards</button></div></div>${U.gview==='cards'?cards:xTable(e,rows)}</div>`}
 else det=`<div class="card empty">${ic('church')}<br>Toque num estado ou numa cidade para ver a tabela.</div>`;
 return `<div class="md ${sel||G?'has-sel':''}"><div class="list-pane stack"><div class="card"><div class="seg" style="margin-bottom:8px"><button class="${!pe?'on':''}" data-a="gmode" data-v="igrejas">Igreja</button><button class="${pe?'on':''}" data-a="gmode" data-v="pessoas">Pessoas</button></div><div class="tree"><ul>${tree}</ul></div><div class="sml mut" style="margin-top:6px">Toque no nome do estado ou da cidade para ver a tabela.</div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Meus grupos</h3>${btn('newGroup','+ Novo','','soft sm')}</div>${S.groupsCustom.filter(g=>!g.fld).map(g=>{const m=S.contacts.filter(c=>(c.groups||[]).includes(g.id));return `<div class="li"><div class="grow"><b>${esc(g.name)}</b><span class="mut sml">${m.map(x=>esc(x.nome.split(' ')[0])).join(', ')||'Sem membros'}</span></div>${chip(m.length+'', 'var(--lav)')}${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</div>`}).join('')}</div></div>
 <div class="detail-pane">${det}</div></div>`}

/* --- Agenda › Tarefas --- */
function miniCal(){
 const d=U.cal,y=d.getFullYear(),m=d.getMonth(),start=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),cells=[];
 for(let i=0;i<start;i++)cells.push(null);for(let i=1;i<=days;i++)cells.push(y+'-'+z(m+1)+'-'+z(i));
 const dots=ds=>{const ts=S.tasks.filter(t=>t.date===ds&&!t.done),es=S.events.filter(x=>x.date===ds&&!x.done);const tp=[...new Set(ts.map(t=>t.type))].slice(0,4).map(t=>`<i style="background:${pc(Math.max(0,S.taskTypes.indexOf(t)))}"></i>`).join('');return `<div class="dots">${tp}${es.length?'<i style="background:var(--pri)"></i>':''}</div>`};
 const used=[...new Set(S.tasks.filter(t=>!t.done).map(t=>t.type))];
 return `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px">${ibtn('calPrev','chev','','Mês anterior').replace('<svg','<svg style="transform:rotate(180deg)"')}<b>${MESL[m]} ${y}</b>${ibtn('calNext','chev','','Próximo mês')}</div>
 <div class="mini">${['D','S','T','Q','Q','S','S'].map(x=>`<div class="dh">${x}</div>`).join('')}${cells.map(c=>c?`<button class="d ${c===TODAY?'t':''} ${c===U.tdate?'s':''} ${isHolV(c)?'hol':''}" data-a="tday" data-d="${c}"${isHolV(c)?' title="Feriado: '+esc(holNm(c))+'"':''}>${+c.slice(8)}${dots(c)}</button>`:'<div></div>').join('')}</div>
 <div class="row sml" style="margin-top:6px;gap:6px">${used.map(t=>`<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${pc(Math.max(0,S.taskTypes.indexOf(t)))}"></i> ${esc(t)}</span>`).join('')}<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--pri)"></i> Evento</span></div>${btn('goCalFull','Ver calendário grande','','ghost sm')}</div>`}
function vTarefas(){
 const T=TODAY,w=addD(7);
 const F={atrasadas:t=>!t.done&&t.date<T,hoje:t=>!t.done&&t.date===T,prox7:t=>!t.done&&t.date>T&&t.date<=w,todas:t=>!t.done,feitas:t=>t.done&&!doneHist(t)};
 if(!F[U.tf])U.tf='hoje';
 const base=S.tasks.filter(F[U.tf]).filter(t=>(!U.tt||t.type===U.tt)&&(!U.tp||t.purpose===U.tp)&&(!U.tdate||t.date===U.tdate)).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 const cnt={atrasadas:S.tasks.filter(F.atrasadas).length,hoje:S.tasks.filter(F.hoje).length,prox7:S.tasks.filter(F.prox7).length,feitas:S.tasks.filter(F.feitas).length};
 const kp=(k,c,l)=>`<div class="kpi lnk ${U.tf===k?'on':''}" style="--c:var(--${c})" data-a="tf" data-s="${k}"><b>${cnt[k]}</b><span>${l}</span></div>`;
 const byType=S.taskTypes.map((t,i)=>({l:t,v:S.tasks.filter(x=>!x.done&&x.type===t).length,c:pc(i),a:`data-a="ttype" data-t="${esc(t)}"`})).filter(x=>x.v);
 return `<div class="kpis">${kp('atrasadas','rose','Atrasadas')}${kp('hoje','sun','Hoje')}${kp('prox7','sky','Próximos 7 dias')}${kp('feitas','mint','Concluídas')}</div>
 <div class="md wide" style="margin-top:12px"><div class="card list-pane tcl" style="max-height:none;position:static"><div class="row" style="margin-bottom:6px"><select data-c="tt" style="flex:1"><option value="">Todos os canais</option>${S.taskTypes.map(t=>`<option${U.tt===t?' selected':''}>${esc(t)}</option>`).join('')}</select><select data-c="tp" style="flex:1"><option value="">Todos os propósitos</option>${S.purposes.map(t=>`<option${U.tp===t?' selected':''}>${esc(t)}</option>`).join('')}</select></div>
 <div class="row" style="margin-bottom:6px">${btn('newTask',ic('plus')+' Nova tarefa','','soft sm')}${btn('tf','Todas pendentes','data-s="todas"','ghost sm')}${U.tdate?`<span class="chip" style="--c:var(--sun)">Dia ${fdm(U.tdate)} ${btn('tday','✕','data-d="'+U.tdate+'"','ghost sm')}</span>`:''}</div>
 <div>${base.map(t=>`<div class="li clk" data-a="taskOpen" data-id="${t.id}"><div class="av" style="--c:${pc(Math.max(0,S.taskTypes.indexOf(t.type)))};border-radius:12px;font-size:11px;line-height:1.1;text-align:center;flex:none">${fdm(t.date)}</div><div class="grow"><b>${esc(t.type)} · ${nmLink(t.contactId)}</b><span class="mut sml">${t.resp?esc(t.resp)+' · ':''}${esc(t.purpose||'')}${t.time?' · '+esc(t.time):''}</span></div>${t.done?chip('feita','var(--mint)'):(t.date<T?chip('atrasada','var(--rose)'):'')}</div>`).join('')||empty('Nenhuma tarefa neste filtro.')}</div></div>
 <div class="stack">${miniCal()}<div class="card"><h3>Pendentes por canal</h3>${byType.length?`<div class="row" style="gap:20px;align-items:flex-start">${donut(byType,{center:byType.reduce((a,b)=>a+b.v,0)+' tarefas'})}<div style="flex:1;min-width:150px">${hbars(byType)}</div></div><div class="sml mut">Toque num canal para ver as tarefas dele.</div>`:empty('Tudo em dia.')}</div>${loadCard()}</div></div>`}

/* --- Agenda › Histórico --- */
const CHD=[['tipo','Interações por canal'],['mes','Interações por mês'],['quem','Quem conversou'],['sem60','Sem contato há mais de 60 dias'],['resultado','Resultado dos contatos'],['proposito','Interações por propósito'],['dow','Dia da semana'],['mais','Parceiros mais contatados'],['igreja','Contatos por igreja'],['pres','Visitas presenciais por mês'],['tarefas','Tarefas'],['campanha','Interações por campanha']];
let CHL=8;
const cntBy=(L,fn,fk,lab)=>{const m=new Map();L.forEach(h=>{const k=fn(h);if(k==null||k==='')return;m.set(k,(m.get(k)||0)+1)});return [...m].sort((a,b)=>b[1]-a[1]).slice(0,CHL).map(([k,v],i)=>({l:lab?lab(k):k,v,c:pc(i),a:`data-a="hflt" data-k="${fk}" data-v="${esc(k)}"`}))};
function chartItems(k,L){
 if(k==='tipo')return cntBy(L,h=>h.type,'tipo');
 if(k==='mes')return cntBy(L,h=>ymOf(h.date),'mes',ymLab).sort((a,b)=>a.a.localeCompare(b.a)).slice(-8);
 if(k==='quem')return cntBy(L,h=>h.by,'quem');
 if(k==='resultado')return cntBy(L,h=>h.result,'resultado');
 if(k==='proposito')return cntBy(L,h=>h.purpose,'proposito');
 if(k==='dow')return cntBy(L,h=>new Date(h.date+'T12:00').getDay(),'dow',x=>WD[x]).sort((a,b)=>a.a.localeCompare(b.a));
 if(k==='mais')return cntBy(L,h=>h.contactId,'parceiro',nameOf);
 if(k==='igreja')return cntBy(L,h=>{const c=cById(h.contactId);return c?(chById(c.id)?c.id:c.igrejaId):''},'igreja',id=>(chById(id)||{}).name||'');
 if(k==='pres')return cntBy(L.filter(isPres),h=>ymOf(h.date),'pmes',ymLab).sort((a,b)=>a.a.localeCompare(b.a)).slice(-8);
 if(k==='campanha')return cntBy(L,h=>h.campaignId,'campanha',campName);
 if(k==='tarefas'){const T=TODAY;return [{l:'Concluídas',v:S.tasks.filter(t=>t.done).length,c:'#A8D5BA',a:'data-a="gotoTasks" data-s="feitas"'},{l:'Atrasadas',v:S.tasks.filter(t=>!t.done&&t.date<T).length,c:'#F2A9B8',a:'data-a="gotoTasks" data-s="atrasadas"'},{l:'Pendentes',v:S.tasks.filter(t=>!t.done).length,c:'#B9D6F2',a:'data-a="gotoTasks" data-s="todas"'}]}
 if(k==='sem60'){const lim=addD(-60);return allEnts().filter(isPartner).map(c=>{const d=S.history.filter(h=>h.contactId===c.id).map(h=>h.date).sort().pop();return {c,d}}).filter(x=>!x.d||x.d<lim).map(x=>({l:nameOf(x.c.id),v:x.d?Math.round((new Date(TODAY+'T12:00')-new Date(x.d+'T12:00'))/864e5):999,c:'#F9D2B4',a:`data-a="${chById(x.c.id)?'openChurch':'selP'}" data-id="${x.c.id}"`})).sort((a,b)=>b.v-a.v).slice(0,8)}
 return []}
function hMatch(h,k,v){
 if(k==='tipo')return h.type===v;if(k==='mes')return ymOf(h.date)===v;if(k==='quem')return h.by===v;if(k==='resultado')return h.result===v;
 if(k==='proposito')return h.purpose===v;if(k==='dow')return String(new Date(h.date+'T12:00').getDay())===String(v);if(k==='parceiro')return h.contactId===v;
 if(k==='igreja'){const c=cById(h.contactId);return c&&((chById(c.id)?c.id:c.igrejaId)===v)}
 if(k==='pmes')return isPres(h)&&ymOf(h.date)===v;if(k==='campanha')return h.campaignId===v;return true}
function vHist(){
 const lim=U.hp==='tudo'?'':U.hp==='7'?addD(-7):U.hp==='31'?addD(-31):addD(-365);
 const q=nrmG(U.hq);
 const L=S.history.filter(h=>(!lim||h.date>=lim)&&(!U.ht||h.type===U.ht)&&(!q||fzScore(q,hTxt(h))>0));
 const list=hSort(U.hfk?L.filter(h=>hMatch(h,U.hfk,U.hfv)):L,U.hso);
 const chs=(S.settings.hcharts||['tipo','mes','quem']).filter(k=>CHD.some(c=>c[0]===k)).slice(0,3);
 const sel=U.hsel&&S.history.find(x=>x.id===U.hsel);
 const charts=chs.length?`<div class="grid3">${chs.map(k=>{const it=chartItems(k,L);return `<div class="card hchart"><b style="font-size:13px">${CHD.find(c=>c[0]===k)[1]}</b><div class="hcb">${it.length?hbars(it.slice(0,5)):empty('Sem dados.')}</div><button class="btn soft sm hview" data-a="hview" data-k="${k}">Visualizar</button></div>`}).join('')}</div>`:'<div class="mut sml">Nenhum gráfico escolhido. Toque em Editar gráficos.</div>';
 return `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Interações</h3>${btn('hcharts',ic('edit')+' Editar gráficos','','soft sm')}</div>${charts}<div class="sml mut" style="margin-top:6px">Toque numa barra para filtrar a lista abaixo.</div></div>
 <div class="md wide ${sel?'has-sel':''}"><div class="card list-pane" style="position:static;max-height:none"><div class="row" style="margin-bottom:8px"><div style="flex:1;min-width:140px"><input id="q" data-k="hq" placeholder="Buscar no histórico" value="${esc(U.hq)}"></div><select data-c="hp" style="width:auto"><option value="7"${U.hp==='7'?' selected':''}>7 dias</option><option value="31"${U.hp==='31'?' selected':''}>31 dias</option><option value="365"${U.hp==='365'?' selected':''}>12 meses</option><option value="tudo"${U.hp==='tudo'?' selected':''}>Tudo</option></select><select data-c="ht" style="width:auto"><option value="">Todos os canais</option>${S.taskTypes.map(t=>`<option${U.ht===t?' selected':''}>${esc(t)}</option>`).join('')}</select>${hSortSel('hso',H_OP,U.hso||'novo')}</div>
 <div class="row">${btn('newHist',ic('plus')+' Registrar histórico','','soft sm')}${U.hfk?`<span class="chip" style="--c:var(--sun)">Filtro: ${esc(U.hfk)} ${btn('hfclear','✕','','ghost sm')}</span>`:''}</div><div class="sml mut" style="margin:6px 0">${list.length} registro(s)</div>
 ${list.map(hLi).join('')||empty('Nenhum registro neste filtro.')}</div>
 <div class="detail-pane">${sel?hPanel(sel):`<div class="card empty">${ic('clock')}<br>Toque numa interação para abrir aqui.</div>`}</div></div>`}

Object.assign(A,{
 gmode(d){U.gmode=d.v;U.gsel=null;U.chid=null;U.cid=null;render()},
 selPg(d){U.cid=d.id;U.tab='endereco';U.chid=null;render();scrollTo(0,0)},
 xsort(d){const st=xState(d.e),cur=st.sorts.find(s=>s.k===d.k);setSort(st,d.k,cur?-cur.dir:1);render()},
 xfilt(d){xDlg(d.e,d.k)},
 xdSort(d){setSort(xState(d.e),d.k,+d.dir);render();xDlg(d.e,d.k)},
 xdLock(d){const st=xState(d.e);if(st.lock===d.k)st.lock=null;else{const cur=st.sorts.find(s=>s.k===d.k)||{k:d.k,dir:1};st.lock=d.k;st.sorts=[cur].concat(st.sorts.filter(s=>s.k!==d.k).slice(0,1))}render();xDlg(d.e,d.k)},
 xdCond(d){const st=xState(d.e),f=st.f[d.k]||(st.f[d.k]={});f.op=$('#xop').value;f.val=$('#xval').value;if(f.val==='')f.op='';closeD();render()},
 xdUncond(d){const f=xState(d.e).f[d.k];if(f){f.op='';f.val=''}closeD();render()},
 xdAll(){document.querySelectorAll('#xvals .xv').forEach(i=>i.checked=true)},xdNone(){document.querySelectorAll('#xvals .xv').forEach(i=>i.checked=false)},
 xdVals(d){const bx=[...document.querySelectorAll('#xvals .xv')],on=bx.filter(i=>i.checked).map(i=>i.value),st=xState(d.e),f=st.f[d.k]||(st.f[d.k]={});f.sel=on.length===bx.length?null:on;closeD();render()},
 xclear(d){xState(d.e).f={};render()},
 xcols(d){const e=d.e,all=xAll(e).map(c=>c.k),sh=xShown(e).map(c=>c.k);U.xce={e,order:sh.concat(all.filter(k=>!sh.includes(k))),on:new Set(sh)};xcolsDlg()},
 xcmv(d){const o=U.xce.order,i=o.indexOf(d.k),j=i+ +d.d;if(i<0||j<0||j>=o.length)return;[o[i],o[j]]=[o[j],o[i]];xcolsDlg()},
 xcok(){const X=U.xce;(S.tbCfg=S.tbCfg||{})[X.e]={cols:X.order.filter(k=>X.on.has(k))};save();closeM();render()},
 xcreset(){const X=U.xce;if(S.tbCfg)delete S.tbCfg[X.e];save();closeM();render()},
 tday(d){U.tdate=U.tdate===d.d?'':d.d;if(U.tdate)U.tf='todas';render()},
 ttype(d){U.tt=U.tt===d.t?'':d.t;U.tf='todas';U.tdate='';render()},
 goCalFull(){U.sub.agenda='calendario';render()},
 taskOpen(d){const t=S.tasks.find(x=>x.id===d.id);if(!t)return;const m=$('#modal');
  m.innerHTML=`<div class="ov" data-a="closeM"></div><form class="sheet" id="frm"><div class="sh-h"><b>${esc(t.type)} · ${esc(nameOf(t.contactId))}</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>
  <div class="kv"><div><small>Data</small>${fd(t.date)} ${esc(t.time||'')}</div><div><small>Responsável</small>${esc(t.resp||'—')}</div><div><small>Propósito</small>${esc(t.purpose||'—')}</div><div><small>Repete</small>${esc(t.rec||'—')}</div></div>
  <div class="fld full" style="margin-top:10px"><label>Descrição e anotações</label><textarea name="d" rows="6" data-rte="1">${esc(t.desc||'')}</textarea></div>
  <div class="sh-f"><button type="button" class="btn danger" data-a="delTask" data-id="${t.id}">${ic('trash')}</button><span class="sp"></span><button type="button" class="btn soft" data-a="editTask" data-id="${t.id}">Editar tudo</button>${t.done?'':`<button type="button" class="btn soft" data-a="taskDone" data-id="${t.id}">Concluído</button>`}<button class="btn">Salvar</button></div></form>`;
  m.classList.add('on');$('#frm').onsubmit=ev=>{ev.preventDefault();t.desc=ev.target.elements.d.value;closeM();commit()}},
 taskDone(d){closeM();A.toggleTask(d)},
 delTask(d){ask('Apagar esta tarefa?',()=>{closeM();S.tasks=S.tasks.filter(x=>x.id!==d.id);commit()})},
 gotoTasks(d){U.sub.agenda='tarefas';U.tf=d.s;U.tdate='';U.tt='';render()},
 hflt(d){U.hfk=d.k;U.hfv=d.v;U.hsel=null;render()},hfclear(){U.hfk='';U.hfv='';render()},
 hsel(d){U.hsel=d.id;render();scrollTo(0,0)},hback(){U.hsel=null;render()},
 hcharts(){const cur=new Set(S.settings.hcharts||['tipo','mes','quem']),m=$('#modal');U.hcsel=cur;
  m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>Gráficos do histórico</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div><div class="sml mut" style="margin-bottom:6px">Escolha até 3, conforme o seu propósito do dia. Pode deixar nenhum.</div>${CHD.map(c=>`<label class="chk" style="display:block;padding:5px 0"><input type="checkbox" data-c="hcsel" data-k="${c[0]}"${cur.has(c[0])?' checked':''}> ${c[1]}</label>`).join('')}<div class="sh-f"><span class="sp"></span><button type="button" class="btn" data-a="hcok">Aplicar</button></div></div>`;m.classList.add('on')},
 hcok(){S.settings.hcharts=[...U.hcsel];save();closeM();render()},
 async forceUpdate(){if(!navigator.onLine){toast('Sem internet. Tente de novo quando houver conexão.');return}toast('Baixando a versão nova…');
  try{await flush();const ks=await caches.keys();await Promise.all(ks.filter(k=>k!=='elo-tiles-v1').map(k=>caches.delete(k)));const rs=await navigator.serviceWorker.getRegistrations();await Promise.all(rs.map(r=>r.unregister()))}catch(e){}
  location.reload()}
});
Object.assign(C,{
 xcchk(el){const X=U.xce;if(el.checked)X.on.add(el.dataset.k);else X.on.delete(el.dataset.k)},
 hcsel(el){const s=U.hcsel;if(el.checked){if(s.size>=3){el.checked=false;toast('No máximo 3 gráficos.');return}s.add(el.dataset.k)}else s.delete(el.dataset.k)}});

/* ===== Agenda › Tarefas: layout em colunas alinhadas aos quadros ===== */
const CHAIN='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/></svg>';
function calMonth(w){const k=w==='a'?'calA':'calB';if(!U[k])U[k]=new Date(TODAY.slice(0,4),+TODAY.slice(5,7)-1,1);return U[k]}
function miniCal2(w){
 const d=calMonth(w),y=d.getFullYear(),m=d.getMonth(),start=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),cells=[];
 if(U.calLink===undefined)U.calLink=true;
 for(let i=0;i<start;i++)cells.push(null);for(let i=1;i<=days;i++)cells.push(y+'-'+z(m+1)+'-'+z(i));
 const dots=ds=>{const ts=S.tasks.filter(t=>t.date===ds&&!t.done),es=S.events.filter(x=>x.date===ds&&!x.done);const tp=[...new Set(ts.map(t=>t.type))].slice(0,4).map(t=>`<i style="background:${pc(Math.max(0,S.taskTypes.indexOf(t)))}"></i>`).join('');return `<div class="dots">${tp}${es.length?'<i style="background:var(--pri)"></i>':''}</div>`};
 return `<div class="card tbox"><div class="row" style="justify-content:space-between;margin-bottom:4px;flex-wrap:nowrap"><span class="row" style="gap:3px;flex-wrap:nowrap"><button class="ib sm" data-a="cnav" data-w="${w}" data-d="-1" aria-label="Mês anterior">${ic('chev').replace('<svg','<svg style="transform:rotate(180deg)"')}</button><button class="btn ghost sm hoje" data-a="chj">Hoje</button></span><b style="font-size:14px">Calendário · ${MESL[m].toLowerCase()} ${y}</b><span class="row" style="gap:2px;flex-wrap:nowrap"><button class="ib sm ${U.calLink?'lnkon':''}" data-a="clink" title="${U.calLink?'Calendários sincronizados (toque para desligar)':'Calendários independentes (toque para sincronizar)'}" aria-label="Sincronizar calendários">${CHAIN}</button><button class="ib sm" data-a="cnav" data-w="${w}" data-d="1" aria-label="Próximo mês">${ic('chev')}</button></span></div>
 <div class="mini">${['D','S','T','Q','Q','S','S'].map(x=>`<div class="dh">${x}</div>`).join('')}${cells.map(c=>c?`<button class="d ${c===TODAY?'t':''} ${c===U.tdate?'s':''} ${isHolV(c)?'hol':''}" data-a="tday" data-d="${c}"${isHolV(c)?' title="Feriado: '+esc(holNm(c))+'"':''}>${+c.slice(8)}${dots(c)}</button>`:'<div></div>').join('')}</div></div>`}
function taskPanel(t){const s=tkS(t);if(t.done)return donePanel(t);
 return `<div class="card"><button class="btn ghost sm back" data-a="tback" style="margin-bottom:8px">${ic('chev')} Voltar</button><h3 style="margin:0 0 2px;overflow-wrap:anywhere">${esc(s.title)}</h3><div style="margin-bottom:8px">${nmLink(t.contactId)}</div>
 <div class="kv"><div><small>Data</small>${fd(t.date)} ${esc(t.time||'')}</div><div><small>Frente</small>${esc(frOf(t).name)}</div><div><small>Responsável</small>${esc(t.resp||'—')}</div><div><small>Canal</small>${esc(t.type||'—')}</div><div><small>Propósito</small>${esc(t.purpose||'—')}</div><div><small>Repete</small>${esc(tkRep(t)||'—')}</div></div>
 ${t.auto==='freq'&&!t.done?fqRem(t):''}
 <div class="fld full" style="margin-top:10px"><label>Descrição (contexto e por que fazer)</label><textarea id="tdesc" rows="5" data-rte="1" data-rk="tdesc:${t.id}">${esc(s.desc)}</textarea></div>
 <div class="fld full" style="margin-top:10px"><label>Mensagem pronta (só o texto a enviar)</label><textarea id="tmsg" rows="7" class="msgta">${esc(tkMsg(t))}</textarea><div class="row" style="margin-top:6px"><button type="button" class="btn soft sm" data-a="tkCp">${ic('copy')} Copiar mensagem</button>${t.auto==='freq'&&!t.done&&!s.msg&&fqList(t).length>1?btn('fqNext','Outra sugestão','data-id="'+t.id+'"','ghost sm'):''}</div></div>
 <div class="row" style="margin-top:10px"><button class="btn danger" data-a="delTask" data-id="${t.id}" aria-label="Apagar">${ic('trash')}</button><span class="grow"></span><button class="btn soft" data-a="editTask" data-id="${t.id}">Editar tudo</button><button class="btn soft" data-a="taskDone1" data-id="${t.id}">Concluído</button><button class="btn" data-a="taskSave" data-id="${t.id}">Salvar</button></div></div>`}
function vTarefas(){
 const T=TODAY,w=addD(7);
 const F={atrasadas:t=>!t.done&&t.date<T,hoje:t=>!t.done&&t.date===T,prox7:t=>!t.done&&t.date>T&&t.date<=w,todas:t=>!t.done,feitas:t=>t.done&&!doneHist(t)};
 if(!F[U.tf])U.tf='hoje';
 const base=S.tasks.filter(F[U.tf]).filter(t=>(!U.tt||t.type===U.tt)&&(!U.tp||t.purpose===U.tp)&&(!U.tdate||t.date===U.tdate));ordT(base,'ordA');
 const cnt={atrasadas:S.tasks.filter(F.atrasadas).length,hoje:S.tasks.filter(F.hoje).length,prox7:S.tasks.filter(F.prox7).length,feitas:S.tasks.filter(F.feitas).length};
 const kp=(k,c,l)=>`<div class="kpi lnk ${U.tf===k?'on':''}" style="--c:var(--${c})" data-a="tf" data-s="${k}"><b>${cnt[k]}</b><span>${l}</span></div>`;
 const byType=S.taskTypes.map((t,i)=>({l:t,v:S.tasks.filter(x=>!x.done&&x.type===t).length,c:pc(i),a:`data-a="ttype" data-t="${esc(t)}"`})).filter(x=>x.v);
 const sel=U.tsel&&S.tasks.find(x=>x.id===U.tsel);
 const filt=`<div class="card tfilt"><select data-c="tt" style="width:100%;margin-bottom:6px"><option value="">Todos os canais</option>${S.taskTypes.map(t=>`<option${U.tt===t?' selected':''}>${esc(t)}</option>`).join('')}</select><select data-c="tp" style="width:100%;margin-bottom:6px"><option value="">Todos os propósitos</option>${S.purposes.map(t=>`<option${U.tp===t?' selected':''}>${esc(t)}</option>`).join('')}</select><div class="row" style="flex-wrap:nowrap">${btn('newTask',ic('plus')+' Nova tarefa','','soft sm')}${btn('tf','Todas pendentes','data-s="todas"','ghost sm')}</div>${U.tdate?`<div class="row" style="margin-top:6px"><span class="chip" style="--c:var(--sun)">Dia ${fdm(U.tdate)} ${btn('tday','✕','data-d="'+U.tdate+'"','ghost sm')}</span></div>`:''}</div>`;
 const chart=`<div class="card tbox"><b style="font-size:14px">Pendentes por canal</b>${byType.length?`<div class="row" style="gap:10px;align-items:flex-start;flex-wrap:nowrap;margin-top:4px"><div style="flex:none;transform:scale(.7);transform-origin:top left;width:105px;height:105px">${donut(byType,{center:byType.reduce((a,b)=>a+b.v,0)+''})}</div><div style="flex:1;min-width:0">${hbars(byType)}</div></div>`:empty('Tudo em dia.')}</div>`;
 const list=`<div class="card list-pane tcl" style="max-height:none;position:static"><div class="row ordh"><h3>${{atrasadas:'Atrasadas',hoje:'Hoje',prox7:'Próximos 7 dias',todas:'Todas pendentes',feitas:'Concluídas'}[U.tf]}</h3>${ordBtn('ordA',1)}</div>${ordBar('ordA')}${base.map(t=>`<div class="li clk ${U.tsel===t.id?'sel':''}" data-a="taskOpen" data-id="${t.id}"><div class="av" style="--c:${pc(Math.max(0,S.taskTypes.indexOf(t.type)))};border-radius:12px;font-size:11px;line-height:1.1;text-align:center;flex:none">${fdm(t.date)}</div><div class="grow"><b class="tkt">${esc(tkTitle(t))}</b>${tkSub(t,'l')}</div><span class="mut sml" style="flex:none">${esc(t.time||'')}</span>${t.done?chip('feita','var(--mint)'):(t.date<T?chip('atrasada','var(--rose)'):'')}</div>`).join('')||(U.tdate&&S.events.some(e=>e.date===U.tdate&&!e.done)?'':empty('Nenhuma tarefa neste filtro.'))}${U.tdate?S.events.filter(e=>e.date===U.tdate&&!e.done).map(e=>`<div class="li clk" data-a="homeOpen" data-k="e" data-id="${e.id}"><div class="av" style="--c:var(--pri);border-radius:12px;font-size:11px;line-height:1.1;text-align:center;flex:none">${fdm(e.date)}</div><div class="grow"><b>${esc(e.kind||'Compromisso')} · ${esc(e.title||'')}</b></div></div>`).join(''):''}${fqDay(U.tdate)}</div>`;
 return `<div class="kpis">${kp('atrasadas','rose','Atrasadas')}${kp('hoje','sun','Hoje')}${kp('prox7','sky','Próximos 7 dias')}${kp('feitas','mint','Concluídas')}</div>
 <div class="trow">${filt}${chart}${miniCal2('a')}${loadCard2()}</div>
 <div class="md wide ${sel?'has-sel':''}" style="margin-top:12px">${list}<div class="detail-pane">${sel?taskPanel(sel):`<div class="card empty">${ic('check')}<br>Toque numa tarefa para abrir aqui.</div>`}</div></div>`}
Object.assign(A,{
 taskOpen(d){U.tsel=d.id;render();if(innerWidth<900)scrollTo(0,0)},
 tback(){U.tsel=null;render()},
 taskSave(d){const t=S.tasks.find(x=>x.id===d.id),el=$('#tdesc');if(t&&el){Object.assign(t,tkDiff(t,{title:tkS(t).title,desc:el.value,msg:($('#tmsg')||{value:tkMsg(t)}).value}));commit();toast('Salvo')}},
 delTask(d){ask('Apagar esta tarefa?',()=>{U.tsel=null;S.tasks=S.tasks.filter(x=>x.id!==d.id);commit()})},
 chj(){U.calA=new Date(TODAY.slice(0,4),+TODAY.slice(5,7)-1,1);U.calB=new Date(U.calA.getTime());render()},
 cnav(d){const k=d.w==='a'?'calA':'calB',o=d.w==='a'?'calB':'calA';calMonth('a');calMonth('b');const f=x=>new Date(x.getFullYear(),x.getMonth()+ +d.d,1);U[k]=f(U[k]);if(U.calLink!==false)U[o]=f(U[o]);render()},
 clink(){U.calLink=!(U.calLink!==false);if(U.calLink){U.calB=new Date(U.calA.getFullYear(),U.calA.getMonth(),1)}render()}
});


/* ================= ADIANTAMENTO ================= */
const mlab=ym=>MES[+ym.slice(5)-1].toLowerCase()+'/'+ym.slice(2,4);
const monthOpts=(from,n)=>Array.from({length:n},(_,i)=>mlab(ymAdd(from,i)));
const labToYm=(lab,from,n)=>{for(let i=0;i<n;i++){const ym=ymAdd(from,i);if(mlab(ym)===lab)return ym}return ''};
const mDiff=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5)-+a.slice(5));
function advCalc(v,contactId){
 const c=allEnts().find(x=>x.id===contactId),mv=c?pm(c):0,date=v.date||TODAY,base=ymAdd(date.slice(0,7),-1);
 let amount=+v.amount||0,n=+v.advN||0;
 const start=labToYm(v.advStart,base,26)||ymAdd(date.slice(0,7),1);
 const back=labToYm(v.advBack,start,40);
 if(back&&mDiff(start,back)>0)n=mDiff(start,back);
 else if(!n&&mv>0&&amount)n=Math.floor(amount/mv+1e-9);
 if(!amount&&n&&mv>0)amount=Math.round(n*mv*100)/100;
 return {mv,amount,n,start,back:ymAdd(start,n)}}
function advPreview(frm){
 const box=frm.querySelector('#advPrev');if(!box)return;
 const on=frm.elements['f_tipo'].value==='Adiantamento';
 ['advN','advStart','advBack'].forEach(k=>{const el=frm.elements['f_'+k];const w=el&&el.closest('.fld');if(w)w.style.display=on?'':'none'});
 if(!on){box.style.display='none';return}
 const v={date:frm.elements['f_date'].value,amount:frm.elements['f_amount'].value,advN:frm.elements['f_advN'].value,advStart:frm.elements['f_advStart'].value,advBack:frm.elements['f_advBack'].value};
 const r=advCalc(v,frm.elements['f_contactId'].value);box.style.display='';
 box.innerHTML=r.n?`Cobre <b>${r.n}</b> mês(es): <b>${mlab(r.start)}</b> a <b>${mlab(ymAdd(r.start,r.n-1))}</b>. Volta a cobrar em <b>${mlab(r.back)}</b>.${r.mv?` (promessa de ${R$(r.mv)}/mês${r.amount?`, total ${R$(r.amount)}`:''})`:''}`:'Informe o valor ou o número de parcelas. Se o parceiro tem promessa, o app calcula os meses.'}
function giftForm(id,preset={}){
 const g=id?S.gifts.find(x=>x.id===id):null,d0=(g&&g.date)||TODAY,base=ymAdd(d0.slice(0,7),-1);
 const vals=Object.assign({date:TODAY,method:'Pix',tipo:'Oferta normal'},g||preset);
 if(g&&g.adv){vals.tipo='Adiantamento';vals.advN=g.adv.n;vals.advStart=mlab(g.adv.start);vals.advBack=mlab(g.adv.back)}
 const opts=monthOpts(base,26);
 openForm({title:g?'Editar oferta':'Nova oferta',vals,
  defs:[{k:'contactId',label:'Quem deu',type:'select',src:'contacts',np:1},{k:'date',label:'Data',type:'date'},{k:'tipo',label:'Tipo da oferta',type:'select',opts:['Oferta normal','Adiantamento']},{k:'amount',label:'Valor (R$)',type:'number'},{k:'advN',label:'Parcelas adiantadas (opcional)',type:'number'},{k:'advStart',label:'Primeiro mês coberto',type:'select',opts:[''].concat(opts)},{k:'advBack',label:'Mês em que volta a cobrar',type:'select',opts:[''].concat(monthOpts(ymAdd(base,1),40))},{k:'method',label:'Forma',type:'select',opts:['Pix','Transferência','Boleto','Dinheiro','Cartão']},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'Descrição',type:'text'}],
  extra:'<div class="note blue" id="advPrev" style="margin-top:8px;display:none"></div>',
  save:v=>{const o=Object.assign({},v);
   if(v.tipo==='Adiantamento'){const r=advCalc(v,v.contactId);o.amount=r.amount;o.adv=r.n?{n:r.n,start:r.start,back:r.back}:null}else o.adv=null;
   delete o.tipo;delete o.advN;delete o.advStart;delete o.advBack;
   if(g)Object.assign(g,o);else{const n=Object.assign({id:uid()},o);S.gifts.push(n);if(n.contactId){if(giftTask(n)!==false)toast('Tarefa “Agradecer” criada.');else toast('Status Desconhecido: não criei tarefa de agradecimento.')}}commit()},
  del:g?()=>{S.gifts=S.gifts.filter(x=>x.id!==id);S.tasks=S.tasks.filter(t=>!(t.auto==='gift:'+id&&!t.done));commit()}:null});
 const frm=$('#frm');['input','change'].forEach(t=>frm.addEventListener(t,()=>advPreview(frm)));advPreview(frm)}
function advTag(g){return g.adv?`<span class="vtag" style="color:#8a5a00">⏩ Adiantamento de ${g.adv.n} mês(es): ${mlab(g.adv.start)} a ${mlab(ymAdd(g.adv.start,g.adv.n-1))} · volta em ${mlab(g.adv.back)}</span>`:''}
function advStrip(ids){
 const L=S.gifts.filter(g=>g.adv&&ids.has(g.contactId));if(!L.length)return '';
 const cov=new Map(),back=new Map();
 L.forEach(g=>{for(let i=0;i<g.adv.n;i++)cov.set(ymAdd(g.adv.start,i),g);back.set(g.adv.back,g)});
 const ks=[...new Set([...cov.keys(),...back.keys()])].sort().slice(-18);
 return `<div class="note" style="margin-bottom:8px;background:#FFF3D6"><b>Meses adiantados</b><div class="row" style="gap:5px;margin-top:6px">${ks.map(k=>cov.has(k)?`<span class="chip" style="--c:var(--sun)">${mlab(k)} · adiantado</span>`:`<span class="chip" style="--c:var(--rose)">${mlab(k)} · volta a cobrar</span>`).join('')}</div></div>`}

/* ================= FERIADOS ================= */
const isHol=ds=>holOn(ds).some(h=>!h.nb);
const COUNTRIES=[['BR','Brasil'],['MY','Malásia'],['IN','Índia'],['PT','Portugal'],['US','Estados Unidos'],['AR','Argentina'],['TH','Tailândia'],['SG','Singapura']];
function holSearchDlg(){
 const m=$('#modal'),H=U.hs||(U.hs={cc:'BR',year:+TODAY.slice(0,4),list:null,msg:''});
 const have=h=>(S.feriados||[]).some(x=>x.date===h.date&&nrmG(x.name)===nrmG(h.name));
 m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>Pesquisar feriados</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>
 <div class="row" style="flex-wrap:nowrap"><select data-c="hscc" style="flex:1">${COUNTRIES.map(c=>`<option value="${c[0]}"${H.cc===c[0]?' selected':''}>${c[1]}</option>`).join('')}</select><select data-c="hsyear" style="width:auto">${[0,1,2].map(i=>+TODAY.slice(0,4)+i).map(a=>`<option${H.year===a?' selected':''}>${a}</option>`).join('')}</select>${btn('holGo','Pesquisar','','soft')}</div>
 <div class="sml mut" style="margin:6px 0">Só o país e o ano vão para a internet. Nenhum dado de parceiro sai do aparelho.</div>
 ${H.msg?`<div class="note">${esc(H.msg)}</div>`:''}
 ${H.list?`<label class="chk" style="display:block;padding:6px 0"><input type="checkbox" id="hsall" data-c="hsall" checked> <b>Marcar todos</b></label><div style="max-height:40vh;overflow:auto">${H.list.map((h,i)=>`<label class="chk" style="display:block;padding:4px 0"><input type="checkbox" class="hsx" value="${i}" ${have(h)?'disabled':'checked'}> ${fdm(h.date)} · ${esc(h.name)}${have(h)?' <span class="mut sml">(já está na lista)</span>':''}</label>`).join('')}</div><div class="sh-f"><span class="sp"></span><button type="button" class="btn" data-a="holApply">Aplicar marcados</button></div>`:''}</div>`;m.classList.add('on')}
Object.assign(A,{
 holSearch(){U.hf=null;holSearchDlg()},
 async holGo(){const H=U.hs;H.msg='Pesquisando…';H.list=null;holSearchDlg();
  try{const r=await fetch('https://date.nager.at/api/v3/PublicHolidays/'+H.year+'/'+H.cc);if(!r.ok)throw 0;const j=await r.json();
   H.list=j.map(x=>({date:x.date,name:(x.localName&&x.localName!==x.name?x.localName+' ('+x.name+')':x.name)})).sort((a,b)=>a.date.localeCompare(b.date));H.msg=H.list.length?H.list.length+' feriado(s) encontrado(s).':'Nada encontrado.'}
  catch(e){H.msg='Não consegui pesquisar agora (sem internet ou serviço fora do ar). Use “Adicionar”.'}
  holSearchDlg()},
 holApply(){const H=U.hs,sel=[...document.querySelectorAll('.hsx:checked')].map(i=>H.list[+i.value]);let n=0;
  sel.forEach(h=>{if(!S.feriados.some(x=>x.date===h.date&&nrmG(x.name)===nrmG(h.name))){S.feriados.push(holPut({id:uid()},{date:h.date,name:h.name,tipo:'nac',pais:(COUNTRIES.find(c=>c[0]===H.cc)||[])[1]}));n++}});
  commit();closeM();toast(n+' feriado(s) adicionado(s).')},
 hview(d){const k=d.k;CHL=40;const lim=U.hp==='tudo'?'':U.hp==='7'?addD(-7):U.hp==='31'?addD(-31):addD(-365);
  const q=nrmG(U.hq),L=S.history.filter(h=>(!lim||h.date>=lim)&&(!U.ht||h.type===U.ht)&&(!q||fzScore(q,hTxt(h))>0));
  const it=chartItems(k,L);CHL=8;
  const m=$('#modal');m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet full"><div class="sh-h"><b>${CHD.find(c=>c[0]===k)[1]}</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div><div class="sml mut" style="margin-bottom:8px">Toque numa barra para filtrar o histórico.</div>${it.length?hbars(it):empty('Sem dados.')}</div>`;m.classList.add('on')}
});
const _hflt=A.hflt;A.hflt=function(d){closeM();_hflt(d)};
Object.assign(C,{
 holyear(el){U.hy=el.value==='todos'?'todos':+el.value;holEditDlg()},
 hscc(el){U.hs.cc=el.value},hsyear(el){U.hs.year=+el.value},
 hsall(el){document.querySelectorAll('.hsx:not(:disabled)').forEach(i=>i.checked=el.checked)}});


/* Calendário de carga (segunda a domingo, feriados listrados, balancear) – coluna "Concluídas" */
function loadCard2(){
 const d=calMonth('b'),y=d.getFullYear(),m=d.getMonth(),L=loadMap(),days=new Date(y,m+1,0).getDate(),lead=(new Date(y,m,1).getDay()+6)%7,cells=[];
 for(let i=0;i<lead;i++)cells.push(null);for(let i=1;i<=days;i++)cells.push(y+'-'+z(m+1)+'-'+z(i));
 const col=n=>n===0?'#F4F0E7':n<=2?'#CDEBDD':n<=4?'#F7E7A9':'#F5C2CC';
 return `<div class="card tbox"><div class="row" style="justify-content:space-between;margin-bottom:4px;flex-wrap:nowrap"><span class="row" style="gap:3px;flex-wrap:nowrap"><button class="ib sm" data-a="cnav" data-w="b" data-d="-1" aria-label="Mês anterior">${ic('chev').replace('<svg','<svg style="transform:rotate(180deg)"')}</button><button class="btn ghost sm hoje" data-a="chj">Hoje</button></span><b style="font-size:14px">Carga · ${MESL[m].toLowerCase()} ${y}</b><span class="row" style="gap:2px;flex-wrap:nowrap"><button class="ib sm ${U.calLink?'lnkon':''}" data-a="clink" title="${U.calLink?'Calendários sincronizados (toque para desligar)':'Calendários independentes (toque para sincronizar)'}" aria-label="Sincronizar calendários">${CHAIN}</button><button class="ib sm" data-a="cnav" data-w="b" data-d="1" aria-label="Próximo mês">${ic('chev')}</button></span></div>
 <div class="cal ldc">${['S','T','Q','Q','S','S','D'].map(x=>`<div class="dh">${x}</div>`).join('')}${cells.map(c=>{if(!c)return '<div></div>';const ok=okDay(c),n=L[c]||0,h=isHolV(c);return `<button class="d ${c===TODAY?'t':''} ${c===U.tdate?'s':''}" style="background:${ok?col(n):'repeating-linear-gradient(45deg,#F1EEE8,#F1EEE8 4px,#E9E5DC 4px,#E9E5DC 8px)'}" data-a="tday" data-d="${c}" title="${h?'Feriado: '+esc(holNm(c)):''}" aria-label="${fd(c)}: ${n} contatos">${+c.slice(8)}<span>${ok?(n||'&nbsp;'):'&nbsp;'}</span></button>`}).join('')}</div>
 <div class="row sml ldf"><span class="chip" style="--c:#CDEBDD">1–2</span><span class="chip" style="--c:#F7E7A9">3–4</span><span class="chip" style="--c:#F5C2CC">5 ou mais</span><span class="sw" title="Listrado: sem contato (fim de semana ou feriado)"></span><span class="grow"></span>${btn('rebalAll',ic('chart')+' Balancear','','soft sm')}</div></div>`}

/* ================= PÁGINA INICIAL: dia a dia, ampliar, ordem ================= */
function homeDay(){
 const hd=U.hd||TODAY,isT=hd===TODAY;
 const tk=ordT(S.tasks.filter(t=>!t.done&&(isT?t.date<=TODAY:t.date===hd)),'ordH'),lim=U.hall===hd?tk.length:isT?8:20;
 const ev=S.events.filter(e=>e.date===hd&&!e.done).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
 const trow=t=>{const late=t.date<TODAY;return `<div class="li"><button class="chkbox ${t.done?'on':''}" data-a="toggleTask" data-id="${t.id}" aria-label="Concluir">${t.done?ic('check'):''}</button><div class="grow clk" data-a="homeOpen" data-k="t" data-id="${t.id}"><b class="tkt">${esc(tkTitle(t))}</b>${tkSub(t,'n')}</div><div class="clk" data-a="homeOpen" data-k="t" data-id="${t.id}" style="text-align:right;flex:none"><div class="sml" style="color:${late?'#B24A62':'var(--mut)'};font-weight:700">${late?'Atrasada ':''}${fdm(t.date)} ${esc(t.time||'')}</div></div>${ibtn('editTask','edit','data-id="'+t.id+'"','Editar tarefa')}</div>`};
 const erow=e=>`<div class="li"><div class="av" style="--c:var(--sun);border-radius:14px;font-size:12px;line-height:1.1;text-align:center;flex:none">${esc(e.time||'--')}</div><div class="grow clk" data-a="homeOpen" data-k="e" data-id="${e.id}"><b>${esc(e.title)}</b><span class="mut sml">${esc(e.kind||'')}${e.place?' · '+esc(e.place):''}</span></div>${ibtn('editEvent','edit','data-id="'+e.id+'"','Editar evento')}</div>`;
 const arrow=(d,l)=>`<button class="ib sm" data-a="hday" data-d="${d}" aria-label="${l}">${d<0?ic('chev').replace('<svg','<svg style="transform:rotate(180deg)"'):ic('chev')}</button>`;
 return `<div class="card hday"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;margin-bottom:6px">${arrow(-1,'Dia anterior')}<h3 class="clk" data-a="goTarefasHoje" title="Abrir Agenda › Tarefas" style="margin:0;text-align:center;flex:1">${ic('task')} ${isT?'Para fazer hoje':'Para fazer · '+fd(hd)}</h3>${ordBtn('ordH')}${arrow(1,'Próximo dia')}</div>${ordBar('ordH')}${isT?'':`<div class="row" style="justify-content:center;margin-bottom:6px">${btn('hdayToday','Voltar para hoje','','soft sm')}</div>`}
 ${ev.map(erow).join('')}${tk.slice(0,lim).map(trow).join('')}${tk.length>(isT?8:20)?`<div class="row" style="justify-content:center;margin-top:8px">${btn('hAll',U.hall===hd?'Mostrar menos':'Ver todas ('+tk.length+')','data-d="'+hd+'"','soft sm')}</div>`:''}${!tk.length&&!ev.length?empty(isT?'Nada pendente. Bom trabalho!':'Nada marcado para este dia.'):''}</div>`}
function vInicio(){
 const h=new Date().getHours(),sau=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
 const goal=S.goal,pl=totalPledge(),pct=goal?pl/goal*100:0,rec=recvMonth(monthKey(0)),partners=allEnts().filter(isPartner).length;
 const tk=S.tasks.filter(t=>!t.done&&t.date<=TODAY);
 const ev=S.events.filter(e=>e.date>=TODAY&&!e.done).sort((a,b)=>((a.date+a.time)||'').localeCompare((b.date+b.time)||'')).slice(0,4);
 const fun=S.phases.map((p,i)=>({l:p.name,v:S.contacts.filter(c=>inPhase(c,p)).length,c:pc(i),a:`data-a="goPhase" data-id="${p.id}"`}));
 const rq=S.requests.filter(r=>!r.done).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3),camp=S.campaigns[0];
 return `<div class="stack">${backupBanner()}${dupBanner()}${heroHtml(sau,tk.length,pct)}
 <div class="kpis"><div class="kpi" style="--c:var(--mint)"><b>${R$(pl)}</b><span>Promessas por mês</span></div><div class="kpi" style="--c:var(--sky)"><b>${R$(rec)}</b><span>Recebido neste mês</span></div><div class="kpi" style="--c:var(--peach)"><b>${partners}</b><span>Parceiros ativos</span></div><div class="kpi" style="--c:var(--lav)"><b>${R$(Math.max(0,goal-pl))}</b><span>Falta para a meta</span></div></div>
 <div class="hgrid">${homeDay()}
 <div class="card hf"><h3 class="clk" data-a="goHistorico" title="Abrir Agenda › Histórico">${ic('users')} Funil de parceiros</h3>${hbars(fun)}<div class="sml mut">Toque numa fase para ver os contatos.</div></div>
 <div class="card"><h3>${ic('calendar')} Próximos compromissos</h3>${ev.length?ev.map(e=>`<div class="li clk" data-a="homeOpen" data-k="e" data-id="${e.id}"><div class="av" style="--c:var(--sun);border-radius:14px;font-size:12px;line-height:1.1;text-align:center;flex:none">${fdm(e.date)}</div><div class="grow"><b>${esc(e.title)}</b><span class="mut sml">${esc(e.time||'')} ${esc(e.kind)}</span></div></div>`).join(''):empty('Sem compromissos.')}</div>
 <div class="card"><h3>${ic('flag')} Pedidos das igrejas</h3>${rq.length?rq.map(r=>`<div class="li clk" data-a="goReq"><div class="grow"><b>${esc(chById(r.churchId)?.name||'')}</b><span class="mut sml">${esc(r.text)}</span></div>${chip(r.type,'var(--rose)')}</div>`).join(''):empty('Nenhum pedido pendente.')}
 ${camp?`<div style="margin-top:12px"><div class="sml mut">${esc(camp.name)}</div><div class="prog"><i style="width:${campPct(camp)}%"></i></div></div>`:''}</div></div></div>`}
function bigView(k,id){
 const m=$('#modal');let body='',acts='';
 if(k==='t'){const t=S.tasks.find(x=>x.id===id);if(!t)return;
  body=`<h2 style="margin:0 0 2px;overflow-wrap:anywhere">${esc(tkTitle(t))}</h2><div style="margin-bottom:8px"><b>${esc(nameOf(t.contactId))}</b></div><div class="kv"><div><small>Data</small>${fd(t.date)} ${esc(t.time||'')}</div><div><small>Frente</small>${esc(frOf(t).name)}</div><div><small>Responsável</small>${esc(t.resp||'—')}</div><div><small>Canal</small>${esc(t.type||'—')}</div><div><small>Propósito</small>${esc(t.purpose||'—')}</div><div><small>Repete</small>${esc(tkRep(t)||'—')}</div></div>${tkBody(t)}`;
  acts=`${t.done?'':`<button type="button" class="btn danger" data-a="bigDel" data-k="t" data-id="${id}" aria-label="Apagar">${ic('trash')}</button>`}<span class="sp"></span>${t.done?'':`<button type="button" class="btn soft" data-a="bigDone" data-k="t" data-id="${id}">Concluído</button>`}<button type="button" class="btn" data-a="bigEdit" data-k="t" data-id="${id}">${ic('edit')} Editar</button>`}
 else{const e=S.events.find(x=>x.id===id);if(!e)return;
  body=`<h2 style="margin:0 0 8px">${esc(e.title)}</h2><div class="kv"><div><small>Data</small>${fd(e.date)} ${esc(e.time||'')}</div><div><small>Tipo</small>${esc(e.kind||'—')}</div><div><small>Parceiro</small>${esc(e.contactId?nameOf(e.contactId):'—')}</div><div><small>Local ou link</small>${esc(e.place||'—')}</div></div><h4 class="fsec">Notas</h4>${txBlock(e.notes,'',{empty:'Sem notas.'})}`;
  acts=`<button type="button" class="btn danger" data-a="bigDel" data-k="e" data-id="${id}" aria-label="Apagar">${ic('trash')}</button><span class="sp"></span>${e.done?'':`<button type="button" class="btn soft" data-a="bigDone" data-k="e" data-id="${id}">Concluído</button>`}<button type="button" class="btn" data-a="bigEdit" data-k="e" data-id="${id}">${ic('edit')} Editar</button>`}
 m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet full"><div class="sh-h"><button type="button" class="btn ghost sm" data-a="closeM">${ic('chev').replace('<svg','<svg style="transform:rotate(180deg)"')} Voltar</button></div>${body}<div class="sh-f" style="position:sticky;bottom:0;background:#fff;padding-top:10px">${acts}</div></div>`;m.classList.add('on')}
Object.assign(A,{
 hday(d){U.hd=addDI(U.hd||TODAY,+d.d);render()},hdayToday(){U.hd=TODAY;render()},
 homeOpen(d){bigView(d.k,d.id)},
 bigEdit(d){closeM();d.k==='t'?A.editTask({id:d.id}):A.editEvent({id:d.id})},
 bigDone(d){closeM();d.k==='t'?A.toggleTask({id:d.id}):A.evDone({id:d.id})},
 bigDel(d){closeM();d.k==='t'?A.delTask({id:d.id}):A.delEvent({id:d.id})}
});


/* ================= LOTE 12 · ETAPA 3 ================= */
/* --- blocos dentro de cada aba de campos --- */
const BLKN={basico:['Pessoal','Trabalho'],endereco:['Residencial','Comercial'],parceria:['Direta','Indireta'],familia:['Direta','Estendida']};
const blkNames=t=>BLKN[t]||['Bloco 1','Bloco 2'];
const blkOf=f=>f.blk===1?1:0;
function blkHtml(tab,list,cell){
 const a=list.filter(f=>!blkOf(f)),b=list.filter(blkOf),n=blkNames(tab);
 if(!a.length||!b.length)return `<div class="kv">${list.map(cell).join('')}</div>`;
 return `<h4 class="fsec">${n[0]}</h4><div class="kv">${a.map(cell).join('')}</div><h4 class="fsec">${n[1]}</h4><div class="kv">${b.map(cell).join('')}</div>`}
function blkDefs(tab,list){
 const a=list.filter(f=>!blkOf(f)),b=list.filter(blkOf),n=blkNames(tab);
 if(!a.length||!b.length)return list;
 return [{type:'section',label:n[0]}].concat(a,[{type:'section',label:n[1]}],b)}

/* --- Configurações › Páginas --- */
const PGTABS={contatos:[['pessoas','Pessoas'],['igrejas','Igrejas'],['campo','Campo'],['mapa','Mapa']],agenda:[['tarefas','Tarefas'],['calendario','Calendário'],['historico','Histórico']],campanhas:[['campanhas','Campanhas'],['pedidos','Pedidos das igrejas']],painel:[['visao','Visão geral'],['ofertas','Ofertas'],['analise','Análise'],['progresso','Progresso'],['relatorio','Relatório']]};
const PGNAV=[['contatos','Contatos'],['agenda','Agenda'],['campanhas','Campanhas'],['painel','Painel']];
const PGCARDS={inicio:[['hero','Saudação e botões','.hero'],['kpis','Números do topo (promessas, recebido…)','.main .kpis'],['hday','Para fazer hoje','.hday'],['hf','Funil de parceiros','.hf'],['prox','Próximos compromissos','h:Próximos compromissos'],['ped','Pedidos das igrejas','h:Pedidos das igrejas']],
 'painel:visao':[['meta','Meta de sustento','h:Meta de sustento'],['rec6','Recebido nos últimos 6 meses','h:Recebido nos últimos 6 meses'],['fase','Contatos por fase','h:Contatos por fase'],['via','Promessa mensal via igreja','h:Promessa mensal via igreja'],['dir','Parceiros diretos por igreja de origem','h:Parceiros diretos por igreja de origem']]};
const PGTITLE={inicio:'Início','painel:visao':'Painel › Visão geral'};
function PG(){if(!S.settings)S.settings={};return S.settings.pages||(S.settings.pages={nav:{order:[],hide:[]},tabs:{},cards:{}})}
const pgOrd=(items,c)=>{const o=(c&&c.order)||[];return items.slice().sort((a,b)=>{const i=o.indexOf(a[0]),j=o.indexOf(b[0]);return (i<0?99:i)-(j<0?99:j)})};
function pgItems(items){
 const v=U.view,P=S&&S.settings&&S.settings.pages,c=P&&P.tabs&&P.tabs[v],K=PGTABS[v];
 if(!c||!K||!items.every(x=>K.some(k=>k[0]===x[0])))return items;
 const cur=U.sub[v],out=pgOrd(items,c),vis=out.filter(x=>!(c.hide||[]).includes(x[0])||x[0]===cur||(x[0]==='mapa'&&(cur==='grupos'||!(c.hide||[]).includes('grupos'))));return vis.length?vis:out}
function navList(){
 const P=S&&S.settings&&S.settings.pages,c=P&&P.nav;if(!c)return NAV;
 const base=NAV.filter(Boolean),out=pgOrd(base,c).filter(x=>!(c.hide||[]).includes(x[0]));
 const items=out.length?out:base,mid=Math.ceil(items.length/2);return items.slice(0,mid).concat([null],items.slice(mid))}
function pgApplyCards(){
 const P=S&&S.settings&&S.settings.pages;if(!P||!P.cards)return;
 const key=U.view==='inicio'?'inicio':(U.view==='painel'&&(U.sub.painel||'visao')==='visao'?'painel:visao':null);if(!key)return;
 const hide=(P.cards[key]||{}).hide||[];if(!hide.length)return;
 (PGCARDS[key]||[]).forEach(([id,,sel])=>{if(!hide.includes(id))return;
  if(sel.startsWith('h:')){const t=sel.slice(2);document.querySelectorAll('#app .main .card').forEach(el=>{const h=el.querySelector('h3,h2,b');if(h&&h.textContent.trim()===t)el.style.display='none'})}
  else{const el=document.querySelector('#app '+sel);if(el)el.style.display='none'}})}
function paginasTab(){
 const P=PG(),mv=(arr,i,d)=>{};
 const row=(kind,key,lab,i,n,hidden)=>`<div class="li drow"><div class="grow"><b>${esc(lab)}</b></div>${kind!=='card'?ibtn('pgmv','up','data-g="'+kind+'" data-k="'+key+'" data-d="-1"','Subir')+ibtn('pgmv','down','data-g="'+kind+'" data-k="'+key+'" data-d="1"','Descer'):''}<label class="chk"><input type="checkbox" data-c="pgvis" data-g="${kind}" data-k="${key}"${hidden?'':' checked'}> Mostrar</label></div>`;
 const navs=pgOrd(PGNAV,P.nav),navH=P.nav.hide||[];
 const tabs=Object.keys(PGTABS).map(v=>{const c=P.tabs[v]||{},its=pgOrd(PGTABS[v],c);return `<div class="card"><h3>${esc(PGNAV.find(x=>x[0]===v)[1])} · abas</h3>${its.map(x=>row('tab:'+v,x[0],x[1],0,0,(c.hide||[]).includes(x[0]))).join('')}</div>`}).join('');
 const cards=Object.keys(PGCARDS).map(k=>{const h=(P.cards[k]||{}).hide||[];return `<div class="card"><h3>${esc(PGTITLE[k])} · cartões</h3>${PGCARDS[k].map(x=>row('card:'+k,x[0],x[1],0,0,h.includes(x[0]))).join('')}</div>`}).join('');
 return `<div class="stack"><div class="note">Aqui você escolhe o que aparece em cada página e em que ordem. Esconder não apaga nada: os dados continuam guardados.</div>
 <div class="card"><h3>Menu de baixo</h3><div class="sml mut" style="margin-bottom:6px">O botão + do meio fica sempre no centro.</div>${navs.map(x=>row('nav','nav',x[1],0,0,navH.includes(x[0])).replace(/data-k="nav"/g,'data-k="'+x[0]+'"')).join('')}</div>
 ${tabs}${cards}
 <div class="card"><h3>Gráficos do Histórico</h3><div class="sml mut" style="margin-bottom:6px">Escolha quais gráficos aparecem em Agenda › Histórico.</div>${btn('hcharts',ic('edit')+' Editar gráficos','','soft sm')}</div>
 <div class="row">${btn('pgreset','Restaurar tudo ao padrão','','ghost sm')}</div></div>`}
C.pgvis=el=>{const P=PG(),g=el.dataset.g,k=el.dataset.k,show=el.checked;
 const set=(o)=>{const h=o.hide||(o.hide=[]);const i=h.indexOf(k);if(show&&i>=0)h.splice(i,1);if(!show&&i<0)h.push(k)};
 if(g==='nav'){if(!show&&PGNAV.filter(x=>!(P.nav.hide||[]).includes(x[0])).length<=1){toast('Deixe ao menos um item no menu.');el.checked=true;return}set(P.nav)}
 else if(g.startsWith('tab:')){const v=g.slice(4),c=P.tabs[v]||(P.tabs[v]={order:[],hide:[]});if(!show&&PGTABS[v].filter(x=>!(c.hide||[]).includes(x[0])).length<=1){toast('Deixe ao menos uma aba.');el.checked=true;return}set(c)}
 else if(g.startsWith('card:')){const kk=g.slice(5);set(P.cards[kk]||(P.cards[kk]={hide:[]}))}
 save();render()};
Object.assign(A,{
 pgmv(d){const P=PG(),g=d.g;let o,all;
  if(g==='nav'){o=P.nav;all=PGNAV}else{const v=g.slice(4);o=P.tabs[v]||(P.tabs[v]={order:[],hide:[]});all=PGTABS[v]}
  const cur=pgOrd(all,o).map(x=>x[0]),i=cur.indexOf(d.k),j=i+ +d.d;if(i<0||j<0||j>=cur.length)return;[cur[i],cur[j]]=[cur[j],cur[i]];o.order=cur;commit()},
 pgreset(){ask('Voltar menu, abas e cartões ao padrão?',()=>{S.settings.pages=null;commit()})}});

/* --- Contatos › Grupos: agrupamentos em cascata --- */
const GLV={st:'Estado',ci:'Cidade',fase:'Fase',status:'Status',tipo:'Tipo de parceria',igreja:'Igreja'};
const glvOpts=pe=>Object.keys(GLV).filter(k=>pe||k!=='igreja');
const phNm=id=>(S.phases.find(p=>p.id===id)||{}).name;
function gVals(r,pe,lv){
 if(lv==='st')return [pe?pLoc(r).st:(r.state||'Sem estado')];
 if(lv==='ci')return [pe?pLoc(r).ci:(r.city||'Sem cidade')];
 if(lv==='fase')return [phNm(r.fase)||'Sem fase'];
 if(lv==='status')return [r.userStatus||'Sem status'];
 if(lv==='tipo'){const t=tiposOf(r).map(phNm).filter(Boolean);return t.length?t:['Sem tipo']}
 if(lv==='igreja')return [(chById(r.igrejaId)||{}).name||'Sem igreja'];
 return ['—']}
function gLevels(pe){const g=(S.settings&&S.settings.gLevels)||{};const l=(g[pe?'pessoas':'igrejas']||['st','ci']).filter(k=>GLV[k]&&(pe||k!=='igreja'));return l.length?l:['st','ci']}
function gMatch(r,pe,lv,path){return path.every((v,i)=>gVals(r,pe,lv[i]).includes(v))}
function xScope(e){const G=U.gsel;if(!G)return [];const pe=e!=='igrejas',lv=G.lv||gLevels(pe);
 if(G.p)return (pe?S.contacts:S.churches).filter(r=>gMatch(r,pe,lv,G.p));
 return (pe?S.contacts:S.churches).filter(r=>gMatch(r,pe,lv,[G.st].concat(G.t==='c'?[G.ci]:[])))}
function gTree(recs,pe,lv,path,depth){
 if(depth>=lv.length)return '';
 const m=new Map();recs.forEach(r=>gVals(r,pe,lv[depth]).forEach(v=>{(m.get(v)||m.set(v,[]).get(v)).push(r)}));
 const G=U.gsel,leaf=pe?'selPg':'selC2';
 return '<ul>'+[...m.keys()].sort((a,b)=>String(a).localeCompare(String(b))).map(v=>{
  const pth=path.concat([v]),k='g:'+lv.join(',')+':'+pth.join('|'),open=U.gexp[k]!==false,rs=m.get(v),last=depth===lv.length-1;
  const selG=G&&G.p&&G.p.length===pth.length&&G.p.every((x,i)=>x===pth[i])&&(G.lv||[]).join()===lv.join();
  const kids=last?rs.map(r=>`<li><div class="tn ${(pe?U.cid===r.id:U.chid===r.id)?'sel':''}" data-a="${leaf}" data-id="${r.id}">${ic(pe?'users':'church')} ${esc(pe?r.nome:r.name)}${pe?'':` <span class="mut sml">${S.contacts.filter(p=>p.igrejaId===r.id).length}</span>`}</div></li>`).join(''):gTree(rs,pe,lv,pth,depth+1).replace(/^<ul>|<\/ul>$/g,'');
  return `<li><div class="tn ${selG?'sel':''}"><span data-a="gx" data-k="${esc(k)}">${ic(open?'down':'chev')}</span> <span data-a="gsel" data-p="${esc(JSON.stringify(pth))}">${esc(v)} <span class="mut sml">${rs.length}</span></span></div>${open?'<ul>'+kids+'</ul>':''}</li>`}).join('')+'</ul>'}
function vGrupos(){
 const mode=U.gmode||'igrejas',G=U.gsel,pe=mode==='pessoas',lv=gLevels(pe);
 const recs=pe?S.contacts:S.churches;
 const sel=pe?(U.cid&&S.contacts.find(c=>c.id===U.cid)):(U.chid&&chById(U.chid));
 const leaf=pe?'selPg':'selC2';
 const tree=gTree(recs,pe,lv,[],0);
 let det;
 if(sel)det=pe?contactDetail(sel):churchDetail(sel);
 else if(G){const rows=xScope(pe?'pessoas':'igrejas'),e=pe?'pessoas':'igrejas',ttl=(G.p||[G.st].concat(G.t==='c'?[G.ci]:[])).join(' › ');
  const cards=`<div class="grid2">${rows.map(c=>`<div class="card clk" data-a="${leaf}" data-id="${c.id}"><b>${esc(pe?c.nome:c.name)}</b><div class="mut sml">${esc(pe?(chById(c.igrejaId)||{}).name||'':(c.city||'')+'/'+(c.state||'')+(c.pastor?' · '+c.pastor:''))}</div></div>`).join('')}</div>`;
  det=`<div class="card"><button class="btn ghost sm back" data-a="gback" style="margin-bottom:8px">${ic('chev')} Voltar</button><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${esc(ttl)} <span class="mut sml">${rows.length} ${pe?'pessoa(s)':'igreja(s)'}</span></h3><div class="seg"><button class="${(U.gview||'tabela')==='tabela'?'on':''}" data-a="gview" data-v="tabela">Tabela</button><button class="${U.gview==='cards'?'on':''}" data-a="gview" data-v="cards">Cards</button></div></div>${U.gview==='cards'?cards:xTable(e,rows)}</div>`}
 else det=`<div class="card empty">${ic('church')}<br>Toque num grupo para ver a tabela.</div>`;
 return `<div class="md ${sel||G?'has-sel':''}"><div class="list-pane stack"><div class="card"><div class="seg" style="margin-bottom:8px"><button class="${!pe?'on':''}" data-a="gmode" data-v="igrejas">Igreja</button><button class="${pe?'on':''}" data-a="gmode" data-v="pessoas">Pessoas</button></div>
 <div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="sml mut">${lv.map(k=>GLV[k]).join(' › ')}</span>${btn('gLevels','Agrupar por…','','soft sm')}</div>
 <div class="tree">${tree}</div><div class="sml mut" style="margin-top:6px">Toque no nome de um grupo para ver a tabela.</div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Meus grupos</h3>${btn('newGroup','+ Novo','','soft sm')}</div>${S.groupsCustom.filter(g=>!g.fld).map(g=>{const m=S.contacts.filter(c=>(c.groups||[]).includes(g.id));return `<div class="li"><div class="grow"><b>${esc(g.name)}</b><span class="mut sml">${m.map(x=>esc(x.nome.split(' ')[0])).join(', ')||'Sem membros'}</span></div>${chip(m.length+'', 'var(--lav)')}${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</div>`}).join('')}</div></div>
 <div class="detail-pane">${det}</div></div>`}
Object.assign(A,{
 gsel(d){let p=[];try{p=JSON.parse(d.p||'[]')}catch(e){}if(!d.p&&d.st)p=[d.st].concat(d.t==='c'&&d.ci?[d.ci]:[]);const pe=(U.gmode||'igrejas')==='pessoas';U.gsel={p,lv:gLevels(pe)};U.chid=null;U.cid=null;render();scrollTo(0,0)},
 gLevels(){const pe=(U.gmode||'igrejas')==='pessoas',cur=gLevels(pe),o=glvOpts(pe).map(k=>({v:k,l:GLV[k]}));
  openForm({title:'Agrupar '+(pe?'pessoas':'igrejas')+' por…',vals:{l1:cur[0]||'',l2:cur[1]||'',l3:cur[2]||''},saveLabel:'Aplicar',
   defs:[{k:'l1',label:'1º nível',type:'select',opts:o},{k:'l2',label:'2º nível (opcional)',type:'select',opts:o},{k:'l3',label:'3º nível (opcional)',type:'select',opts:o}],
   extra:'<div class="sml mut" style="margin-top:8px">Exemplo: Estado › Cidade › Status. Dentro do último nível aparecem as '+(pe?'pessoas':'igrejas')+'. Pessoas com mais de um tipo de parceria aparecem em cada tipo.</div>',
   save:v=>{const l=[v.l1,v.l2,v.l3].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i);if(!l.length){toast('Escolha ao menos o 1º nível.');return}if(!S.settings.gLevels)S.settings.gLevels={};S.settings.gLevels[pe?'pessoas':'igrejas']=l;U.gsel=null;U.gexp={};commit()}})}});


/* ================= ATUALIZAÇÃO 13 · parte 1: sociedades por ano ================= */
const CY=()=>+TODAY.slice(0,4);
const cargosOf=r=>String(r||'').split(/\s*,\s*/).filter(Boolean);
function socRef(s){const cy=CY(),ys=Object.keys(s.yrs||{}).map(Number).sort((a,b)=>a-b);if(!ys.length||s.yrs[cy])return cy;const e=ys.filter(y=>y<cy);return e.length?e[e.length-1]:ys[0]}
function socMirror(s){const y=socRef(s),e=(s.yrs&&s.yrs[y])||{leaders:[],roles:{}};s.refY=y;s.leaders=e.leaders.slice();s.roles=Object.assign({},e.roles)}
function socReconcile(){
 if(!S||!S.churches)return;
 allC().forEach(ch=>(ch.societies||[]).forEach(s=>{
  if(!s.yrs||typeof s.yrs!=='object'){s.yrs={};s.yrs[CY()]={leaders:(s.leaders||[]).slice(),roles:Object.assign({},s.roles||{})}}
  else if(s.refY){const e=s.yrs[s.refY];
   if(!e){if((s.leaders||[]).length)s.yrs[s.refY]={leaders:s.leaders.slice(),roles:Object.assign({},s.roles||{})}}
   else if(JSON.stringify([s.leaders||[],s.roles||{}])!==JSON.stringify([e.leaders,e.roles]))s.yrs[s.refY]={leaders:(s.leaders||[]).slice(),roles:Object.assign({},s.roles||{})}}
  Object.keys(s.yrs).forEach(y=>{const e=s.yrs[y];e.roles=e.roles||{};e.leaders=(e.leaders||[]).filter(l=>cById(l));Object.keys(e.roles).forEach(k=>{if(!e.leaders.includes(k))delete e.roles[k]});if(!e.leaders.length&&+y!==s.refY)delete s.yrs[y]});
  socMirror(s)}))}
const socY=(s,y)=>(s.yrs&&s.yrs[y])||{leaders:[],roles:{}};
function socSince(s,pid,cargo,y){let k=y;while(true){const e=s.yrs&&s.yrs[k-1];if(e&&e.leaders.includes(pid)&&cargosOf(e.roles[pid]).includes(cargo))k--;else break}return k}
const yearOpts=(sel,extra=[])=>{const c=CY(),set=new Set([c-8,c-7,c-6,c-5,c-4,c-3,c-2,c-1,c,c+1,c+2,c+3].concat(extra.map(Number)).concat([+sel]));return [...set].filter(Boolean).sort((a,b)=>b-a).map(y=>`<option value="${y}"${+sel===y?' selected':''}>${y}</option>`).join('')};
const socYkey=(chId,sid)=>chId+':'+sid;
function socYr(chId,sid){U.sy=U.sy||{};const k=socYkey(chId,sid);if(!U.sy[k]){const ch=chById(chId),s=ch&&ch.societies.find(x=>x.id===sid);U.sy[k]=(s&&s.refY)||CY()}return U.sy[k]}
const yrNav=(a,data)=>`<span class="syr"><button type="button" class="ib sm" data-a="${a}" ${data} data-d="-1" aria-label="Ano anterior">${ic('chev').replace('<svg','<svg style="transform:rotate(180deg)"')}</button><b>${'@@'}</b><button type="button" class="ib sm" data-a="${a}" ${data} data-d="1" aria-label="Próximo ano">${ic('chev')}</button></span>`;
function socCard(ch,s){
 const y=socYr(ch.id,s.id),e=socY(s,y),ls=e.leaders.filter(l=>cById(l));
 const nav=yrNav('socYr','data-id="'+ch.id+'" data-s="'+s.id+'"').replace('@@',y);
 return `<div class="soc"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b>${esc(s.name)}</b><span class="row" style="gap:4px;flex-wrap:nowrap">${nav}${ibtn('editSociety','edit','data-id="'+ch.id+'" data-s="'+s.id+'"','Editar sociedade')}</span></div>${ls.length?`<table class="tbl" style="margin:6px 0"><thead><tr><th>Nome</th><th>Cargo</th></tr></thead><tbody>${ls.map(l=>`<tr><td><div class="row clk" data-a="selP" data-id="${l}" style="gap:8px;flex-wrap:nowrap;cursor:pointer">${avatar(cById(l))}<span style="font-weight:800;text-decoration:underline">${esc(cById(l).nome)}</span></div></td><td>${(cargosOf(e.roles[l]).length?cargosOf(e.roles[l]):['']).map(c=>{const k=c?socSince(s,l,c,y):y;return `<div>${esc(c)}${k<y?`<small class="since">Desde ${k}</small>`:''}</div>`}).join('')}</td></tr>`).join('')}</tbody></table>`:`<div class="mut sml" style="margin:8px 0">Sem responsável em ${y}.</div>`}${btn('newLeader','+ Novo responsável','data-id="'+ch.id+'" data-s="'+s.id+'"','ghost sm')}</div>`}

/* --- ficha da pessoa: sociedade + cargo + ano --- */
function depRow(ch,sid,cargo,yr){return `<div class="row dprow" style="margin:4px 0;flex-wrap:nowrap"><select name="dps" style="flex:1;min-width:0">${(ch.societies||[]).map(x=>`<option value="${x.id}"${x.id===sid?' selected':''}>${esc(x.name)}</option>`).join('')}</select><select name="dpc" style="flex:1;min-width:0">${cargoOpts(cargo)}</select><select name="dpy" style="flex:0 0 74px;min-width:0" aria-label="Ano">${yearOpts(yr||CY())}</select><button type="button" class="ib sm" data-a="depDel" aria-label="Tirar">${ic('trash')}</button></div>`}
function depBox(frm,cid){
 const box=frm.querySelector('#depBox');if(!box)return;
 const sel=frm.elements['f_igrejaId'],ch=sel&&chById(sel.value);
 if(!ch){box.innerHTML='';box.dataset.ch='';return}
 let rows=[];
 if(box.dataset.ch===ch.id)rows=[...box.querySelectorAll('.dprow')].map(r=>({s:r.querySelector('[name=dps]').value,c:r.querySelector('[name=dpc]').value,y:r.querySelector('[name=dpy]').value}));
 else(ch.societies||[]).forEach(x=>{if(!cid)return;Object.keys(x.yrs||{}).sort().forEach(y=>{const e=x.yrs[y];if(e.leaders.includes(cid))(cargosOf(e.roles[cid]).length?cargosOf(e.roles[cid]):['Membro']).forEach(c=>rows.push({s:x.id,c,y}))})});
 box.dataset.ch=ch.id;
 box.innerHTML=`<h4 class="fsec" style="margin-top:14px">Sociedades de ${esc(ch.name)}</h4><div class="sml mut" style="margin-bottom:6px">Escolha a sociedade, o cargo e o ano. Use + para mais de uma sociedade, cargo ou ano.</div>
 <div id="dpRows">${rows.map(r=>depRow(ch,r.s,r.c,r.y)).join('')}</div><div class="row" style="margin:6px 0"><button type="button" class="btn soft sm" data-a="depAdd">+ Sociedade / cargo</button></div>
 <div class="row" style="margin-top:6px;flex-wrap:nowrap"><input name="ndn" placeholder="+ Criar nova sociedade nesta igreja" style="flex:1;min-width:0"><select name="ndc" style="flex:1;min-width:0">${cargoOpts('')}</select><select name="ndy" style="flex:0 0 74px;min-width:0" aria-label="Ano">${yearOpts(CY())}</select></div>`}
function applyDeps(frm,pid){
 const box=frm.querySelector('#depBox');if(!box||!box.dataset.ch)return;const ch=chById(box.dataset.ch);if(!ch)return;
 const m={};box.querySelectorAll('.dprow').forEach(r=>{const sid=r.querySelector('[name=dps]').value,c=r.querySelector('[name=dpc]').value,y=r.querySelector('[name=dpy]').value;if(!sid||!y)return;((m[sid]=m[sid]||{})[y]=m[sid][y]||[]);if(c&&!m[sid][y].includes(c))m[sid][y].push(c)});
 (ch.societies||[]).forEach(x=>{
  if(!x.yrs){x.yrs={};x.yrs[CY()]={leaders:(x.leaders||[]).slice(),roles:Object.assign({},x.roles||{})}}
  const ys=new Set(Object.keys(x.yrs).concat(Object.keys(m[x.id]||{})));
  ys.forEach(y=>{const e=x.yrs[y]||(x.yrs[y]={leaders:[],roles:{}}),cs=m[x.id]&&m[x.id][y];
   if(cs){if(!e.leaders.includes(pid))e.leaders.push(pid);e.roles[pid]=cs.join(', ')||'Membro'}
   else{e.leaders=e.leaders.filter(l=>l!==pid);delete e.roles[pid]}
   if(!e.leaders.length)delete x.yrs[y]});
  socMirror(x)});
 const nn=(box.querySelector('[name=ndn]')||{}).value;
 if(nn&&nn.trim()){const y=(box.querySelector('[name=ndy]')||{}).value||CY();const ns={id:'s'+uid(),name:nn.trim(),yrs:{[y]:{leaders:[pid],roles:{[pid]:(box.querySelector('[name=ndc]')||{}).value||'Membro'}}}};socMirror(ns);ch.societies.push(ns)}}

/* --- edição da sociedade, ano a ano --- */
function readSocDom(frm){const leaders=[],roles={};frm.querySelectorAll('#sfRows .drow').forEach(r=>{leaders.push(r.dataset.id);roles[r.dataset.id]=r.querySelector('.cg').value.trim()});return{leaders,roles}}
function readSoc(frm){return readSocDom(frm)}
function sfStore(){const D=U.sfD,frm=$('#frm');if(!D||!frm)return;const st=readSocDom(frm);if(st.leaders.length)D[U.sfY]=st;else delete D[U.sfY]}
function sfPaint(){
 const D=U.sfD,y=U.sfY,e=D[y]||{leaders:[],roles:{}},{chId}=U.sfCtx;
 $('#sfRows').innerHTML=e.leaders.map(l=>pById(l)).filter(Boolean).map(p=>socRow(p,e.roles[p.id])).join('');
 const b=$('#sfYr');if(b)b.innerHTML=yrNav('sfYrGo','').replace('@@',y);
 U.sfFill&&U.sfFill()}
function societyForm(chId,sid){
 socReconcile();const ch=chById(chId),s=sid?ch.societies.find(x=>x.id===sid):null;
 const D=JSON.parse(JSON.stringify((s&&s.yrs)||{}));U.sfD=D;U.sfY=s?socYr(chId,sid):CY();
 const extra=`<div class="fld" style="margin-top:10px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;margin-bottom:6px"><label style="margin:0">Responsáveis e cargos (arraste ⠿ para ordenar)</label><span id="sfYr"></span></div><datalist id="dlCargos">${(S.cargos||[]).map(c=>`<option value="${esc(c)}">`).join('')}</datalist><div id="sfRows"></div>
 <div class="row" style="margin-top:8px"><select id="sfPick" style="flex:1"></select>${btn('sfAdd','+ Adicionar','','soft sm')}</div>
 <div class="row" style="margin-top:6px">${btn('sfNew','Cadastrar pessoa nova agora','','ghost sm')}${btn('sfCopy','Copiar do ano anterior','','ghost sm')}</div></div>
 <div class="fld" style="margin-top:12px"><label>Períodos por pessoa (escolha o tipo em cada linha)</label><div class="sml mut" style="margin-bottom:4px">Coletivo: entra na lista do ano escolhido. Mandato individual: início e fim próprios. Sem término: grupo ou cargo permanente.</div><div id="perBox">${((s&&s.per)||[]).map(r=>perRow(chId,r)).join('')}</div><div class="row" style="margin-top:6px">${btn('perAdd','+ Pessoa com período','','soft sm')}</div></div>`;
 const fillPick=()=>{const used=new Set([...document.querySelectorAll('#sfRows .drow')].map(r=>r.dataset.id));const a=pplAZ(W.contacts.filter(c=>!used.has(c.id)));const mine=a.filter(c=>c.igrejaId===chId),oth=a.filter(c=>c.igrejaId!==chId);
  const p=$('#sfPick');if(!p)return;p.innerHTML='<option value="">— escolher pessoa —</option>'+(mine.length?`<optgroup label="Desta igreja">${mine.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</optgroup>`:'')+(oth.length?`<optgroup label="Outras">${oth.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</optgroup>`:'')};
 U.sfFill=fillPick;U.sfCtx={chId,sid};
 openForm({title:s?'Editar sociedade interna':'Nova sociedade interna',vals:s||{},defs:[{k:'name',label:'Nome (ex.: SAF, UMP, Conselho, Diaconia, Escola Dominical)',type:'text',full:1}],extra,
  save:(v,frm)=>{sfStore();const yrs=U.sfD;const pr=readPer(frm),per=[];
   pr.forEach(r=>{if(r.tipo==='ano'){const y=String(r.y||CY());const e=yrs[y]||(yrs[y]={leaders:[],roles:{}});if(!e.leaders.includes(r.pid))e.leaders.push(r.pid);const old=cargosOf(e.roles[r.pid]);if(r.cargo&&!old.includes(r.cargo))old.push(r.cargo);e.roles[r.pid]=old.join(', ')}else per.push({id:r.id,pid:r.pid,cargo:r.cargo,tipo:r.tipo,ini:r.ini,fim:r.fim,desde:r.desde})});
   if(s){s.name=v.name;s.yrs=yrs;s.per=per;socMirror(s);U.sy[socYkey(chId,sid)]=U.sfY}else{const n={id:'s'+uid(),name:v.name,yrs,per};socMirror(n);ch.societies.push(n);U.sy=U.sy||{};U.sy[socYkey(chId,n.id)]=U.sfY}commit()},
  del:s?()=>{ch.societies=ch.societies.filter(x=>x.id!==sid);commit()}:null});
 sfPaint()}
Object.assign(A,{
 socYr(d){const k=socYkey(d.id,d.s);U.sy=U.sy||{};U.sy[k]=socYr(d.id,d.s)+(+d.d);render()},
 sfYrGo(d){sfStore();U.sfY+=+d.d;sfPaint()},
 sfCopy(){sfStore();const p=U.sfD[U.sfY-1];if(!p){toast('Não há lista em '+(U.sfY-1)+'.');return}U.sfD[U.sfY]=JSON.parse(JSON.stringify(p));sfPaint();toast('Copiado de '+(U.sfY-1)+'.')},
 sfNew(){const frm=$('#frm'),c=U.sfCtx,ch=chById(c.chId),nm=(frm.elements['f_name'].value||'').trim();
  if(!nm){toast('Escreva o nome da sociedade primeiro.');return}
  sfStore();let s=c.sid?ch.societies.find(x=>x.id===c.sid):null;
  if(s){s.name=nm;s.yrs=U.sfD;socMirror(s)}else{s={id:'s'+uid(),name:nm,yrs:U.sfD};socMirror(s);ch.societies.push(s)}
  U.sy=U.sy||{};U.sy[socYkey(c.chId,s.id)]=U.sfY;save();A.newLeader({id:c.chId,s:s.id})},
 newLeader(d){U.leadCtx={chId:d.id,sid:d.s};const ch=chById(d.id),s=ch.societies.find(x=>x.id===d.s);contactForm(null,{igrejaId:d.id,cidade:ch.city,estado:ch.state},nid=>{const y=socYr(d.id,d.s);s.yrs=s.yrs||{};const e=s.yrs[y]||(s.yrs[y]={leaders:[],roles:{}});e.leaders.push(nid);e.roles[nid]='';socMirror(s);U.chid=d.id;goV('igrejas');U.cid=null})},
 sugLeader(d){const L=U.leadCtx;U.leadCtx=null;closeM();const ch=L&&chById(L.chId),x=ch&&ch.societies.find(y=>y.id===L.sid);if(!x){A.selP({id:d.id});return}
  const y=socYr(L.chId,L.sid);x.yrs=x.yrs||{};const e=x.yrs[y]||(x.yrs[y]={leaders:[],roles:{}});if(!e.leaders.includes(d.id))e.leaders.push(d.id);if(e.roles[d.id]===undefined)e.roles[d.id]='';socMirror(x);
  save();U.chid=L.chId;goV('igrejas');societyForm(L.chId,L.sid);toast('Adicionado. Escreva o cargo e salve.')},
 depAdd(){const box=$('#depBox'),ch=box&&chById(box.dataset.ch);if(!ch||!(ch.societies||[]).length){toast('Esta igreja ainda não tem sociedade. Crie uma logo abaixo.');return}
  const rs=box.querySelectorAll('.dprow'),last=rs.length&&rs[rs.length-1].querySelector('[name=dpy]').value;
  $('#dpRows').insertAdjacentHTML('beforeend',depRow(ch,ch.societies[0].id,'Membro',last||CY()))}
});


/* ================= ATUALIZAÇÃO 13 · parte 2: dados, Frentes, automações ================= */
const DEVK='elo.dev';
const DEV=()=>{try{return JSON.parse(localStorage.getItem(DEVK)||'{}')}catch(e){return{}}};
const DEVS=o=>{try{localStorage.setItem(DEVK,JSON.stringify(o))}catch(e){}};
const devGet=(k,d)=>{const o=DEV();return o[k]===undefined?d:o[k]};
const devSet=(k,v)=>{const o=DEV();o[k]=v;DEVS(o)};
const FRPAL=['#7BB6E0','#F2A7B8','#8FD0A8','#C9B5EA','#F5C97A','#F4A987','#9FD4D0','#E8A0D0'];
function frDefaults(){return[
 {id:'fr_contato',name:'Manter contato',color:'#7BB6E0',time:'09:00',dur:15,al:[]},
 {id:'fr_aniv',name:'Aniversários e datas',color:'#F2A7B8',time:'09:00',dur:15,al:[{id:'a1',m:0}]},
 {id:'fr_ofertas',name:'Ofertas e agradecimentos',color:'#8FD0A8',time:'10:00',dur:15,al:[{id:'a2',m:0}]},
 {id:'fr_outros',name:'Pessoal/Outros',color:'#C9B5EA',time:'14:00',dur:30,al:[]}]}
function auDefaults(){return[
 {id:'au_aniv',def:1,trig:'aniv',name:'Parabenizar aniversário da pessoa',on:1,frente:'fr_aniv',type:'Ligar',purpose:'Parabenizar',time:'',dur:15,off:0,desc:'Ligar para dar parabéns: aniversário de {nome}.',resp:''},
 {id:'au_anivC',def:1,trig:'anivConjuge',name:'Parabenizar aniversário do cônjuge',on:1,frente:'fr_aniv',type:'Ligar',purpose:'Parabenizar',time:'',dur:15,off:0,desc:'Ligar para dar parabéns: aniversário de {conjuge}.',resp:''},
 {id:'au_anivCas',def:1,trig:'anivCasamento',name:'Parabenizar aniversário de casamento',on:1,frente:'fr_aniv',type:'Ligar',purpose:'Parabenizar',time:'',dur:15,off:0,desc:'Ligar para dar parabéns: aniversário de casamento ({nome} e {conjuge}).',resp:''},
 {id:'au_gift',def:1,trig:'gift',name:'Agradecer oferta recebida',on:1,frente:'fr_ofertas',type:'Agradecer',purpose:'Agradecer',time:'',dur:15,off:0,desc:'Agradecer a oferta de {valor}.',resp:''},
 {id:'au_freq',def:1,trig:'freq',name:'Retorno periódico (contato regular)',on:1,frente:'fr_contato',type:'',purpose:'Manter contato',time:'',dur:15,off:0,desc:'',resp:''}]}
const TRIG_PT={aniv:'Aniversário da pessoa',anivConjuge:'Aniversário do cônjuge',anivCasamento:'Aniversário de casamento',gift:'Oferta registrada',freq:'Contato regular'};
function rrDefaults(){return[
 {id:'r_eu',name:'Eu (quem usa o aparelho)',kind:'eu'},
 {id:'r_julio',name:'Julio',kind:'fixed',v:'Julio'},
 {id:'r_raquel',name:'Raquel',kind:'fixed',v:'Raquel'},
 {id:'r_dois',name:'Os Dois',kind:'fixed',v:'Os Dois'},
 {id:'r_raq_mul',name:'Raquel para Mulheres',kind:'gender',f:'Raquel',m:'Julio',d:'Julio'},
 {id:'r_jul_hom',name:'Julio para Homens',kind:'gender',f:'Raquel',m:'Julio',d:'Julio'}]}
const DUR_DEF={'Ligar':15,'WhatsApp':15,'E-mail':15,'Carta/Email':15,'Mensagem Facebook':15,'Agradecer':15,'Encontro':60};
const durOf=type=>+((S.taskDur||{})[type])||DUR_DEF[type]||30;
const frById=id=>(S.frentes||[]).find(f=>f.id===id);
const frOf=t=>frById(t.frente)||frById('fr_outros')||(S.frentes||[])[0]||{name:'',color:'#C9B5EA',al:[]};
function frForOld(t){
 const a=String(t.auto||'');
 if(a.startsWith('bday'))return'fr_aniv';if(a.startsWith('gift'))return'fr_ofertas';if(a==='freq')return'fr_contato';
 const p=nrmG(t.purpose);if(p==='parabenizar')return'fr_aniv';if(p==='agradecer')return'fr_ofertas';if(p==='manter contato')return'fr_contato';return'fr_outros'}
function migrateA13(){
 socReconcile();
 if(!S.frentes)S.frentes=frDefaults();
 if(!S.autos)S.autos=auDefaults();
 if(!S.respRules)S.respRules=rrDefaults();
 if(!S.respSel)S.respSel='r_julio';
 if(!S.taskDur)S.taskDur={};
 if(!S.series)S.series=[];
 if(!S.responsaveis.includes('Os Dois'))S.responsaveis.push('Os Dois');
 if((S.meta.fv||0)<6){
  S.tasks.forEach(t=>{
   if(!t.frente)t.frente=frForOld(t);
   if(!t.dur)t.dur=durOf(t.type);
   if(t.rec&&!t.auto&&!t.ser){const k=t.rec==='Semanal'?'weekly':t.rec==='Mensal'?'monthly':'yearly',sid='sr'+uid();
    S.series.push({id:sid,rep:{k,n:1,days:k==='weekly'?[wdOf(t.date)]:[],until:''},start:t.date,skip:[],tpl:{}});t.ser=sid;t.od=t.date;delete t.rec}});
  S.events.forEach(e=>{if(!e.dur)e.dur=60;if(!e.frente)e.frente='fr_outros'});
  const bas=S.fields.basico;if(bas&&!bas.some(f=>f.k==='genero')){const i=bas.findIndex(f=>f.k==='conjuge');bas.splice(i>=0?i+1:bas.length,0,fld('genero','Gênero','select',{opts:['Feminino','Masculino']}))}
  S.meta.fv=6}
 frSync();ensureSeries()}
/* uma Frente nasce com cada campanha */
function frSync(){
 (S.campaigns||[]).forEach((k,i)=>{
  if(!k.frenteId||!frById(k.frenteId)){const f={id:'fr_'+k.id,name:k.name,color:FRPAL[(i+4)%FRPAL.length],time:'09:00',dur:30,al:[],camp:k.id};if(!frById(f.id))S.frentes.push(f);k.frenteId=f.id}
  else{const f=frById(k.frenteId);if(f.camp===k.id&&f.name!==k.name)f.name=k.name}})}
function save(){frSync();socReconcile();if(!S||!Vault.isOpen())return;clearTimeout(saveT);saveT=setTimeout(flush,250);pushSoon()}

/* --- responsável das tarefas automáticas --- */
function genderOf(c){const g=nrmG(c&&c.genero);return g.startsWith('f')?'f':g.startsWith('m')?'m':''}
function respFor(au,c){
 const id=(au&&au.resp)||S.respSel,r=(S.respRules||[]).find(x=>x.id===id)||{kind:'fixed',v:'Julio'};
 if(r.kind==='eu')return me()||'Julio';
 if(r.kind==='gender'){const g=genderOf(c);return g==='f'?(r.f||'Julio'):g==='m'?(r.m||'Julio'):(r.d||'Julio')}
 return r.v||'Julio'}
const tmin=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
const hhmm=n=>z(Math.floor(n/60)%24)+':'+z(n%60);
/* primeiro horário livre do dia, a partir do horário padrão da Frente */
function freeSlot(date,time,dur,ignoreId){
 const st=tmin(time);if(st===null)return'';
 const busy=S.tasks.filter(t=>t.date===date&&t.time&&t.id!==ignoreId&&!t.done).map(t=>[tmin(t.time),tmin(t.time)+(+t.dur||30)]).concat(S.events.filter(e=>e.date===date&&e.time).map(e=>[tmin(e.time),tmin(e.time)+(+e.dur||60)]));
 let s=st;const lim=21*60;
 for(let i=0;i<60&&s<lim;i++){if(!busy.some(b=>s<b[1]&&s+dur>b[0]))return hhmm(s);s+=15}
 return hhmm(st)}
const alCopy=f=>(f.al||[]).map(a=>({id:'a'+uid(),m:a.m}));
function autoFields(au,c,date,old){
 const fr=frById(au.frente)||frById('fr_outros')||{},dur=+au.dur||+fr.dur||15;
 const r={frente:fr.id||au.frente,dur,resp:respFor(au,c)};
 if(old&&(old.title||old.msg))['title','msg','desc'].forEach(k=>{if(old[k]!==undefined)r[k]=old[k]});
 if(old&&old.time!==undefined&&old.frente){r.time=old.time;r.dur=old.dur||dur;r.resp=old.resp||r.resp;r.al=old.al||alCopy(fr)}
 else{r.time=freeSlot(date,au.time||fr.time||'',dur);r.al=alCopy(fr)}
 return r}
const fillTpl=(s,c,o={})=>String(s||'').replace(/\{nome\}/g,nmS(c).split(' ')[0]).replace(/\{conjuge\}/g,cjS(c)||'cônjuge').replace(/\{valor\}/g,o.valor||'').replace(/\s+\./g,'.');
function autosOf(trig){return(S.autos||[]).filter(a=>a.trig===trig&&a.on)}
const auSuf=au=>au.def?'':':'+au.id;
function syncDates(c){
 const old={};S.tasks.forEach(t=>{if(t.contactId===c.id&&String(t.auto||'').startsWith('bday')&&!t.done)old[t.id]=t});
 S.tasks=S.tasks.filter(t=>!(t.contactId===c.id&&String(t.auto||'').startsWith('bday')&&!t.done));
 const nm=nmS(c).split(' ')[0];
 [['aniv','aniversário de '+nm],['anivConjuge','aniversário de '+(cjS(c)||'cônjuge')],['anivCasamento','aniversário de casamento ('+nm+(cjS(c)?' e '+cjS(c):'')+')']].forEach(([k,label])=>{
  const v=c[k];if(!v)return;
  {const _sp=spOf(c);if(_sp&&(k==='anivConjuge'||(k==='anivCasamento'&&c.id>_sp.id)))return}
  autosOf(k).forEach(au=>{
   let y=new Date().getFullYear(),d=bdDay(v,au,y);if(d<TODAY)d=bdDay(v,au,++y);
   const bx=bdOff(c,k+auSuf(au),v);if(bx==='*')return;while(bx&&d<=bx)d=bdDay(v,au,++y);
   const id='bd:'+c.id+':'+k+':'+d+auSuf(au);
   const t=Object.assign({id,contactId:c.id,date:d,type:au.type||'Ligar',purpose:au.purpose||'Parabenizar',desc:fillTpl(au.desc,c)||('Ligar para dar parabéns: '+label+'.'),done:false,rec:'Anual',auto:'bday:'+k},autoFields(au,c,d,old[id]));
   addAuto(t)})})}
function giftTask(g){
 if(!g.contactId)return false;if(isUnk(g.contactId))return false;
 const c=cById(g.contactId)||{};
 autosOf('gift').forEach(au=>{const d=nextOk(addDI(TODAY,+au.off||0));
  addAuto(Object.assign({id:'gf:'+g.id+auSuf(au),contactId:g.contactId,date:d,type:au.type||'Agradecer',purpose:au.purpose||'Agradecer',desc:fillTpl(au.desc,c,{valor:R$(g.amount)}),done:false,rec:'',auto:'gift:'+g.id},autoFields(au,c,d)))})}
function mkFreq(c,d,f,old){
 const au=autosOf('freq')[0];if(!au)return;
 addAuto(Object.assign({id:'fq:'+c.id+':'+d,contactId:c.id,date:d,type:f.type||'WhatsApp',purpose:au.purpose||'Manter contato',desc:f.desc||au.desc||'Oi, como você está?',done:false,rec:'',auto:'freq'},autoFields(au,c,d,old)))}
function schedule(c,balanced){
 const old={};S.tasks.forEach(t=>{if(t.contactId===c.id&&t.auto==='freq'&&!t.done)old[t.id]=t});
 S.tasks=S.tasks.filter(t=>!(t.contactId===c.id&&t.auto==='freq'&&!t.done));
 const f=c.freq,ds=planDates(c,balanced,loadMap(),{base:S.tasks.filter(t=>t.contactId===c.id&&t.auto==='freq'&&t.done).length+fqSkips(f).filter(d=>d<TODAY&&dGap(d,addD(1))>.75*fqStep(f)).length});
 ds.forEach(d=>mkFreq(c,d,c.freq,old['fq:'+c.id+':'+d]));
 /* contato regular que já terminou: o que ainda não foi feito continua na lista */
 if(!ds.length&&f.ends==='on'&&f.endDate&&f.endDate<=TODAY)Object.values(old).forEach(addAuto);
 c.freq.mode=balanced?'balanced':'exact';return ds}
function extendFreq(c){
 const f=c.freq;if(!f||!f.mode)return 0;
 const all=S.tasks.filter(t=>t.contactId===c.id&&t.auto==='freq');
 const last=all.map(t=>t.date).sort().pop();
 if(last&&last>=addD(90))return 0;
 if(f.ends==='on'&&f.endDate&&last&&last>=f.endDate)return 0;
 const sk=fqSkips(f);if(f.ends==='after'&&+f.endCount&&all.length+sk.length>=+f.endCount)return 0;
 const bal=f.mode==='balanced';
 const ds=last?planDates(c,bal,loadMap(),{after:last,base:all.length+sk.filter(d=>d<=last).length}):planDates(c,bal,loadMap(),{base:0});
 ds.forEach(d=>mkFreq(c,d,f));
 return ds.length}

/* --- séries de tarefas que se repetem (instâncias reais, ids fixos: os dois aparelhos geram o mesmo) --- */
const SER_AHEAD=75;
function repDates(rep,start,from,to){
 if(rep.k==='nth')return nthDates(rep,start,from,to);
 const out=[],n=Math.max(1,+rep.n||1);let d=start,guard=0;
 const lim=rep.until&&rep.until<to?rep.until:to;
 const sd=new Date(start+'T12:00');
 while(d<=lim&&guard++<4000){
  if(d>=from){
   if(rep.k==='daily'){if(Math.round((new Date(d+'T12:00')-sd)/864e5)%n===0)out.push(d)}
   else if(rep.k==='weekdays'){const w=wdOf(d);if(w>=1&&w<=5)out.push(d)}
   else if(rep.k==='weekly'){const days=(rep.days&&rep.days.length)?rep.days:[sd.getDay()],wk=Math.floor((Math.round(new Date(d+'T12:00')/864e5)-(Math.round(sd/864e5)-sd.getDay()))/7);if(days.includes(wdOf(d))&&wk%n===0)out.push(d)}
   else if(rep.k==='monthly'){const dm=new Date(d+'T12:00'),mm=(dm.getFullYear()-sd.getFullYear())*12+dm.getMonth()-sd.getMonth(),want=Math.min(sd.getDate(),new Date(dm.getFullYear(),dm.getMonth()+1,0).getDate());if(mm>=0&&mm%n===0&&dm.getDate()===want)out.push(d)}
   else if(rep.k==='yearly'){const dm=new Date(d+'T12:00');let want=sd.getDate();if(sd.getMonth()===1&&want===29&&dm.getMonth()===1&&new Date(dm.getFullYear(),2,0).getDate()===28)want=28;if(dm.getMonth()===sd.getMonth()&&dm.getDate()===want&&(dm.getFullYear()-sd.getFullYear())%n===0)out.push(d)}}
  d=addDI(d,1)}
 return out}
function ensureSeries(to){
 if(!S.series||!S.series.length)return 0;let made=0;to=to||addD(SER_AHEAD);
 S.series.forEach(s=>{
  const have=new Set(S.tasks.filter(t=>t.ser===s.id).map(t=>t.od||t.date));
  const from=s.start>addD(-14)?s.start:addD(-14);
  repDates(s.rep,s.start,from,to).forEach(d=>{
   if(have.has(d)||(s.skip||[]).includes(d))return;
   const tp=s.tpl||{};S.tasks.push(Object.assign({id:'sr:'+s.id+':'+d,done:false,date:d,od:d,ser:s.id},JSON.parse(JSON.stringify(tp)),{date:d,od:d,ser:s.id,done:false}));made++})});
 return made}
const serOf=t=>t&&t.ser&&(S.series||[]).find(s=>s.id===t.ser);
const repLabel=r=>{if(!r||!r.k)return'';if(r.k==='nth')return nthLabel(r);const n=+r.n||1;return {daily:n>1?'A cada '+n+' dias':'Todo dia',weekdays:'Só dias úteis',weekly:(n>1?'A cada '+n+' semanas':'Toda semana')+(r.days&&r.days.length?' ('+r.days.map(d=>WD[d]).join(', ')+')':''),monthly:n>1?'A cada '+n+' meses':'Todo mês',yearly:'Todo ano'}[r.k]||''};


/* ================= ATUALIZAÇÃO 13 · parte 3: formulários, alarmes por tarefa, aba Frentes ================= */
const AL_PRE=[['Na hora',0],['10 min antes',10],['1 hora antes',60],['1 dia antes',1440],['1 semana antes',10080]];
const alLabel=m=>{m=+m;if(!m)return'Na hora';if(m%10080===0)return (m/10080)+(m/10080>1?' semanas':' semana')+' antes';if(m%1440===0)return (m/1440)+(m/1440>1?' dias':' dia')+' antes';if(m%60===0)return (m/60)+(m/60>1?' horas':' hora')+' antes';return m+' min antes'};
function alRow(m){m=+m||0;let u='min',v=m;if(m&&m%10080===0){u='sem';v=m/10080}else if(m&&m%1440===0){u='dia';v=m/1440}else if(m&&m%60===0){u='h';v=m/60}
 return `<div class="row alrow" style="margin:3px 0;flex-wrap:nowrap;gap:6px"><input type="number" min="0" name="alv" value="${v}" style="width:70px"><select name="alu" style="flex:1">${[['min','minutos antes'],['h','horas antes'],['dia','dias antes'],['sem','semanas antes']].map(x=>`<option value="${x[0]}"${x[0]===u?' selected':''}>${x[1]}</option>`).join('')}</select><button type="button" class="ib sm" data-a="alDel" aria-label="Tirar alarme">${ic('trash')}</button></div>`}
function alEd(list,id='alBox'){return `<div class="fld full" style="margin-top:10px"><label>Alarmes (avisos)</label><div id="${id}">${(list||[]).map(a=>alRow(a.m)).join('')}</div><div class="row" style="gap:6px;margin-top:4px">${AL_PRE.map(p=>`<button type="button" class="chip alp" data-a="alAdd" data-m="${p[1]}">+ ${p[0]}</button>`).join('')}<button type="button" class="chip alp" data-a="alAdd" data-m="-1">+ Outro…</button></div><div class="sml mut" style="margin-top:4px">Os alarmes aparecem nos dois aparelhos; silenciar em um não silencia o outro.</div></div>`}
function readAl(frm){const out=[];frm.querySelectorAll('.alrow').forEach(r=>{const v=+r.querySelector('[name=alv]').value||0,u=r.querySelector('[name=alu]').value;const m=v*({min:1,h:60,dia:1440,sem:10080}[u]||1);if(!out.some(a=>a.m===m))out.push({id:'a'+uid(),m})});return out.sort((a,b)=>a.m-b.m)}
const DOWL=['D','S','T','Q','Q','S','S'];
function repEd(rep){
 rep=rep||{};const k=rep.k||'';let sel='none';
 if(k==='daily')sel=(+rep.n||1)>1?'custom':'daily';else if(k==='weekdays')sel='weekdays';else if(k==='weekly')sel=((+rep.n||1)>1)?'custom':'weekly';else if(k==='monthly')sel=(+rep.n||1)>1?'custom':'monthly';else if(k==='yearly')sel='yearly';
 const cu=k==='weekly'?'sem':k==='monthly'?'mes':'dia';
 return `<div class="fld full" style="margin-top:10px"><label>Repetir</label><select name="rp" data-c="rpSel">${[['none','Não repete'],['daily','Todo dia'],['weekly','Toda semana'],['weekdays','Só dias úteis (seg a sex)'],['monthly','Todo mês'],['yearly','Todo ano'],['custom','Personalizado…']].map(o=>`<option value="${o[0]}"${o[0]===sel?' selected':''}>${o[1]}</option>`).join('')}</select>
 <div id="rpWk" style="margin-top:6px;display:none"><span class="sml mut">Nos dias:</span> ${DOWL.map((l,i)=>`<label class="chk" style="margin-right:6px"><input type="checkbox" name="rpd" value="${i}"${(rep.days||[]).includes(i)?' checked':''}> ${WD[i]}</label>`).join('')}</div>
 <div id="rpCu" style="margin-top:6px;display:none" class="row"><span class="sml mut">A cada</span><input type="number" min="1" name="rpn" value="${+rep.n||1}" style="width:64px"><select name="rpu"><option value="dia"${cu==='dia'?' selected':''}>dias</option><option value="sem"${cu==='sem'?' selected':''}>semanas</option><option value="mes"${cu==='mes'?' selected':''}>meses</option></select></div>
 <div id="rpUn" style="margin-top:6px;display:none" class="row"><span class="sml mut">Termina em (opcional)</span><input type="date" name="rpe" value="${esc(rep.until||'')}"></div></div>`}
function repToggle(frm){
 const sel=frm.elements['rp'];if(!sel)return;const v=sel.value;
 const set=(id,on)=>{const e=frm.querySelector('#'+id);if(e)e.style.display=on?'':'none'};
 set('rpWk',v==='weekly'||(v==='custom'&&frm.elements['rpu']&&frm.elements['rpu'].value==='sem'));set('rpCu',v==='custom');set('rpUn',v!=='none')}
function readRep(frm,date){
 const v=frm.elements['rp'].value;if(v==='none')return null;
 const until=(frm.elements['rpe']&&frm.elements['rpe'].value)||'';
 const days=[...frm.querySelectorAll('[name=rpd]:checked')].map(x=>+x.value);
 if(v==='custom'){const n=Math.max(1,+frm.elements['rpn'].value||1),u=frm.elements['rpu'].value;return {k:u==='sem'?'weekly':u==='mes'?'monthly':'daily',n,days:u==='sem'?(days.length?days:[wdOf(date)]):[],until}}
 if(v==='weekly')return{k:'weekly',n:1,days:days.length?days:[wdOf(date)],until};
 return{k:v,n:1,days:[],until}}
function frOpts(){return (S.frentes||[]).map(f=>({v:f.id,l:f.name}))}
const respOpts=()=>(S.responsaveis||[]).map(x=>({v:x,l:x}));
function wireTaskForm(frm,fixedAl){
 const upd=()=>repToggle(frm);['rp','rpu'].forEach(n=>{const e=frm.elements[n];if(e)e.onchange=upd});upd();
 const ty=frm.elements['f_type'],du=frm.elements['f_dur'],fr=frm.elements['f_frente'];
 if(ty&&du)ty.onchange=()=>{if(!frm.dataset.dur)du.value=durOf(ty.value)};
 if(du)du.oninput=()=>{frm.dataset.dur='1'};
 if(fr&&!fixedAl)fr.onchange=()=>{const f=frById(fr.value);if(!f)return;const box=frm.querySelector('#alBox');if(box)box.innerHTML=(f.al||[]).map(a=>alRow(a.m)).join('');if(f.time&&!frm.elements['f_time'].value)frm.elements['f_time'].value=f.time;if(f.dur&&!frm.dataset.dur)du.value=f.dur}}
function conflicts(date,time,dur,ignoreId){
 const st=tmin(time);if(st===null)return[];const en=st+(+dur||30);
 const L=[];S.tasks.forEach(t=>{if(t.date===date&&t.time&&!t.done&&t.id!==ignoreId&&tmin(t.time)<en&&tmin(t.time)+(+t.dur||30)>st)L.push(t)});
 S.events.forEach(e=>{if(e.date===date&&e.time&&!e.done&&e.id!==ignoreId&&tmin(e.time)<en&&tmin(e.time)+(+e.dur||60)>st)L.push(e)});return L}
function taskDefs(){return [{k:'title',label:'Título da tarefa',type:'text',full:1},{k:'contactId',label:'Parceiro ou contato (vazio = envio em massa)',type:'select',src:'contacts'},{k:'frente',label:'Frente',type:'select',opts:frOpts()},{k:'resp',label:'Responsável',type:'select',opts:respOpts()},{k:'type',label:'Canal',type:'select',src:'taskTypes'},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'date',label:'Dia',type:'date'},{k:'time',label:'Hora',type:'time'},{k:'dur',label:'Duração (minutos)',type:'number'},{k:'desc',label:'Descrição (contexto e por que fazer)',type:'textarea'},{k:'msg',label:'Mensagem pronta (só o texto a enviar)',type:'msgt'}]}
function taskForm(id,preset={}){
 const t=id?S.tasks.find(x=>x.id===id):null;
 const base=t?Object.assign({},t,tkForm(t),preset.__v||{}):Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],resp:me(),frente:(preset.frente||'fr_outros')},preset);
 if(!t){const f=frById(base.frente);if(!base.dur)base.dur=durOf(base.type);if(!base.time)base.time=freeSlot(base.date,(f&&f.time)||'09:00',+base.dur)}
 const s=t&&serOf(t),al=t?(t.al||[]):(preset.al||alCopy(frById(base.frente)||{}));
 openForm({title:t?'Editar tarefa':'Nova tarefa',vals:base,defs:taskDefs(),extra:repEd(s?s.rep:null)+alEd(al),saveLabel:'Salvar',
  save:(v,frm)=>{
   if(!v.date||!v.time){toast('Toda tarefa precisa de dia e hora.');setTimeout(()=>taskForm(id,t?{__v:v}:Object.assign({},preset,v,{al:readAl(frm)})),120);return}
   if(t)tkDiff(t,v);
   v.dur=Math.max(5,+v.dur||durOf(v.type));v.al=readAl(frm);const rep=readRep(frm,v.date);
   saveTaskA13(t,v,rep);
   if(!t&&preset.__pray)setTimeout(()=>prAskTask(v,preset.__pray),0)},
  del:t?()=>{askDelTask(t)}:null});
 wireTaskForm($('#frm'));
 /* cancelou a tarefa, mas também tinha marcado o pedido de oração: abre o pedido */
 if(!t&&preset.__pray)document.querySelectorAll('#modal [data-a=closeM]').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>prForm(null,preset.__pray),0)));
 if(t&&t.dur&&$('#frm'))$('#frm').dataset.dur='1'}
function saveTaskA13(t,v,rep){
 const cf=conflicts(v.date,v.time,v.dur,t&&t.id);
 if(t){
  const s=serOf(t);
  if(s&&rep){ // série: pergunta o alcance
   askScope('Aplicar a quais ocorrências?',[['this','Só esta'],['next','Esta e as seguintes'],['all','Todas']],sc=>applySeriesEdit(t,s,v,rep,sc));return}
  if(s&&!rep){applySeriesEdit(t,s,v,null,'this');return}
  if(!s&&rep){Object.assign(t,v);makeSeries(t,rep);commit();toast('Série criada.');return}
  Object.assign(t,v);commit()}
 else{const n=Object.assign({id:uid(),done:false},v);S.tasks.push(n);if(rep)makeSeries(n,rep);commit()}
 if(cf.length)toast('Atenção: sobrepõe '+cf.length+' compromisso(s) neste horário.')}
function makeSeries(t,rep){
 const sid='sr'+uid(),tpl={contactId:t.contactId||'',type:t.type,purpose:t.purpose||'',desc:t.desc||'',time:t.time,dur:t.dur,resp:t.resp||'',frente:t.frente,al:t.al||[]};
 S.series.push({id:sid,rep,start:t.date,skip:[],tpl});t.ser=sid;t.od=t.date;ensureSeries()}
function askScope(title,opts,cb){
 const d=$('#dlg');d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>${esc(title)}</b></div><div class="stack" style="margin:10px 0">${opts.map(o=>`<button class="btn soft scp" data-k="${o[0]}">${o[1]}</button>`).join('')}</div><div class="sh-f"><span class="sp"></span><button class="btn ghost" data-a="closeD">Cancelar</button></div></div>`;d.classList.add('on');
 d.querySelectorAll('.scp').forEach(b=>b.onclick=()=>{closeD();cb(b.dataset.k)})}
const SERF=['contactId','title','type','purpose','desc','msg','time','dur','resp','frente','al'];
function futureInst(s,from){return S.tasks.filter(t=>t.ser===s.id&&!t.done&&(t.od||t.date)>=from)}
function applySeriesEdit(t,s,v,rep,sc){
 const od=t.od||t.date,tplOf=x=>{const o={};SERF.forEach(k=>{o[k]=x[k]});return o};
 if(sc==='this'){Object.assign(t,v);if(!rep){}commit();return}
 if(sc==='all'){
  const shift=Math.round((new Date(v.date+'T12:00')-new Date(t.date+'T12:00'))/864e5);
  const tp=tplOf(v);Object.assign(s.tpl,tp);if(rep)s.rep=rep;
  if(shift){s.start=addDI(s.start,shift);if(s.rep.k==='weekly')s.rep.days=(s.rep.days||[]).map(d=>((d+shift)%7+7)%7)}
  S.tasks=S.tasks.filter(x=>!(x.ser===s.id&&!x.done&&x.id!==t.id));
  Object.assign(t,v,{od:t.od||t.date});S.tasks.forEach(x=>{if(x.ser===s.id&&x.id!==t.id&&x.done){}});
  ensureSeries();commit();return}
 // esta e as seguintes: encerra a série no dia anterior e abre outra
 s.until=undefined;const prev=addDI(od,-1);
 const nid='sr'+uid(),r2=rep||s.rep,tp=tplOf(v);
 const oldRep=JSON.parse(JSON.stringify(s.rep));
 S.tasks=S.tasks.filter(x=>!(x.ser===s.id&&!x.done&&(x.od||x.date)>=od&&x.id!==t.id));
 if(prev<s.start){S.series=S.series.filter(x=>x.id!==s.id);t.ser=nid}else{s.rep=Object.assign({},oldRep,{until:prev});t.ser=nid}
 S.series.push({id:nid,rep:Object.assign({},r2,{until:(rep?rep.until:oldRep.until)||''}),start:v.date,skip:[],tpl:tp});
 Object.assign(t,v,{ser:nid,od:v.date});ensureSeries();commit()}
function askDelTask(t){
 const s=serOf(t);
 if(!s){ask('Apagar esta tarefa?',()=>{rmTask(t.id);commit()});return}
 askScope('Apagar tarefa que se repete',[['this','Só esta'],['next','Esta e as seguintes'],['all','Todas']],sc=>{
  const od=t.od||t.date;
  if(sc==='this'){(s.skip=s.skip||[]).push(od);rmTask(t.id)}
  else if(sc==='next'){S.tasks=S.tasks.filter(x=>!(x.ser===s.id&&!x.done&&(x.od||x.date)>=od));const prev=addDI(od,-1);if(prev<s.start)S.series=S.series.filter(x=>x.id!==s.id);else s.rep.until=prev}
  else{S.tasks=S.tasks.filter(x=>!(x.ser===s.id&&!x.done));S.series=S.series.filter(x=>x.id!==s.id)}
  commit()})}
function rmTask(id){const t=S.tasks.find(x=>x.id===id);if(t)U.undo={k:'task',v:JSON.parse(JSON.stringify(t))};S.tasks=S.tasks.filter(x=>x.id!==id)}

/* --- compromisso (evento) com duração, frente e alarmes --- */
function eventForm(id,preset={}){
 const e=id?S.events.find(x=>x.id===id):null;
 const base=e?Object.assign({},e):Object.assign({date:U.calDay||TODAY,kind:'Zoom',dur:60,frente:'fr_outros'},preset);
 openForm({title:e?'Editar compromisso':'Novo compromisso',vals:base,
  defs:[{k:'title',label:'Título',type:'text',full:1},{k:'frente',label:'Frente',type:'select',opts:frOpts()},{k:'date',label:'Dia',type:'date'},{k:'time',label:'Hora',type:'time'},{k:'dur',label:'Duração (minutos)',type:'number'},{k:'kind',label:'Tipo',type:'select',opts:['Zoom','Visita','Reunião','Culto','Outro']},{k:'contactId',label:'Parceiro ou contato',type:'select',src:'contacts'},{k:'churchId',label:'Igreja',type:'select',src:'churches'},{k:'place',label:'Local ou link',type:'text'},{k:'notes',label:'Notas',type:'textarea'}],
  extra:alEd(e?(e.al||[]):alCopy(frById(base.frente)||{})),
  save:(v,frm)=>{if(!v.date||!v.time){toast('Todo compromisso precisa de dia e hora.');return}v.dur=Math.max(5,+v.dur||60);v.al=readAl(frm);const cf=conflicts(v.date,v.time,v.dur,e&&e.id);if(e)Object.assign(e,v);else S.events.push(Object.assign({id:uid()},v));commit();if(cf.length)toast('Atenção: sobrepõe '+cf.length+' compromisso(s).')},
  del:e?()=>{U.undo={k:'event',v:JSON.parse(JSON.stringify(e))};S.events=S.events.filter(x=>x.id!==id);commit()}:null});
 const fr=$('#frm').elements['f_frente'];if(fr)fr.onchange=()=>{const f=frById(fr.value);const box=$('#alBox');if(f&&box)box.innerHTML=(f.al||[]).map(a=>alRow(a.m)).join('')}}

/* --- Configurações › Frentes --- */
const RESP_KIND={eu:'Quem usa o aparelho',fixed:'Pessoa fixa',gender:'Depende do gênero do contato'};
function frForm(id){
 const f=id?frById(id):null;
 openForm({title:f?'Editar Frente':'Nova Frente',vals:f||{color:FRPAL[(S.frentes||[]).length%FRPAL.length],time:'09:00',dur:30},
  defs:[{k:'name',label:'Nome',type:'text',full:1},{k:'color',label:'Cor',type:'color'},{k:'time',label:'Hora padrão',type:'time'},{k:'dur',label:'Duração padrão (min)',type:'number'}],
  extra:alEd(f?f.al:[]),
  save:(v,frm)=>{if(!v.name.trim()){toast('Dê um nome.');return}const o={name:v.name.trim(),color:v.color||'#7BB6E0',time:v.time||'',dur:Math.max(5,+v.dur||30),al:readAl(frm)};if(f)Object.assign(f,o);else S.frentes.push(Object.assign({id:'fr_'+uid()},o));commit()},
  del:f?()=>{if(f.camp){toast('Esta Frente pertence a uma campanha; apague a campanha primeiro.');return}S.frentes=S.frentes.filter(x=>x.id!==id);S.tasks.forEach(t=>{if(t.frente===id)t.frente='fr_outros'});S.events.forEach(t=>{if(t.frente===id)t.frente='fr_outros'});commit()}:null})}
function auForm(id){
 const a=id?S.autos.find(x=>x.id===id):null;
 openForm({title:a?'Editar automação':'Nova automação',vals:a||{on:1,trig:'aniv',frente:'fr_aniv',type:'Ligar',purpose:'Parabenizar',dur:15,off:0,desc:'',time:''},
  defs:[{k:'name',label:'Nome da automação',type:'text',full:1},{k:'trig',label:'Quando acontece',type:'select',opts:Object.keys(TRIG_PT).map(k=>({v:k,l:TRIG_PT[k]}))},{k:'on',label:'Ligada',type:'check'},{k:'frente',label:'Frente da tarefa',type:'select',opts:frOpts()},{k:'type',label:'Canal (vazio = o do contato)',type:'select',src:'taskTypes'},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'time',label:'Hora (vazio = a da Frente)',type:'time'},{k:'dur',label:'Duração (min)',type:'number'},{k:'off',label:'Dias de diferença (ex.: -1 = um dia antes)',type:'number'},{k:'resp',label:'Responsável (vazio = regra geral)',type:'select',opts:S.respRules.map(r=>({v:r.id,l:r.name}))},{k:'desc',label:'Texto da tarefa (use {nome}, {conjuge}, {valor})',type:'textarea',full:1}],
  save:v=>{v.dur=Math.max(5,+v.dur||15);v.off=+v.off||0;if(a)Object.assign(a,v);else S.autos.push(Object.assign({id:'au_'+uid()},v));commit()},
  del:a?()=>{S.autos=S.autos.filter(x=>x.id!==id);commit()}:null})}
function rrForm(id){
 const r=id?S.respRules.find(x=>x.id===id):null;
 openForm({title:r?'Editar regra de responsável':'Nova regra de responsável',vals:r||{kind:'fixed',v:'Julio',f:'Raquel',m:'Julio',d:'Julio'},
  defs:[{k:'name',label:'Nome da regra',type:'text',full:1},{k:'kind',label:'Como funciona',type:'select',opts:Object.keys(RESP_KIND).map(k=>({v:k,l:RESP_KIND[k]}))},{k:'v',label:'Pessoa (se for fixa)',type:'select',opts:respOpts()},{k:'f',label:'Se o contato for mulher',type:'select',opts:respOpts()},{k:'m',label:'Se o contato for homem',type:'select',opts:respOpts()},{k:'d',label:'Se o gênero não estiver preenchido',type:'select',opts:respOpts()}],
  save:v=>{if(!v.name.trim())return;if(r)Object.assign(r,v);else S.respRules.push(Object.assign({id:'r_'+uid()},v));commit()},
  del:r?()=>{if(S.respSel===id)S.respSel='r_julio';S.respRules=S.respRules.filter(x=>x.id!==id);S.autos.forEach(a=>{if(a.resp===id)a.resp=''});commit()}:null})}
function frentesTab(){
 const frs=(S.frentes||[]).map(f=>`<div class="li drow"><i class="frd" style="background:${esc(f.color)}"></i><div class="grow"><b>${esc(f.name)}</b><span class="mut sml">${esc(f.time||'sem hora')} · ${f.dur||30} min${(f.al||[]).length?' · alarmes: '+f.al.map(a=>alLabel(a.m)).join(', '):''}${f.camp?' · campanha':''}</span></div>${ibtn('frEdit','edit','data-id="'+f.id+'"','Editar')}${ibtn('frDup','copy','data-id="'+f.id+'"','Duplicar')}${f.camp?'':ibtn('frDel','trash','data-id="'+f.id+'"','Excluir')}</div>`).join('');
 const aus=(S.autos||[]).map(a=>`<div class="li drow"><label class="chk" title="Ligada"><input type="checkbox" data-c="auOn" data-id="${a.id}"${a.on?' checked':''}></label><div class="grow"><b>${esc(a.name)}</b><span class="mut sml">${TRIG_PT[a.trig]||''} → ${esc((frById(a.frente)||{}).name||'—')}${a.type?' · '+esc(a.type):''} · ${a.dur||15} min${a.off?' · '+(a.off>0?'+':'')+a.off+' dia(s)':''}</span></div>${ibtn('auEdit','edit','data-id="'+a.id+'"','Editar')}${ibtn('auDup','copy','data-id="'+a.id+'"','Duplicar')}${ibtn('auDel','trash','data-id="'+a.id+'"','Excluir')}</div>`).join('');
 const rrs=(S.respRules||[]).map(r=>`<div class="li drow"><label class="chk"><input type="radio" name="rrsel" data-c="rrSel" data-id="${r.id}"${S.respSel===r.id?' checked':''}> <b>${esc(r.name)}</b></label><span class="grow"></span>${ibtn('rrEdit','edit','data-id="'+r.id+'"','Editar')}${ibtn('rrDup','copy','data-id="'+r.id+'"','Duplicar')}${ibtn('rrDel','trash','data-id="'+r.id+'"','Excluir')}</div>`).join('');
 const durs=S.taskTypes.map(t=>`<div class="li drow"><div class="grow"><b>${esc(t)}</b></div><input type="number" min="5" step="5" value="${durOf(t)}" data-c="durSet" data-t="${esc(t)}" style="width:76px"> <span class="mut sml">min</span></div>`).join('');
 return `<div class="stack"><div class="note">Frentes agrupam suas tarefas e compromissos por cor. Cada campanha ganha uma Frente automaticamente.</div>
 <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Frentes</h3>${btn('frNew','+ Nova Frente','','soft sm')}</div>${frs}</div>
 <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Automações de tarefas</h3>${btn('auNew','+ Nova','','soft sm')}</div><div class="sml mut" style="margin:4px 0">Tarefas que o Elo cria sozinho (parabéns, agradecimento, retorno periódico).</div>${aus}</div>
 <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Responsável pelas tarefas automáticas</h3>${btn('rrNew','+ Nova regra','','soft sm')}</div><div class="sml mut" style="margin:4px 0">Marque a regra em uso. Hoje: tudo com ${esc(respFor(null,{}))}.</div>${rrs}</div>
 <div class="card"><h3>Duração padrão por canal</h3><div class="sml mut" style="margin:4px 0">Múltiplos de 15 minutos, mas você pode digitar qualquer valor.</div>${durs}</div></div>`}
Object.assign(A,{
 alAdd(d,e){const b=e.target.closest('#alBox')||document.querySelector('#alBox');const box=document.querySelector('#frm #alBox');if(!box)return;box.insertAdjacentHTML('beforeend',alRow(+d.m<0?30:+d.m))},
 alDel(d,e){const r=e.target.closest('.alrow');if(r)r.remove()},
 frNew(){frForm()},frEdit(d){frForm(d.id)},
 frDup(d){const f=frById(d.id);S.frentes.push(Object.assign(JSON.parse(JSON.stringify(f)),{id:'fr_'+uid(),name:f.name+' (cópia)',camp:undefined}));commit()},
 frDel(d){const f=frById(d.id);ask('Excluir a Frente “'+f.name+'”? As tarefas dela passam para Pessoal/Outros.',()=>{S.frentes=S.frentes.filter(x=>x.id!==d.id);S.tasks.forEach(t=>{if(t.frente===d.id)t.frente='fr_outros'});S.events.forEach(t=>{if(t.frente===d.id)t.frente='fr_outros'});commit()})},
 auNew(){auForm()},auEdit(d){auForm(d.id)},
 auDup(d){const a=S.autos.find(x=>x.id===d.id);S.autos.push(Object.assign(JSON.parse(JSON.stringify(a)),{id:'au_'+uid(),def:0,name:a.name+' (cópia)'}));commit()},
 auDel(d){const a=S.autos.find(x=>x.id===d.id);ask('Excluir a automação “'+a.name+'”? Ela deixa de criar tarefas novas.',()=>{S.autos=S.autos.filter(x=>x.id!==d.id);commit()})},
 rrNew(){rrForm()},rrEdit(d){rrForm(d.id)},
 rrDup(d){const r=S.respRules.find(x=>x.id===d.id);S.respRules.push(Object.assign(JSON.parse(JSON.stringify(r)),{id:'r_'+uid(),name:r.name+' (cópia)'}));commit()},
 rrDel(d){const r=S.respRules.find(x=>x.id===d.id);ask('Excluir a regra “'+r.name+'”?',()=>{if(S.respSel===d.id)S.respSel='r_julio';S.respRules=S.respRules.filter(x=>x.id!==d.id);commit()})},
 editTask(d){taskForm(d.id)},newTask(d){closeM();taskForm(null,d&&d.cid?{contactId:d.cid}:{})},
 delTask(d){const t=S.tasks.find(x=>x.id===d.id);if(t){U.tsel=null;askDelTask(t)}}
});
Object.assign(C,{
 auOn(el){const a=S.autos.find(x=>x.id===el.dataset.id);if(a){a.on=el.checked?1:0;save()}},
 rrSel(el){S.respSel=el.dataset.id;save();render()},
 durSet(el){S.taskDur=S.taskDur||{};S.taskDur[el.dataset.t]=Math.max(5,+el.value||15);save()}
});


/* ================= ATUALIZAÇÃO 13 · parte 4: Agenda › Calendário por hora ================= */
Object.assign(ICO,{copy:'<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',bell:'<path d="M6 8a6 6 0 0 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0"/>',undo:'<path d="M3 7v6h6M3 13a9 9 0 1 1 3 6.7"/>',dots:'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>',snooze:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M5 3l3 2M19 3l-3 2"/>'});
const CALV=[['day','Dia',1],['3d','3 dias',3],['week','Semana',7],['7d','7 dias',7],['custom','Personalizado',0]];
const calView=()=>devGet('calv','week'),calN=()=>Math.min(14,Math.max(2,+devGet('caln',5)||5));
const HHS={c:38,n:54,l:76},HH=()=>HHS[devGet('dens','n')]||54;
const snap15=m=>Math.round(m/15)*15;
const sun0=ds=>addDI(ds,-wdOf(ds));
function calSpan(){const v=calView(),a=U.calDay||TODAY;
 if(v==='day')return{from:a,n:1,step:1};if(v==='3d')return{from:a,n:3,step:3};if(v==='7d')return{from:a,n:7,step:7};if(v==='custom')return{from:a,n:calN(),step:calN()};
 return{from:sun0(a),n:7,step:7}}
const frOffSet=()=>new Set(devGet('froff',[]));
const whoMine=t=>{const r=t.resp||'';return !r||r===me()||r==='Os Dois'};
function calItems(from,to){
 ensureSeries(to);
 const off=frOffSet(),mine=devGet('who','todas')==='minhas',out=[];
 S.tasks.forEach(t=>{if(t.date<from||t.date>to||!t.time)return;if(off.has(t.frente||'fr_outros'))return;if(mine&&!whoMine(t))return;
  const f=frOf(t);out.push({k:'t',id:t.id,o:t,date:t.date,start:tmin(t.time),dur:+t.dur||30,color:f.color,title:tkTitle(t)+(t.contactId?' · '+nameOf(t.contactId)+(isF(t.contactId)?' (Campo)':''):''),done:!!t.done,late:!t.done&&t.date<TODAY})});
 S.events.forEach(e=>{if(e.date<from||e.date>to||!e.time)return;if(off.has(e.frente||'fr_outros'))return;
  const f=frById(e.frente)||frById('fr_outros')||{color:'#C9B5EA'};out.push({k:'e',id:e.id,o:e,date:e.date,start:tmin(e.time),dur:+e.dur||60,color:f.color,title:(e.title||e.kind||'Compromisso')+(isF(e.contactId)?' (Campo)':''),done:!!e.done,late:false})});
 return out}
function layoutDay(items){
 items.sort((a,b)=>a.start-b.start||b.dur-a.dur);
 let cl=[],end=-1;const groups=[];
 items.forEach(it=>{const e=it.start+it.dur;if(it.start>=end){cl=[];groups.push(cl);end=e}else end=Math.max(end,e);cl.push(it)});
 groups.forEach(g=>{const cols=[];g.forEach(it=>{let i=0;while(cols[i]&&cols[i]>it.start)i++;cols[i]=it.start+it.dur;it.col=i});const n=cols.length;g.forEach(it=>{it.n=n;it.cf=g.length>1&&g.some(o=>o!==it&&o.start<it.start+it.dur&&o.start+o.dur>it.start)})})}
function blkHtml2(it,hh){
 const top=it.start*hh/60,h=Math.max(16,Math.min(it.dur,1440-it.start)*hh/60-1),w=100/it.n,l=it.col*w;
 const sub=it.dur>=30?`<small>${hhmm(it.start)}–${hhmm((it.start+it.dur)%1440)}</small>`:'';
 return `<div class="gc-b${it.done?' dn':''}${it.late?' lt':''}${it.cf?' cf':''}" data-k="${it.k}" data-id="${it.id}" style="top:${top}px;height:${h}px;left:calc(${l}% + 1px);width:calc(${w}% - 3px);--fc:${esc(it.color)}"><b>${it.cf?'⚠ ':''}${esc(it.title)}</b>${sub}</div>`}
const calTitle=(from,n)=>{const a=new Date(from+'T12:00'),b=new Date(addDI(from,n-1)+'T12:00');return a.getMonth()===b.getMonth()?MESL[a.getMonth()].toLowerCase()+' '+a.getFullYear():MES[a.getMonth()].toLowerCase()+' – '+MES[b.getMonth()].toLowerCase()+' '+b.getFullYear()};
function overdueList(){return S.tasks.filter(t=>!t.done&&t.date<TODAY).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')))}
function untimedList(){return S.tasks.filter(t=>!t.done&&!t.time&&t.date>=TODAY).sort((a,b)=>a.date.localeCompare(b.date))}
function vCal(){
 if(!S.frentes)migrateA13();
 const sp=calSpan(),hh=HH(),from=sp.from,to=addDI(from,sp.n-1),days=[];for(let i=0;i<sp.n;i++)days.push(addDI(from,i));
 const items=calItems(from,to),off=frOffSet(),v=calView(),vl=(CALV.find(x=>x[0]===v)||CALV[2])[1]+(v==='custom'?' ('+calN()+')':'');
 const byDay={};days.forEach(d=>byDay[d]=[]);items.forEach(it=>byDay[it.date].push(it));days.forEach(d=>layoutDay(byDay[d]));
 const od=overdueList(),ut=untimedList(),mine=devGet('who','todas')==='minhas';
 const strip=(key,label,list,rowf)=>list.length?`<div class="card gc-strip"><button class="btn ghost sm" data-a="calStrip" data-s="${key}">${U['gs_'+key]?'▾':'▸'} ${label} (${list.length})</button>${U['gs_'+key]?`<div class="gc-sl">${list.slice(0,40).map(rowf).join('')}${list.length>40?'<div class="mut sml">…e mais '+(list.length-40)+'.</div>':''}</div>`:''}</div>`:'';
 const odRow=t=>`<div class="li"><div class="grow"><b>${esc(tkTitle(t))}${t.contactId?' · '+esc(nameOf(t.contactId)):''}</b>${fTag(t.contactId)}<span class="mut sml" style="color:#B24A62">${fdm(t.date)} ${esc(t.time||'')}</span></div>${btn('cmDone','Concluir','data-k="t" data-id="'+t.id+'"','soft sm')}${btn('cmMove','Reagendar','data-k="t" data-id="'+t.id+'"','ghost sm')}</div>`;
 const utRow=t=>`<div class="li"><div class="grow"><b>${esc(tkTitle(t))}${t.contactId?' · '+esc(nameOf(t.contactId)):''}</b>${fTag(t.contactId)}<span class="mut sml">${fdm(t.date)} · sem horário</span></div>${btn('editTask','Marcar horário','data-id="'+t.id+'"','soft sm')}</div>`;
 const utAll=ut.length?`<div class="row" style="margin:6px 0">${btn('calAutoTime','Agendar todas automaticamente','','soft sm')}<span class="sml mut">usa a hora padrão da Frente</span></div>`:'';
 const head=`<div class="gc-head"><div class="row" style="flex-wrap:nowrap;gap:2px">${ibtn('calNav','chev','data-d="-1"','Anterior').replace('<svg','<svg style="transform:rotate(180deg)"')}${ibtn('calNav','chev','data-d="1"','Próximo')}</div><b class="gc-ttl">${calTitle(from,sp.n)}</b><span class="sp"></span><button class="gc-tday" data-a="calToday" title="Voltar para hoje" aria-label="Hoje">${+TODAY.slice(8)}</button><div class="gc-vw"><button class="btn soft sm" data-a="calViewMenu">${vl} ▾</button>${U.calVM?`<div class="gc-pop">${CALV.map(x=>`<button data-a="calSetView" data-v="${x[0]}"${v===x[0]?' class="on"':''}>${x[1]}</button>`).join('')}</div>`:''}</div></div>`;
 const tools=`<div class="gc-tools"><div class="row" style="gap:6px">${btn('newTask',ic('plus')+' Tarefa','','soft sm')}${btn('newEvent',ic('plus')+' Compromisso','','ghost sm')}<span class="sp"></span><div class="seg gc-seg"><button class="${mine?'':'on'}" data-a="calWho" data-w="todas">Todas</button><button class="${mine?'on':''}" data-a="calWho" data-w="minhas">Minhas</button></div><button class="ib sm" data-a="calDens" title="Tamanho das linhas" aria-label="Densidade">${ic('sliders')}</button></div>
  <div class="gc-fr">${(S.frentes||[]).map(f=>`<button class="chip fr${off.has(f.id)?' off':''}" data-a="calFr" data-id="${f.id}" style="--c:${esc(f.color)}"><i style="background:${esc(f.color)}"></i>${esc(f.name)}</button>`).join('')}</div></div>`;
 const tcw=innerWidth<700?108:132,hours=Array.from({length:24},(_,h)=>`<div class="gc-h" style="height:${hh}px">${h?`<span class="tz3">${tzAll(from,z(h)+':00').map(x=>`<em>${x.t}${tzSup(x)}</em>`).join('')}</span>`:''}</div>`).join('');
 const nowM=new Date().getHours()*60+new Date().getMinutes();
 const cols=days.map(d=>`<div class="gc-col${d===TODAY?' td':''}${isHolV(d)?' hol':''}" data-d="${d}" style="height:${24*hh}px;background-size:100% ${hh}px">${byDay[d].map(it=>blkHtml2(it,hh)).join('')}${d===TODAY?`<div class="gc-now" style="top:${nowM*hh/60}px"></div>`:''}</div>`).join('');
 return `<div class="stack gcal" style="--hh:${hh}px;--nc:${sp.n}">${head}${tools}${strip('od','Atrasadas',od,odRow)}${strip('ut','Sem horário',ut,utRow)}${U.gs_ut&&ut.length?utAll:''}
 <div class="card gc-wrap"><div class="gc-dh" style="grid-template-columns:${tcw}px repeat(${sp.n},1fr)"><span class="tzh">${tzList().map(z0=>`<em>${z0.ab}</em>`).join('')}</span>${days.map(d=>`<button class="${d===TODAY?'td':''}${isHolV(d)?' hol':''}" data-a="calDayGo" data-d="${d}"><small>${WD[wdOf(d)]}</small><b>${+d.slice(8)}</b></button>`).join('')}</div>
 <div class="gc-scroll" data-top="${nowM}"><div class="gc-body" style="grid-template-columns:${tcw}px repeat(${sp.n},1fr)"><div class="gc-tc">${hours}</div>${cols}</div></div></div></div>`}

/* --- ações da barra e navegação --- */
Object.assign(A,{
 calNav(d){const sp=calSpan();U.calDay=addDI(sp.from,sp.step*(+d.d));U.calVM=0;render()},
 calToday(){U.calDay=TODAY;U.calVM=0;U.calScr=1;render()},
 calViewMenu(){U.calVM=!U.calVM;render()},
 calSetView(d){U.calVM=0;if(d.v==='custom'){openForm({title:'Quantos dias mostrar?',defs:[{k:'n',label:'Número de dias (2 a 14)',type:'number'}],vals:{n:calN()},save:v=>{devSet('caln',Math.min(14,Math.max(2,+v.n||5)));devSet('calv','custom');U.calScr=1;render()}});return}
  devSet('calv',d.v);U.calScr=1;render()},
 calWho(d){devSet('who',d.w);render()},
 calDens(){const o=['c','n','l'],i=o.indexOf(devGet('dens','n'));devSet('dens',o[(i+1)%3]);render();toast('Linhas '+({c:'compactas',n:'normais',l:'grandes'}[devGet('dens','n')])+'.')},
 calFr(d){const s=frOffSet();s.has(d.id)?s.delete(d.id):s.add(d.id);devSet('froff',[...s]);render()},
 calStrip(d){U['gs_'+d.s]=!U['gs_'+d.s];render()},
 calDayGo(d){U.calDay=d.d;devSet('calv','day');render()},
 calDay(d){U.calDay=d.d;render()},
 calAutoTime(){let n=0;untimedList().forEach(t=>{const f=frOf(t);t.time=freeSlot(t.date,f.time||'09:00',+t.dur||durOf(t.type),t.id);if(t.time)n++});commit();toast(n+' tarefa(s) agendada(s).')}
});

/* --- toque, arraste e menu do compromisso --- */
let CALST=null,LASTTOUCH=0;
function undoPoint(){U.undoS={t:JSON.stringify(S.tasks),e:JSON.stringify(S.events),s:JSON.stringify(S.series||[]),h:JSON.stringify(S.history)}}
function toastUndo(msg){
 let el=$('#utoast');if(!el){el=document.createElement('div');el.id='utoast';document.body.appendChild(el)}
 el.innerHTML=`<span>${esc(msg)}</span><button data-a="doUndo">${ic('undo')} Desfazer</button>`;el.classList.add('on');clearTimeout(U._ut);U._ut=setTimeout(()=>el.classList.remove('on'),7000)}
Object.assign(A,{doUndo(){const u=U.undoS;if(!u)return;S.tasks=JSON.parse(u.t);S.events=JSON.parse(u.e);S.series=JSON.parse(u.s);S.history=JSON.parse(u.h);U.undoS=null;const el=$('#utoast');if(el)el.classList.remove('on');commit();toast('Desfeito.')}});
function snapY(col,y){const r=col.getBoundingClientRect(),hh=HH();return Math.max(0,Math.min(1425,snap15((y-r.top)/hh*60)))}
function calBind(){
 const sc=$('.gc-scroll');if(!sc)return;
 if(U.calScr!==0){const hh=HH(),want=Math.max(0,(+sc.dataset.top-60)*hh/60);sc.scrollTop=U.calKeep!==undefined?U.calKeep:want}
 U.calScr=0;U.calKeep=undefined;
 sc.addEventListener('scroll',()=>{U.calKeep=sc.scrollTop},{passive:true});
 const pos=e=>e.touches&&e.touches[0]?{x:e.touches[0].clientX,y:e.touches[0].clientY}:(e.changedTouches&&e.changedTouches[0]?{x:e.changedTouches[0].clientX,y:e.changedTouches[0].clientY}:{x:e.clientX,y:e.clientY});
 const begin=(e,touch)=>{
  if(!touch&&Date.now()-LASTTOUCH<700)return;if(touch)LASTTOUCH=Date.now();
  const p=pos(e),b=e.target.closest('.gc-b'),col=e.target.closest('.gc-col');if(!col)return;
  CALST={touch,x0:p.x,y0:p.y,moved:0,drag:0,col,el:b||null,k:b&&b.dataset.k,id:b&&b.dataset.id};
  if(b&&touch)CALST.lp=setTimeout(()=>{CALST.lp=null;startDrag(CALST.x0,CALST.y0)},430)};
 sc.addEventListener('mousedown',e=>{if(e.button===0)begin(e,false)});
 sc.addEventListener('touchstart',e=>begin(e,true),{passive:true});
 sc.addEventListener('contextmenu',e=>{if(CALST&&CALST.drag)e.preventDefault()});
 if(!window._calDoc){window._calDoc=1;
  const mv=e=>{const s=CALST;if(!s)return;if(!s.touch&&Date.now()-LASTTOUCH<700)return;const p=pos(e),d=Math.hypot(p.x-s.x0,p.y-s.y0);
   if(d>(s.touch?10:5)){s.moved=1;if(s.lp){clearTimeout(s.lp);s.lp=null}}
   if(s.drag){if(e.cancelable)e.preventDefault();dragMove(p)}
   else if(!s.touch&&s.el&&d>5)startDrag(s.x0,s.y0)&&dragMove(p)};
  const up=e=>{const s=CALST;if(!s)return;if(s.touch&&e.type==='mouseup')return;if(!s.touch&&Date.now()-LASTTOUCH<700)return;CALST=null;if(s.lp)clearTimeout(s.lp);
   const p=pos(e);if(s.drag){if(e.cancelable)e.preventDefault();dragEnd(s,p);return}
   if(s.moved)return;if(s.touch&&e.cancelable)e.preventDefault();
   if(s.el){calMenu(s.k,s.id)}
   else{const col=s.col&&document.body.contains(s.col)?s.col:null;if(!col)return;const m=Math.floor((p.y-col.getBoundingClientRect().top)/HH()*4)*15,dt=col.dataset.d,fr=(S.frentes||[]).find(f=>!frOffSet().has(f.id))||{};
    const ty=S.taskTypes[0];taskForm(null,{date:dt,time:hhmm(Math.max(0,Math.min(1425,m))),frente:fr.id||'fr_outros',dur:durOf(ty)})}};
  document.addEventListener('mousemove',mv);document.addEventListener('touchmove',mv,{passive:false});
  document.addEventListener('mouseup',up);document.addEventListener('touchend',up,{passive:false});
  document.addEventListener('touchcancel',()=>{if(CALST){clearTimeout(CALST.lp);dragClean();CALST=null}})}}
function startDrag(x,y){
 const s=CALST;if(!s||!s.el||!document.body.contains(s.el))return false;
 const r=s.el.getBoundingClientRect(),g=s.el.cloneNode(true);
 g.className+=' gc-ghost';g.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;z-index:90;pointer-events:none;--fc:${s.el.style.getPropertyValue('--fc')}`;
 document.body.appendChild(g);s.el.classList.add('dragging');s.drag=1;s.gl=r.left;s.gt=r.top;s.gh=r.height;s.ghost=g;
 s.iv=setInterval(()=>{const sc=$('.gc-scroll');if(!sc||!s.last)return;const R=sc.getBoundingClientRect();if(s.last.y<R.top+36)sc.scrollTop-=14;else if(s.last.y>R.bottom-36)sc.scrollTop+=14},40);
 if(navigator.vibrate)try{navigator.vibrate(18)}catch(e){}
 return true}
function dragTarget(p){
 const s=CALST;if(!s)return null;const cols=[...document.querySelectorAll('.gc-col')];
 let col=cols.find(c=>{const r=c.getBoundingClientRect();return p.x>=r.left&&p.x<r.right})||s.lastCol;if(!col)return null;
 const top=s.gt+(p.y-s.y0),m=snapY(col,top);return{col,date:col.dataset.d,m}}
function dragMove(p){
 const s=CALST;if(!s||!s.ghost)return;s.last=p;
 s.ghost.style.left=(s.gl+p.x-s.x0)+'px';s.ghost.style.top=(s.gt+p.y-s.y0)+'px';
 const t=dragTarget(p);if(t){s.lastCol=t.col;s.tgt=t;let lb=s.ghost.querySelector('small');if(!lb){lb=document.createElement('small');s.ghost.appendChild(lb)}lb.textContent=fdm(t.date)+' '+hhmm(t.m);dragPop(s,t)}
 const sc=$('.gc-scroll');if(sc){const R=sc.getBoundingClientRect();const edge=p.x<R.left+26?-1:p.x>R.right-26?1:0;
  if(edge&&!s.et){s.et=setTimeout(()=>{s.et=null;const sp=calSpan();U.calDay=addDI(sp.from,sp.step*edge);U.calKeep=sc.scrollTop;render();s.lastCol=null},650)}
  else if(!edge&&s.et){clearTimeout(s.et);s.et=null}}}
function dragClean(){document.querySelectorAll('.tzpop').forEach(x=>x.remove());const s=CALST;if(!s)return;if(s.ghost)s.ghost.remove();if(s.pop){s.pop.remove();s.pop=null}if(s.iv)clearInterval(s.iv);if(s.et)clearTimeout(s.et);document.querySelectorAll('.gc-b.dragging').forEach(x=>x.classList.remove('dragging'))}
function dragEnd(s,p){
 dragMove(p);const t=s.tgt;dragClean();document.querySelectorAll('.tzpop').forEach(x=>x.remove());if(s.ghost)s.ghost.remove();if(s.iv)clearInterval(s.iv);if(!t)return;
 moveItem(s.k,s.id,t.date,hhmm(t.m))}
function moveItem(k,id,date,time){
 if(k==='e'){const e=S.events.find(x=>x.id===id);if(!e)return;undoPoint();const cf=conflicts(date,time,e.dur,id);e.date=date;e.time=time;commit();toastUndo('Compromisso movido para '+fdm(date)+' '+time+(cf.length?' · ⚠ conflito':''));return}
 const t=S.tasks.find(x=>x.id===id);if(!t)return;const s=serOf(t);
 const doIt=sc=>{undoPoint();const cf=conflicts(date,time,t.dur,id);
  if(s&&sc!=='this'){const v={};SERF.forEach(f=>v[f]=t[f]);v.date=date;v.time=time;applySeriesEdit(t,s,v,null,sc)}
  else{t.date=date;t.time=time;commit()}
  toastUndo('Movida para '+fdm(date)+' '+time+(cf.length?' · ⚠ conflito':''))};
 if(s)askScope('Mover tarefa que se repete',[['this','Só esta'],['next','Esta e as seguintes'],['all','Todas']],doIt);else doIt('this')}
function calMenu(k,id){
 const o=k==='t'?S.tasks.find(x=>x.id===id):S.events.find(x=>x.id===id);if(!o)return;
 const f=k==='t'?frOf(o):(frById(o.frente)||{name:'',color:'#ccc'}),who=o.contactId&&cById(o.contactId),ch=(o.churchId&&chById(o.churchId))||(o.contactId&&chById(o.contactId));
 const title=k==='t'?tkTitle(o)+(o.contactId?' · '+nameOf(o.contactId):''):(o.title||o.kind);
 const m=$('#modal'),s=k==='t'?serOf(o):serOfE(o),tx=k==='t'?'':o.notes,d=`data-k="${k}" data-id="${id}"`;
 m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>${esc(title)}</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>
 <div class="sml mut" style="margin-bottom:8px"><i class="frd" style="background:${esc(f.color)}"></i> ${esc(f.name)} · ${fd(o.date)} ${esc(o.time||'')}${o.dur?' · '+o.dur+' min':''}${o.resp?' · '+esc(o.resp):''}${s?' · ↻ '+repLabel(s.rep):''}${o.done?' · concluída':''}</div>${k==='t'?`<div class="sml mut" style="margin-bottom:6px">${[o.type,o.purpose].filter(Boolean).map(esc).join(' · ')}</div><div style="margin-bottom:8px;max-height:45vh;overflow:auto">${tkBody(o,'sml')}</div>`:tx?`<div style="margin-bottom:8px;max-height:40vh;overflow:auto">${txBlock(tx,'sml')}</div>`:''}
 <div class="stack">${btn('cmEdit',ic('edit')+' Editar',d,'soft')}${o.done?'':btn('cmDone',ic('check')+' Concluir e registrar no histórico',d,'soft')}${btn('cmDup',ic('copy')+' Duplicar',d,'soft')}${btn('cmMove',ic('clock')+' Mover / Adiar…',d,'soft')}${who||ch?btn('cmOpen',ic('users')+' Abrir '+(who&&!chById(who.id)?'o contato':'a igreja'),d,'soft'):''}${btn('cmDel',ic('trash')+' Excluir',d,'ghost')}</div></div>`;m.classList.add('on')}
Object.assign(A,{
 cmEdit(d){closeM();d.k==='t'?taskForm(d.id):eventForm(d.id)},
 cmDone(d){closeM();d.k==='t'?A.toggleTask({id:d.id}):A.evDone({id:d.id})},
 cmDel(d){closeM();if(d.k==='t'){const t=S.tasks.find(x=>x.id===d.id);if(t){undoPoint();if(repKind(t))askDelTask(t);else{rmTask(d.id);commit();toastUndo('Tarefa excluída')}}}else{undoPoint();S.events=S.events.filter(x=>x.id!==d.id);commit();toastUndo('Compromisso excluído')}},
 cmDup(d){closeM();undoPoint();if(d.k==='t'){const t=S.tasks.find(x=>x.id===d.id),n=JSON.parse(JSON.stringify(t));n.id=uid();n.done=false;delete n.doneDate;delete n.doneTime;delete n.ser;delete n.od;delete n.auto;delete n.rec;S.tasks.push(n);save();taskForm(n.id)}else{const e=S.events.find(x=>x.id===d.id),n=JSON.parse(JSON.stringify(e));n.id=uid();n.done=false;S.events.push(n);save();eventForm(n.id)}},
 cmOpen(d){closeM();const o=d.k==='t'?S.tasks.find(x=>x.id===d.id):S.events.find(x=>x.id===d.id),id=o.contactId||o.churchId;if(chById(id))A.openChurch({id});else A.selP({id})},
 cmMove(d){const m=$('#modal');const b=`data-k="${d.k}" data-id="${d.id}"`;m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>Mover / Adiar</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div><div class="stack">${btn('cmPlus','Hoje',b+' data-n="0"','soft')}${btn('cmPlus','Amanhã',b+' data-n="1"','soft')}${btn('cmPlus','+1 dia',b+' data-n="+1"','soft')}${btn('cmPlus','+1 semana',b+' data-n="+7"','soft')}${d.k==='t'?`<div class="fld"><label>Passar para outra Frente</label><select data-c="cmFrente" data-id="${d.id}"><option value=""></option>${(S.frentes||[]).map(f=>`<option value="${f.id}">${esc(f.name)}</option>`).join('')}</select></div>`:''}${btn('cmEdit','Escolher dia e hora…',b,'ghost')}</div></div>`;m.classList.add('on')},
 cmPlus(d){closeM();const o=d.k==='t'?S.tasks.find(x=>x.id===d.id):S.events.find(x=>x.id===d.id);if(!o)return;const nd=d.n==='0'?TODAY:d.n==='1'?addD(1):addDI(o.date,+d.n);moveItem(d.k,d.id,nd,o.time||(frOf(o).time||'09:00'))}
});
Object.assign(C,{cmFrente(el){if(!el.value)return;const t=S.tasks.find(x=>x.id===el.dataset.id);if(!t)return;undoPoint();t.frente=el.value;closeM();commit();toastUndo('Frente alterada')}});


/* ================= ATUALIZAÇÃO 13 · parte 5: alarmes, sino, avisos no celular ================= */
const alSt=()=>{const o=devGet('alst',null)||{};o.dis=o.dis||{};o.snz=o.snz||{};o.fired=o.fired||{};return o};
const alSave=o=>{const lim=Date.now()-10*864e5;['dis','snz','fired'].forEach(k=>Object.keys(o[k]).forEach(x=>{if(o[k][x]<lim&&k!=='snz')delete o[k][x]}));devSet('alst',o)};
const atMs=(date,time)=>new Date(date+'T'+(time||'00:00')+':00').getTime();
function alarmAll(from,to){
 const out=[],add=(k,o,title)=>{if(o.done||!o.time||!(o.al||[]).length)return;const base=atMs(o.date,o.time);o.al.forEach(a=>{const at=base-(+a.m||0)*60000;if(at>=from&&at<=to)out.push({key:k+':'+o.id+':'+(+a.m||0),k,id:o.id,at,m:+a.m||0,title,o})})};
 S.tasks.forEach(t=>add('t',t,tkTitle(t)+(t.contactId?' · '+nameOf(t.contactId):'')));
 S.events.forEach(e=>add('e',e,e.title||e.kind||'Compromisso'));
 return out}
function alarmPending(){
 if(!S||!S.tasks)return[];const st=alSt(),now=Date.now(),res=[];
 alarmAll(now-3*864e5,now+10*864e5).forEach(a=>{const eff=st.snz[a.key]||a.at;if(eff<=now&&!st.dis[a.key])res.push(Object.assign(a,{eff}))});
 return res.sort((a,b)=>b.eff-a.eff)}
const whenTxt=a=>{const sTime=atMs(a.o.date,a.o.time),d=Math.round((a.eff-sTime)/6e4),now=Date.now(),df=Math.round((sTime-now)/6e4);
 const hm=a.o.time,dd=a.o.date===TODAY?'hoje':a.o.date===addD(1)?'amanhã':fdm(a.o.date);
 return (df>0?'começa em '+(df>=1440?Math.round(df/1440)+' dia(s)':df>=60?Math.round(df/60)+' h':df+' min'):df>-1?'agora':'começou há '+(-df>=1440?Math.round(-df/1440)+' dia(s)':-df>=60?Math.round(-df/60)+' h':-df+' min'))+' · '+dd+' '+hm};
function bellHtml(n){return `<button class="ib" id="bell" data-a="alOpen" title="Avisos" aria-label="Avisos">${ic('bell')}<span class="bdg"${n?'':' style="display:none"'}>${n>99?'99+':n}</span></button>`}
function bellUpdate(){
 if(!S||!S.tasks||!U.auth)return;const n=alarmPending().length;
 const b=$('#bell .bdg');if(b){b.textContent=n>99?'99+':n;b.style.display=n?'':'none'}
 try{if('setAppBadge' in navigator){n?navigator.setAppBadge(n):navigator.clearAppBadge()}}catch(e){}
 try{if(window.caches)caches.open('elo-badge').then(c=>c.put('n',new Response(JSON.stringify({n}))))}catch(e){}
 return n}
function alCheck(){
 if(!S||!S.tasks||!U.auth)return;
 const st=alSt(),pend=alarmPending(),fresh=pend.filter(a=>!st.fired[a.key+'@'+a.eff]);
 if(fresh.length){fresh.forEach(a=>st.fired[a.key+'@'+a.eff]=Date.now());alSave(st);
  if(document.visibilityState==='visible'){toast('Lembrete: '+alTit(fresh[0])+(fresh.length>1?' (+'+(fresh.length-1)+')':''))}
  else showGeneric(pend.length)}
 bellUpdate();if(U.alOpen&&$('#modal.on .alp-list'))alPanel(true)}
function showGeneric(n){
 try{if(window.Notification&&Notification.permission==='granted'&&navigator.serviceWorker)navigator.serviceWorker.ready.then(r=>r.showNotification('Elo',{body:n===1?'Você tem 1 lembrete':'Você tem '+n+' lembretes',tag:'elo-alarm',renotify:true,icon:'icon-192.png',badge:'icon-192.png'}))}catch(e){}}
function alPanel(refresh){
 const pend=alarmPending();U.alOpen=1;
 const rows=pend.slice(0,60).map(a=>`<div class="li"><div class="grow"><b>${esc(a.title)}</b><span class="mut sml">${esc(whenTxt(a))}${a.o.resp?' · '+esc(a.o.resp):''}</span></div>${btn('alDone',a.k==='o'?'Abrir':'Concluir','data-k="'+a.k+'" data-id="'+a.id+'" data-key="'+esc(a.key)+'"','soft sm')}${btn('alSnooze','Adiar 10 min','data-key="'+esc(a.key)+'"','ghost sm')}${ibtn('alDis','x','data-key="'+esc(a.key)+'"','Dispensar')}</div>`).join('');
 const m=$('#modal');m.innerHTML=`<div class="ov" data-a="alClose"></div><div class="sheet"><div class="sh-h"><b>Avisos (${pend.length})</b><button type="button" class="ib sm" data-a="alClose" aria-label="Fechar">${ic('x')}</button></div><div class="alp-list">${rows||empty('Nenhum aviso pendente.')}</div>${pend.length?`<div class="sh-f"><span class="sp"></span>${btn('alDisAll','Dispensar todos','','ghost')}</div>`:''}<div class="sml mut" style="margin-top:8px">Dispensar ou adiar aqui vale só para este aparelho. O outro aparelho continua vendo o aviso.</div></div>`;m.classList.add('on')}
Object.assign(A,{
 alOpen(){alPanel()},alClose(){U.alOpen=0;closeM()},
 alDis(d){const st=alSt();st.dis[d.key]=Date.now();alSave(st);bellUpdate();alPanel();pushSoon()},
 alDisAll(){const st=alSt();alarmPending().forEach(a=>st.dis[a.key]=Date.now());alSave(st);bellUpdate();alPanel();pushSoon()},
 alSnooze(d){const st=alSt();st.snz[d.key]=Date.now()+10*60000;delete st.dis[d.key];alSave(st);bellUpdate();alPanel();pushSoon();toast('Adiado 10 minutos (só neste aparelho).')},
 alDone(d){const st=alSt();st.dis[d.key]=Date.now();alSave(st);U.alOpen=0;closeM();d.k==='t'?A.toggleTask({id:d.id}):A.evDone({id:d.id});setTimeout(bellUpdate,400)}
});
/* --- avisos no celular (Worker próprio): servidor só conhece horários, nunca o texto --- */
const devId=()=>{try{let d=localStorage.getItem('elo.devid');if(!d){d=Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('elo.devid',d)}return d}catch(e){return 'x'}};
async function relayCall(path,body){
 const sy=S&&S.sync;if(!sy||!sy.on||!sy.url)throw new Error('Ligue a sincronia primeiro (Configurações › Sincronia).');
 SK=SK||await syncKeys(sy.key);
 const r=await fetch(sy.url.replace(/\/+$/,'')+path,{method:body?'POST':'GET',headers:{'content-type':'application/json','x-elo-room':SK.room,'x-elo-auth':SK.auth},body:body?JSON.stringify(body):undefined});
 if(r.status===404)throw new Error('O relé ainda é a versão antiga. Atualize o código do Worker (passo a passo no LEIA-ME).');
 if(!r.ok)throw new Error('Relé respondeu '+r.status);return r.json()}
const b64uToU8=s=>{s=s.replace(/-/g,'+').replace(/_/g,'/');const p='='.repeat((4-s.length%4)%4),b=atob(s+p);return Uint8Array.from(b,c=>c.charCodeAt(0))};
let pushT=null;
function pushSoon(){clearTimeout(pushT);if(devGet('pushOn',false))pushT=setTimeout(()=>pushUpload().catch(()=>{}),6000)}
async function pushUpload(){
 if(!devGet('pushOn',false)||!S||!S.sync||!S.sync.on)return;
 const st=alSt(),now=Date.now(),set=new Set();
 alarmAll(now-60000,now+30*864e5).forEach(a=>{const eff=st.snz[a.key]||a.at;if(!st.dis[a.key])set.add(Math.floor(eff/1000))});
 Object.keys(st.snz).forEach(k=>{if(st.snz[k]>now&&st.snz[k]<now+864e5)set.add(Math.floor(st.snz[k]/1000))});
 const times=[...set].filter(t=>t*1000>now-60000).sort((a,b)=>a-b).slice(0,2000);
 await relayCall('/push/times',{dev:devId(),times})}
async function pushDisable(){
 try{const reg=await navigator.serviceWorker.ready,sub=await reg.pushManager.getSubscription();if(sub)await sub.unsubscribe()}catch(e){}
 devSet('pushOn',false);try{await relayCall('/push/times',{dev:devId(),times:[]})}catch(e){}}
/* --- 13.2: avisos com erro visível, tempo-limite em cada passo e Diagnóstico --- */
const pTO=(p,ms,what)=>Promise.race([p,new Promise((_,j)=>setTimeout(()=>j(new Error((what||'passo')+' não respondeu em '+Math.round(ms/1000)+' s')),ms))]);
const pErr=e=>(e&&e.name&&e.name!=='Error'?e.name+': ':'')+((e&&e.message)||String(e));
const sameKey=(sub,u8k)=>{try{const k=sub.options&&sub.options.applicationServerKey;if(!k)return true;const a=new Uint8Array(k);if(a.length!==u8k.length)return false;return a.every((v,i)=>v===u8k[i])}catch(e){return true}};
async function pushEnable(){
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!window.Notification)throw new Error('Este navegador não aceita avisos. Abra o Elo como app instalado no Chrome.');
 const perm=await pTO(Notification.requestPermission(),30000,'Pedido de permissão');if(perm!=='granted')throw new Error('Permissão de notificações negada. Libere em Configurações do Android › Apps › Elo › Notificações.');
 let reg=await navigator.serviceWorker.getRegistration();
 if(!reg){try{reg=await navigator.serviceWorker.register('sw.js')}catch(e){throw new Error('Service worker não registrou: '+pErr(e))}}
 reg=await pTO(navigator.serviceWorker.ready,10000,'Service worker');
 const k=await pTO(relayCall('/push/key'),20000,'Relé (chave)'),ku=b64uToU8(k.key);
 let sub=await reg.pushManager.getSubscription();
 if(sub&&!sameKey(sub,ku)){try{await sub.unsubscribe()}catch(e){}sub=null}
 if(!sub){try{sub=await pTO(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ku}),25000,'Inscrição no serviço de push do Chrome')}catch(e){throw new Error('Inscrição no push falhou — '+pErr(e))}}
 await pTO(relayCall('/push/sub',{dev:devId(),sub:sub.toJSON()}),20000,'Relé (inscrição)');devSet('pushOn',true);await pTO(pushUpload(),20000,'Relé (horários)')}
async function pushDiag(log){
 const er=pErr,host=u=>{try{return new URL(u).host}catch(e){return '?'}};
 let falhou=0;const st=(n,t)=>log('\n['+n+'] '+t);
 const ok=s=>log('  OK '+s),bad=(s)=>{falhou=falhou||1;log('  FALHOU '+s)};
 const sy=S&&S.sync;
 log('ELO · DIAGNÓSTICO DE AVISOS · '+APP_VER+' · '+new Date().toLocaleString('pt-BR'));
 log('Navegador: '+navigator.userAgent);
 log('App instalado (standalone): '+(window.matchMedia&&matchMedia('(display-mode: standalone)').matches?'sim':'não')+' · Online: '+navigator.onLine+' · Página: '+location.origin);
 log('Sincronia ligada: '+(sy&&sy.on?'sim':'NÃO')+' · Relé: '+(sy&&sy.url?host(sy.url):'(sem endereço)')+' · Aparelho: '+devId().slice(0,6)+'…');
 log('Suporte: serviceWorker='+('serviceWorker' in navigator)+' PushManager='+('PushManager' in window)+' Notification='+!!window.Notification);
 const rc=async(path,body)=>{
  if(!sy||!sy.on||!sy.url)throw new Error('Sincronia desligada');
  SK=SK||await syncKeys(sy.key);
  log('  → '+(body?'POST ':'GET ')+path);
  const r=await pTO(fetch(sy.url.replace(/\/+$/,'')+path,{method:body?'POST':'GET',headers:{'content-type':'application/json','x-elo-room':SK.room,'x-elo-auth':SK.auth},body:body?JSON.stringify(body):undefined}),20000,'Relé');
  const t=await r.text();log('  ← HTTP '+r.status+' '+t.slice(0,300));
  let j=null;try{j=JSON.parse(t)}catch(e){}return {status:r.status,ok:r.ok,text:t,json:j}};
 /* 1 */st(1,'Permissão de notificação');
 let perm=window.Notification?Notification.permission:'indisponível';log('  Estado atual: '+perm);
 if(perm==='default'){try{perm=await pTO(Notification.requestPermission(),30000,'Pedido');log('  Resposta ao pedido: '+perm)}catch(e){bad(er(e))}}
 perm==='granted'?ok('permissão concedida'):bad('permissão = '+perm+' (libere em '+(isAndr||isIOS?avDica():'configurações do site, no cadeado ao lado do endereço')+')');
 /* 2 */st(2,'Service worker ativo');
 let reg=null;
 try{reg=await navigator.serviceWorker.getRegistration();
  if(!reg){log('  Nenhum registro; tentando registrar sw.js…');reg=await navigator.serviceWorker.register('sw.js')}
  log('  Escopo: '+reg.scope);log('  Estados: ativo='+(reg.active?reg.active.state:'não')+' · esperando='+(reg.waiting?'sim':'não')+' · instalando='+(reg.installing?'sim':'não'));
  log('  Controla esta página: '+(navigator.serviceWorker.controller?'sim':'não'));
  reg=await pTO(navigator.serviceWorker.ready,10000,'serviceWorker.ready');ok('service worker pronto')}catch(e){bad(er(e));reg=null}
 /* 3 */st(3,'Chave do relé');
 let ku=null,kr=null;
 try{kr=await rc('/push/key',null);
  if(kr.ok&&kr.json&&kr.json.key){ku=b64uToU8(kr.json.key);ok('chave recebida: '+ku.length+' bytes, primeiro byte '+ku[0]+(ku.length===65&&ku[0]===4?' (formato correto)':' (FORA DO FORMATO ESPERADO: 65 bytes começando em 4)'));if(!(ku.length===65&&ku[0]===4)){bad('chave inválida');ku=null}}
  else bad('relé não devolveu a chave (HTTP '+kr.status+')')}catch(e){bad(er(e))}
 /* 4 */st(4,'Inscrição no serviço de push do Chrome');
 let sub=null;
 if(!reg||!ku)log('  Pulado: depende dos passos 2 e 3.');
 else try{
  sub=await reg.pushManager.getSubscription();
  if(sub){log('  Já existe inscrição (serviço: '+host(sub.endpoint)+')');if(!sameKey(sub,ku)){log('  A chave da inscrição é diferente da do relé; cancelando e refazendo.');await sub.unsubscribe();sub=null}}
  if(!sub){log('  Inscrevendo (até 25 s)…');sub=await pTO(reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:ku}),25000,'subscribe');log('  Serviço: '+host(sub.endpoint))}
  ok('inscrição pronta')}catch(e){bad('nome='+(e&&e.name)+' · mensagem='+(e&&e.message));sub=null;
   log('  Dica: AbortError/“push service error” = o Chrome não conseguiu falar com o serviço de push do Google (Play Services, rede ou modo economia de dados).')}
 /* 5 */st(5,'Envio da inscrição ao relé');
 let r5=null;
 if(!sub)log('  Pulado: sem inscrição.');
 else try{r5=await rc('/push/sub',{dev:devId(),sub:sub.toJSON()});r5.ok?ok('relé guardou a inscrição'):bad('HTTP '+r5.status)}catch(e){bad(er(e))}
 /* 6 */st(6,'Envio dos horários dos alarmes');
 if(!r5||!r5.ok)log('  Pulado: a inscrição não chegou ao relé.');
 else try{devSet('pushOn',true);const stt=alSt(),now=Date.now(),set=new Set();
  alarmAll(now-60000,now+30*864e5).forEach(a=>{const eff=stt.snz[a.key]||a.at;if(!stt.dis[a.key])set.add(Math.floor(eff/1000))});
  const times=[...set].filter(t=>t*1000>now-60000).sort((a,b)=>a-b).slice(0,2000);log('  Horários a enviar: '+times.length);
  const r6=await rc('/push/times',{dev:devId(),times});
  if(r6.ok&&r6.json&&r6.json.ok){ok('relé guardou '+r6.json.n+' horário(s)')}else bad('HTTP '+r6.status)}catch(e){bad(er(e))}
 /* 7 */st(7,'Notificação local (sem relé)');
 if(!reg||perm!=='granted')log('  Pulado.');
 else try{await reg.showNotification('Elo (teste do diagnóstico)',{body:'Se você viu isto, este aparelho mostra os avisos do Elo.',tag:'elo-diag',icon:'icon-192.png'});
  const n=await avMostrou(reg,'elo-diag');n?ok('aviso mostrado; ativos agora: '+n):bad('o navegador aceitou, mas o aviso não apareceu (0 ativos). Confira '+avDica()+'. Se você viu o aviso na tela, pode ignorar este passo.')}catch(e){bad(er(e))}
 log('\n'+(falhou?'RESULTADO: falhou. Envie este texto inteiro (botão Copiar).':'RESULTADO: todos os passos passaram. Avisos ligados neste aparelho. Agora o relé deve entregar os alarmes no horário.'));
 return !falhou}
function diagModal(){
 const m=$('#modal');m.innerHTML=`<div class="ov" data-a="pushDiagClose"></div><div class="sheet"><div class="sh-h"><b>Diagnóstico de avisos</b><button type="button" class="ib sm" data-a="pushDiagClose" aria-label="Fechar">${ic('x')}</button></div><textarea id="diagOut" readonly rows="18" style="width:100%;font:12px/1.4 ui-monospace,monospace;white-space:pre-wrap"></textarea><div class="sh-f"><span class="sp"></span>${btn('pushDiagCopy','Copiar texto','','soft')}${btn('pushDiagClose','Fechar','','ghost')}</div></div>`;m.classList.add('on')}
function pushCard(){
 const on=devGet('pushOn',false),perm=window.Notification?Notification.permission:'indisponível',inst=window.matchMedia&&matchMedia('(display-mode: standalone)').matches;
 return `<div class="card"><h3>${ic('bell')} Avisos no celular</h3>
 <div class="kv"><div><small>Neste aparelho</small>${on?'ligados':'desligados'}</div><div><small>Permissão</small>${esc(perm==='granted'?'concedida':perm==='denied'?'negada':perm==='default'?'ainda não pedida':perm)}</div><div><small>Instalado como app</small>${inst?'sim':'não (abra pelo ícone do app)'}</div></div>
 ${U.pushErr?`<div class="card" style="margin:8px 0;border:1px solid #c0392b"><b style="color:#c0392b">Não ligou:</b><div class="sml" style="user-select:text;word-break:break-word">${esc(U.pushErr)}</div><div class="sml mut">Toque em Diagnóstico para ver o passo exato e copiar o resultado.</div></div>`:''}
 <div class="sml mut" style="margin:8px 0">O relé só recebe os horários dos avisos, nunca o que está escrito neles. O aviso na tela diz só “Elo: você tem N lembretes”; os detalhes aparecem ao abrir. Cada celular segue as próprias configurações de som e silêncio.</div>
 <div class="row">${on?btn('pushOff','Desligar neste aparelho','','ghost sm'):btn('pushOn','Ativar avisos neste aparelho','','soft sm')}${btn('pushTest','Testar aviso','','ghost sm')}${btn('pushDiag','Diagnóstico','','soft sm')}</div>
 <div class="sml mut" style="margin-top:8px">No Redmi: Configurações › Aplicativos › Elo › Notificações (permitir) e Economia de bateria › <b>Sem restrições</b>. Faça isso em cada celular.</div></div>`}
Object.assign(A,{
 async pushOn(){U.pushErr='';try{toast('Ligando avisos…');await pushEnable();toast('Avisos ligados neste aparelho.');render()}catch(e){U.pushErr=pErr(e);toast('Não ligou: '+U.pushErr);render()}},
 async pushOff(){U.pushErr='';await pushDisable();toast('Avisos desligados neste aparelho.');render()},
 async pushTest(){
  if(!(window.Notification&&Notification.permission==='granted')){toast('Ative as notificações primeiro.');return}
  try{const reg=await pTO(navigator.serviceWorker.ready,8000,'Service worker');await reg.showNotification('Elo',{body:'Teste de aviso neste aparelho',tag:'elo-test',renotify:true,icon:'icon-192.png',badge:'icon-192.png'});
   const l=await reg.getNotifications({tag:'elo-test'});toast(l.length?'Aviso criado. Veja a barra de notificações (puxe a tela de cima).':'O Android aceitou mas não mostrou. Rode o Diagnóstico.')}catch(e){toast('Falhou: '+pErr(e))}},
 async pushDiag(){diagModal();const o=$('#diagOut'),log=t=>{if(o){o.value+=t+'\n';o.scrollTop=o.scrollHeight}};
  try{const r=await pushDiag(log);if(r)U.pushErr=''}catch(e){log('\nErro inesperado: '+pErr(e))}},
 pushDiagCopy(){const o=$('#diagOut');if(!o)return;const t=o.value;
  if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>toast('Texto copiado.'),()=>{o.focus();o.select();toast('Selecione e copie.')});else{o.focus();o.select();toast('Selecione e copie.')}},
 pushDiagClose(){closeM();render()}
});
if(!window._alTimer){window._alTimer=setInterval(()=>{try{alCheck()}catch(e){}},30000);
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){try{alCheck();pushSoon()}catch(e){}}});
 if(navigator.serviceWorker)navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.t==='alarms'&&U.auth)alPanel()})}
function afterRender(){
 if(U.view==='contatos'&&U.sub.contatos==='mapa')initMap();else if(LM){LM.remove();LM=null}xSync();pgApplyCards();
 const sp=document.querySelector('header.top .sp');if(sp&&!document.getElementById('bell'))sp.insertAdjacentHTML('afterend',bellHtml(alarmPending().length));
 if(U.view==='agenda'&&(U.sub.agenda||'tarefas')==='calendario')calBind();
 bellUpdate();presBeat();loginPrompt();
 if(!U._alUrl){U._alUrl=1;if(/[?&]alarms=1/.test(location.search))setTimeout(()=>alPanel(),400)}}

/* ============================================================
   ATUALIZAÇÃO 13.1 · acessos, resgate pelo administrador, destravar
   A senha fica só em cada aparelho (ela cifra o cofre). Por isso não há "troca remota":
   o administrador gera um pacote de resgate (cifrado) + um código, e o aparelho travado
   cria uma senha nova e puxa tudo pela sincronia.
   ============================================================ */
const LOGIN_PROT=['Julio','Raquel'];
function loginsEnsure(){
 if(!S)return;
 if(!Array.isArray(S.logins))S.logins=[];
 (S.users||['Julio','Raquel']).forEach(n=>{if(!S.logins.some(l=>l.name===n))S.logins.push({id:'lg_'+n.toLowerCase().replace(/[^a-z0-9]/g,''),name:n,email:'',admin:LOGIN_PROT.includes(n)})});
 S.logins.forEach(l=>{if(LOGIN_PROT.includes(l.name))l.admin=true});
 if(!Array.isArray(S.presL))S.presL=[]}
const lgOf=n=>(S.logins||[]).find(l=>l.name===n);
const lgMe=()=>{loginsEnsure();return lgOf(me())};
function needAdmin(){const l=lgMe();if(!me()){toast('Escolha antes quem usa este aparelho (Configurações › Sincronia).');return false}if(!l||!l.admin){toast('Só administradores podem fazer isso.');return false}return true}
const mailOk=e=>/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(e||'').trim());
const rzRnd=n=>crypto.getRandomValues(new Uint8Array(n));
const rzB=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')};
const rzU=s=>{s=String(s).replace(/-/g,'+').replace(/_/g,'/');while(s.length%4)s+='=';return Uint8Array.from(atob(s),c=>c.charCodeAt(0))};
const RZ_A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function rzCode(){const b=rzRnd(20);let t='';for(let i=0;i<20;i++){t+=RZ_A[b[i]&31];if(i%5===4&&i<19)t+='-'}return t}
const rzNorm=c=>String(c).toUpperCase().replace(/[^A-Z0-9]/g,'');
async function rzKey(code,salt){const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(rzNorm(code)),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:300000},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function rzMake(who,hours){
 if(!(S.sync&&S.sync.on&&S.sync.key))throw new Error('Ligue a sincronia neste aparelho antes (Configurações › Sincronia).');
 const code=rzCode(),salt=rzRnd(16),iv=rzRnd(12),k=await rzKey(code,salt);
 const pt=JSON.stringify({p:pairCode(S.sync),who:who||'',exp:hours?Date.now()+hours*36e5:0});
 const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},k,new TextEncoder().encode(pt));
 return{code,pkg:'ELOR1.'+rzB(salt)+'.'+rzB(iv)+'.'+rzB(ct)}}
async function rzOpen(pkg,code){
 const p=String(pkg||'').replace(/\s+/g,'').split('.');
 if(p.length!==4||p[0]!=='ELOR1')throw new Error('Pacote inválido. Cole o pacote inteiro, começando com ELOR1.');
 let o;try{const k=await rzKey(code,rzU(p[1]));o=JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:rzU(p[2])},k,rzU(p[3]))))}catch(e){throw new Error('Código incorreto, ou o pacote está incompleto.')}
 if(o.exp&&o.exp<Date.now())throw new Error('Este pacote venceu. Peça um novo ao administrador.');
 const pr=parsePair(o.p);if(!pr)throw new Error('Pacote com dados inválidos.');
 return{pair:pr,who:o.who||''}}
/* código de destravamento: ambos os aparelhos derivam o mesmo número da chave de sincronia (janela de 10 min) */
async function unlockCodeFor(user,off){
 const sy=S&&S.sync;if(!(sy&&sy.on&&sy.key))return '';
 const k=await crypto.subtle.importKey('raw',new TextEncoder().encode('elo-unlock|'+sy.key),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const w=Math.floor(Date.now()/600000)+(off||0),h=new Uint8Array(await crypto.subtle.sign('HMAC',k,new TextEncoder().encode(user+'|'+w)));
 return String((((h[0]<<24)|(h[1]<<16)|(h[2]<<8)|h[3])>>>0)%100000000).padStart(8,'0')}
const fmt8=c=>c.slice(0,4)+' '+c.slice(4);
function devName(){const u=navigator.userAgent||'';return /Android/i.test(u)?'Celular Android':/iPhone|iPad/i.test(u)?'iPhone/iPad':/Windows/i.test(u)?'Windows':/Mac/i.test(u)?'Mac':'Navegador'}
function setHint(){try{if(!S)return;const ad=(S.logins||[]).filter(l=>l.admin&&mailOk(l.email)).map(l=>({n:l.name,e:l.email}));localStorage.setItem('elo.hint',JSON.stringify({me:me(),admins:ad}))}catch(e){}}
function getHint(){try{return JSON.parse(localStorage.getItem('elo.hint')||'{}')}catch(e){return{}}}
const presOf=n=>(S.presL||[]).find(x=>x.name===n);
function presBeat(){
 if(!(U.auth&&S&&me()))return;loginsEnsure();
 let p=presOf(me());
 if(!p){p={id:'pr_'+me().toLowerCase().replace(/[^a-z0-9]/g,''),name:me(),t:0,d:''};S.presL.push(p)}
 if(Date.now()-p.t>600000){p.t=Date.now();p.d=devName();save()}
 setHint()}
function loginPrompt(){
 if(!(U.auth&&S&&me()))return;
 const l=lgMe();if(!l||l.email||U._mailAsked)return;
 if($('#modal').innerHTML||$('#dlg').innerHTML)return;
 U._mailAsked=1;setTimeout(()=>{if(U.auth&&!$('#modal').innerHTML)mailForm(l.id,true)},700)}
function mailForm(id,first){
 const l=(S.logins||[]).find(x=>x.id===id);if(!l)return;
 openForm({title:first?'Cadastre seu e-mail de recuperação':'E-mail de '+l.name,defs:[{k:'email',label:'E-mail',type:'text'}],vals:{email:l.email||''},saveLabel:'Salvar e-mail',
  extra:`<div class="note" style="margin-top:10px">${first?'Esta conta ainda não tem e-mail. ':''}O e-mail é usado para <b>receber o pacote de resgate</b> se você ficar sem acesso. Ele fica só no cofre e nos seus aparelhos. Toque em Cancelar para fazer depois.</div>`,
  save:v=>{const e=(v.email||'').trim();if(!mailOk(e)){toast('E-mail inválido.');setTimeout(()=>mailForm(id,first),150);return}
   l.email=e;if(l.name===me())S.meta.recoveryEmail=e;save();setHint();toast('E-mail salvo.');render()}})}
const agoTxt=t=>{if(!t)return 'nunca visto';const m=Math.round((Date.now()-t)/60000);return m<2?'agora':m<60?'há '+m+' min':m<1440?'há '+Math.round(m/60)+' h':'há '+Math.round(m/1440)+' dia(s)'};
function acessosTab(){
 loginsEnsure();const mine=lgMe(),adm=!!(mine&&mine.admin),sy=S.sync&&S.sync.on;
 const rows=S.logins.map(l=>{const p=presOf(l.name),here=l.name===me(),prot=LOGIN_PROT.includes(l.name);
  return `<div class="card" style="margin:0"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><b>${esc(l.name)}</b> ${l.admin?chip('Administrador','var(--sun)'):chip('Conta comum','#EFEAE0')} ${here?chip('este aparelho','var(--mint)'):''}</div><div class="sml mut">${p?esc(p.d||'')+' · '+agoTxt(p.t):'nunca visto'}</div></div>
  <div class="sml" style="margin:6px 0">${mailOk(l.email)?'✉ '+esc(l.email):chip('sem e-mail','var(--rose)')}</div>
  <div class="row" style="flex-wrap:wrap;gap:6px">${btn('lgMail','E-mail','data-id="'+l.id+'"','ghost sm')}${adm?btn('lgUnlock','Destravar','data-id="'+l.id+'"','soft sm')+btn('lgRescue','Resgate','data-id="'+l.id+'"','soft sm'):''}${adm&&!prot?btn('lgAdmin',l.admin?'Tirar administrador':'Tornar administrador','data-id="'+l.id+'"','ghost sm')+btn('lgDel','Remover','data-id="'+l.id+'"','danger sm'):''}</div></div>`}).join('');
 return `<div class="stack">
 <div class="card"><h3>${ic('users')} Contas deste Elo</h3><div class="stack">
  <div class="sml mut">${me()?'Este aparelho é de <b>'+esc(me())+'</b>.':'Escolha quem usa este aparelho em Configurações › Sincronia.'} Julio e Raquel são administradores fixos. Quem é administrador pode conceder isso a contas novas, destravar e gerar resgate.</div>
  ${rows}
  ${adm?`<div class="row">${btn('lgAdd',ic('plus')+' Nova conta','','soft')}</div>`:''}
 </div></div>
 <div class="card"><h3>${ic('lock')} Como funciona a recuperação</h3><div class="stack sml">
  <div><b>Senha trocada ou esquecida.</b> A senha fica só dentro de cada aparelho e é ela que cifra os dados, por isso ninguém consegue trocá-la “à distância”. O administrador toca em <b>Resgate</b>: o app gera um pacote cifrado (pode ir por e-mail) e um código (mande por outro canal). No aparelho travado: tela de entrada › <b>Esqueci a senha</b> › cola os dois › cria uma senha nova. Os dados voltam pela sincronia.</div>
  <div><b>Travado no Authenticator.</b> O administrador toca em <b>Destravar</b> e passa o número de 8 dígitos (vale uns 10 minutos). No aparelho travado: <b>Não consigo o código</b>. A senha continua sendo exigida.</div>
  ${sy?'':`<div class="note">A sincronia está desligada neste aparelho: resgate e destravar dependem dela.</div>`}
 </div></div>
 ${adm?`<div class="card"><h3>${ic('flag')} Kit de emergência (se os dois ficarem travados)</h3><div class="stack">
  <div class="sml mut">Faça uma vez, agora. O <b>pacote</b> (cifrado) vai por e-mail para os administradores. O <b>código</b> você guarda no Bitwarden. Com os dois, qualquer um recria o acesso, mesmo com os dois celulares bloqueados. Não vence, mas deixa de valer se a sincronia for refeita do zero.</div>
  <div class="row">${btn('kitGen','Gerar kit de emergência','','soft')}</div></div></div>`:''}
 </div>`}
function codeShow(title,intro,pkg,code,toEmail,extra){
 const m=`<div class="note" style="margin-top:10px">${intro}</div>
 ${pkg?`<div class="fld" style="margin-top:10px"><label>Pacote (cifrado, pode ir por e-mail)</label><textarea rows="4" readonly style="font-size:12px;word-break:break-all">${esc(pkg)}</textarea><div class="row" style="margin-top:6px">${btn('copyTxt','Copiar pacote','data-t="'+esc(pkg)+'"','soft sm')}${toEmail?'<a class="btn ghost sm" href="'+esc(toEmail)+'">Abrir rascunho de e-mail</a>':''}</div></div>`:''}
 <div class="card" style="margin-top:10px;text-align:center"><div class="sml mut">${pkg?'Código (mande por outro canal)':'Número'}</div><div style="font-size:${pkg?'18':'34'}px;font-weight:800;letter-spacing:2px;word-break:break-all">${esc(code)}</div>${btn('copyTxt','Copiar','data-t="'+esc(code)+'"','ghost sm')}</div>${extra||''}`;
 openForm({title,defs:[],saveLabel:'Fechar',extra:m,save:()=>{}})}
Object.assign(A,{
 copyTxt(d){navigator.clipboard&&navigator.clipboard.writeText(d.t).then(()=>toast('Copiado.'),()=>toast('Não consegui copiar. Selecione e copie.'))},
 lgMail(d){const l=(S.logins||[]).find(x=>x.id===d.id);if(!l)return;if(l.name!==me()&&!needAdmin())return;mailForm(d.id,false)},
 lgAdd(){if(!needAdmin())return;
  openForm({title:'Nova conta',defs:[{k:'name',label:'Nome',type:'text'},{k:'email',label:'E-mail',type:'text'},{k:'admin',label:'Administrador',type:'check'}],vals:{admin:false},saveLabel:'Criar conta',
   extra:'<div class="note" style="margin-top:10px">A nova conta entra nas listas de “quem conversou” e responsáveis. Atenção: todo aparelho que abre o cofre vê os mesmos dados; ser administrador só libera as ações desta página.</div>',
   save:v=>{const n=(v.name||'').trim();if(!n){toast('Escreva o nome.');return}if((S.logins||[]).some(l=>l.name.toLowerCase()===n.toLowerCase())){toast('Já existe uma conta com esse nome.');return}
    const e=(v.email||'').trim();if(e&&!mailOk(e)){toast('E-mail inválido.');return}
    S.logins.push({id:'lg_'+uid(),name:n,email:e,admin:!!v.admin});if(!S.users.includes(n))S.users.push(n);
    if(Array.isArray(S.responsaveis)&&!S.responsaveis.includes(n)){const i=S.responsaveis.indexOf('Os Dois');if(i<0)S.responsaveis.push(n);else S.responsaveis.splice(i,0,n)}
    save();setHint();toast('Conta criada.');render()}})},
 lgAdmin(d){if(!needAdmin())return;const l=S.logins.find(x=>x.id===d.id);if(!l||LOGIN_PROT.includes(l.name))return;l.admin=!l.admin;commit();setHint();toast(l.admin?l.name+' agora é administrador.':l.name+' não é mais administrador.')},
 lgDel(d){if(!needAdmin())return;const l=S.logins.find(x=>x.id===d.id);if(!l||LOGIN_PROT.includes(l.name))return;ask('Remover a conta '+l.name+'? Os registros que ela fez no histórico continuam.',()=>{S.logins=S.logins.filter(x=>x.id!==d.id);commit();setHint()})},
 async lgUnlock(d){if(!needAdmin())return;const l=S.logins.find(x=>x.id===d.id);if(!l)return;
  const c=await unlockCodeFor(l.name,0);if(!c){toast('Ligue a sincronia neste aparelho: o código depende dela.');return}
  codeShow('Destravar '+l.name,'Na tela do Authenticator de <b>'+esc(l.name)+'</b>, toque em <b>Não consigo o código</b> e digite este número. Vale por uns 10 minutos (o número muda). A senha dela continua sendo pedida.',null,fmt8(c))},
 async lgRescue(d){if(!needAdmin())return;const l=S.logins.find(x=>x.id===d.id);if(!l)return;
  try{const r=await rzMake(l.name,48);
   const mail=mailOk(l.email)?'mailto:'+encodeURIComponent(l.email)+'?subject='+encodeURIComponent('Elo: pacote de resgate')+'&body='+encodeURIComponent('Pacote de resgate do Elo (vale 48 horas). Cole na tela de entrada › Esqueci a senha. O código vai por outro canal.\n\n'+r.pkg):'';
   codeShow('Resgate para '+l.name,'Vale 48 horas. No aparelho de <b>'+esc(l.name)+'</b>: tela de entrada › <b>Esqueci a senha</b> › Resgate de administrador. Os dados <b>daquele aparelho</b> serão apagados e voltam pela sincronia, com uma senha nova.'+(mail?'':' (Cadastre o e-mail desta conta para enviar o pacote por e-mail.)'),r.pkg,r.code,mail)}
  catch(e){toast(e.message||'Não consegui gerar.')}},
 async kitGen(){if(!needAdmin())return;
  try{const r=await rzMake('',0);const to=S.logins.filter(l=>l.admin&&mailOk(l.email)).map(l=>l.email);
   const mail=to.length?'mailto:'+to.map(encodeURIComponent).join(',')+'?subject='+encodeURIComponent('Elo: kit de emergência (pacote)')+'&body='+encodeURIComponent('Pacote do kit de emergência do Elo. NÃO guarde o código junto deste e-mail: ele fica no Bitwarden.\n\n'+r.pkg):'';
   codeShow('Kit de emergência','1) Envie o pacote por e-mail para os administradores. 2) Guarde o <b>código</b> no Bitwarden (nunca no mesmo e-mail). 3) Se os dois ficarem travados: tela de entrada › Esqueci a senha › cole pacote + código.'+(mail?'':' (Cadastre os e-mails dos administradores para o rascunho sair preenchido.)'),r.pkg,r.code,mail)}
  catch(e){toast(e.message||'Não consegui gerar.')}},
 rmode(d){U.rmode=d.s;render()},
 showUnlock(){const b=document.querySelector('[data-a="showUnlock"]');if(!b)return;const row=b.parentElement;
  row.insertAdjacentHTML('beforebegin','<div class="fld" style="margin-top:12px"><label for="uc">Código de destravamento do administrador (8 dígitos)</label><input id="uc" inputmode="numeric" maxlength="9" autocomplete="off" placeholder="0000 0000" style="font-size:22px;letter-spacing:4px;text-align:center"></div><div class="row" style="margin-top:10px"><button class="btn" data-a="unlockAdm" style="flex:1;justify-content:center">Destravar</button></div><div class="sml mut" style="margin-top:6px">No outro aparelho (administrador): Configurações › Acessos › Destravar.</div>');
  b.remove();const i=$('#uc');i.onkeydown=e=>{if(e.key==='Enter')A.unlockAdm()};i.focus()},
 async unlockAdm(){
  const v=($('#uc').value||'').replace(/\D/g,'');if(v.length!==8){toast('Digite os 8 dígitos.');return}
  if(!(S&&S.sync&&S.sync.on)){toast('Este aparelho não está sincronizado. Use o pacote de resgate (Esqueci a senha).');return}
  let ok=false;for(const u of (S.users||[]))for(const off of [0,-1])if(await unlockCodeFor(u,off)===v)ok=true;
  if(!ok){U.fails++;$('#uc').value='';toast('Código incorreto ou vencido.');if(U.fails>=5){await lockNow();toast('Muitas tentativas. Entre de novo.')}return}
  const t=S.security&&S.security.totp;if(t){t.lastStep=0;delete t.trust}
  U.fails=0;U.auth=true;U.mode='lock';U.view='inicio';migrate();startIdle();render();save();
  toast('Destravado. Configure o Authenticator de novo.');setTimeout(()=>{if(U.auth&&!$('#modal').innerHTML)A.totpSetup()},900)},
 async doRescue(){
  const pkg=($('#rzp').value||'').trim(),code=($('#rzc').value||'').trim(),p=$('#rzpw').value,p2=$('#rzpw2').value;
  if(!pkg||!code){toast('Cole o pacote e digite o código.');return}
  if(!pwOk(p)){toast('A nova senha precisa de 20+ caracteres, com letras, números e símbolos.');return}
  if(p!==p2){toast('As duas senhas não são iguais.');return}
  if(!confirm_('Este aparelho será apagado e recriado com a nova senha. Os dados voltam pela sincronia. Continuar?'))return;
  let r;try{toast('Verificando o pacote…');r=await rzOpen(pkg,code)}catch(e){toast(e.message||'Pacote inválido.');return}
  try{await pingRelay(r.pair.key,r.pair.url)}catch(e){toast('Não consegui falar com o relé: '+(e.message||'erro')+'. Confira a internet.');return}
  try{toast('Recriando o cofre…');
   stopSync();await Vault.wipe();try{localStorage.removeItem(TRUST_KEY)}catch(e){}
   S=defaults();lote3Defaults();if(r.who&&(S.users||[]).includes(r.who))S.settings.me=r.who;
   const sy=newSync();Object.assign(sy,{on:true,primary:false,key:r.pair.key,url:r.pair.url});S.sync=sy;sy.h.cfg=hashCfg();sy.cfgU=0;
   await Vault.create(p,S);await refreshFlags();U.auth=true;U.mode='lock';U.view='inicio';U.fails=0;startIdle();render();
   toast('Acesso recriado. Buscando seus dados…');syncNow(true)}
  catch(e){S=null;toast('Não consegui recriar: '+(e.message||'erro'))}},
 rescueMail(){const h=getHint(),to=(h.admins||[]).filter(a=>a.n!==h.me).map(a=>a.e);
  if(!to.length){toast('Este aparelho não guardou o e-mail do outro administrador. Peça por mensagem.');return}
  location.href='mailto:'+to.map(encodeURIComponent).join(',')+'?subject='+encodeURIComponent('Elo: preciso de resgate')+'&body='+encodeURIComponent('Estou sem acesso ao Elo'+(h.me?' ('+h.me+')':'')+'. Abra Elo › Configurações › Acessos › Resgate e me mande o pacote por e-mail e o código por mensagem.')}
});

/* ================= ATUALIZAÇÃO 14 ================= */
/* --- estilo novo (injetado; não mexe no app.css) --- */
{const st=document.createElement('style');st.textContent=`
.chip.stk{display:block;width:max-content;max-width:110px;margin:2px 0 2px auto;white-space:normal;text-align:center;line-height:1.15;border-radius:14px;padding:3px 9px}
.splink{display:inline-block;margin-left:8px;font-size:.62em;font-weight:700;color:#3f6f5c;background:#E6F3EC;border-radius:99px;padding:3px 10px;cursor:pointer;vertical-align:middle}
.splink:hover{background:#d4ebdf}
.famF{display:grid;gap:6px;margin-bottom:6px}.famr{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,.9fr) auto;gap:6px;align-items:center}
.famr input,.famr select{min-width:0}.famL>div{padding:2px 0}
@media(max-width:560px){.famr{grid-template-columns:1fr 1fr auto}.famr input[name=fam_n]{grid-column:1/-1}}
.fdh{display:none;cursor:grab;margin-right:6px;color:#9aa;letter-spacing:-2px;user-select:none;touch-action:none}
@media(hover:hover) and (pointer:fine){.fdh{display:inline-block}}
.fcell.fdrop{outline:2px dashed #7bbf9f;outline-offset:2px;border-radius:8px}.fcell.fdrag{opacity:.45}
`;document.head.appendChild(st)}

/* --- fases empilhadas na lista --- */
function stkTxt(t){const w=String(t||'').trim().split(/\s+/),o=[];let pre='';w.forEach((x,i)=>{if(x.length<=3&&i<w.length-1){pre+=x+' ';return}o.push(pre+x);pre=''});if(pre)o.push(pre.trim());return o.map(esc).join('<br>')}
function phChipS(c){const mk=(n,i)=>`<span class="chip stk" style="--c:${pc(i)}">${stkTxt(n)}</span>`;const t=tiposOf(c);
 if(t.length)return t.map(id=>{const i=S.phases.findIndex(p=>p.id===id);return i<0?'':mk(S.phases[i].name,i)}).join('');
 const p=phOf(c);return p?mk(p.name,S.phases.indexOf(p)):''}

/* --- cônjuge: vínculo entre dois cadastros --- */
const spOf=c=>c&&c.conjugeId?pById(c.conjugeId)||null:null;
const oppG=g=>g==='Feminino'?'Masculino':g==='Masculino'?'Feminino':'';
function spRel(){return 'Cônjuge'}
const ADDR_K=['rua','bairro','cidade','estado','cep','pais'];
function spouseSync(tg){
 const name=String(tg.conjuge||'').trim();let sp=spOf(tg);
 const unlink=(a,b)=>{if(a)a.conjugeId='';if(b&&b.conjugeId===(a&&a.id))b.conjugeId=''};
 if(sp&&nrmG(sp.nome)!==nrmG(name)){if(sp.conjugeId===tg.id)sp.conjugeId='';tg.conjugeId='';sp=null}
 if(!name){tg.conjugeId='';return}
 if(!sp){
  {const L=S.contacts.filter(x=>x.id!==tg.id&&nrmG(x.nome)===nrmG(name)&&(!x.conjugeId||x.conjugeId===tg.id||!cById(x.conjugeId)));sp=L.find(x=>x.conjugeId===tg.id)||L.find(x=>tg.igrejaId&&x.igrejaId===tg.igrejaId)||(L.length===1&&(nmKey(name).split(/\s+/).length>1||!tg.igrejaId||!L[0].igrejaId)?L[0]:null)}
  if(sp){const o=sp.conjugeId&&S.contacts.find(x=>x.id===sp.conjugeId);if(o&&o.id!==tg.id&&o.conjugeId===sp.id)o.conjugeId=''}
  else{
   sp=Object.assign({id:'p'+uid(),fotos:[],groups:(tg.groups||[]).slice(),notas:''},
    {nome:name,igrejaId:tg.igrejaId||'',fase:tg.fase,tipos:(tg.tipos||[]).slice(),userStatus:tg.userStatus,genero:oppG(tg.genero),via:tg.via||'',viaIgrejaId:tg.viaIgrejaId||'',parceiroDesde:tg.parceiroDesde||''});
   ADDR_K.forEach(k=>{if(tg[k])sp[k]=tg[k]});
   S.contacts.push(sp);toast('Também criei o cadastro de '+name+' (mesma igreja e mesma fase).')}
 }
 tg.conjugeId=sp.id;sp.conjugeId=tg.id;sp.conjuge=tg.nome;
 if(tg.aniv)sp.anivConjuge=tg.aniv;if(sp.aniv)tg.anivConjuge=sp.aniv;
 const cas=tg.anivCasamento||sp.anivCasamento;if(cas){tg.anivCasamento=cas;sp.anivCasamento=cas}
 syncDates(sp)}

/* --- migração 14: Família nova, relacionamentos, vínculos antigos --- */
const REL_PAD=['Cônjuge','Filho(a)','Pai','Mãe','Irmão(ã)','Primo(a)','Cunhado(a)','Sogro(a)','Genro/Nora','Neto(a)','Avô/Avó','Tio(a)','Sobrinho(a)','Amigo(a)'];
function migrateA14(){
 if(!Array.isArray(S.relacoes)||!S.relacoes.length)S.relacoes=REL_PAD.slice();
 if(!S.meta)S.meta={};
 if((S.meta.fv||0)<7){
  const fa=(S.fields.familia||[]).filter(f=>!['lado','nivel','filhos','irmaos'].includes(f.k));
  if(!fa.some(f=>f.k==='fam'))fa.push({k:'fam',label:'Família (nome, relacionamento, aniversário)',type:'fam',vis:true,builtin:true});
  S.fields.familia=fa;
  const split=t=>String(t||'').split(/,|;|\se\s/).map(x=>x.trim()).filter(Boolean);
  S.contacts.forEach(c=>{
   if(!Array.isArray(c.fam)){c.fam=[];
    split(c.filhos).forEach(n=>c.fam.push({id:uid(),nome:n,rel:'Filho(a)',aniv:''}));
    split(c.irmaos).forEach(n=>c.fam.push({id:uid(),nome:n,rel:'Irmão(ã)',aniv:''}))}
   delete c.filhos;delete c.irmaos});
  S.contacts.forEach(c=>{
   if(c.conjugeId||!c.conjuge)return;
   const m=S.contacts.filter(x=>x.id!==c.id&&nrmG(x.nome)===nrmG(c.conjuge));
   if(m.length===1&&!m[0].conjugeId&&(!m[0].conjuge||nrmG(m[0].conjuge)===nrmG(c.nome))){c.conjugeId=m[0].id;m[0].conjugeId=c.id;if(!m[0].conjuge)m[0].conjuge=c.nome}});
  S.meta.fv=7}}
if(typeof TYPE_PT==='object')TYPE_PT.fam='lista de familiares';

/* --- ações: família e cônjuge --- */
Object.assign(A,{
 famAdd(d,e){const box=e.target.closest('.fld').querySelector('.famF');box.insertAdjacentHTML('beforeend',famRow({}));const i=box.querySelectorAll('.famr input[name=fam_n]');i[i.length-1].focus()},
 famDel(d,e){const r=e.target.closest('.famr'),box=r.parentElement;r.remove();if(!box.querySelector('.famr'))box.insertAdjacentHTML('beforeend',famRow({}))},
 sugConj(d){const frm=$('#frm');if(!frm)return;const i=frm.elements['f_conjuge'];if(i)i.value=d.n;const b=$('#sugC');if(b)b.innerHTML=''}
});
document.addEventListener('input',e=>{
 const el=e.target,frm=el.closest&&el.closest('#frm');return;
 let box=frm.querySelector('#sugC');if(!box){box=document.createElement('div');box.id='sugC';box.className='sug';el.closest('.fld').appendChild(box)}
 const q=noAcc(el.value),me=frm.dataset.cid||'';if(q.length<2){box.innerHTML='';return}
 const hits=W.contacts.filter(c=>c.id!==me).map(c=>[c,fzScore(q,c.nome)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,6);
 box.innerHTML=hits.length?`<div class="sml mut" style="margin:4px 0">Já cadastrado: toque para usar este (vincula, não duplica)</div>${hits.map(c=>`<div class="li clk" data-a="sugConj" data-n="${esc(c.nome)}"><div class="grow"><b>${esc(c.nome)}</b><span class="mut sml">${esc((chById(c.igrejaId)||{}).name||'')}</span></div></div>`).join('')}`
  :`<div class="sml" style="margin:4px 0;color:var(--mint-d,#3f7f5c)">Nenhum cadastro com esse nome: ao salvar, o contato de ${esc(el.value.trim())} será criado na mesma igreja e fase.</div>`});

/* --- arrastar campos na ficha (computador) --- */
{let g=null;
 document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('.fdh');if(!h)return;const cell=h.closest('.fcell');g={k:cell.dataset.fk,t:cell.dataset.ft,e:cell.dataset.fe,el:cell};cell.classList.add('fdrag');e.preventDefault()});
 document.addEventListener('pointermove',e=>{if(!g)return;document.querySelectorAll('.fcell.fdrop').forEach(x=>x.classList.remove('fdrop'));const t=document.elementFromPoint(e.clientX,e.clientY),c=t&&t.closest&&t.closest('.fcell');if(c&&c!==g.el&&c.dataset.ft===g.t)c.classList.add('fdrop')});
 document.addEventListener('pointerup',e=>{if(!g)return;const o=g;g=null;o.el.classList.remove('fdrag');document.querySelectorAll('.fcell.fdrop').forEach(x=>x.classList.remove('fdrop'));
  const t=document.elementFromPoint(e.clientX,e.clientY),c=t&&t.closest&&t.closest('.fcell');if(!c||c===o.el||c.dataset.ft!==o.t)return;
  const arr=(o.e==='ig'?S.fieldsIgr:S.fields)[o.t];if(!arr)return;
  const a=arr.findIndex(f=>f.k===o.k),b=arr.findIndex(f=>f.k===c.dataset.fk);if(a<0||b<0)return;
  const f=arr.splice(a,1)[0],ti=arr.findIndex(x=>x.k===c.dataset.fk);f.blk=arr[ti].blk===1?1:0;arr.splice(b>a?ti+1:ti,0,f);commit()})}

/* ================= ATUALIZAÇÃO 15 ================= */
{const st=document.createElement('style');st.textContent=`
.fxr{border:1px solid var(--line);border-radius:14px;padding:8px;margin-bottom:8px;background:#fff}
.fxm{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) minmax(0,1fr) auto auto;gap:6px;align-items:center}
.fxr.fp .fxm{grid-template-columns:minmax(0,1.3fr) minmax(0,.9fr) minmax(0,.9fr) minmax(0,.9fr) auto auto}
.fxm input,.fxm select{min-width:0}
@media(max-width:560px){.fxm,.fxr.fp .fxm{grid-template-columns:1fr 1fr auto auto}.fxm input[name=fx_n]{grid-column:1/-1}}
.fxs{display:none;gap:6px;margin-top:6px;flex-wrap:wrap}.fxs input{flex:1;min-width:130px}
.fxa{font-size:12px;color:var(--mut);margin-top:3px;min-height:14px}
.fxph{cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px;padding:6px 9px}
.fxph img{width:26px;height:26px;border-radius:8px;object-fit:cover}
.ageh{font-size:12.5px;color:#3f7f5c;font-weight:700;margin-top:3px}
.nmlink{font-weight:800;text-decoration:underline dotted;cursor:pointer}.nmlink:hover{color:var(--pri2)}
.kinr{display:flex;gap:8px;align-items:center;padding:3px 0}.kinr .av{flex:none}
.splink{position:relative}
.sph{display:none;position:absolute;left:0;top:100%;margin-top:6px;z-index:60;background:#fff;border-radius:16px;box-shadow:0 8px 26px rgba(0,0,0,.22);padding:6px;cursor:pointer;line-height:0}
.sph .av{width:96px;height:96px;border-radius:14px;font-size:32px}
@media(hover:hover){.splink:hover .sph{display:block}}
.splink.open .sph{display:block}
.zoomov{position:fixed;inset:0;background:rgba(0,0,0,.86);z-index:400;display:flex;align-items:center;justify-content:center;padding:14px;cursor:zoom-out}
.zoomov img{max-width:96vw;max-height:90vh;border-radius:14px}
.texp{margin:-4px 0 8px 40px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#FBF8F3}
.tps{font-size:11px;margin:0 0 2px;text-align:right}
.bt{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) auto;gap:6px;margin-bottom:6px;align-items:center}
.bt input{min-width:0}.bth{font-size:12px;font-weight:800;color:var(--mut)}
@media(max-width:560px){.bt{grid-template-columns:1fr 1fr auto}.bt input[name=b_n]{grid-column:1/-1}.bth{display:none}}
.rhb{white-space:pre-wrap;font-size:13.5px;margin:3px 0 6px}
.rhd summary{cursor:pointer;font-size:13.5px}
.rh{margin-top:6px}
.relp{border:1px solid var(--line);border-radius:14px;padding:10px;margin-bottom:10px;background:#fff}
#relprint{display:none}
@media print{
 body.printing-rel>*:not(#relprint){display:none!important}
 body.printing-rel #relprint{display:block!important;padding:0;color:#000;background:#fff}
 body.printing-rel .relp,body.printing-rel .card{box-shadow:none;break-inside:avoid-page}
 .noprint{display:none!important}
 @page{margin:14mm}
}
`;document.head.appendChild(st)}

/* ---------- utilidades ---------- */
const EC=['Solteiro(a)','Casado(a)','Viúvo(a)','Divorciado(a)','Outro'];
const isKid=m=>!!m&&m.rel==='Filho(a)';
const nmOf=m=>{const p=m&&m.pid&&pById(m.pid);return p?p.nome:((m&&m.nome)||'')};
function ageParts(d){if(!d||!/^\d{4}-\d{2}-\d{2}$/.test(d))return null;const b=new Date(d+'T12:00'),t=new Date(TODAY+'T12:00');if(isNaN(b)||b>t)return null;let y=t.getFullYear()-b.getFullYear(),m=t.getMonth()-b.getMonth();if(t.getDate()<b.getDate())m--;if(m<0){y--;m+=12}return{y,m,d:Math.round((t-b)/864e5)}}
const ageTxt=d=>ageFull(d);
const wedTxt=d=>{const a=ageParts(d);if(!a)return '';return a.y>=1?a.y+(a.y===1?' ano':' anos')+' de casados':a.m+(a.m===1?' mês':' meses')+' de casados'};
const nmLink=id=>{const e=id&&cById(id);return e?`<span class="nmlink" data-a="openEnt" data-id="${esc(id)}" title="Abrir o cadastro">${esc(nameOf(id))}</span>`:esc(nameOf(id))};
const digits=s=>String(s||'').replace(/\D/g,'');

/* ---------- telefones: um campo só, com + ---------- */
const TEL_LAB=['Telefone / WhatsApp','Telefone','WhatsApp','Celular','Comercial','Casa'];
function telsOf(c,ch){
 if(Array.isArray(c.tels))return c.tels;
 const t=ch?c.phone:c.telefone,w=c.whatsapp,o=[];
 if(t&&w&&digits(t)!==digits(w)){o.push({id:uid(),l:'Telefone',n:t},{id:uid(),l:'WhatsApp',n:w})}
 else if(t||w)o.push({id:uid(),l:(t&&w)?'Telefone / WhatsApp':(w?'WhatsApp':'Telefone'),n:t||w});
 return o}
function telsPost(c,ch){
 const L=(Array.isArray(c.tels)?c.tels:[]).filter(x=>String(x.n||'').trim());c.tels=L;
 const w=L.find(x=>/whats/i.test(x.l||'')),t=L.find(x=>!/whats/i.test(x.l||'')||/\//.test(x.l||''));
 c[ch?'phone':'telefone']=t?t.n:(L[0]?L[0].n:'');c.whatsapp=w?w.n:''}
function telRow(m){m=m||{};return `<div class="row telr" style="flex-wrap:nowrap;gap:6px;margin:3px 0"><input name="tel_l" list="dlTel" placeholder="Nome do campo" value="${esc(m.l||'')}" style="flex:0 0 38%;min-width:0"><input name="tel_n" type="tel" placeholder="+55 11 90000-0000" value="${esc(m.n||'')}" style="flex:1;min-width:0"><button type="button" class="ib sm" data-a="telDel" aria-label="Remover">${ic('x')}</button></div>`}
FT.tels=(d,val)=>{const a=Array.isArray(val)&&val.length?val:[{l:'Telefone / WhatsApp'}];return `<div class="fld full"><label>${esc(d.label)}</label><div class="telB">${a.map(telRow).join('')}</div><button type="button" class="btn soft sm" data-a="telAdd">+ Adicionar número</button><datalist id="dlTel">${TEL_LAB.map(x=>`<option value="${x}">`).join('')}</datalist></div>`};
FRD.tels=frm=>[...frm.querySelectorAll('.telr')].map(r=>({id:uid(),l:r.querySelector('[name=tel_l]').value.trim()||'Telefone',n:r.querySelector('[name=tel_n]').value.trim()})).filter(x=>x.n);
function telsView(c){const a=telsOf(c,isCh(c));if(!a.length)return '<span class="mut">—</span>';
 return a.map(x=>`<div><span class="mut">${esc(x.l||'')}:</span> <a href="tel:${esc(x.n)}">${esc(x.n)}</a>${/whats|\//i.test(x.l||'')&&digits(x.n)?` · <a href="https://wa.me/${digits(x.n)}" target="_blank" rel="noopener">abrir no WhatsApp</a>`:''}</div>`).join('')}

/* ---------- cônjuge e status do relacionamento ---------- */
const RELST=['Ativo','Viúvo(a)','Separado','Outro'];
FT.conj=(d,val)=>{
 const o=val&&typeof val==='object'?val:{n:val||''},s=o.s||'Ativo',prev=s==='Separado'||s==='Viúvo(a)';
 return `<div class="fld full conjB"><label>${esc(d.label)}</label>
 <div class="row" style="gap:8px;flex-wrap:wrap;margin-bottom:4px"><select name="f_relStatus" style="flex:0 0 200px">${RELST.map(x=>`<option value="${x}"${x===s?' selected':''}>Status do relacionamento: ${x}</option>`).join('')}</select><input type="text" name="f_relOutro" placeholder="Qual?" value="${esc(o.o||'')}" style="flex:1;min-width:120px;${s==='Outro'?'':'display:none'}"></div>
 <div class="fld" data-w="ant" style="${prev?'':'display:none'}"><label>Cônjuge anterior</label><input type="text" name="f_conjugeAnt" value="${esc(o.a||'')}"></div>
 <div class="fld" data-w="atu"><label data-lab="atu">${prev?'Cônjuge atual':'Nome do cônjuge'}</label><input type="text" name="f_conjuge" value="${esc(o.n||'')}"></div></div>`};
FRD.conj=frm=>{const g=n=>{const e=frm.elements[n];return e?e.value.trim():''};return{__m:1,conjuge:g('f_conjuge'),conjugeAnt:g('f_conjugeAnt'),relStatus:g('f_relStatus')||'Ativo',relOutro:g('f_relOutro')}};
function conjRefresh(f,move){
 const s=f.elements['f_relStatus'];if(!s)return;const v=s.value,prev=v==='Separado'||v==='Viúvo(a)',B=s.closest('.conjB');
 const ant=f.elements['f_conjugeAnt'],atu=f.elements['f_conjuge'];
 if(move){if(prev&&ant&&atu&&!ant.value&&atu.value){ant.value=atu.value;atu.value=''}else if(!prev&&ant&&atu&&!atu.value&&ant.value){atu.value=ant.value;ant.value=''}}
 B.querySelector('[data-w=ant]').style.display=prev?'':'none';B.querySelector('[data-lab=atu]').textContent=prev?'Cônjuge atual':'Nome do cônjuge';
 f.elements['f_relOutro'].style.display=v==='Outro'?'':'none'}
function conjView(c){
 const s=c.relStatus||'Ativo',sp=spOf(c),prev=s==='Separado'||s==='Viúvo(a)',out=[];
 if(c.conjuge)out.push(`<div>${prev?'<span class="mut">Cônjuge atual:</span> ':''}${sp?`<span class="nmlink" data-a="selP" data-id="${sp.id}">${esc(c.conjuge)}</span>`:esc(c.conjuge)}</div>`);
 if(c.conjugeAnt)out.push(`<div><span class="mut">Cônjuge anterior:</span> ${esc(c.conjugeAnt)}</div>`);
 if(s!=='Ativo'||out.length)out.push(`<div class="sml mut">Status: ${esc(s==='Outro'?(c.relOutro||'Outro'):s)}</div>`);
 return out.length?out.join(''):'<span class="mut">—</span>'}

/* ---------- filhos e outros parentes ---------- */
const fxBox=(d,val,kind)=>{const a=Array.isArray(val)&&val.length?val:[];return `<div class="fld full"><label>${esc(d.label)}</label><div class="fxbox" data-kind="${kind}">${a.map(m=>fxRow(m,kind)).join('')}</div><button type="button" class="btn soft sm" data-a="fxAdd" data-kind="${kind}">+ Adicionar ${kind==='f'?'filho(a)':'parente'}</button></div>`};
FT.filhos=(d,val)=>fxBox(d,val,'f');FT.parentes=(d,val)=>fxBox(d,val,'p');
FRD.filhos=frm=>readFx(frm,'f');FRD.parentes=frm=>readFx(frm,'p');

/* gênero do pai/mãe e relação inversa */
const REL_INV={'Pai':'Filho(a)','Mãe':'Filho(a)','Pai/Mãe':'Filho(a)','Irmão(ã)':'Irmão(ã)','Primo(a)':'Primo(a)','Cunhado(a)':'Cunhado(a)','Sogro(a)':'Genro/Nora','Genro/Nora':'Sogro(a)','Neto(a)':'Avô/Avó','Avô/Avó':'Neto(a)','Tio(a)':'Sobrinho(a)','Sobrinho(a)':'Tio(a)','Amigo(a)':'Amigo(a)'};
const parRel=c=>{const g=genderOf(c);return g==='f'?'Mãe':g==='m'?'Pai':'Pai/Mãe'};

/* ---------- Parceiro (fase) + tipos ---------- */
function parcFix(tg,v,wasP,pf){
 const firstPh=(S.phases.find(p=>!p.partner)||{}).id;if(!Array.isArray(tg.tipos))tg.tipos=[];
 if(tg.fase==='__parc'){tg.fase=(pf&&pf!=='__parc'&&S.phases.some(p=>p.id===pf&&!p.partner))?pf:firstPh;if(!tg.tipos.length)tg.__need=1}
 else if(wasP&&v&&'fase' in v&&v.fase!=='__parc')tg.tipos=[];
 if(tg.tipos.length&&!tg.parceiroDesde)tg.parceiroDesde=TODAY}
function askTipos(c,cb){
 const d=$('#dlg'),tp=S.phases.filter(p=>p.partner);
 d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>Tipo de parceria</b></div><p class="sml mut">Marque os tipos que valem para ${esc(c.nome||c.name||'')}.</p><div class="row" style="margin:6px 0 12px;gap:14px">${tp.map(p=>`<label class="chk"><input type="checkbox" value="${p.id}"${tiposOf(c).includes(p.id)?' checked':''}> ${esc(p.name)}</label>`).join('')||'<span class="mut sml">Cadastre tipos em Configurações › Fases e tipos de parceria.</span>'}</div><div class="sh-f"><span class="sp"></span><button class="btn ghost" data-a="closeD">Agora não</button><button class="btn" id="tpOk">Confirmar</button></div></div>`;
 d.classList.add('on');$('#tpOk').onclick=()=>{const t=[...d.querySelectorAll('input:checked')].map(x=>x.value);closeD();if(t.length){c.tipos=t;if(!c.parceiroDesde)c.parceiroDesde=TODAY}cb&&cb(t)}}
function needTipos(t){if(t&&t.__need){delete t.__need;setTimeout(()=>askTipos(t,()=>commit()),60)}}
function phChipS(c){const mk=(n,i)=>`<span class="chip stk" style="--c:${pc(i)}">${stkTxt(n)}</span>`,t=tiposOf(c);
 if(t.length){const ns=t.map(id=>(S.phases.find(p=>p.id===id)||{}).name).filter(Boolean);return mk('Parceiro',S.phases.findIndex(p=>p.id===t[0]))+(ns.length?`<div class="tps mut">${esc(ns.join(' · '))}</div>`:'')}
 const p=phOf(c);return p?mk(p.name,S.phases.indexOf(p)):''}

/* valores para os formulários */
function fv15(c){
 const ch=isCh(c),o=Object.assign({},c);o.tels=telsOf(c,ch);
 if(!ch){o.conjuge={n:c.conjuge||'',a:c.conjugeAnt||'',s:c.relStatus||'Ativo',o:c.relOutro||''};o.filhos=(c.fam||[]).filter(isKid);o.parentes=(c.fam||[]).filter(m=>!isKid(m))}
 if(isPartner(c))o.fase='__parc';return o}

/* ---------- formulários ---------- */
function parcToggle(f){const s=f&&f.elements['f_fase'],w=f&&f.querySelector('.tiposW');if(s&&w)w.style.display=s.value==='__parc'?'':'none'}
function formHook(){const f=$('#frm');if(!f)return;f.querySelectorAll('input[type=date]').forEach(ageRefresh);conjRefresh(f,false);parcToggle(f)}
document.addEventListener('input',e=>{const el=e.target;if(el.type==='date'&&el.closest&&el.closest('#frm'))ageRefresh(el)});
document.addEventListener('change',e=>{
 const el=e.target,frm=el.closest&&el.closest('#frm');if(!frm)return;
 if(el.name==='f_relStatus')conjRefresh(frm,true);
 if(el.name==='f_fase')parcToggle(frm);
 if(el.name==='fx_e'){const s=el.closest('.fxr').querySelector('.fxs');s.style.display=el.value==='Casado(a)'?'flex':'none'}
 if(el.name==='fx_file'&&el.files[0]){const r=el.closest('.fxr');shrink(el.files[0],u=>{r.querySelector('[name=fx_foto]').value=u;r.querySelector('.fxi').innerHTML=`<img src="${u}" alt="">`})}
 if(el.name==='f_contactId'&&frm.elements['f_iniciou'])iniFill(frm)});
Object.assign(A,{
 fxAdd(d,e){const box=e.target.closest('.fld').querySelector('.fxbox');box.insertAdjacentHTML('beforeend',fxRow({},d.kind));const i=box.querySelectorAll('input[name=fx_n]');i[i.length-1].focus()},
 fxDel(d,e){e.target.closest('.fxr').remove()},
 telAdd(d,e){const b=e.target.closest('.fld').querySelector('.telB');b.insertAdjacentHTML('beforeend',telRow({}));const i=b.querySelectorAll('input[name=tel_n]');i[i.length-1].focus()},
 telDel(d,e){const r=e.target.closest('.telr'),b=r.parentElement;r.remove();if(!b.querySelector('.telr'))b.insertAdjacentHTML('beforeend',telRow({l:'Telefone / WhatsApp'}))},
 setParc(){const c=ctxEnt();if(!c)return;if(isPartner(c)){toast('Já é Parceiro. Ajuste os tipos logo abaixo.');return}askTipos(c,t=>{if(!t.length)toast('Marque ao menos um tipo para ser Parceiro.');commit()})},
 openEnt(d){const id=d.id;if(chById(id))A.openChurch({id});else if(cById(id))A.selP({id})},
 zoomPh(d){const c=cById(d.id),src=c&&c.fotos&&c.fotos[0];if(!src)return;const o=document.createElement('div');o.className='zoomov';o.innerHTML=`<img src="${src}" alt="Foto ampliada">`;o.onclick=()=>o.remove();document.body.appendChild(o)},
 spTap(d,e){const el=e.target.closest('.splink');if(matchMedia('(hover:hover)').matches){A.selP(d);return}el.classList.toggle('open')},
 taskExp(d){U.texp=U.texp||{};U.texp[d.id]=!U.texp[d.id];render()}
});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){document.querySelectorAll('.zoomov').forEach(x=>x.remove())}});

/* ---------- salvar contato ---------- */
function contactSave(c,v,frm,onSaved){
 const wasP=c?isPartner(c):false,pf=c?c.fase:'',cj0=c?c.conjuge:'';let tg=c;
 if(c)Object.assign(c,v);
 else{const n=Object.assign({id:newP(),fotos:[],groups:[],notas:'',userStatus:(S.userStatuses||[])[0]||''},inW()?{pais:'',papel:'pessoa',estagio:1,walk:{}}:{pais:'Brasil'},v);W.contacts.push(n);tg=n;U.cid=n.id;goV('pessoas');onSaved&&onSaved(n.id)}
 parcFix(tg,v,wasP,pf);telsPost(tg,false);
 if(!tiposOf(tg).some(isFinPh)){tg.via='';tg.viaIgrejaId=''}else if(tg.via!=='Parceria via igreja')tg.viaIgrejaId='';
 if(tiposOf(tg).length&&!tg.parceiroDesde)tg.parceiroDesde=TODAY;
 if(U.pendFoto){(tg.fotos=tg.fotos||[]).push(U.pendFoto);U.pendFoto=null}
 applyDeps(frm,tg.id);spouseSync(tg,nrmG(cj0)!==nrmG(tg.conjuge));famFresh(tg);famSave(tg,v);syncDates(tg);commit();needTipos(tg)}
const delContact=id=>()=>{const g0=cById(id)||{},gs=spOf(g0);W.contacts=W.contacts.filter(x=>x.id!==id);W.contacts.forEach(x=>{if(x.conjugeId===id){x.conjugeId='';if(nrmG(x.conjuge)===nrmG(g0.nome)){x.conjuge='';x.anivConjuge=''}}if(gs)(x.fam||[]).forEach(m=>{if(m.pid===gs.id&&m.sp){m.sp='';m.cas='';if(m.ec==='Casado(a)')m.ec=''}});if(Array.isArray(x.fam)){const f=x.fam.filter(m=>m.pid!==id);if(f.length!==x.fam.length)x.fam=f}});S.tasks=S.tasks.filter(t=>t.contactId!==id);S.history=S.history.filter(h=>h.contactId!==id);S.gifts=S.gifts.filter(g=>g.contactId!==id);if(S.prayers)S.prayers=S.prayers.filter(p=>p.contactId!==id);W.churches.forEach(ch=>ch.societies.forEach(s=>{s.leaders=s.leaders.filter(l=>l!==id);if(s.roles)delete s.roles[id];Object.keys(s.yrs||{}).forEach(y=>{const e=s.yrs[y];e.leaders=e.leaders.filter(l=>l!==id);if(e.roles)delete e.roles[id]})}));U.cid=null;commit()};
const photoExtra=()=>`<div class="row" style="margin-top:12px">${fotoBtns('id="nfcam"','id="nfoto"')}<button type="button" class="btn soft sm" data-a="pasteImg">${ic('edit')} Colar foto</button><img id="nfprev" alt="" style="display:none;width:56px;height:56px;border-radius:14px;object-fit:cover"><span class="sml mut">No computador: copie a imagem e use Ctrl+V.</span></div>`;
function contactForm(id,preset={},onSaved){
 const c=id?cById(id):null;U.pendFoto=null;if(id?isF(id):inW())return fldForm(c,preset,onSaved);
 if(!c&&!U.fullNew)return simpleContactForm(preset,onSaved);
 U.fullNew=false;
 const extra=`<div id="depBox"></div><div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="geoChurch">${ic('map')} Localizar pelo endereço (para o mapa)</button></div>${photoExtra()}`;
 openForm({title:c?'Editar contato':'Novo contato (completo)',defs:sectionDefs(['basico','endereco','parceria','familia']),extra,vals:c?fv15(c):Object.assign({fase:(S.phases.find(p=>!p.partner)||{}).id,userStatus:S.userStatuses[0],pais:'Brasil'},preset),
  save:(v,frm)=>contactSave(c,v,frm,onSaved),del:c?delContact(id):null});
 const frm=$('#frm');if(!c)frm.dataset.sug=U.leadCtx?'lider':'contato';frm.dataset.cid=id||'';depBox(frm,id||'');viaToggle(frm)}
function simpleContactForm(preset,onSaved){
 const L=(k,d)=>{for(const t of Object.keys(S.fields)){const f=(S.fields[t]||[]).find(x=>x.k===k);if(f)return f.label}return d};
 const defs=[{k:'nome',label:L('nome','Nome'),type:'text',full:1},{k:'tels',label:L('tels','Telefone / WhatsApp'),type:'tels'},{k:'conjuge',label:'Cônjuge (opcional)',type:'text'},{k:'igrejaId',label:L('igrejaId','Igreja'),type:'select',src:'churches'},{k:'fase',label:L('fase','Fase da parceria'),type:'select',src:'phases'},{k:'tipos',label:'Tipos de parceria',type:'multi',src:'partnerPhases'}];
 U.simpDefs=defs;
 const extra=`<div id="depBox"></div>${photoExtra()}<div class="row" style="margin-top:12px;gap:8px">${btn('batchOpen','Cadastrar várias pessoas','','soft sm')}${btn('fullNewOpen','Formulário completo','','ghost sm')}</div><div class="sml mut" style="margin-top:6px">Aqui só o essencial. Depois, abra o contato e toque em Editar para ver todos os campos.</div>`;
 openForm({title:'Novo contato',defs,extra,vals:Object.assign({fase:(S.phases.find(p=>!p.partner)||{}).id},preset),
  save:(v,frm)=>contactSave(null,v,frm,onSaved)});
 const frm=$('#frm');frm.dataset.sug=U.leadCtx?'lider':'contato';frm.dataset.cid='';
 const tq=frm.querySelector('[name=f_tipos]'),w=tq&&tq.closest('.fld');if(w)w.classList.add('tiposW');
 depBox(frm,'');parcToggle(frm);const n=frm.elements['f_nome'];if(n){n.focus()}
 if(preset&&preset.nome)n.dispatchEvent(new Event('input',{bubbles:true}))}
Object.assign(A,{
 fullNewOpen(){const f=$('#frm');if(!f)return;const pk=(f.elements['f_conjuge']||{dataset:{}}).dataset.pid;let v={};try{v=readForm(f,U.simpDefs||[])}catch(e){}closeM();U.fullNew=true;contactForm(null,v);
  /* o cônjuge escolhido na lista continua escolhido */
  const i=pk&&$('#frm').elements['f_conjuge'];if(i){i.dataset.pid=pk;fsMark(i)}}
});
function churchForm(id,preset={}){
 const c=id?chById(id):null,fd=id?isF(id):inW();U.pendFoto=null;
 openForm({title:c?'Editar igreja':'Nova igreja',vals:c?fv15(c):Object.assign({pais:fd?'':'Brasil'},preset),defs:fd?fChDefs():sectionDefs(['basico','endereco','parceria'],S.fieldsIgr),
  extra:`<div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="geoChurch">${ic('map')} Localizar pelo endereço</button><span class="sml mut">Usa o OpenStreetMap (precisa de internet). Você também pode digitar latitude e longitude.</span></div>${photoExtra()}`,
  save:v=>{const wasP=c?isPartner(c):false,pf=c?c.fase:'',ps0=c?c.pastor:'';let t=c;
   if(c)Object.assign(c,v);else{const n=Object.assign({id:newC(),societies:[],tipos:[],fotos:[]},v);if(!n.tipos)n.tipos=[];W.churches.push(n);t=n;U.chid=n.id;goV('igrejas')}
   parcFix(t,v,wasP,pf);telsPost(t,true);pastorEnsure(t,ps0);if(U.pendFoto){(t.fotos=t.fotos||[]).push(U.pendFoto);U.pendFoto=null}
   commit();needTipos(t)},
  del:c?()=>{W.churches=W.churches.filter(x=>x.id!==id);W.contacts.forEach(p=>{if(p.igrejaId===id)p.igrejaId='';if(p.viaIgrejaId===id){p.viaIgrejaId='';p.via=''}});S.tasks=S.tasks.filter(t=>t.contactId!==id);S.history=S.history.filter(h=>h.contactId!==id);S.gifts=S.gifts.filter(g=>g.contactId!==id);if(S.prayers)S.prayers=S.prayers.filter(p=>p.contactId!==id);U.chid=null;commit()}:null});
 if(fd)paisReq();if(!c){const f=$('#frm');f.dataset.sug='igreja';const n=f.elements['f_name'];if(preset&&preset.name&&n)n.dispatchEvent(new Event('input',{bubbles:true}))}}
function tabForm(tab,c){
 const ch=isCh(c),defs=blkDefs(tab,fsOf(c,tab).filter(f=>f.vis!==false));
 openForm({title:'Editar '+({basico:'dados básicos',endereco:'endereço',parceria:'parceria',familia:'família'}[tab]),defs,vals:fv15(c),save:v=>{
  const wasP=isPartner(c),pf=c.fase,cj0=c.conjuge,ps0=c.pastor;Object.assign(c,v);
  if(tab==='basico'||tab==='parceria')parcFix(c,v,wasP,pf);else if(c.fase==='__parc')c.fase=pf;
  if('tels' in v)telsPost(c,ch);if(ch&&tab==='basico')pastorEnsure(c,ps0);
  if(!ch){if(tab==='basico'||tab==='familia')spouseSync(c,nrmG(cj0)!==nrmG(c.conjuge));if(tab==='familia'){famFresh(c);famSave(c,v)}syncDates(c)}
  commit();needTipos(c)}});$('#frm').dataset.cid=c.id;if(isF(c.id))paisReq();
 if(!ch&&tab==='parceria')viaToggle($('#frm'))}

/* ---------- busca vazia → "Novo" já com o texto digitado ---------- */
{const _nl=A.newLeader;
 A.newContact=function(d){U.leadCtx=null;closeM();const pre=(d&&d.ch)?{igrejaId:d.ch}:{},q=(U.q||'').trim();
  if(q&&!(d&&d.ch)&&U.view==='contatos'&&((U.sub.contatos||'pessoas')==='pessoas'||(inFd()&&U.fs!=='igrejas')))pre.nome=q;contactForm(null,pre)};
 A.newChurch=function(){closeM();const q=(U.q||'').trim();churchForm(null,(q&&U.view==='contatos'&&(U.sub.contatos==='igrejas'||(inFd()&&U.fs==='igrejas')))?{name:q}:{})}}

/* ---------- foto: colar imagem, igrejas ---------- */
C.photo=function(el){const f=el.files[0];if(!f)return;const e=cById(el.dataset.id);if(!e)return;shrink(f,u=>{(e.fotos=e.fotos||[]).push(u);commit()})};
function addPhotoTo(e,u){if(e){(e.fotos=e.fotos||[]).push(u);commit();toast('Foto colada em '+(e.nome||e.name)+'.')}}
function imgFromClip(items,cb){for(const it of items){if(it.type&&it.type.startsWith('image/')){const f=it.getAsFile?it.getAsFile():it;if(f){cb(f);return true}}}return false}
function ingestImage(file){
 shrink(file,u=>{
  if($('#nfprev')&&$('#frm')){U.pendFoto=u;const im=$('#nfprev');im.src=u;im.style.display='';toast('Imagem colada. Salve para guardar a foto.');return}
  const e=ctxEnt();if(e)addPhotoTo(e,u);else toast('Abra um contato ou uma igreja antes de colar a imagem.')})}
document.addEventListener('paste',e=>{
 if(!S||!U.auth)return;const cd=e.clipboardData;if(!cd)return;
 const fs=[...(cd.files||[])].filter(f=>f.type&&f.type.startsWith('image/'));if(!fs.length)return;
 e.preventDefault();ingestImage(fs[0])});
Object.assign(A,{pasteImg(){
 if(!navigator.clipboard||!navigator.clipboard.read){toast('Neste aparelho use Ctrl+V (computador) ou o botão Subir foto.');return}
 navigator.clipboard.read().then(async its=>{for(const it of its){const ty=it.types.find(t=>t.startsWith('image/'));if(ty){const b=await it.getType(ty);ingestImage(new File([b],'colada.'+ty.split('/')[1],{type:ty}));return}}toast('Não há imagem copiada. Copie uma imagem e tente de novo.')}).catch(()=>toast('Não consegui ler a área de transferência. Use Ctrl+V.'))}});

/* ---------- cônjuge: foto ao passar o mouse / tocar ---------- */
function spLink(c){const sp=spOf(c);
 if(sp)return `<span class="splink" data-a="spTap" data-id="${sp.id}" title="Abrir o cadastro">${ic('heart')} ${esc(spRel(c,sp))} ${esc(nmS(sp))}<span class="sph" data-a="selP" data-id="${sp.id}">${avatar(sp)}</span></span>`;
 return c.conjuge?`<span class="splink kin">${ic('heart')} Cônjuge ${esc(c.conjuge)}</span>`:''}

/* ---------- histórico: quem iniciou a conversa ---------- */
function iniOpts(cid){
 const out=[],push=n=>{if(n&&!out.includes(n))out.push(n)},c=cid&&cById(cid);
 if(c){if(chById(cid)){push(c.pastor);(c.societies||[]).forEach(s=>{const y=socY(s,socRef(s));(y.leaders||s.leaders||[]).forEach(l=>{const p=cById(l);if(p)push(p.nome)})})}
  else{push(c.nome);const sp=spOf(c);push(sp?sp.nome:c.conjuge)}}
 (S.users||[]).forEach(push);return out}
function iniFill(frm){const sel=frm.elements['f_iniciou'],cs=frm.elements['f_contactId'];if(!sel)return;const cur=sel.value;const os=iniOpts(cs&&cs.value);if(cur&&!os.includes(cur))os.push(cur);sel.innerHTML='<option value=""></option>'+os.map(o=>`<option value="${esc(o)}"${o===cur?' selected':''}>${esc(o)}</option>`).join('')}
function histForm(id,preset={}){
 const h=id?S.history.find(x=>x.id===id):null;
 const base=h?Object.assign({},h):Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],by:me(),frente:'fr_outros'},preset);const md=h?modoOf(base):(preset.modo||'online');base.modo=md;
 openForm({title:h?'Editar registro':'Registrar histórico',vals:base,
  defs:[{k:'title',label:'Título',type:'text',full:1},{k:'modo',label:'Como foi o contato?',type:'modo'},{k:'contactId',label:'Parceiro ou igreja',type:'select',src:'contacts'},{k:'by',label:'Quem conversou',type:'select',opts:S.users},{k:'iniciou',label:'Quem iniciou a conversa',type:'select',opts:iniOpts(base.contactId)},{k:'frente',label:'Frente',type:'select',opts:frOpts()},{k:'date',label:'Data',type:'date'},{k:'type',label:'Canal',type:'select',src:'taskTypes'},{k:'result',label:'Resultado',type:'select',opts:['Concluído','Atendeu','Não atendeu','Respondido','Enviado','Pendente']},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'O que aconteceu: o que falei, como falei, histórias (pode colar a conversa do WhatsApp)',type:'textarea',rows:6},{k:'mk',label:'Depois de salvar',type:'mk'}],
  extra:'<div class="sml mut" style="margin-top:6px">Com as duas marcadas, a tarefa vem primeiro e o pedido de oração em seguida. Sem marcar, só fecha.</div>',
  save:v=>{const mk=v.mkTask,mp=v.mkPray;delete v.mkTask;delete v.mkPray;const _f=$('#frm'),_p=!!(_f&&_f.elements['f_mPres']&&_f.elements['f_mPres'].checked);v.modo=_p?'presencial':'online';v.presencial=_p;hClean(h,v);if(h)Object.assign(h,v);else S.history.push(Object.assign({id:uid()},v));commit();
   if(mk)setTimeout(()=>taskForm(null,{contactId:v.contactId,type:v.type,purpose:v.purpose,...(v.frente?{frente:v.frente}:{}),...(mp?{__pray:prFromH(v)}:{})}),0);
   else if(mp)setTimeout(()=>prForm(null,prFromH(v)),0)},
  del:h?()=>{S.history=S.history.filter(x=>x.id!==id);commit()}:null});
 const fr=$('#frm');if(fr)['mOnline','mPres'].forEach(k=>{const e=fr.elements['f_'+k];if(e)e.onchange=()=>{if(e.checked){const o=fr.elements['f_'+(k==='mOnline'?'mPres':'mOnline')];if(o)o.checked=false}}})}

/* ---------- 4.7 · histórico: criar tarefa e/ou pedido de oração ao salvar ---------- */
FT.mk=()=>`<div class="fld full"><label>Depois de salvar</label><div class="row" style="gap:10px 22px"><label class="chk"><input type="checkbox" name="f_mkTask"> Criar tarefa</label><label class="chk"><input type="checkbox" name="f_mkPray"> Criar pedido de oração</label></div></div>`;
FRD.mk=f=>({__m:1,mkTask:f.elements.f_mkTask.checked,mkPray:f.elements.f_mkPray.checked});
/* uma conversa inteira colada não serve de pedido: nesse caso o texto fica em branco */
const prFromH=v=>({contactId:v.contactId||'',title:v.title||'',text:parseChat(v.desc)?'':v.desc||''});
/* depois da tarefa: pergunta se aproveita as informações dela */
function prAskTask(v,h){
 const d=$('#dlg'),go=p=>{closeD();prForm(null,p)},c=v.contactId||h.contactId;
 d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>Pedido de oração</b></div><p>Tarefa salva. Usar a mesma informação da tarefa no pedido de oração? Você pode editar tudo antes de salvar.</p><div class="stack" style="margin:10px 0"><button type="button" class="btn" id="prSim">Sim, usar a da tarefa</button><button type="button" class="btn soft" id="prNao">Não, começar em branco</button></div><div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeD">Não criar pedido</button></div></div>`;d.classList.add('on');
 $('#prSim').onclick=()=>go({contactId:c,title:(v.title||'').trim()||txPlain(v.desc||'').split('\n')[0].trim().slice(0,80),text:v.desc||''});
 $('#prNao').onclick=()=>go({contactId:c})}

/* ---------- tarefas: nome clicável e abrir o conteúdo ---------- */
function taskDetail(t){return `<div class="texp"><div class="kv"><div><small>Data</small>${fd(t.date)} ${esc(t.time||'')}</div><div><small>Responsável</small>${esc(t.resp||'—')}</div><div><small>Propósito</small>${esc(t.purpose||'—')}</div><div><small>Repete</small>${esc(tkRep(t)||'—')}</div><div><small>Frente</small>${esc(frOf(t).name)}</div><div><small>Canal</small>${esc(t.type||'—')}</div></div>${tkBody(t)}${t.doneDate?`<div class="sml mut" style="margin-top:6px">Feito em ${fd(t.doneDate)} ${esc(t.doneTime||'')}</div>`:''}<div class="row" style="margin-top:8px">${btn('editTask','Editar','data-id="'+t.id+'"','soft sm')}${t.done?'':btn('taskDone','Concluído','data-id="'+t.id+'"','soft sm')}</div></div>`}
function taskRow(t,showName){
 const late=!t.done&&t.date<TODAY,open=!!(U.texp&&U.texp[t.id]);
 return `<div class="li"><button class="chkbox ${t.done?'on':''}" data-a="toggleTask" data-id="${t.id}" aria-label="Concluído">${t.done?ic('check'):''}</button><div class="grow ${t.done?'done':''} clk" data-a="taskExp" data-id="${t.id}"><b class="tkt">${esc(tkTitle(t))}</b>${tkSub(t,showName?'l':'')}</div><div style="text-align:right"><div class="sml" style="color:${late?'#B24A62':'var(--mut)'};font-weight:700">${t.done&&t.doneDate?'Feito '+fdm(t.doneDate)+' '+esc(t.doneTime||''):(late?'Atrasada ':'')+fdm(t.date)+' '+esc(t.time||'')}</div></div>${ibtn('editTask','edit','data-id="'+t.id+'"','Editar tarefa')}${t.done?'':ibtn('delTask','trash','data-id="'+t.id+'"','Apagar tarefa')}</div>${open?taskDetail(t):''}`}

/* ---------- cadastrar várias pessoas ---------- */
function bRow(){return `<div class="bt"><input name="b_n" placeholder="Nome"><input name="b_c" placeholder="Cônjuge (opcional)"><input name="b_w" type="tel" placeholder="WhatsApp"><input name="b_s" list="dlBS" placeholder="Sociedade"><button type="button" class="ib sm" data-a="bDel" aria-label="Remover">${ic('x')}</button></div>`}
function bFill(){const f=$('#bfrm');if(!f)return;const id=f.elements['b_ch'].value,ch=id&&id!=='__new'&&chById(id);f.querySelector('#dlBS').innerHTML=ch?(ch.societies||[]).map(s=>`<option value="${esc(s.name)}">`).join(''):'';f.querySelector('.bnew').style.display=id==='__new'?'':'none'}
Object.assign(A,{
 batchOpen(){
  const pre=$('#frm')&&$('#frm').elements['f_igrejaId']?$('#frm').elements['f_igrejaId'].value:'';closeM();
  const m=$('#modal'),tp=S.phases.filter(p=>p.partner),ph=S.phases.filter(p=>!p.partner);
  m.innerHTML=`<div class="ov" data-a="closeM"></div><form class="sheet" id="bfrm"><div class="sh-h"><b>Cadastrar várias pessoas</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>
  <div class="fgrid"><div class="fld full"><label>Igreja (vale para todas as linhas)</label><select name="b_ch"><option value="">— sem igreja —</option><option value="__new">➕ Criar uma igreja nova…</option>${S.churches.slice().sort(byNm).map(c=>`<option value="${c.id}"${c.id===pre?' selected':''}>${esc(c.name)}${c.city?' · '+esc(c.city):''}</option>`).join('')}</select></div>
  <div class="bnew full" style="display:none;grid-column:1/-1"><div class="row" style="gap:6px"><input name="b_cn" placeholder="Nome da igreja nova" style="flex:2;min-width:160px"><input name="b_cc" placeholder="Cidade" style="flex:1;min-width:100px"><input name="b_cu" placeholder="UF" style="flex:0 0 70px"></div></div>
  <div class="fld"><label>Fase (para todas)</label><select name="b_fase">${ph.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}<option value="__parc">Parceiro</option></select></div>
  <div class="fld bpt" style="display:none"><label>Tipos de parceria (para todas)</label><div class="multi">${tp.map(p=>`<label class="chk"><input type="checkbox" name="b_t" value="${p.id}"> ${esc(p.name)}</label>`).join('')}</div></div></div>
  <div class="bt bth"><span>Nome</span><span>Cônjuge (opcional)</span><span>WhatsApp</span><span>Sociedade</span><span></span></div>
  <div id="bRows">${[1,2,3,4,5].map(bRow).join('')}</div><datalist id="dlBS"></datalist>
  <div class="row" style="margin-top:6px">${btn('bAdd','+ Linha','','soft sm')}</div>
  <div class="sml mut" style="margin-top:8px">Se o cônjuge for preenchido, o cadastro dele(a) é criado junto, na mesma igreja e fase. Sociedade nova é criada; se já existir, a pessoa entra como membro. Quem já está cadastrado só é ligado à igreja, sem duplicar.</div>
  <div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeM">Cancelar</button><button class="btn">Cadastrar</button></div></form>`;
  m.classList.add('on');const f=$('#bfrm');bFill();
  f.elements['b_ch'].onchange=bFill;f.elements['b_fase'].onchange=()=>{f.querySelector('.bpt').style.display=f.elements['b_fase'].value==='__parc'?'':'none'};
  f.onsubmit=e=>{e.preventDefault();batchSave(f)};f.querySelector('[name=b_n]').focus()},
 bAdd(){$('#bRows').insertAdjacentHTML('beforeend',bRow())},
 bDel(d,e){e.target.closest('.bt').remove()}
});
function socAddMember(ch,name,pid,cargo){
 let s=(ch.societies||[]).find(x=>nrmG(x.name)===nrmG(name));
 if(!s){s={id:'s'+uid(),name:String(name).trim(),yrs:{},leaders:[],roles:{}};(ch.societies=ch.societies||[]).push(s)}
 if(!s.yrs||typeof s.yrs!=='object')s.yrs={};
 if(!Object.keys(s.yrs).length&&(s.leaders||[]).length)s.yrs[CY()]={leaders:s.leaders.slice(),roles:Object.assign({},s.roles||{})};
 const y=String(CY());if(!s.yrs[y])s.yrs[y]={leaders:[],roles:{}};const e=s.yrs[y];
 if(!e.leaders.includes(pid))e.leaders.push(pid);e.roles[pid]=e.roles[pid]||cargo||'Membro';socMirror(s)}
function batchSave(f){
 const g=n=>f.elements[n]?f.elements[n].value.trim():'',rows=[...f.querySelectorAll('#bRows .bt')].map(r=>{const q=n=>r.querySelector('[name='+n+']').value.trim();return{n:q('b_n'),c:q('b_c'),w:q('b_w'),s:q('b_s')}}).filter(r=>r.n);
 if(!rows.length){toast('Escreva ao menos um nome.');return}
 const first=(S.phases.find(p=>!p.partner)||{}).id,us=(S.userStatuses||[])[0]||'';
 let chId=g('b_ch'),ch=null;
 if(chId==='__new'){const nm=g('b_cn');if(!nm){toast('Escreva o nome da igreja nova.');return}
  ch=S.churches.find(x=>nrmG(x.name)===nrmG(nm))||null;
  if(!ch){ch={id:'c'+uid(),name:nm,city:g('b_cc'),state:g('b_cu'),pais:'Brasil',societies:[],tipos:[],fotos:[],fase:first,userStatus:us};S.churches.push(ch)}chId=ch.id}
 else ch=chId?chById(chId):null;
 let fase=g('b_fase'),tipos=[...f.querySelectorAll('input[name=b_t]:checked')].map(x=>x.value);
 const parc=fase==='__parc';if(parc){fase=first;if(!tipos.length){toast('Marque ao menos um tipo de parceria (ou escolha outra fase).');return}}else tipos=[];
 let novos=0,lig=0;
 rows.forEach(r=>{
  let p=S.contacts.find(x=>nrmG(x.nome)===nrmG(r.n)&&(!ch||!x.igrejaId||x.igrejaId===ch.id));
  if(p){lig++;if(ch&&!p.igrejaId)p.igrejaId=ch.id}
  else{p={id:'p'+uid(),nome:r.n,fotos:[],groups:[],notas:'',igrejaId:ch?ch.id:'',fase,tipos:tipos.slice(),userStatus:us,pais:'Brasil'};if(tipos.length)p.parceiroDesde=TODAY;S.contacts.push(p);novos++}
  if(r.w){const t=Array.isArray(p.tels)?p.tels:telsOf(p,false);if(!t.some(x=>digits(x.n)===digits(r.w)))t.push({id:uid(),l:t.length?'WhatsApp':'Telefone / WhatsApp',n:r.w});p.tels=t;telsPost(p,false)}
  if(r.c){p.conjuge=r.c;try{spouseSync(p)}catch(e){}}
  if(ch&&r.s)socAddMember(ch,r.s,p.id,'Membro');
  try{syncDates(p)}catch(e){}});
 closeM();U.view='contatos';U.sub.contatos=ch?'igrejas':'pessoas';if(ch){U.chid=ch.id;U.ctab='resumo'}commit();
 toast(novos+' pessoa(s) cadastrada(s)'+(lig?' · '+lig+' já existia(m) e foi(ram) ligada(s)':'')+'.')}

/* ---------- migração 15 ---------- */
function migrateA15(){
 if(!S.meta)S.meta={};
 if((S.meta.fv||0)<8){
  const NM={'parceirofinanceiro':'Financeiro','parceirodeoracao':'Oração','parceiromobilizador':'Mobilizador'};
  S.phases.forEach(p=>{if(p.partner){const k=nrmG(p.name).replace(/\s+/g,'');if(NM[k])p.name=NM[k]}});
  const D=defFields(),pick=(e,t,k)=>D[e][t].find(f=>f.k===k);
  const dropK=(arr,ks)=>{let i=-1;const out=[];(arr||[]).forEach((f,j)=>{if(ks.includes(f.k)){if(i<0)i=out.length}else out.push(f)});return{out,i}};
  {S.fields.basico=dropK(S.fields.basico,['conjuge']).out;const r=dropK(S.fields.basico,['telefone','whatsapp','tels']);const t=Object.assign({},pick('contato','basico','tels'));const pos=r.i<0?r.out.length:Math.min(r.i,r.out.length);r.out.splice(pos,0,t);S.fields.basico=r.out}
  {const r=dropK(S.fieldsIgr.basico,['phone','whatsapp','tels']);const t=Object.assign({},pick('igreja','basico','tels'));const pos=r.i<0?r.out.length:Math.min(r.i,r.out.length);r.out.splice(pos,0,t);S.fieldsIgr.basico=r.out}
  {const old=S.fields.familia||[],keep=old.filter(f=>!['conjuge','anivConjuge','anivCasamento','aniv','fam','filhos','parentes','interesses'].includes(f.k));
   const get=k=>Object.assign({},old.find(f=>f.k===k)||pick('contato','familia',k));
   S.fields.familia=[get('conjuge'),get('anivConjuge'),get('anivCasamento'),get('aniv'),get('filhos'),get('parentes'),get('interesses')].map(f=>Object.assign(f,{blk:0,vis:f.vis!==false})).concat(keep)}
  S.contacts.forEach(c=>{c.tels=telsOf(c,false);telsPost(c,false)});
  S.churches.forEach(c=>{c.tels=telsOf(c,true);telsPost(c,true);if(!Array.isArray(c.fotos))c.fotos=[]});
  if(S.tbCfg)Object.keys(S.tbCfg).forEach(e=>{const cf=S.tbCfg[e];if(cf&&Array.isArray(cf.cols)){const o=[];cf.cols.forEach(k=>{const kk=['telefone','whatsapp','phone'].includes(k)?'tels':k;if(!o.includes(kk))o.push(kk)});cf.cols=o}});
  S.meta.fv=8}}
if(typeof TYPE_PT==='object'){TYPE_PT.tels='telefones';TYPE_PT.conj='cônjuge e status';TYPE_PT.filhos='lista de filhos';TYPE_PT.parentes='lista de parentes'}

/* ---------- Painel › Relatório ---------- */
function vPainel(){const s=U.sub.painel||'visao';return seg([['visao','Visão geral'],['ofertas','Ofertas'],['analise','Análise'],['progresso','Progresso'],['relatorio','Relatório']],s)+({visao:pVisao,ofertas:pOfertas,analise:pAnalise,progresso:pProgresso,relatorio:pRelatorio})[s]()}
const RELS=()=>U.rel||(U.rel={est:'',camp:'',vis:'',id:'',per:'all',from:'',to:''});
function relRange(R){if(R.per==='all')return{from:'',to:''};if(R.per==='custom')return{from:R.from||'',to:R.to||''};return{from:addMI(TODAY,-(+R.per)),to:''}}
const relIn=(d,rg)=>(!rg.from||d>=rg.from)&&(!rg.to||d<=rg.to);
const relPerLab=R=>R.per==='all'?'Todo o período':R.per==='custom'?('De '+(R.from?fd(R.from):'o início')+' até '+(R.to?fd(R.to):'hoje')):'Últimos '+R.per+' meses';
const entState=e=>chById(e.id)?stateOf(e):String(e.estado||(chById(e.igrejaId)||{}).state||'').trim();
function relAllStates(){const s=new Set();S.churches.forEach(c=>{const x=stateOf(c);if(x)s.add(x)});S.contacts.forEach(c=>{const x=String(c.estado||'').trim();if(x)s.add(x)});return[...s].sort((a,b)=>a.localeCompare(b))}
function relGroupIds(e){const ids=new Set([e.id]);if(chById(e.id))S.contacts.filter(p=>p.igrejaId===e.id).forEach(p=>ids.add(p.id));return ids}
function relSummary(e,R){
 const rg=relRange(R),ids=relGroupIds(e),hs=S.history.filter(h=>ids.has(h.contactId)),inP=hs.filter(h=>relIn(h.date,rg));
 const last=hs.map(h=>h.date).sort().pop()||'',gs=S.gifts.filter(g=>ids.has(g.contactId)&&relIn(g.date,rg));
 return{n:inP.length,last,gifts:gs.reduce((a,g)=>a+(+g.amount||0),0),people:chById(e.id)?ids.size-1:0}}
function relCard(e,R,extra){
 const isC=!!chById(e.id),s=relSummary(e,R),nm=isC?e.name:e.nome,loc=isC?[e.city,e.state].filter(Boolean).join('/'):((chById(e.igrejaId)||{}).name||'');
 return `<div class="li clk" data-a="relOpen" data-id="${e.id}">${avatar(e)}<div class="grow"><b>${esc(nm)}</b><span class="mut sml">${esc(loc)}${isC?' · '+s.people+' pessoa(s)':''} · ${s.n} interação(ões)${s.last?' · último contato '+fd(s.last):' · sem contato registrado'}${s.gifts?' · ofertas '+R$(s.gifts):''}</span>${extra?`<span class="sml" style="display:block">${extra}</span>`:''}</div>${btn('relOpen','Abrir relatório','data-id="'+e.id+'"','soft sm')}</div>`}
function relPerBar(R){return `<div class="row" style="gap:8px;margin-bottom:8px;align-items:flex-end"><label class="sml" style="flex:1;min-width:160px">Período<select data-c="relper" style="width:100%">${[['all','Tudo (desde o começo)'],['3','Últimos 3 meses'],['6','Últimos 6 meses'],['12','Últimos 12 meses'],['custom','Escolher datas…']].map(o=>`<option value="${o[0]}"${R.per===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></label>${R.per==='custom'?`<label class="sml">De<input type="date" data-c="relfrom" value="${esc(R.from)}"></label><label class="sml">até<input type="date" data-c="relto" value="${esc(R.to)}"></label>`:''}</div>`}
function pRelatorio(){
 const R=RELS();
 if(R.id){const e=cById(R.id);if(e)return relView(e,R);R.id=''}
 const q=nrmG(U.relq||''),states=relAllStates(),visits=S.events.filter(e=>/visita/i.test(e.kind||'')&&(e.churchId||e.contactId)).sort((a,b)=>b.date.localeCompare(a.date));
 let list='',title='';
 if(q){const rq=U.relq||'',scr=(v,t)=>fzScore(rq,t),ps=S.contacts.map(c=>[c,fzScore(rq,c.nome+' '+(c.conjuge||''))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,15),cs=S.churches.map(c=>[c,fzScore(rq,c.name+' '+(c.city||'')+' '+(c.pastor||''))]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]).slice(0,15);
  title='Resultado da busca';list=cs.concat(ps).map(e=>relCard(e,R)).join('')||empty('Nada encontrado com esse nome.')}
 else if(R.est){title='Estado: '+R.est;const cs=S.churches.filter(c=>nrmG(stateOf(c))===nrmG(R.est)),ps=S.contacts.filter(c=>!chById(c.igrejaId)&&nrmG(c.estado)===nrmG(R.est));
  list=cs.sort((a,b)=>a.name.localeCompare(b.name)).concat(ps).map(e=>relCard(e,R)).join('')||empty('Nenhuma igreja ou pessoa neste estado.')}
 else if(R.camp){const k=S.campaigns.find(x=>x.id===R.camp);title='Campanha: '+(k?k.name:'');
  const hit=new Set();S.churches.forEach(c=>{if(k&&k.sent&&k.sent[c.id])hit.add(c.id)});S.history.filter(h=>h.campaignId===R.camp).forEach(h=>{const e=cById(h.contactId);if(!e)return;hit.add(chById(e.id)?e.id:(chById(e.igrejaId)?e.igrejaId:e.id))});
  list=[...hit].map(id=>cById(id)).filter(Boolean).sort((a,b)=>String(a.name||a.nome).localeCompare(String(b.name||b.nome))).map(e=>relCard(e,R,k&&k.sent&&k.sent[e.id]?'Enviada em '+fd(k.sent[e.id]):'')).join('')||empty('Nenhuma igreja ou pessoa nesta campanha.')}
 else if(R.vis){const v=S.events.find(x=>x.id===R.vis);title='Visita';
  const e=v&&cById(v.churchId||v.contactId);list=e?relCard(e,R,'Visita: '+esc(v.title||'')+' · '+fd(v.date)):empty('Visita não encontrada.')}
 return `<div class="stack"><div class="card"><h3 style="margin-bottom:4px">${ic('chart')} Relatório</h3><div class="sml mut" style="margin-bottom:10px">Escolha uma pessoa, uma igreja, ou filtre por estado, campanha ou visita. O relatório reúne tudo o que aconteceu: use antes de uma visita ou de preparar uma campanha.</div>
 <input id="q" data-k="relq" type="search" placeholder="Buscar pessoa ou igreja" value="${esc(U.relq||'')}" style="width:100%;margin-bottom:8px">
 <div class="row" style="gap:8px;flex-wrap:wrap"><select data-c="relest" style="flex:1;min-width:140px"><option value="">Por estado…</option>${states.map(x=>`<option${R.est===x?' selected':''}>${esc(x)}</option>`).join('')}</select><select data-c="relcamp" style="flex:1;min-width:140px"><option value="">Por campanha…</option>${S.campaigns.map(k=>`<option value="${k.id}"${R.camp===k.id?' selected':''}>${esc(k.name)}</option>`).join('')}</select><select data-c="relvis" style="flex:1;min-width:140px"><option value="">Por visita…</option>${visits.map(v=>`<option value="${v.id}"${R.vis===v.id?' selected':''}>${fdm(v.date)} · ${esc(v.title||'Visita')} · ${esc(nameOf(v.churchId||v.contactId))}</option>`).join('')}</select></div></div>
 ${(q||R.est||R.camp||R.vis)?`<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${esc(title)}</h3>${btn('relClear','Limpar filtros','','ghost sm')}</div>${relPerBar(R)}${list}</div>`:`<div class="card"><div class="sml mut">Digite um nome ou escolha um filtro acima para ver a lista.</div></div>`}</div>`}
function relHist(h){
 const hq=hS(h),txt=txPlain(hq.desc).trim(),rx=isRich(hq.desc)?txHtml(hq.desc):esc(txt),long=txt.length>420,md=modoOf(h);
 const chips=[h.type?chip(h.type,'var(--sky)'):'',chip(md==='presencial'?'Presencial':'Online',md==='presencial'?'var(--mint)':'var(--peach)'),h.by?chip('Conversou: '+h.by,'var(--lav)'):'',h.iniciou?chip('Iniciou: '+h.iniciou,'var(--rose)'):'',h.result?chip(h.result,'var(--mint)'):'',h.purpose?chip(h.purpose,'var(--sun)'):'',h.campaignId?chip(campName(h.campaignId),'var(--sun)'):''].join('');
 const body=!txt?'':long?`<details class="rhd"><summary>${esc(txt.replace(/\s+/g,' ').slice(0,170))}… <span class="mut">(ver o texto completo)</span></summary><div class="rhb">${rx}</div></details>`:`<div class="rhb">${rx}</div>`;
 return `<div class="rh"><b>${fd(h.date)}</b>${h.time?' '+esc(h.time):''} <b>· ${esc(hq.title)}</b><div>${chips}</div>${body}</div>`}
function relPerson(p,R,rg,isMain){
 const hs=S.history.filter(h=>h.contactId===p.id&&relIn(h.date,rg)).sort((a,b)=>b.date.localeCompare(a.date)),ts=S.tasks.filter(t=>t.contactId===p.id&&!t.done).sort((a,b)=>a.date.localeCompare(b.date));
 const gs=S.gifts.filter(g=>g.contactId===p.id&&relIn(g.date,rg)),sp=spOf(p),tels=telsOf(p,false);
 return `<div class="relp"><div class="row" style="gap:10px;flex-wrap:nowrap">${avatar(p)}<div class="grow"><b class="clk" ${isMain?'':`data-a="openEnt" data-id="${p.id}"`}>${esc(p.nome)}</b>${kinLine(p)}<div class="sml mut">${esc(phOf(p)&&!isPartner(p)?phOf(p).name:(isPartner(p)?'Parceiro · '+tipoNames(p).join(', '):''))}${p.userStatus?' · '+esc(p.userStatus):''}${tels.length?' · '+esc(tels.map(x=>x.n).join(' / ')):''}</div></div><div class="sml" style="text-align:right">${hs.length} interação(ões)${gs.length?'<br>Ofertas '+R$(gs.reduce((a,g)=>a+(+g.amount||0),0)):''}</div></div>
 ${hs.length?hs.map(relHist).join(''):'<div class="mut sml" style="margin-top:6px">Nenhuma interação registrada neste período.</div>'}
 ${ts.length?`<div class="sml" style="margin-top:8px"><b>Tarefas abertas:</b> ${ts.map(t=>`${esc(tkTitle(t))} em ${fd(t.date)}${t.date<TODAY?' (atrasada)':''}`).join(' · ')}</div>`:''}</div>`}
function relView(e,R){
 const isC=!!chById(e.id),rg=relRange(R),ids=relGroupIds(e),people=isC?S.contacts.filter(p=>p.igrejaId===e.id):[e];
 const allH=S.history.filter(h=>ids.has(h.contactId)),hs=allH.filter(h=>relIn(h.date,rg)),last=allH.map(h=>h.date).sort().pop()||'';
 const pres=hs.filter(isPres),gs=S.gifts.filter(g=>ids.has(g.contactId)&&relIn(g.date,rg)).sort((a,b)=>b.date.localeCompare(a.date));
 const opens=S.tasks.filter(t=>!t.done&&ids.has(t.contactId)).sort((a,b)=>a.date.localeCompare(b.date)),late=opens.filter(t=>t.date<TODAY),next=opens.find(t=>t.date>=TODAY);
 const evs=isC?S.events.filter(x=>x.churchId===e.id&&relIn(x.date,rg)&&/visita|culto|reuni|encontro/i.test(x.kind||'')).sort((a,b)=>b.date.localeCompare(a.date)):[];
 const reqs=isC?S.requests.filter(r=>r.churchId===e.id):[];
 const ownH=isC?hs.filter(h=>h.contactId===e.id).sort((a,b)=>b.date.localeCompare(a.date)):[];
 const withH=people.filter(p=>hs.some(h=>h.contactId===p.id)).sort((a,b)=>hs.filter(h=>h.contactId===b.id).length-hs.filter(h=>h.contactId===a.id).length||a.nome.localeCompare(b.nome)),never=people.filter(p=>!allH.some(h=>h.contactId===p.id));
 const noPeriod=people.filter(p=>!hs.some(h=>h.contactId===p.id)&&allH.some(h=>h.contactId===p.id));
 const nm=isC?e.name:e.nome,tipos=tipoNames(e),kp=(c,b,l)=>`<div class="kpi" style="--c:var(--${c})"><b>${b}</b><span>${l}</span></div>`;
 const socs=isC?(e.societies||[]).map(s=>{const y=socY(s,socRef(s)),ls=(y.leaders||[]).filter(l=>cById(l));return `<div class="li"><div class="grow"><b>${esc(s.name)}</b><span class="mut sml">${ls.length?ls.map(l=>esc(cById(l).nome)+((y.roles||{})[l]?' ('+esc(y.roles[l])+')':'')).join(', '):'Sem responsável'}</span></div></div>`}).join(''):'';
 const camps=S.campaigns.filter(k=>(k.sent&&k.sent[e.id])||hs.some(h=>h.campaignId===k.id));
 const doc=`<div id="relDoc"><div class="card"><div class="row noprint" style="justify-content:space-between;margin-bottom:8px"><button class="btn ghost sm" data-a="relBack">${ic('chev')} Voltar</button><div class="row">${btn('relPrint','Imprimir / salvar em PDF','','soft sm')}</div></div>
 <div class="row" style="gap:14px">${avatar(e,'lg')}<div style="flex:1;min-width:180px"><div class="h2">Relatório · ${esc(nm)}</div><div class="mut">${esc(isC?[e.city,e.state].filter(Boolean).join('/')+(e.pastor?' · Pastor '+e.pastor:''):((chById(e.igrejaId)||{}).name||'Sem igreja'))}</div><div class="row" style="margin-top:4px">${phChip(e)}${e.userStatus?chip(e.userStatus,'var(--sky)'):''}</div>${e.parceiroDesde?`<div class="sml mut" style="margin-top:4px">Parceiro desde ${fd(e.parceiroDesde)}${pm(e)?' · compromisso '+R$(pm(e))+'/mês':''}</div>`:''}</div></div>
 <div class="sml mut" style="margin-top:8px">Gerado em ${fd(TODAY)} · ${esc(relPerLab(R))}</div><div class="noprint" style="margin-top:6px">${relPerBar(R)}</div></div>
 <div class="kpis" style="margin-top:12px">${kp('mint',hs.length,'Interações no período')}${kp('sky',pres.length+evs.length,'Visitas presenciais')}${isC?kp('lav',new Set(hs.filter(h=>h.contactId!==e.id).map(h=>h.contactId)).size+'/'+people.length,'Pessoas contactadas'):''}${kp('rose',R$(gs.reduce((a,g)=>a+(+g.amount||0),0)),'Ofertas ('+gs.length+')')}${kp('sun',last?fd(last):'—','Último contato (geral)')}${kp('peach',next?fd(next.date):'—','Próxima tarefa')}${kp('rose',late.length,'Tarefas atrasadas')}</div>
 ${isC?`<div class="card" style="margin-top:12px"><h3>Sociedades internas</h3>${socs||empty('Nenhuma sociedade cadastrada.')}</div>`:''}
 ${isC?`<div class="card" style="margin-top:12px"><h3>Contatos com a própria igreja (${ownH.length})</h3>${ownH.map(relHist).join('')||'<div class="mut sml">Nenhuma interação direta com a igreja no período.</div>'}</div>`:''}
 <div class="card" style="margin-top:12px"><h3>${isC?'Pessoas da igreja e as conversas com cada uma':'Conversas e interações'}</h3>${(isC?withH:people).map(p=>relPerson(p,R,rg,!isC)).join('')||empty('Nenhuma interação com as pessoas desta igreja no período.')}
 ${isC&&noPeriod.length?`<div class="sml mut" style="margin-top:6px">Sem interação neste período (mas já houve antes): ${noPeriod.map(p=>nmLink(p.id)).join(', ')}.</div>`:''}</div>
 ${isC?`<div class="card" style="margin-top:12px"><h3>Quem eu ainda não contatei nesta igreja (${never.length})</h3>${never.length?never.map(p=>`<span class="tag" data-a="openEnt" data-id="${p.id}">${esc(p.nome)}</span>`).join(' '):'<div class="mut sml">Todas as pessoas cadastradas já tiveram algum contato.</div>'}</div>`:''}
 <div class="card" style="margin-top:12px"><h3>Ofertas e agradecimentos</h3>${gs.length?`<table class="tbl"><thead><tr><th>Data</th><th>De</th><th>Valor</th></tr></thead><tbody>${gs.map(g=>`<tr><td>${fd(g.date)}</td><td>${esc(nameOf(g.contactId))}</td><td>${R$(g.amount)}</td></tr>`).join('')}</tbody></table><div class="sml mut" style="margin-top:6px">Total no período: <b>${R$(gs.reduce((a,g)=>a+(+g.amount||0),0))}</b></div>`:'<div class="mut sml">Nenhuma oferta no período.</div>'}</div>
 <div class="card" style="margin-top:12px"><h3>Campanhas</h3>${camps.map(k=>`<div class="li"><div class="grow"><b>${esc(k.name)}</b><span class="mut sml">${k.sent&&k.sent[e.id]?'Enviada em '+fd(k.sent[e.id]):'Mencionada em interações'}</span></div></div>`).join('')||'<div class="mut sml">Nenhuma campanha.</div>'}</div>
 <div class="card" style="margin-top:12px"><h3>Visitas</h3>${pres.map(h=>`<div class="li"><div class="grow"><b>${fd(h.date)} · ${esc(h.type||'')} · ${esc(nameOf(h.contactId))}</b></div></div>`).join('')}${evs.map(v=>`<div class="li"><div class="grow"><b>${fd(v.date)} · ${esc(v.title||v.kind||'')}</b><span class="mut sml">${esc(v.kind||'')} · agenda${v.done?' · feita':''}</span></div></div>`).join('')}${!pres.length&&!evs.length?'<div class="mut sml">Nenhuma visita no período.</div>':''}</div>
 ${isC?`<div class="card" style="margin-top:12px"><h3>Pedidos desta igreja</h3>${reqs.map(r=>`<div class="li"><div class="grow ${r.done?'done':''}"><b>${esc(r.type)}</b><span class="mut sml">${esc(r.text||'')} · até ${fdm(r.due)}${r.done?' · atendido':''}</span></div></div>`).join('')||'<div class="mut sml">Nenhum pedido.</div>'}</div>`:''}
 <div class="card" style="margin-top:12px"><h3>Tarefas abertas (${opens.length})</h3>${opens.map(t=>`<div class="li"><div class="grow"><b>${esc(tkTitle(t))} · ${esc(nameOf(t.contactId))}</b><span class="mut sml">${fd(t.date)} ${esc(t.time||'')}${t.date<TODAY?' · atrasada':''}${t.resp?' · '+esc(t.resp):''}${t.type?' · '+esc(t.type):''}${(d=>d?' · '+esc(txPlain(d).slice(0,100)):'')(tkS(t).desc)}</span></div></div>`).join('')||'<div class="mut sml">Nenhuma tarefa aberta.</div>'}</div></div>`;
 return doc}
Object.assign(A,{
 relOpen(d){const R=RELS();R.id=d.id;render();scrollTo(0,0)},
 relBack(){RELS().id='';render()},
 relClear(){const R=RELS();R.est='';R.camp='';R.vis='';U.relq='';render()},
 relPrint(){const src=$('#relDoc');if(!src)return;const old=$('#relprint');if(old)old.remove();
  const d=document.createElement('div');d.id='relprint';d.innerHTML=src.innerHTML;d.querySelectorAll('details').forEach(x=>x.open=true);d.querySelectorAll('.noprint').forEach(x=>x.remove());
  document.body.appendChild(d);document.body.classList.add('printing-rel');
  const done=()=>{document.body.classList.remove('printing-rel');d.remove();removeEventListener('afterprint',done)};addEventListener('afterprint',done);setTimeout(()=>window.print(),80)}
});
Object.assign(C,{
 relper(el){const R=RELS();R.per=el.value;render()},relfrom(el){RELS().from=el.value;render()},relto(el){RELS().to=el.value;render()},
 relest(el){const R=RELS();R.est=el.value;R.camp='';R.vis='';U.relq='';render()},
 relcamp(el){const R=RELS();R.camp=el.value;R.est='';R.vis='';U.relq='';render()},
 relvis(el){const R=RELS();R.vis=el.value;R.est='';R.camp='';U.relq='';render()}
});

/* ---------- ajustes finais ---------- */
function xDefaultFix(){}

/* =====================================================================
   ATUALIZAÇÃO 16
   ===================================================================== */
{const st=document.createElement('style');st.textContent=`
.cbx{position:relative}.cbl{position:absolute;left:0;right:0;top:100%;z-index:80;background:#fff;border:1px solid var(--line,#e6dfd2);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.15);max-height:240px;overflow:auto;margin-top:2px}
.cbl[hidden]{display:none}.cbi{padding:9px 12px;cursor:pointer;font-size:14px}.cbi small{color:#8a8f87;margin-left:6px}.cbi.on,.cbi:hover{background:#e5f1ec}.cbh{font-size:12px;color:#8a6d1a;margin-top:4px;min-height:0}
.rzh{position:fixed;z-index:90;background:transparent}.rzh.r{cursor:ew-resize;width:12px}.rzh.b{cursor:ns-resize;height:12px}.rzh.c{cursor:nwse-resize;width:20px;height:20px}
.rzh.c::after{content:"";position:absolute;right:5px;bottom:5px;width:9px;height:9px;border-right:2px solid #9aa79f;border-bottom:2px solid #9aa79f;border-radius:0 0 3px 0}
#modal .sheet.big{width:96vw!important;height:94vh!important;max-height:none!important}
.sh-h .szw{display:flex;gap:6px;align-items:center}
`;document.head.appendChild(st)}

/* ---------- item 7 · igreja digitável (cria ao salvar) ---------- */
function churchCbx(d,val){const c=chById(val);return `<div class="fld"><label>${esc(d.label||'Igreja')}</label><div class="cbx"><input type="text" name="f_igrejaT" autocomplete="off" placeholder="Digite o nome da igreja" value="${esc(c?c.name:'')}"><input type="hidden" name="f_igrejaId" value="${esc(c?c.id:'')}"><div class="cbl" hidden></div></div><div class="cbh"></div></div>`}
function churchCbxRead(frm){const h=frm.elements['f_igrejaId'],t=frm.elements['f_igrejaT'];if(!h)return '';if(h.value&&chById(h.value))return h.value;
 const nm=String(t&&t.value||'').trim();if(!nm)return '';
 const ex=W.churches.find(x=>nrmG(x.name)===nrmG(nm));if(ex)return ex.id;
 const first=(S.phases.find(p=>!p.partner)||{}).id,us=(S.userStatuses||[])[0]||'';
 const ch={id:newC(),name:nm,city:'',state:'',pais:inW()?((frm.elements['f_pais']||{}).value||''):'Brasil',societies:[],tipos:[],fotos:[],fase:inW()?undefined:first,userStatus:us};W.churches.push(ch);
 setTimeout(()=>toast('Igreja "'+nm+'" criada. Complete os dados dela quando quiser.'),300);return ch.id}
function cbxFill(w){const t=w.querySelector('[name=f_igrejaT]'),h=w.querySelector('[name=f_igrejaId]'),l=w.querySelector('.cbl'),hint=w.parentNode.querySelector('.cbh');
 const q=t.value.trim();const ex=q&&W.churches.find(x=>nrmG(x.name)===nrmG(q));const prev=h.value;h.value=ex?ex.id:'';
 if(prev!==h.value)h.dispatchEvent(new Event('change',{bubbles:true}));
 const hits=(q?pkFind(q,W.churches.slice().sort(byNm).map(c=>({c,k:pkItem(c.id,c.name)}))).map(x=>x.c):W.churches.slice().sort(byNm)).slice(0,30);
 l.innerHTML=hits.map((c,i)=>`<div class="cbi${i?'':' on'}" data-cid="${c.id}">${esc(c.name)}${c.city?'<small>'+esc(c.city)+'</small>':''}</div>`).join('');l.hidden=!hits.length;
 hint.textContent=(q&&!ex)?'Igreja nova: será criada ao salvar.':''}
function cbxPick(item){const w=item.closest('.cbx'),c=chById(item.dataset.cid);if(!c)return;const t=w.querySelector('[name=f_igrejaT]'),h=w.querySelector('[name=f_igrejaId]');t.value=c.name;const prev=h.value;h.value=c.id;w.querySelector('.cbl').hidden=true;w.parentNode.querySelector('.cbh').textContent='';if(prev!==c.id)h.dispatchEvent(new Event('change',{bubbles:true}))}
document.addEventListener('input',e=>{const t=e.target;if(t&&t.name==='f_igrejaT')cbxFill(t.closest('.cbx'))});
document.addEventListener('focusin',e=>{const t=e.target;if(t&&t.name==='f_igrejaT')cbxFill(t.closest('.cbx'))});
document.addEventListener('mousedown',e=>{const i=e.target.closest&&e.target.closest('.cbi');if(i){e.preventDefault();cbxPick(i)}});
document.addEventListener('focusout',e=>{const t=e.target;if(t&&t.name==='f_igrejaT')setTimeout(()=>{const l=t.closest('.cbx')&&t.closest('.cbx').querySelector('.cbl');if(l)l.hidden=true},120)});
document.addEventListener('keydown',e=>{const t=e.target;if(!t||t.name!=='f_igrejaT')return;const l=t.closest('.cbx').querySelector('.cbl');if(l.hidden)return;const it=[...l.querySelectorAll('.cbi')];let k=it.findIndex(x=>x.classList.contains('on'));
 if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(it[k])it[k].classList.remove('on');k=(k+(e.key==='ArrowDown'?1:-1)+it.length)%it.length;it[k].classList.add('on');it[k].scrollIntoView({block:'nearest'})}
 else if(e.key==='Enter'&&it[k]&&t.value.trim()&&!W.churches.some(x=>nrmG(x.name)===nrmG(t.value))&&fzScore(t.value,it[k].textContent)>=60){e.preventDefault();cbxPick(it[k])}
 else if(e.key==='Escape'){l.hidden=true}},true);

/* ---------- item 8 · pastor cria o contato ---------- */
function pastorEnsure(ch,was){const nm=String(ch&&ch.pastor||'').trim(),pk=PSK&&pById(PSK);PSK='';if(!nm)return;
 /* só liga a quem foi tocado na lista; nome igual não basta (4.5) */
 if(pk&&nrmG(pk.nome)===nrmG(nm)){if(!pk.igrejaId)pk.igrejaId=ch.id;return}
 if(nrmG(was)===nrmG(nm)&&W.contacts.some(x=>nrmG(x.nome)===nrmG(nm)))return;
 const first=(S.phases.find(p=>!p.partner)||{}).id,us=(S.userStatuses||[])[0]||'';
 W.contacts.push({id:newP(),nome:nm,fotos:[],groups:[],notas:'',igrejaId:ch.id,fase:inW()?undefined:first,tipos:[],userStatus:us,pais:ch.pais||(inW()?'':'Brasil'),...(inW()?{papel:'pastor',estagio:1,walk:{}}:{}),cidade:ch.city||'',estado:ch.state||''});
 setTimeout(()=>toast('Contato do pastor "'+nm+'" criado e ligado à igreja.'),400)}

/* ---------- item 1 · janelas ampliáveis no PC ---------- */
function rzSetup(){const m=$('#modal');const sh=m&&m.querySelector('.sheet');if(!sh||sh.dataset.rz)return;sh.dataset.rz=1;if(sh.classList.contains('full'))return;
 if(!matchMedia('(min-width:700px) and (hover:hover)').matches)return;
 const key='elo.sz.'+((sh.querySelector('.sh-h b')||{}).textContent||'x').replace(/\s+/g,' ').slice(0,40);
 let sv=null;try{sv=JSON.parse(localStorage.getItem(key)||'null')}catch(e){}
 const save=o=>{try{o?localStorage.setItem(key,JSON.stringify(o)):localStorage.removeItem(key)}catch(e){}};
 const setSz=(w,h)=>{sh.style.width=Math.max(420,Math.min(w,innerWidth*.98))+'px';sh.style.maxHeight='none';if(h)sh.style.height=Math.max(280,Math.min(h,innerHeight*.96))+'px'};
 if(sv&&sv.big)sh.classList.add('big');else if(sv&&sv.w)setSz(sv.w,sv.h);
 const hd=sh.querySelector('.sh-h'),cl=hd&&hd.querySelector('[data-a=closeM]');
 if(hd&&cl){const w=document.createElement('span');w.className='szw';const b=document.createElement('button');b.type='button';b.className='ib sm';b.title='Ampliar ou reduzir a janela';b.setAttribute('aria-label','Ampliar');b.textContent='⤢';cl.parentNode.insertBefore(w,cl);w.appendChild(b);w.appendChild(cl);
  b.onclick=()=>{if(sh.classList.contains('big')){sh.classList.remove('big');sh.style.width=sh.style.height=sh.style.maxHeight='';save(null)}else{sh.classList.add('big');sh.style.width=sh.style.height='';save({big:1})}pos()}}
 const hs=['r','b','c'].map(k=>{const d=document.createElement('div');d.className='rzh '+k;d.dataset.k=k;m.appendChild(d);return d});
 const pos=()=>{if(!document.body.contains(sh))return;const r=sh.getBoundingClientRect();const [R,B,C]=hs;R.style.cssText=`left:${r.right-6}px;top:${r.top+20}px;height:${Math.max(0,r.height-40)}px`;B.style.cssText=`left:${r.left+20}px;top:${r.bottom-6}px;width:${Math.max(0,r.width-40)}px`;C.style.cssText=`left:${r.right-12}px;top:${r.bottom-12}px`};
 pos();new ResizeObserver(pos).observe(sh);addEventListener('resize',pos);
 hs.forEach(h=>h.addEventListener('pointerdown',ev=>{ev.preventDefault();const r=sh.getBoundingClientRect(),x0=ev.clientX,y0=ev.clientY,k=h.dataset.k;sh.classList.remove('big');h.setPointerCapture(ev.pointerId);
  const mv=e=>{const dx=(e.clientX-x0)*2,dy=(e.clientY-y0)*2;setSz(k==='b'?r.width:r.width+dx,k==='r'?r.height:r.height+dy);if(k==='r')sh.style.height=sh.style.height||'';pos()};
  const up=()=>{h.removeEventListener('pointermove',mv);h.removeEventListener('pointerup',up);const q=sh.getBoundingClientRect();save({w:Math.round(q.width),h:Math.round(q.height)})};
  h.addEventListener('pointermove',mv);h.addEventListener('pointerup',up)}))}
{const mm=$('#modal');if(mm)new MutationObserver(()=>setTimeout(rzSetup,0)).observe(mm,{childList:true})}

/* ---------- itens 2 e 4 · lote com cargo, ano e foto por linha ---------- */
{const st=document.createElement('style');st.textContent=`
.bt2{grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) minmax(0,.9fr) minmax(0,.9fr) 92px 118px 34px}.bph{width:118px}.bph img[hidden]{display:block!important;visibility:hidden}.bph img{flex:none}
.bt2 select{min-width:0}.bph{display:flex;align-items:center;gap:3px}.bph img{width:30px;height:30px;border-radius:50%;object-fit:cover}.bph .ib{font-size:15px}
@media(max-width:700px){.bt2{grid-template-columns:1fr 1fr auto}.bt2 input[name=b_n]{grid-column:1/-1}}
.perr{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) minmax(0,1fr) minmax(0,1.3fr) auto;gap:6px;align-items:center;margin:5px 0}.perr select,.perr input{min-width:0}
.pf{display:flex;gap:4px;align-items:center}.pf select{flex:1}.pf small{font-size:11px;color:#8a8f87}
.socmv{display:flex;gap:2px;align-items:center}.socmv .ib{width:26px;height:26px;font-size:11px}.soc .dgs{cursor:grab;color:#9aa79f;padding:0 4px}.soc.dgo{outline:2px dashed var(--pri,#2f7d5b)}
.perl{display:flex;align-items:center;gap:8px;margin:5px 0;flex-wrap:wrap}.perl .nm{font-weight:800;text-decoration:underline;cursor:pointer}.perl .pr{color:#6b736d;font-size:13px}
`;document.head.appendChild(st)}
function bRow(){return `<div class="bt bt2"><input name="b_n" autocomplete="off" placeholder="Nome"><input name="b_c" autocomplete="off" placeholder="Cônjuge (opcional)"><input name="b_w" type="tel" placeholder="WhatsApp"><input name="b_s" list="dlBS" placeholder="Sociedade"><input name="b_k" list="dlCargos" placeholder="Cargo"><select name="b_y" aria-label="Ano"><option value="">Ano</option>${yearOpts(0)}</select><span class="bph"><img alt="" hidden><label class="ib sm" title="Escolher foto" style="cursor:pointer">${ic('camera')}<input type="file" accept="image/*" hidden class="bfile"></label><button type="button" class="ib sm" data-a="bPaste" title="Colar imagem da área de transferência">📋</button></span><button type="button" class="ib sm" data-a="bDel" aria-label="Remover">${ic('x')}</button></div>`}
function bPhoto(row,u){row.dataset.foto=u;const im=row.querySelector('.bph img');if(im){im.src=u;im.hidden=false}}
document.addEventListener('change',e=>{const f=e.target;if(f&&f.classList&&f.classList.contains('bfile')&&f.files[0]){const row=f.closest('.bt');shrink(f.files[0],u=>bPhoto(row,u))}});
Object.assign(A,{
 batchOpen(){
  const pre=$('#frm')&&$('#frm').elements['f_igrejaId']?$('#frm').elements['f_igrejaId'].value:'';closeM();
  const m=$('#modal'),tp=S.phases.filter(p=>p.partner),ph=S.phases.filter(p=>!p.partner);
  m.innerHTML=`<div class="ov" data-a="closeM"></div><form class="sheet" id="bfrm"><div class="sh-h"><b>Cadastrar várias pessoas</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>
  <div class="fgrid"><div class="fld full"><label>Igreja (vale para todas as linhas)</label><select name="b_ch"><option value="">— sem igreja —</option><option value="__new">➕ Criar uma igreja nova…</option>${S.churches.slice().sort(byNm).map(c=>`<option value="${c.id}"${c.id===pre?' selected':''}>${esc(c.name)}${c.city?' · '+esc(c.city):''}</option>`).join('')}</select></div>
  <div class="bnew full" style="display:none;grid-column:1/-1"><div class="row" style="gap:6px"><input name="b_cn" placeholder="Nome da igreja nova" style="flex:2;min-width:160px"><input name="b_cc" placeholder="Cidade" style="flex:1;min-width:100px"><input name="b_cu" placeholder="UF" style="flex:0 0 70px"></div></div>
  <div class="fld"><label>Fase (para todas)</label><select name="b_fase">${ph.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}<option value="__parc">Parceiro</option></select></div>
  <div class="fld bpt" style="display:none"><label>Tipos de parceria (para todas)</label><div class="multi">${tp.map(p=>`<label class="chk"><input type="checkbox" name="b_t" value="${p.id}"> ${esc(p.name)}</label>`).join('')}</div></div>
  <div class="fld"><label>Cargo (para todas as linhas sem cargo)</label><input name="b_k0" list="dlCargos" placeholder="Ex.: Membro, Presidente"></div>
  <div class="fld"><label>Ano do cargo (para todas as linhas sem ano)</label><select name="b_y0">${yearOpts(CY())}</select></div></div>
  <datalist id="dlCargos">${(S.cargos||[]).map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
  <div class="bt bt2 bth"><span>Nome</span><span>Cônjuge</span><span>WhatsApp</span><span>Sociedade</span><span>Cargo</span><span>Ano</span><span>Foto</span><span></span></div>
  <div id="bRows">${[1,2,3,4,5].map(bRow).join('')}</div><datalist id="dlBS"></datalist>
  <div class="row" style="margin-top:6px">${btn('bAdd','+ Linha','','soft sm')}</div>
  <div class="sml mut" style="margin-top:8px">Cargo e ano em branco usam o valor do grupo. Foto: escolha o arquivo ou cole uma imagem (Ctrl+V com o cursor na linha). Se o cônjuge for preenchido, o cadastro dele(a) é criado junto. Sociedade nova é criada; para ligar a quem já está cadastrado, toque no nome na lista que aparece. Sem tocar, entra como pessoa nova.</div>
  <div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeM">Cancelar</button><button class="btn">Cadastrar</button></div></form>`;
  m.classList.add('on');const f=$('#bfrm');bFill();
  f.elements['b_ch'].onchange=bFill;f.elements['b_fase'].onchange=()=>{f.querySelector('.bpt').style.display=f.elements['b_fase'].value==='__parc'?'':'none'};
  f.onsubmit=e=>{e.preventDefault();batchSave(f)};f.querySelector('[name=b_n]').focus()},
 bPaste(d,e){const row=e.target.closest('.bt');
  if(!navigator.clipboard||!navigator.clipboard.read){toast('Neste aparelho use o botão da câmera. No computador, Ctrl+V com o cursor na linha.');return}
  navigator.clipboard.read().then(async its=>{for(const it of its){const ty=it.types.find(t=>t.startsWith('image/'));if(ty){const b=await it.getType(ty);shrink(new File([b],'colada.'+ty.split('/')[1],{type:ty}),u=>bPhoto(row,u));return}}toast('Não há imagem copiada.')}).catch(()=>toast('Não consegui ler a área de transferência. Use Ctrl+V.'))}
});
function socAddMember(ch,name,pid,cargo,yr){
 let s=(ch.societies||[]).find(x=>nrmG(x.name)===nrmG(name));
 if(!s){s={id:'s'+uid(),name:String(name).trim(),yrs:{},leaders:[],roles:{},per:[]};(ch.societies=ch.societies||[]).push(s)}
 if(!s.yrs||typeof s.yrs!=='object')s.yrs={};
 if(!Object.keys(s.yrs).length&&(s.leaders||[]).length)s.yrs[CY()]={leaders:s.leaders.slice(),roles:Object.assign({},s.roles||{})};
 const y=String(yr||CY());if(!s.yrs[y])s.yrs[y]={leaders:[],roles:{}};const e=s.yrs[y];
 if(!e.leaders.includes(pid))e.leaders.push(pid);e.roles[pid]=e.roles[pid]||cargo||'Membro';socMirror(s)}
function batchSave(f){
 fsClose();const g=n=>f.elements[n]?f.elements[n].value.trim():'',rows=[...f.querySelectorAll('#bRows .bt')].map(r=>{const q=n=>r.querySelector('[name='+n+']').value.trim();const pk=n=>r.querySelector('[name='+n+']').dataset.pid||'';return{pn:pk('b_n'),pc:pk('b_c'),n:q('b_n'),c:q('b_c'),w:q('b_w'),s:q('b_s'),k:q('b_k'),y:q('b_y'),f:r.dataset.foto||''}}).filter(r=>r.n);
 if(!rows.length){toast('Escreva ao menos um nome.');return}
 const first=(S.phases.find(p=>!p.partner)||{}).id,us=(S.userStatuses||[])[0]||'';
 let chId=g('b_ch'),ch=null;
 if(chId==='__new'){const nm=g('b_cn');if(!nm){toast('Escreva o nome da igreja nova.');return}
  ch=S.churches.find(x=>nrmG(x.name)===nrmG(nm))||null;
  if(!ch){ch={id:'c'+uid(),name:nm,city:g('b_cc'),state:g('b_cu'),pais:'Brasil',societies:[],tipos:[],fotos:[],fase:first,userStatus:us};S.churches.push(ch)}chId=ch.id}
 else ch=chId?chById(chId):null;
 let fase=g('b_fase'),tipos=[...f.querySelectorAll('input[name=b_t]:checked')].map(x=>x.value);
 const parc=fase==='__parc';if(parc){fase=first;if(!tipos.length){toast('Marque ao menos um tipo de parceria (ou escolha outra fase).');return}}else tipos=[];
 const k0=g('b_k0'),y0=g('b_y0');let novos=0,lig=0;const feitos=[],deCj=[];
 rows.forEach(r=>{
  /* liga só a quem foi tocado na lista, ou ao cônjuge que outra linha deste mesmo lote acabou de criar */
  let p=r.pn&&pById(r.pn);const k=p?-1:deCj.findIndex(x=>nrmG(x.nome)===nrmG(r.n)&&(!r.c||nrmG(x.conjuge)===nrmG(r.c)));
  if(p){lig++;if(ch&&!p.igrejaId)p.igrejaId=ch.id}
  else if(k>=0)p=deCj.splice(k,1)[0]
  else{p={id:'p'+uid(),nome:r.n,fotos:[],groups:[],notas:'',igrejaId:ch?ch.id:'',fase,tipos:tipos.slice(),userStatus:us,pais:'Brasil'};if(tipos.length)p.parceiroDesde=TODAY;S.contacts.push(p);feitos.push(p);novos++}
  if(r.f){(p.fotos=p.fotos||[]).push(r.f)}
  if(r.w){const t=Array.isArray(p.tels)?p.tels:telsOf(p,false);if(!t.some(x=>digits(x.n)===digits(r.w)))t.push({id:uid(),l:t.length?'WhatsApp':'Telefone / WhatsApp',n:r.w});p.tels=t;telsPost(p,false)}
  if(r.c&&!(spOf(p)&&!r.pc&&nrmG(spOf(p).nome)===nrmG(r.c))){const mu=nrmG(p.conjuge)!==nrmG(r.c),q=r.pc?null:feitos.find(x=>x!==p&&!x.conjugeId&&nrmG(x.nome)===nrmG(r.c)),n0=S.contacts.length;p.conjuge=r.c;SPK=r.pc||(q?q.id:'');try{spouseSync(p,mu)}catch(e){}SPK='';if(S.contacts.length>n0)deCj.push(S.contacts[S.contacts.length-1])}
  if(ch&&r.s)socAddMember(ch,r.s,p.id,r.k||k0||'Membro',r.y||y0);
  try{syncDates(p)}catch(e){}});
 closeM();U.view='contatos';U.sub.contatos=ch?'igrejas':'pessoas';if(ch){U.chid=ch.id;U.ctab='resumo'}commit();
 toast(novos+' pessoa(s) cadastrada(s)'+(lig?' · '+lig+' já existia(m) e foi(ram) ligada(s)':'')+'.')}
/* Ctrl+V com o cursor numa linha do lote cola a foto na linha */
document.addEventListener('paste',e=>{const row=document.activeElement&&document.activeElement.closest&&document.activeElement.closest('#bfrm .bt');if(!row)return;
 const fs=[...((e.clipboardData&&e.clipboardData.files)||[])].filter(f=>f.type&&f.type.startsWith('image/'));if(!fs.length)return;
 e.preventDefault();e.stopImmediatePropagation();shrink(fs[0],u=>bPhoto(row,u))},true);

/* ---------- item 3 · ajustar posição e zoom da foto ---------- */
function fotoAdjOpen(id,i){const e=cById(id);if(!e||!(e.fotos||[])[i])return;
 const src=((e.fotoOr||[])[i])||e.fotos[i],V=280,im=new Image();
 im.onload=()=>{const m=$('#modal');
  m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet" id="fadj"><div class="sh-h"><b>Ajustar foto</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>
  <div style="display:flex;justify-content:center"><div id="fjv" style="width:${V}px;height:${V}px;border-radius:50%;overflow:hidden;border:3px solid var(--pri,#2f7d5b);touch-action:none;cursor:grab;background:#eee"><canvas id="fjc" width="${V}" height="${V}" style="display:block"></canvas></div></div>
  <div class="row" style="justify-content:center;gap:10px;margin:12px 0"><span class="sml mut">Zoom</span><input id="fjz" type="range" min="1" max="4" step="0.01" value="1" style="width:220px"></div>
  <div class="sml mut" style="text-align:center">Arraste a foto para posicionar o rosto no centro. No computador, a roda do mouse também dá zoom.</div>
  <div class="sh-f"><button type="button" class="btn ghost" id="fjr">Restaurar</button><span class="sp"></span><button type="button" class="btn ghost" data-a="closeM">Pular</button><button type="button" class="btn" id="fjs">Salvar ajuste</button></div></div>`;
  m.classList.add('on');
  const cv=$('#fjc'),cx=cv.getContext('2d'),base=Math.max(V/im.width,V/im.height);let z=1,ox=0,oy=0;
  const clamp=()=>{const w=im.width*base*z,h=im.height*base*z;ox=Math.min(0,Math.max(V-w,ox));oy=Math.min(0,Math.max(V-h,oy))};
  const draw=()=>{clamp();cx.clearRect(0,0,V,V);cx.drawImage(im,ox,oy,im.width*base*z,im.height*base*z)};
  const center=()=>{ox=(V-im.width*base*z)/2;oy=(V-im.height*base*z)/2};
  const setZ=nz=>{const cxm=V/2,cym=V/2,k=nz/z;ox=cxm-(cxm-ox)*k;oy=cym-(cym-oy)*k;z=nz;$('#fjz').value=z;draw()};
  center();draw();
  $('#fjz').oninput=ev=>setZ(+ev.target.value);
  let drag=null;const v=$('#fjv');
  v.onpointerdown=ev=>{drag={x:ev.clientX,y:ev.clientY,ox,oy};v.setPointerCapture(ev.pointerId);v.style.cursor='grabbing'};
  v.onpointermove=ev=>{if(!drag)return;ox=drag.ox+(ev.clientX-drag.x);oy=drag.oy+(ev.clientY-drag.y);draw()};
  v.onpointerup=()=>{drag=null;v.style.cursor='grab'};
  v.onwheel=ev=>{ev.preventDefault();setZ(Math.min(4,Math.max(1,z*(ev.deltaY<0?1.08:.93))))};
  $('#fjr').onclick=()=>{z=1;$('#fjz').value=1;center();draw()};
  $('#fjs').onclick=()=>{const o=document.createElement('canvas');o.width=o.height=480;const k=480/V;o.getContext('2d').drawImage(im,ox*k,oy*k,im.width*base*z*k,im.height*base*z*k);
   const u=o.toDataURL('image/jpeg',.88);e.fotoOr=e.fotoOr||[];if(!e.fotoOr[i])e.fotoOr[i]=e.fotos[i];e.fotos[i]=u;commit();closeM();toast('Foto ajustada.')}};
 im.src=src}
Object.assign(A,{fotoAdj(d){fotoAdjOpen(d.id,+d.i)}});
/* 4.6 · os dois botões de foto: "Tirar foto" vai direto à câmera (capture); "Subir foto" não tem capture, para abrir a galeria ou os arquivos */
const fotoBtn=(ico,txt,cam,at)=>`<label class="btn soft sm" style="cursor:pointer">${ic(ico)} ${txt}<input type="file" accept="image/*"${cam?' capture="environment"':''} hidden ${at}></label>`;
const fotoBtns=(cam,up)=>fotoBtn('camera','Tirar foto',1,cam)+fotoBtn('upload','Subir foto',0,up);
/* botão "Ajustar" em cada foto da aba Fotos + manter fotoOr alinhado */
function tFotos(c){return `<div class="row" style="justify-content:space-between;margin-bottom:8px"><h3>Fotos</h3><div class="row" style="gap:6px">${fotoBtns(`data-c="photo" data-id="${c.id}"`,`data-c="photo" data-id="${c.id}"`)}${btn('pasteImg',ic('edit')+' Colar foto','','soft sm')}</div></div>
 <div class="sml mut" style="margin-bottom:10px">A primeira foto vira o retrato. Use "Ajustar" para mover e dar zoom até o rosto ficar no centro. "Tirar foto" abre a câmera do celular; "Subir foto" pega uma imagem que já está no aparelho.</div>
 <div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${(c.fotos||[]).map((p,i)=>`<div style="position:relative"><img src="${p}" alt="Foto ${i+1}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px">${i?`<button class="btn sm soft" style="position:absolute;left:6px;bottom:6px" data-a="mainPhoto" data-id="${c.id}" data-i="${i}">Principal</button>`:'<span class="chip" style="position:absolute;left:6px;bottom:8px;--c:var(--sun)">Principal</span>'}<button class="btn sm soft" style="position:absolute;right:6px;bottom:6px" data-a="fotoAdj" data-id="${c.id}" data-i="${i}">Ajustar</button><button class="ib sm" style="position:absolute;right:6px;top:6px" data-a="delPhoto" data-id="${c.id}" data-i="${i}" aria-label="Remover">${ic('x')}</button></div>`).join('')||empty('Sem fotos.')}</div>`}
Object.assign(A,{
 mainPhoto(d){const c=cById(d.id),i=+d.i,p=c.fotos.splice(i,1)[0];c.fotos.unshift(p);if(c.fotoOr){const o=c.fotoOr.splice(i,1)[0];c.fotoOr.unshift(o)}commit()},
 delPhoto(d){const c=cById(d.id),i=+d.i;c.fotos.splice(i,1);if(c.fotoOr)c.fotoOr.splice(i,1);commit()}});
{const _ph=C.photo;C.photo=function(el){const f=el.files[0];if(!f)return;el.value='';const e=cById(el.dataset.id);if(!e)return;shrink(f,u=>{(e.fotos=e.fotos||[]).push(u);commit();if(e.fotos.length===1)setTimeout(()=>fotoAdjOpen(e.id,0),250)})}}
function addPhotoTo(e,u){if(e){(e.fotos=e.fotos||[]).push(u);commit();toast('Foto colada em '+(e.nome||e.name)+'.');if(e.fotos.length===1)setTimeout(()=>fotoAdjOpen(e.id,0),300)}}

/* ---------- item 5 · períodos por pessoa (coletivo, mandato individual, sem término) ---------- */
const PT_L={ano:'Coletivo (por ano)',ind:'Mandato individual',perm:'Sem término'};
const yOpt=(sel,blank,wide)=>{const ex=[];if(wide)for(let y=CY()-9;y>=1950;y--)ex.push(y);return (blank?`<option value="">${blank}</option>`:'')+yearOpts(sel||0,ex)};
function perField(t,r){r=r||{};
 if(t==='ano')return `<select name="py" aria-label="Ano">${yOpt(r.y||CY())}</select>`;
 if(t==='ind')return `<select name="pi" aria-label="Início">${yOpt(r.ini||CY(),'',1)}</select><small>até</small><select name="pe" aria-label="Fim">${yOpt(r.fim||0,'em andamento',1)}</select>`;
 return `<small>desde</small><select name="pd" aria-label="Desde">${yOpt(r.desde||0,'—',1)}</select>`}
function perPeople(chId,sel){const a=pplAZ(),mine=a.filter(c=>c.igrejaId===chId),oth=a.filter(c=>c.igrejaId!==chId);
 return '<option value="">— pessoa —</option>'+(mine.length?`<optgroup label="Desta igreja">${mine.map(c=>`<option value="${c.id}"${c.id===sel?' selected':''}>${esc(c.nome)}</option>`).join('')}</optgroup>`:'')+(oth.length?`<optgroup label="Outras">${oth.map(c=>`<option value="${c.id}"${c.id===sel?' selected':''}>${esc(c.nome)}</option>`).join('')}</optgroup>`:'')}
function perRow(chId,r){r=r||{};const t=r.tipo||'ind';return `<div class="perr" data-id="${r.id||uid()}"><select name="pp">${perPeople(chId,r.pid)}</select><input name="pc" list="dlCargos" placeholder="Cargo" value="${esc(r.cargo||'')}"><select name="pt">${Object.keys(PT_L).map(k=>`<option value="${k}"${k===t?' selected':''}>${PT_L[k]}</option>`).join('')}</select><span class="pf">${perField(t,r)}</span><button type="button" class="ib sm" data-a="perDel" aria-label="Tirar">${ic('trash')}</button></div>`}
function readPer(frm){return [...frm.querySelectorAll('#perBox .perr')].map(r=>{const q=n=>{const x=r.querySelector('[name='+n+']');return x?x.value:''};const t=q('pt');
 return{id:r.dataset.id,pid:q('pp'),cargo:q('pc').trim(),tipo:t,y:+q('py')||0,ini:+q('pi')||0,fim:+q('pe')||0,desde:+q('pd')||0}}).filter(r=>r.pid)}
document.addEventListener('change',e=>{const t=e.target;if(t&&t.name==='pt'&&t.closest('.perr')){const r=t.closest('.perr');r.querySelector('.pf').innerHTML=perField(t.value,{})}});
Object.assign(A,{
 perAdd(){const box=$('#perBox');if(box)box.insertAdjacentHTML('beforeend',perRow(U.sfCtx.chId,{tipo:'ind'}))},
 perDel(d,e){e.target.closest('.perr').remove()},
 socMove(d){const ch=chById(d.id);if(!ch)return;const a=ch.societies,i=a.findIndex(x=>x.id===d.s),j=i+(+d.d);if(i<0||j<0||j>=a.length)return;const t=a[i];a.splice(i,1);a.splice(j,0,t);commit()}});
/* arrastar para reordenar sociedades (alça ⠿) */
document.addEventListener('dragstart',e=>{const h=e.target.closest&&e.target.closest('.dgs');if(!h)return;const c=h.closest('.soc');U.socDrag={ch:c.dataset.ch,s:c.dataset.s};e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',c.dataset.s);e.dataTransfer.setDragImage(c,12,12)}catch(x){}});
document.addEventListener('dragover',e=>{if(!U.socDrag)return;const c=e.target.closest&&e.target.closest('.soc');if(c&&c.dataset.ch===U.socDrag.ch){e.preventDefault();document.querySelectorAll('.soc.dgo').forEach(x=>x.classList.remove('dgo'));c.classList.add('dgo')}});
document.addEventListener('drop',e=>{if(!U.socDrag)return;const c=e.target.closest&&e.target.closest('.soc');document.querySelectorAll('.soc.dgo').forEach(x=>x.classList.remove('dgo'));if(!c||c.dataset.ch!==U.socDrag.ch){U.socDrag=null;return}e.preventDefault();
 const ch=chById(U.socDrag.ch),a=ch.societies,i=a.findIndex(x=>x.id===U.socDrag.s),j=a.findIndex(x=>x.id===c.dataset.s);U.socDrag=null;if(i<0||j<0||i===j)return;const t=a[i];a.splice(i,1);a.splice(j,0,t);commit()});
document.addEventListener('dragend',()=>{U.socDrag=null;document.querySelectorAll('.soc.dgo').forEach(x=>x.classList.remove('dgo'))});
function perCurr(r){if(r.tipo==='perm')return true;return !r.fim||r.fim>=CY()}
function perTxt(r){if(r.tipo==='perm')return r.desde?'Sem término · desde '+r.desde:'Sem término';return 'Mandato '+(r.ini||'?')+' – '+(r.fim||'em andamento')}
function socCard(ch,s){
 const y=socYr(ch.id,s.id),e=socY(s,y),ls=e.leaders.filter(l=>cById(l));
 const nav=yrNav('socYr','data-id="'+ch.id+'" data-s="'+s.id+'"').replace('@@',y);
 const i=ch.societies.indexOf(s),n=ch.societies.length;
 const per=(s.per||[]).filter(r=>cById(r.pid));
 const perHtml=per.length?`<div style="margin:8px 0"><div class="sml mut" style="font-weight:800">Mandatos individuais e sem término</div>${per.map(r=>{const p=cById(r.pid);return `<div class="perl"><div class="row clk" data-a="selP" data-id="${p.id}" style="gap:8px;flex-wrap:nowrap;cursor:pointer">${avatar(p)}<span class="nm">${esc(p.nome)}</span></div><span>${esc(r.cargo||'Membro')}</span><span class="pr">${esc(perTxt(r))}</span>${perCurr(r)?chip('em exercício','var(--mint)'):chip('encerrado','var(--rose)')}</div>`}).join('')}</div>`:'';
 return `<div class="soc" data-ch="${ch.id}" data-s="${s.id}"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><span class="row" style="gap:6px;flex-wrap:nowrap"><span class="dgs" draggable="true" title="Arraste para mudar a ordem">⠿</span><b>${esc(s.name)}</b></span><span class="row" style="gap:4px;flex-wrap:nowrap"><span class="socmv"><button type="button" class="ib sm" data-a="socMove" data-id="${ch.id}" data-s="${s.id}" data-d="-1" aria-label="Subir"${i<=0?' disabled':''}>▲</button><button type="button" class="ib sm" data-a="socMove" data-id="${ch.id}" data-s="${s.id}" data-d="1" aria-label="Descer"${i>=n-1?' disabled':''}>▼</button></span>${nav}${ibtn('editSociety','edit','data-id="'+ch.id+'" data-s="'+s.id+'"','Editar sociedade')}</span></div>${ls.length?`<table class="tbl" style="margin:6px 0"><thead><tr><th>Nome</th><th>Cargo</th></tr></thead><tbody>${ls.map(l=>`<tr><td><div class="row clk" data-a="selP" data-id="${l}" style="gap:8px;flex-wrap:nowrap;cursor:pointer">${avatar(cById(l))}<span style="font-weight:800;text-decoration:underline">${esc(cById(l).nome)}</span></div></td><td>${(cargosOf(e.roles[l]).length?cargosOf(e.roles[l]):['']).map(c=>{const k=c?socSince(s,l,c,y):y;return `<div>${esc(c)}${k<y?`<small class="since">Desde ${k}</small>`:''}</div>`}).join('')}</td></tr>`).join('')}</tbody></table>`:`<div class="mut sml" style="margin:8px 0">Sem responsável em ${y}.</div>`}${perHtml}${btn('newLeader','+ Novo responsável','data-id="'+ch.id+'" data-s="'+s.id+'"','ghost sm')}</div>`}

/* ================= ATUALIZAÇÃO 16 — parte 4 ================= */
/* --- fusos horários --- */
const TZ3D={tz:'Asia/Kuala_Lumpur',ab:'MY',nm:'Malásia'};
const TZPRE=[['Asia/Kuala_Lumpur','MY','Malásia'],['Asia/Kolkata','IN','Índia'],['Asia/Karachi','PK','Paquistão'],['America/Sao_Paulo','BR','Brasil (Brasília)'],['Europe/Lisbon','PT','Portugal'],['America/Havana','CU','Cuba'],['America/New_York','NY','EUA Leste'],['Europe/London','UK','Londres'],['Asia/Dubai','AE','Dubai']];
function tz3(){return Object.assign({},TZ3D,(S.settings&&S.settings.tz3)||{})}
function tzList(){return [{tz:'America/Sao_Paulo',ab:'BR'},{tz:'UTC',ab:'GMT'},tz3()]}
const tzFmt=(d,tz)=>new Intl.DateTimeFormat('pt-BR',{timeZone:tz,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);
const tzDay=(d,tz)=>new Intl.DateTimeFormat('en-CA',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit'}).format(d);
function tzAll(date,hm){
 const p=hm.split(':'),q=date.split('-'),d=new Date(+q[0],+q[1]-1,+q[2],+p[0],+p[1]);
 return tzList().map(z=>{let t='--:--',diff=0;try{t=tzFmt(d,z.tz);diff=Math.round((new Date(tzDay(d,z.tz)+'T12:00:00Z')-new Date(date+'T12:00:00Z'))/864e5)}catch(e){}return{ab:z.ab,t,diff}})}
const tzSup=x=>x.diff?`<sup>${x.diff>0?'+':'−'}${Math.abs(x.diff)}</sup>`:'';
function dragPop(s,t){
 let p=s.pop;if(!p){p=document.createElement('div');p.className='tzpop';document.body.appendChild(p);s.pop=p}
 p.innerHTML=tzAll(t.date,hhmm(t.m)).map(x=>`<div><b>${x.ab}</b> ${x.t}${tzSup(x)}</div>`).join('')+`<div class="tzd">${fdm(t.date)}</div>`;
 const g=s.ghost.getBoundingClientRect(),h=p.offsetHeight||80,w=p.offsetWidth||110;
 let top=g.top-h-8;if(top<4)top=g.bottom+8;
 p.style.left=Math.max(4,Math.min(innerWidth-w-4,g.left))+'px';p.style.top=top+'px'}
{const _w=window.vConfigGeral;if(typeof _w==='function')window.vConfigGeral=function(){
 const h=_w(),z3=tz3(),pre=TZPRE.find(x=>x[0]===z3.tz);
 const card=`<div class="card"><h3>${ic('clock')} Fusos horários do calendário</h3><div class="sml mut" style="margin:4px 0 8px">O calendário mostra 3 colunas de horas à esquerda: <b>Brasil (Brasília)</b>, <b>GMT</b> e a terceira, que você escolhe aqui. Os horários dos compromissos continuam guardados como sempre; as colunas só convertem.</div><div class="row"><select data-c="tz3sel" style="max-width:260px">${TZPRE.map(x=>`<option value="${x[0]}"${z3.tz===x[0]?' selected':''}>${x[2]} (${x[1]})</option>`).join('')}${pre?'':`<option value="${esc(z3.tz)}" selected>${esc(z3.nm||z3.tz)} (${esc(z3.ab)})</option>`}<option value="__o">Outro fuso…</option></select></div></div>`;
 return h.replace('<div class="stack">','<div class="stack">'+card)}}
Object.assign(C,{tz3sel(el){
 const v=el.value;if(v==='__o'){openForm({title:'Outro fuso horário',vals:{tz:'',ab:'',nm:''},defs:[{k:'nm',label:'Nome (ex.: Japão)',type:'text'},{k:'ab',label:'Sigla curta (2 a 3 letras)',type:'text'},{k:'tz',label:'Fuso (nome oficial, ex.: Asia/Tokyo)',type:'text',full:1}],save:o=>{try{new Intl.DateTimeFormat('pt-BR',{timeZone:o.tz.trim()})}catch(e){toast('Fuso não reconhecido. Use o formato Região/Cidade, ex.: Asia/Tokyo.');return}
   S.settings.tz3={tz:o.tz.trim(),ab:(o.ab||'').trim().toUpperCase().slice(0,3)||'EXT',nm:o.nm.trim()||o.tz.trim()};commit()}});render();return}
 const p=TZPRE.find(x=>x[0]===v);if(p){S.settings.tz3={tz:p[0],ab:p[1],nm:p[2]};commit()}}});

/* --- Início: atalhos e links --- */
Object.assign(A,{
 homeChurches(){U.view='contatos';U.sub.contatos='igrejas';U.chid=null;U.q='';render();scrollTo(0,0)},
 goTarefasHoje(){U.view='agenda';U.sub.agenda='tarefas';const hd=U.hd||TODAY;if(hd===TODAY){U.tf='hoje';U.tdate=''}else{U.tf='todas';U.tdate=hd}U.tt='';U.tp='';render();scrollTo(0,0)},
 goHistorico(){U.view='agenda';U.sub.agenda='historico';render();scrollTo(0,0)}});

/* --- tarefa concluída: início e término reais --- */
const durTxt=m=>{const a=Math.abs(m),h=Math.floor(a/60),r=a%60;return h&&r?h+'h'+z(r):h?h+'h':r+' min'};
function realInfo(t,ini,fim){
 const pl=+t.dur||durOf(t.type),a=tmin(ini),b=tmin(fim);
 let s=`<b>Planejado:</b> ${esc(t.time||'—')} · ${durTxt(pl)}`;
 if(a!==null&&b!==null){const re=((b-a)%1440+1440)%1440,df=re-pl;s+=`<br><b>Real:</b> ${esc(ini)}–${esc(fim)} · ${durTxt(re)} · ${df===0?'exatamente no tempo':(df>0?'+':'−')+durTxt(df)+(df>0?' a mais':' a menos')}`}
 else s+='<br><span class="mut">Preencha início e término para comparar.</span>';
 return s}
function finishTask(t,v){
 t.done=true;t.doneDate=v.date;t.doneTime=v.time||'';if(v.ini)t.realIni=v.ini;else delete t.realIni;if(v.fim)t.realFim=v.fim;else delete t.realFim;
 if(t.contactId)S.history.push({id:uid(),contactId:t.contactId,date:v.date,time:v.time||'',type:t.type,purpose:t.purpose||'',by:t.resp||me(),desc:(v.narr&&v.narr.trim())?v.narr:(t.desc||''),result:'Concluído',fromTask:t.id,modo:modoByType(t.type),presencial:modoByType(t.type)==='presencial',realIni:v.ini||'',realFim:v.fim||''});
 if(t.rec){const n=new Date(t.date+'T12:00');t.rec==='Semanal'?n.setDate(n.getDate()+7):t.rec==='Mensal'?n.setMonth(n.getMonth()+1):n.setFullYear(n.getFullYear()+1);S.tasks.push({...t,id:uid(),done:false,doneDate:undefined,doneTime:undefined,realIni:undefined,realFim:undefined,date:iso(n)});toast('Próxima repetição agendada.')}
 commit();if(!t.rec)toast(t.contactId?'Concluída e registrada no histórico.':'Concluída.')}
function taskDoneDlg(t){
 const now=new Date(),nowS=z(now.getHours())+':'+z(now.getMinutes()),dt=t.date<=TODAY?t.date:TODAY;
 const endPl=tmin(t.time)!==null?hhmm((tmin(t.time)+(+t.dur||durOf(t.type)))%1440):'';
 U.tdCur=t.id;
 openForm({title:'Concluir tarefa',saveLabel:'Concluído',vals:{date:dt,ini:t.time||'',fim:dt===TODAY?nowS:endPl,narr:''},
  defs:[{k:'date',label:'Data em que foi feito (obrigatória)',type:'date'},{k:'ini',label:'Início real',type:'time'},{k:'fim',label:'Término real',type:'time'},{k:'narr',label:'Texto do encontro (opcional, sem limite: cole aqui a conversa ou o relato)',type:'textarea',full:1,rows:10}],
  extra:`<div class="note" id="tdInfo" style="margin-top:8px"></div><div class="row" style="margin-top:8px">${btn('tdNoTime','Concluir sem horário','','ghost sm')}</div>`,
  save:v=>{if(!v.date){toast('A data é obrigatória.');setTimeout(()=>taskDoneDlg(t),150);return}
   v.time=v.fim||'';finishTask(t,v)}});
 setTimeout(tdRefresh,0)}
function tdRefresh(){const f=$('#frm'),b=$('#tdInfo');if(!f||!b||!U.tdCur)return;const t=S.tasks.find(x=>x.id===U.tdCur);if(!t)return;b.innerHTML=realInfo(t,f.elements.f_ini.value,f.elements.f_fim.value)}
document.addEventListener('input',e=>{if($('#tdInfo')&&e.target.closest&&e.target.closest('#frm'))tdRefresh()});
Object.assign(A,{
 toggleTask(d){const t=S.tasks.find(x=>x.id===d.id);if(!t)return;
  if(t.done){t.done=false;delete t.doneDate;delete t.doneTime;delete t.realIni;delete t.realFim;S.history=S.history.filter(h=>h.fromTask!==t.id);commit();toast('Desmarcada.');return}
  taskDoneDlg(t)},
 tdNoTime(){const f=$('#frm'),t=S.tasks.find(x=>x.id===U.tdCur);if(!f||!t)return;const dt=f.elements.f_date.value;if(!dt){toast('A data é obrigatória.');return}
  const narr=f.elements.f_narr.value;closeM();finishTask(t,{date:dt,time:'',ini:'',fim:'',narr})},
 tdEdit(d){const t=S.tasks.find(x=>x.id===d.id);if(!t)return;U.tdCur=t.id;
  openForm({title:'Horário real da tarefa',saveLabel:'Salvar',vals:{date:t.doneDate||t.date,ini:t.realIni||t.time||'',fim:t.realFim||t.doneTime||''},
   defs:[{k:'date',label:'Data',type:'date'},{k:'ini',label:'Início real',type:'time'},{k:'fim',label:'Término real',type:'time'}],
   extra:'<div class="note" id="tdInfo" style="margin-top:8px"></div>',
   save:v=>{t.doneDate=v.date||t.doneDate;t.doneTime=v.fim||'';if(v.ini)t.realIni=v.ini;else delete t.realIni;if(v.fim)t.realFim=v.fim;else delete t.realFim;
    S.history.filter(h=>h.fromTask===t.id).forEach(h=>{h.date=t.doneDate;h.time=t.doneTime;h.realIni=v.ini||'';h.realFim=v.fim||''});commit()}});setTimeout(tdRefresh,0)}});
{const _td=window.taskDetail;window.taskDetail=function(t){let h=_td(t);
 let ex='';if(t.done&&t.realIni&&t.realFim)ex+=`<div class="sml" style="margin-top:8px">${realInfo(t,t.realIni,t.realFim)}</div>`;
 ex+=anxChips(t);return h.endsWith('</div>')?h.slice(0,-6)+ex+'</div>':h+ex}}
{const _hb=window.histBody;if(typeof _hb==='function')window.histBody=function(h){let x=_hb(h);const ex=((h.realIni||h.realFim)?`<div class="sml mut" style="margin-top:6px">Horário real: ${esc(h.realIni||'—')}–${esc(h.realFim||'—')}</div>`:'')+anxChips(h);return x+ex}}

/* --- anexos (Histórico e Tarefa) --- */
const ANX_MAX=5*1024*1024,ANX_CH=900000,ANX_T=['Registrar histórico','Editar registro','Nova tarefa','Editar tarefa'];
function anxPut(id,url){const n=Math.ceil(url.length/ANX_CH);for(let i=0;i<n;i++)S.anexos.push({id:id+'~'+i,aid:id,i,d:url.slice(i*ANX_CH,(i+1)*ANX_CH),t:Date.now()});return n}
function anxGet(a){const ch=(S.anexos||[]).filter(x=>x.aid===a.id).sort((p,q)=>p.i-q.i);if(!ch.length||(a.n&&ch.length<a.n))return null;return ch.map(x=>x.d).join('')}
const anxDrop=id=>{S.anexos=(S.anexos||[]).filter(x=>x.aid!==id)};
function anxGC(){if(!S.anexos||!S.anexos.length)return;const used=new Set();[...S.history,...S.tasks].forEach(r=>(r.att||[]).forEach(a=>used.add(a.id)));const lim=Date.now()-2*864e5;S.anexos=S.anexos.filter(x=>used.has(x.aid)||(x.t||0)>lim)}
function anxFind(id){if(U.anx){const a=U.anx.list.find(x=>x.id===id);if(a)return a}for(const r of [...S.history,...S.tasks]){const a=(r.att||[]).find(x=>x.id===id);if(a)return a}return null}
function anxUrl(a){return(U.anx&&U.anx.data[a.id])||anxGet(a)}
function u2b(url){const i=url.indexOf(','),h=url.slice(0,i),b=atob(url.slice(i+1)),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return new Blob([u],{type:(h.match(/:(.*?)[;,]/)||[])[1]||'application/octet-stream'})}
const kbTxt=n=>n>=1048576?(n/1048576).toFixed(1).replace('.',',')+' MB':Math.max(1,Math.round(n/1024))+' KB';
function anxIcon(t){return /^image\//.test(t||'')?'🖼':/pdf/.test(t||'')?'📄':'📎'}
function anxChips(r){const L=(r&&r.att)||[];if(!L.length)return'';return `<div class="anxc"><small class="mut">Anexos</small><div class="row">${L.map(a=>`<span class="anxch"><button type="button" class="anxv" data-a="anxView" data-id="${a.id}" title="Abrir">${anxIcon(a.type)} ${esc(a.name)}</button><small class="mut">${kbTxt(a.size||0)}</small><button type="button" class="anxd" data-a="anxDl" data-id="${a.id}" title="Baixar" aria-label="Baixar">⤓</button></span>`).join('')}</div></div>`}
function anxHtml(){const L=(U.anx&&U.anx.list)||[];return L.length?L.map(a=>`<div class="anxi"><span>${anxIcon(a.type)}</span><input class="anxn" data-id="${a.id}" value="${esc(a.name)}" aria-label="Nome do arquivo"><small class="mut">${kbTxt(a.size||0)}</small><button type="button" class="btn ghost sm" data-a="anxView" data-id="${a.id}">Ver</button><button type="button" class="btn ghost sm" data-a="anxDl" data-id="${a.id}">Baixar</button><button type="button" class="btn ghost sm" data-a="anxRep" data-id="${a.id}">Trocar</button><button type="button" class="ib sm" data-a="anxDel" data-id="${a.id}" aria-label="Excluir anexo">${ic('x')}</button></div>`).join(''):'<div class="sml mut">Nenhum anexo.</div>'}
function anxPaint(){const b=$('#anxL');if(b)b.innerHTML=anxHtml()}
FT.anx=(d,val)=>`<div class="fld full" id="anxBox"><label>Anexos <span class="mut sml">(até 5 MB cada · ficam só no cofre do app e na sincronia criptografada)</span></label><div class="anxz" id="anxZ">Arraste arquivos do computador para cá, cole uma imagem (Ctrl+V) ou use os botões.</div><div class="row" style="margin:6px 0"><button type="button" class="btn soft sm" data-a="anxPick">${ic('plus')} Anexar arquivo</button><button type="button" class="btn soft sm" data-a="anxPaste">Colar da área de transferência</button><input type="file" id="anxF" multiple hidden></div><div id="anxL">${anxHtml()}</div></div>`;
FRD.anx=(frm,d)=>{const x=U.anx;if(!x)return[];if(!S.anexos)S.anexos=[];
 const out=x.list.map(a=>{const m={id:a.id,name:(a.name||'anexo').trim()||'anexo',type:a.type||'',size:a.size||0,n:a.n||0};if(x.data[a.id]){m.n=anxPut(a.id,x.data[a.id]);delete x.data[a.id]}return m});
 const ids=new Set(out.map(a=>a.id));x.orig.forEach(id=>{if(!ids.has(id))anxDrop(id)});x.orig=out.map(a=>a.id);x.list=out.map(a=>({...a}));return out};
{const _of=window.openForm;window.openForm=function(o){
 if(o&&(ANX_T.includes(o.title)||/^Concluir /.test(o.title))&&!(o.defs||[]).some(d=>d.type==='anx')){o.defs=o.defs.concat([{k:'att',type:'anx',full:1,label:'Anexos'}]);const at=(o.vals&&o.vals.att)||[];U.anx={list:at.map(a=>({...a})),orig:at.map(a=>a.id),data:{},rep:null}}
 return _of(o)}}
function anxShrink(f,cb){
 const im=new Image(),u=URL.createObjectURL(f);im.onload=()=>{const M=1600,k=Math.min(1,M/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);cb(c.toDataURL('image/jpeg',.82))};
 im.onerror=()=>{URL.revokeObjectURL(u);cb(null)};im.src=u}
function anxOne(f){
 if(!U.anx||!$('#anxBox'))return;
 let name=f.name||'anexo';if(/^image\.(png|jpe?g)$/i.test(name)){const n=new Date();name='Imagem colada '+z(n.getHours())+'-'+z(n.getMinutes())+'-'+z(n.getSeconds())+(/png/i.test(name)?'.png':'.jpg')}
 const add=(url,nm,type,sz)=>{
  if(!url){toast('Não consegui ler “'+nm+'”.');return}
  if(sz>ANX_MAX){toast('“'+nm+'” passa de 5 MB. Reduza o arquivo e tente de novo.');return}
  if(!U.anx||!$('#anxBox'))return;
  const id='a'+uid();U.anx.data[id]=url;U.anx.list.push({id,name:nm,type,size:sz,n:0});
  if(U.anx.rep){const o=U.anx.rep;U.anx.rep=null;U.anx.list=U.anx.list.filter(a=>a.id!==o);delete U.anx.data[o]}
  anxPaint()};
 const img=/^image\/(jpeg|png|webp|bmp)$/.test(f.type);
 if(img&&f.size>350000){anxShrink(f,url=>add(url,name.replace(/\.\w+$/,'')+'.jpg','image/jpeg',url?Math.round(url.length*0.74):0));return}
 if(f.size>ANX_MAX){toast('“'+name+'” passa de 5 MB. Reduza o arquivo e tente de novo.');return}
 const r=new FileReader();r.onload=()=>add(r.result,name,f.type||'application/octet-stream',f.size);r.onerror=()=>toast('Não consegui ler “'+name+'”.');r.readAsDataURL(f)}
const anxIngest=fs=>[...fs].forEach(anxOne);
function anxDl(a){const url=anxUrl(a);if(!url){toast('O arquivo ainda não chegou neste aparelho. Aguarde a sincronia.');return}
 const b=u2b(url),l=document.createElement('a');l.href=URL.createObjectURL(b);l.download=a.name||'anexo';document.body.appendChild(l);l.click();setTimeout(()=>{URL.revokeObjectURL(l.href);l.remove()},1500)}
function anxView(a){
 const url=anxUrl(a);if(!url){toast('O arquivo ainda não chegou neste aparelho. Aguarde a sincronia.');return}
 const old=$('#anxV');if(old){if(old.dataset.u)URL.revokeObjectURL(old.dataset.u);old.remove()}
 const v=document.createElement('div');v.id='anxV';let body='',type=a.type||'';
 const b=u2b(url),bu=URL.createObjectURL(b);v.dataset.u=bu;
 if(/^image\//.test(type))body=`<img src="${bu}" alt="${esc(a.name)}">`;
 else if(/pdf/.test(type)&&matchMedia('(hover:hover)').matches)body=`<iframe src="${bu}" title="${esc(a.name)}"></iframe>`;
 else if(/^text\/|json|csv|xml/.test(type)||/\.(txt|md|csv|json|log)$/i.test(a.name||'')){body='<pre id="anxPre">…</pre>';b.text().then(t=>{const p=$('#anxPre');if(p)p.textContent=t})}
 else body='<div class="anxno">Este tipo de arquivo não tem pré-visualização. Use “Baixar”.</div>';
 v.innerHTML=`<div class="anxvh"><b>${esc(a.name)}</b><span class="sp"></span><button type="button" class="btn soft sm" data-a="anxDl" data-id="${a.id}">Baixar</button><button type="button" class="btn ghost sm" data-a="anxVx">Fechar</button></div><div class="anxvb">${body}</div>`;
 document.body.appendChild(v)}
Object.assign(A,{
 anxPick(){U.anx&&(U.anx.rep=null);const f=$('#anxF');if(f)f.click()},
 anxRep(d){if(!U.anx)return;U.anx.rep=d.id;const f=$('#anxF');if(f)f.click()},
 anxDel(d){if(!U.anx)return;U.anx.list=U.anx.list.filter(a=>a.id!==d.id);delete U.anx.data[d.id];anxPaint()},
 anxView(d){const a=anxFind(d.id);if(a)anxView(a)},
 anxDl(d){const a=anxFind(d.id);if(a)anxDl(a)},
 anxVx(){const v=$('#anxV');if(v){if(v.dataset.u)URL.revokeObjectURL(v.dataset.u);v.remove()}},
 async anxPaste(){
  try{const its=await navigator.clipboard.read();let got=0;
   for(const it of its){const ty=it.types.find(t=>/^image\//.test(t));if(ty){const bl=await it.getType(ty);anxOne(new File([bl],'image.'+(ty.split('/')[1]||'png'),{type:ty}));got++}}
   if(!got){const tx=await navigator.clipboard.readText();if(tx){const f=$('#frm'),e=f&&f.elements.f_desc;if(e){e.value=(e.value?e.value+'\n':'')+tx;toast('Texto colado na descrição.')}else toast('Nada para anexar na área de transferência.')}else toast('A área de transferência está vazia.')}}
  catch(e){toast('O navegador não deixou ler a área de transferência. Clique no formulário e use Ctrl+V.')}}});
document.addEventListener('change',e=>{
 if(e.target.id==='anxF'){anxIngest(e.target.files);e.target.value='';return}
 if(e.target.classList&&e.target.classList.contains('anxn')&&U.anx){const a=U.anx.list.find(x=>x.id===e.target.dataset.id);if(a)a.name=e.target.value.trim()||a.name}});
document.addEventListener('input',e=>{if(e.target.classList&&e.target.classList.contains('anxn')&&U.anx){const a=U.anx.list.find(x=>x.id===e.target.dataset.id);if(a)a.name=e.target.value}});
document.addEventListener('paste',e=>{if(!$('#anxBox'))return;const fs=e.clipboardData&&e.clipboardData.files;if(fs&&fs.length){e.preventDefault();anxIngest(fs)}},true);
['dragenter','dragover'].forEach(ev=>document.addEventListener(ev,e=>{if(!$('#anxBox'))return;if(e.dataTransfer&&[...(e.dataTransfer.types||[])].includes('Files')){e.preventDefault();const z0=$('#anxZ');if(z0)z0.classList.add('on')}}));
document.addEventListener('dragleave',e=>{const z0=$('#anxZ');if(z0&&(!e.relatedTarget||!e.relatedTarget.closest||!e.relatedTarget.closest('#modal')))z0.classList.remove('on')});
document.addEventListener('drop',e=>{if(!$('#anxBox'))return;const z0=$('#anxZ');if(z0)z0.classList.remove('on');if(e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files.length){e.preventDefault();anxIngest(e.dataTransfer.files)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#anxV'))A.anxVx()});

/* --- migração A16 --- */
function migrateA16(){
 if(!S.meta)S.meta={};if(!S.settings)S.settings={};
 if(!S.anexos)S.anexos=[];
 if(!S.settings.tz3)S.settings.tz3=Object.assign({},TZ3D);
 if((S.meta.fv||0)<9){
  const fam=S.fields&&S.fields.familia;
  if(fam){const dead=['estadocivil','aniversariosdosfilhos','graudeparentescocomafamilia','pais','sogros','netos','sobrinhos','tiosprimoseoutrosparentes'];
   S.fields.familia=fam.filter(f=>{const L=nrmG(f.label||'').replace(/[^a-z]/g,'');if(!dead.includes(L))return true;if(f.k==='pais')return false;return (S.contacts||[]).some(c=>{const v=c[f.k];return v&&String(v).trim()})})}
  S.meta.fv=9}
 anxGC()}
(function(){const st=document.createElement('style');st.textContent=`
.shc{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px;margin-top:12px}
.shb{display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 4px;border:1px solid var(--line);border-radius:14px;background:#fff;color:var(--ink);font-weight:700;font-size:12px;cursor:pointer}
.shb:hover{background:var(--soft,#f4f1fa)}.shb .ic{width:22px;height:22px}
.gc-dh .tzh,.gc-tc .gc-h span.tz3{display:flex}
.gc-dh .tzh{align-items:flex-end;padding-bottom:6px}
.gc-dh .tzh em,.tz3 em{flex:1;font-style:normal;text-align:right;padding-right:3px;font-size:10px;color:var(--mut);font-weight:700}
.gc-dh .tzh em{font-size:9px;letter-spacing:.3px}
.gc-tc .gc-h span.tz3{left:0;right:0;padding:0;background:none}
.tz3 em{background:#fff;font-weight:500;white-space:nowrap}
.tz3 em sup{font-size:7px;color:#B24A62;margin-left:1px}
@media(max-width:700px){.tz3 em,.gc-dh .tzh em{font-size:9px;padding-right:2px;letter-spacing:-.2px}}
.tzpop{position:fixed;z-index:96;pointer-events:none;background:#2a2540;color:#fff;border-radius:10px;padding:7px 10px;font-size:12px;line-height:1.5;box-shadow:0 6px 18px rgba(0,0,0,.28)}
.tzpop b{display:inline-block;min-width:34px;opacity:.75}.tzpop sup{font-size:8px;color:#ffb3c4}.tzpop .tzd{opacity:.7;border-top:1px solid rgba(255,255,255,.25);margin-top:3px;padding-top:3px}
.anxz{border:2px dashed var(--line);border-radius:12px;padding:12px;text-align:center;color:var(--mut);font-size:13px}.anxz.on{border-color:var(--pri);background:#f4f1fa;color:var(--ink)}
.anxi{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:6px 0;border-top:1px solid var(--line)}.anxi .anxn{flex:1;min-width:120px}
.anxc{margin-top:10px}.anxch{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);border-radius:999px;padding:3px 8px;background:#fff}
.anxch button{border:0;background:none;cursor:pointer;color:var(--ink);font-size:13px}
#anxV{position:fixed;inset:0;z-index:140;background:rgba(20,16,35,.82);display:flex;flex-direction:column}
#anxV .anxvh{display:flex;align-items:center;gap:8px;padding:10px 14px;background:#fff}
#anxV .anxvb{flex:1;overflow:auto;display:flex;align-items:center;justify-content:center;padding:10px}
#anxV img{max-width:100%;max-height:100%;object-fit:contain;background:#fff}#anxV iframe{width:100%;height:100%;border:0;background:#fff}
#anxV pre{background:#fff;padding:14px;border-radius:10px;max-width:900px;width:100%;white-space:pre-wrap;overflow-wrap:anywhere;max-height:100%;overflow:auto}
#anxV .anxno{background:#fff;padding:18px;border-radius:12px}`;document.head.appendChild(st)})();

/* ================= ATUALIZAÇÃO 16.1 — proteção dos dados ================= */
/* 1) migrações silenciosas: ajustar a estrutura NUNCA muda a data dos registros, então não vence a sincronia */
function silentRehash(){const sy=S.sync;if(!sy||!sy.h)return;SYNC_COLL.forEach(cn=>(S[cn]||[]).forEach(r=>{if(!r.id)return;const key=cn+':'+r.id;if(sy.h[key]!==undefined){const h=hashRec(r);if(sy.h[key]!==h)sy.h[key]=h}}));if(sy.h.cfg!==undefined)sy.h.cfg=hashCfg()}
{const _m=window.migrateModel;window.migrateModel=function(){
 const on=!!(S&&S.sync&&S.sync.h&&S.sync.tomb);
 if(on){try{stamp()}catch(e){}}
 const r=_m.apply(this,arguments);
 if(on){try{silentRehash()}catch(e){}}
 return r}}
/* 2) tela de versões substituídas */
const verName=e=>{const x=e.x||{};return e.c==='cfg'?'Configurações do app (campos, fases, listas…)':e.c==='churches'||e.c==='campoIg'?'Igreja: '+(x.name||'?'):e.c==='contacts'||e.c==='campo'?'Contato: '+(nmS(x)||'?'):e.c==='tasks'?'Tarefa: '+tkTitle(x).slice(0,60):e.c==='history'?'Histórico: '+hTit(x).slice(0,60):e.c==='events'?'Evento: '+(x.title||x.name||'?'):e.c==='gifts'?'Oferta de '+(x.date||''):e.c==='prayers'?'Pedido de oração: '+(x.title||'?'):e.c==='praySess'?'Tempo de oração de '+(x.date||''):e.c==='evSeries'?'Compromisso que se repete: '+((x.tpl||{}).title||'?'):e.c};
{const _v=window.versionCard;window.versionCard=function(){
 const L=(S.vers||[]).slice().reverse().slice(0,40);
 const card=`<div class="card" style="margin-top:12px"><h3>Versões substituídas pela sincronia</h3><div class="sml mut" style="margin:4px 0 8px">Quando outro aparelho troca uma informação daqui, o app guarda por 14 dias a cópia que existia neste aparelho. Se algo sumiu ou voltou ao que era antes, procure aqui e restaure. Isso fica só neste aparelho e não é sincronizado.</div>${L.length?L.map(e=>`<div class="row" style="justify-content:space-between;align-items:center;border-top:1px solid var(--line);padding:6px 0;gap:8px"><div style="min-width:0"><b>${esc(verName(e))}</b><div class="sml mut">${new Date(e.at).toLocaleString('pt-BR')} · ${esc(e.why)}</div></div>${btn('verBack','Restaurar','data-id="'+e.id+'"','soft sm')}</div>`).join(''):'<div class="sml mut">Nada foi substituído nos últimos 14 dias.</div>'}</div>`;
 return _v()+card}}
Object.assign(A,{verBack(d){const e=(S.vers||[]).find(v=>v.id===d.id);if(!e)return;
 ask('Restaurar “'+verName(e)+'” como estava em '+new Date(e.at).toLocaleString('pt-BR')+'? A versão atual será guardada aqui antes, para você poder desfazer. Este aparelho passará a valer para os outros na próxima sincronia.',()=>{
  if(e.c==='cfg'){verKeepCfg();Object.assign(S,JSON.parse(JSON.stringify(e.x)))}
  else{const arr=S[e.c]||(S[e.c]=[]),i=arr.findIndex(x=>x.id===e.rid),cur=i>=0?arr[i]:null;if(cur)verKeep(e.c,cur,null,'versão de antes de restaurar');const rec=JSON.parse(JSON.stringify(e.x));rec.u=Date.now();if(i>=0)arr[i]=rec;else arr.push(rec)}
  S.vers=(S.vers||[]).filter(v=>v.id!==e.id);commit();toast('Restaurado.')})}});

/* ================= Atualização 16.2 ================= */
/* ---- tarefas concluídas saem de Tarefas (ficam no Histórico) ---- */
function doneHist(t){return !!(t&&t.done&&(S.history||[]).some(h=>h.fromTask===t.id))}
{const _tt=window.tTarefas;window.tTarefas=function(c){const all=S.tasks;S.tasks=all.filter(t=>!doneHist(t));try{return _tt(c)}finally{S.tasks=all}}}
Object.assign(A,{gotoTasks(d){if(d.s==='feitas'&&!S.tasks.some(t=>t.done&&!doneHist(t))){A.goHistorico();return}U.sub.agenda='tarefas';U.tf=d.s;U.tdate='';U.tt='';render()}});

/* ---- atalhos do Início ---- */
const SC_ACT=[['newContact','users','Novo contato'],['newChurch','church','Nova igreja'],['newGift','coin','Oferta'],['homeChurches','home','Igreja'],['newEvent','calendar','Evento'],['newReq','flag','Pedido'],['newCamp','heart','Campanha'],['newTask','task','Nova tarefa'],['newHist','edit','Registrar histórico'],['backup','upload','Fazer backup'],['rcOpen','undo','Recuperar de backup']];
const SC_DEF=['newContact','newChurch','newGift','homeChurches','newEvent','newReq','newCamp'];
const SC_VIEW={inicio:['Início','home'],contatos:['Contatos','users'],agenda:['Agenda','calendar'],campanhas:['Campanhas','flag'],painel:['Painel','chart'],config:['Configurações','sliders']};
const SC_CFG=[['geral','Geral'],['frentes','Frentes'],['paginas','Páginas'],['contas','Contas'],['acessos','Acessos'],['seguranca','Segurança'],['sincronia','Sincronia']];
function scAll(){const o=[];
 SC_ACT.forEach(x=>o.push({id:x[0],l:x[2],i:x[1],g:'Ações rápidas',a:x[0],at:''}));
 Object.keys(SC_VIEW).forEach(v=>{o.push({id:'pg:'+v,l:SC_VIEW[v][0],i:SC_VIEW[v][1],g:'Páginas',a:'scGo',at:`data-v="${v}"`});
  const subs=v==='config'?SC_CFG:(PGTABS[v]||[]);subs.forEach(s=>o.push({id:'pg:'+v+':'+s[0],l:SC_VIEW[v][0]+' › '+s[1],i:SC_VIEW[v][1],g:'Páginas',a:'scGo',at:`data-v="${v}" data-s="${s[0]}"`}))});
 (S.frentes||[]).forEach(f=>o.push({id:'fr:'+f.id,l:'Frente: '+f.name,i:'task',g:'Frentes',a:'scFr',at:`data-id="${esc(f.id)}"`}));
 (S.phases||[]).forEach(p=>o.push({id:'ph:'+p.id,l:'Fase: '+p.name,i:'users',g:'Fases do funil',a:'goPhase',at:`data-id="${esc(p.id)}"`}));
 (S.campaigns||[]).forEach(k=>o.push({id:'cp:'+k.id,l:'Campanha: '+k.name,i:'heart',g:'Campanhas',a:'scGo',at:'data-v="campanhas" data-s="campanhas"'}));
 return o}
const scList=()=>{const all=scAll(),ids=(S.settings&&S.settings.shortcuts)||SC_DEF;return ids.map(id=>all.find(x=>x.id===id)).filter(Boolean)};
const scBtn=(x,ed)=>`<button type="button" class="shb" data-sid="${esc(x.id)}" ${ed?'':`data-a="${x.a}" ${x.at}`}>${ed?`<span class="shx" data-a="scDel" data-sid="${esc(x.id)}" role="button" aria-label="Remover atalho">${ic('x')}</span>`:''}${ic(x.i)}<span>${esc(x.l)}</span></button>`;
function scHtml(){const ed=!!U.sce,L=scList();
 return `<div class="shc${ed?' sce':''}">${L.map(x=>scBtn(x,ed)).join('')}</div><div class="sceb">${ed?`${btn('scEdit','Concluir edição','','soft sm')} <span class="sml mut">${L.length}/10 · arraste para mudar a ordem</span>`:`<button type="button" class="ib sm scpen" data-a="scEdit" aria-label="Editar atalhos" title="Editar atalhos">${ic('edit')}</button>`}</div>`}
function scPanel(){if(!U.sce)return '';const used=new Set(((S.settings&&S.settings.shortcuts)||SC_DEF)),full=used.size>=10,gs={};
 scAll().filter(x=>!used.has(x.id)).forEach(x=>(gs[x.g]=gs[x.g]||[]).push(x));
 return `<div class="scp" id="scp"><div class="scph"><b>Adicionar atalho</b><span class="sml mut">${used.size}/10${full?' · limite atingido: remova um para adicionar':''}</span><span class="sp"></span><button type="button" class="btn ghost sm" data-a="scReset">Padrão</button><button type="button" class="btn sm" data-a="scEdit">Concluir</button></div>
 <input id="scq" type="search" placeholder="Buscar atalho…" autocomplete="off">
 ${Object.keys(gs).map(g=>`<div class="scg"><div class="sml mut">${esc(g)}</div><div class="scl">${gs[g].map(x=>`<button type="button" class="scpi" data-a="scAdd" data-sid="${esc(x.id)}" data-t="${esc(nrmG(x.l))}"${full?' disabled':''}>${ic(x.i)}<span>${esc(x.l)}</span></button>`).join('')}</div></div>`).join('')}</div>`}
function scSet(a){if(!S.settings)S.settings={};S.settings.shortcuts=a;commit()}
Object.assign(A,{
 scEdit(){U.sce=!U.sce;render()},
 scDel(d){const a=(((S.settings&&S.settings.shortcuts)||SC_DEF)).filter(x=>x!==d.sid);scSet(a)},
 scAdd(d){const a=((S.settings&&S.settings.shortcuts)||SC_DEF).slice();if(a.length>=10){toast('Máximo de 10 atalhos.');return}if(!a.includes(d.sid))a.push(d.sid);scSet(a)},
 scReset(){scSet(SC_DEF.slice())},
 scGo(d){U.view=d.v;U.cid=null;U.chid=null;U.kid=null;U.q='';if(d.s)U.sub[d.v]=d.s;render();scrollTo(0,0)},
 scFr(d){const s=frOffSet();s.clear();(S.frentes||[]).forEach(f=>{if(f.id!==d.id)s.add(f.id)});devSet('froff',[...s]);U.view='agenda';U.sub.agenda='calendario';render();scrollTo(0,0)}});
{const _go=A.go;A.go=function(d){U.sce=false;return _go.call(this,d)}}
/* arrastar para reordenar (toque e mouse) */
let SCD=null;
document.addEventListener('pointerdown',e=>{if(!U.sce)return;const b=e.target.closest&&e.target.closest('.shc .shb');if(!b||e.target.closest('.shx'))return;
 SCD={el:b,x:e.clientX,y:e.clientY,mv:false,id:e.pointerId};try{b.setPointerCapture(e.pointerId)}catch(_){}});
document.addEventListener('pointermove',e=>{if(!SCD||e.pointerId!==SCD.id)return;const dx=e.clientX-SCD.x,dy=e.clientY-SCD.y;
 if(!SCD.mv&&Math.hypot(dx,dy)<6)return;SCD.mv=true;const el=SCD.el;el.classList.add('scdrag');el.style.transform=`translate(${dx}px,${dy}px)`;el.style.pointerEvents='none';
 const t=document.elementFromPoint(e.clientX,e.clientY),tb=t&&t.closest&&t.closest('.shc .shb');
 if(tb&&tb!==el){const r=tb.getBoundingClientRect(),after=e.clientX>r.left+r.width/2&&e.clientY>r.top;const nx=after?tb.nextSibling:tb;const o1=el.getBoundingClientRect();el.parentNode.insertBefore(el,nx);const o2=el.getBoundingClientRect();SCD.x+=o2.left-o1.left;SCD.y+=o2.top-o1.top;el.style.transform=`translate(${e.clientX-SCD.x}px,${e.clientY-SCD.y}px)`}});
const scEnd=e=>{if(!SCD||(e&&e.pointerId!==SCD.id))return;const d=SCD;SCD=null;d.el.classList.remove('scdrag');d.el.style.transform='';d.el.style.pointerEvents='';
 if(d.mv){const ids=[...document.querySelectorAll('.shc .shb')].map(b=>b.dataset.sid);scSet(ids)}};
document.addEventListener('pointerup',scEnd);document.addEventListener('pointercancel',scEnd);
document.addEventListener('input',e=>{if(e.target&&e.target.id==='scq'){const q=nrmG(e.target.value);document.querySelectorAll('#scp .scpi').forEach(b=>{b.style.display=!q||b.dataset.t.includes(q)?'':'none'})}});
function heroHtml(sau,nt,pct){const r=ring(pct,{size:120,label:'da meta'}).replace(/ width="\d+" height="\d+"/,'');
 return `<div class="card hero hero2"><div class="hgreet"><div class="h2">${sau}!</div><div class="mut">Hoje é ${fd(TODAY)}. Você tem ${nt} tarefa(s) para fazer.</div></div><div class="hsc">${scHtml()}</div><div class="hring">${r}</div></div>${scPanel()}`}

/* ---- Recuperar de um backup (dentro do app) ---- */
const RC_COLL=['churches','contacts','campo','campoIg','history','tasks','gifts','requests','events','prayers','praySess','evSeries','anexos'];
const RC_SKIP=new Set(['meta','sync','vers','settings','security']);
const rcEmpty=v=>v==null||v===''||(Array.isArray(v)&&!v.length)||(typeof v==='object'&&!Array.isArray(v)&&!Object.keys(v).length);
const rcIsArr=a=>Array.isArray(a)&&a.length&&a.every(x=>x&&typeof x==='object'&&!Array.isArray(x)&&x.id!=null);
const rcNm=r=>r.name||r.nome||r.title||r.titulo||r.text||r.type||r.id;
function rcScope(cur,old,sel){const ch=new Set(sel),ct=new Set();
 [cur,old].forEach(D=>{(D.contacts||[]).forEach(c=>{if(ch.has(c.igrejaId)||ch.has(c.viaIgrejaId))ct.add(c.id)});(D.churches||[]).forEach(c=>{if(ch.has(c.id))(c.societies||[]).forEach(s=>{(s.leaders||[]).forEach(p=>ct.add(p));Object.values(s.yrs||{}).forEach(y=>(y.leaders||[]).forEach(p=>ct.add(p)))})})});
 return (coll,r)=>coll==='churches'?ch.has(r.id):coll==='contacts'?ct.has(r.id):(ct.has(r.contactId)||ch.has(r.churchId)||ch.has(r.igrejaId))}
function rcMerge(cur,old,o){const LOG=[];const inS=(k,r)=>!o.inScope||o.inScope(k,r);
 function mv(c,v,k,rec,path){if(v===undefined)return c;
  if(rcEmpty(c)){if(!rcEmpty(v)){LOG.push({k,rec,path,val:v,kind:'campo'});return v}return c}
  if(Array.isArray(c)&&Array.isArray(v)){if(rcIsArr(c)||rcIsArr(v))return mArr(c,v,k,rec,path,false);return c}
  if(c&&v&&typeof c==='object'&&typeof v==='object'&&!Array.isArray(c)&&!Array.isArray(v)){const r={...c};for(const x of Object.keys(v))r[x]=mv(c[x],v[x],k,rec,path?path+'.'+x:x);return r}
  return c}
 function mArr(ca,oa,k,rec,path,top){
  const r=ca.map(c=>{if(top&&!inS(k,c))return c;const v=oa.find(x=>x.id===c.id);if(!v)return c;
   if(top&&o.repl&&JSON.stringify(c)!==JSON.stringify(v)){LOG.push({k,rec:rcNm(c),path:'(registro inteiro trocado pelo do backup)',val:'',kind:'substituído'});return {...v}}
   if(top&&o.repl)return c;return mv(c,v,k,rec||rcNm(c),path)});
  for(const v of oa){if(ca.some(c=>c.id===v.id))continue;
   if(top){if(!inS(k,v))continue;if(o.miss||(o.force&&o.force(k,v))){r.push(v);LOG.push({k,rec:rcNm(v),path:'registro inteiro',val:'',kind:'registro'})}}
   else{r.push(v);LOG.push({k,rec,path:(path||'')+' › '+rcNm(v),val:v,kind:'item'})}}
  return r}
 const out={};const keys=o.coll?o.coll:Object.keys(old).filter(x=>!RC_SKIP.has(x));
 for(const k of keys){const c=cur[k],v=old[k];if(v===undefined)continue;
  if(c===undefined){if(!rcEmpty(v)&&!o.coll){out[k]=v;LOG.push({k,rec:'(tudo)',path:'',val:'',kind:'coleção'})}continue}
  if(Array.isArray(c)&&Array.isArray(v)&&(rcIsArr(c)||rcIsArr(v)||!c.length||!v.length)){if(rcIsArr(v)||rcIsArr(c))out[k]=mArr(c,v,k,null,'',true);else if(rcEmpty(c)&&!rcEmpty(v)&&!o.coll){out[k]=v;LOG.push({k,rec:k,path:'',val:v,kind:'campo'})}}
  else if(c&&v&&typeof c==='object'&&!Array.isArray(c)&&!o.coll)out[k]=mv(c,v,k,k,'');
  else if(rcEmpty(c)&&!rcEmpty(v)&&!o.coll){out[k]=v;LOG.push({k,rec:k,path:'',val:v,kind:'campo'})}}
 /* anexos: traz os arquivos dos anexos recuperados */
 const att=new Set();['history','tasks'].forEach(k=>(out[k]||cur[k]||[]).forEach(r=>(r.att||[]).forEach(a=>att.add(a.id))));
 const have=new Set((cur.anexos||[]).map(x=>x.id));const add=(old.anexos||[]).filter(x=>att.has(x.aid)&&!have.has(x.id));
 if(add.length&&(!o.coll||o.coll.includes('history')||o.coll.includes('tasks'))){out.anexos=(out.anexos||cur.anexos||[]).concat(add);LOG.push({k:'anexos',rec:'arquivos anexados',path:add.length+' parte(s)',val:'',kind:'anexo'})}
 return{out,LOG}}
const rcOpts=()=>{const rc=U.rc;const o={miss:rc.mode==='miss',repl:rc.mode==='repl'};
 if(rc.scope==='sel'){o.coll=RC_COLL.filter(x=>x!=='anexos');o.inScope=rcScope(S,rc.data,[...rc.sel]);o.force=(k)=>k==='churches'||k==='contacts'}return o};
function rcCompute(){const rc=U.rc;if(!rc||!rc.data)return null;if(rc.scope==='sel'&&!rc.sel.size)return{out:{},LOG:[]};return rcMerge(S,rc.data,rcOpts())}
function rcClose(){U.rc=null;closeM()}
/* 16.3 · nomes legíveis na prévia (só exibição) */
const RC_CN={campo:'Contato do campo',campoIg:'Igreja do campo',churches:'Igreja',contacts:'Pessoa',history:'Histórico',tasks:'Tarefa',gifts:'Oferta',requests:'Pedido',events:'Evento',campaigns:'Campanha',anexos:'Anexos',phases:'Fase',frentes:'Frente',feriados:'Feriado'};
const RC_FN={societies:'Sociedades',roles:'cargo',leaders:'responsáveis',yrs:'períodos',refY:'ano de referência',name:'nome',nome:'nome',city:'cidade',cidade:'cidade',state:'estado',estado:'estado',pais:'país',phone:'telefone',telefone:'telefone',phones:'telefones',email:'e-mail',address:'endereço',endereco:'endereço',notes:'anotações',notas:'anotações',pastor:'pastor',tipos:'tipos',fotos:'fotos',photo:'foto',foto:'foto',groups:'grupos',fase:'fase',date:'data',time:'horário',text:'texto',title:'título',igrejaId:'igreja',contactId:'pessoa',churchId:'igreja',conjugeId:'cônjuge',userStatus:'situação',lat:'latitude',lng:'longitude',att:'anexos'};
function rcNames(){const m=new Map();[U.rc.data,S].forEach(D=>['contacts','churches'].forEach(k=>(D[k]||[]).forEach(r=>m.set(r.id,rcNm(r)))));return m}
const rcPath=(p,N)=>String(p||'').split(' › ').map(x=>N.get(x)||x.split('.').map(y=>N.get(y)||RC_FN[y]||y).join(' › ')).filter(Boolean).join(' › ');
function rcVal(v,N){if(v===''||v==null)return '';
 const one=x=>x&&typeof x==='object'?String(x.name||x.nome||x.title||x.text||Object.keys(x).filter(y=>!rcEmpty(x[y])).map(y=>(N.get(y)||RC_FN[y]||y)+': '+(typeof x[y]==='object'?'…':N.get(x[y])||x[y])).join(', ')):N.get(x)||(/^\d{4}-\d\d-\d\d$/.test(x)?fd(x):x===true?'sim':x===false?'não':String(x));
 return (Array.isArray(v)?v.map(one).join(', '):one(v)).slice(0,120)}
function rcLogHtml(LOG){const N=rcNames(),gs=new Map();
 LOG.slice(0,150).forEach(l=>{const g=l.k+'|'+l.rec;if(!gs.has(g))gs.set(g,[]);gs.get(g).push(l)});
 return [...gs.values()].map(a=>`<div class="rcg"><div class="rcgh"><b>${esc(a[0].rec)}</b><span class="mut">${esc(RC_CN[a[0].k]||a[0].k)}</span></div>${a.map(l=>{const v=rcVal(l.val,N);return `<div class="rcl${l.kind==='substituído'?' dg':''}"><span class="rcp">${esc(l.kind==='substituído'?'registro inteiro trocado pelo do backup':l.kind==='registro'?'registro inteiro recriado':rcPath(l.path,N))}</span>${v?`<span class="rcv">${esc(v)}</span>`:''}</div>`}).join('')}</div>`).join('')+(LOG.length>150?`<div class="sml mut" style="padding:8px 0">…e mais ${LOG.length-150}.</div>`:'')}
function rcRender(){const m=$('#modal'),rc=U.rc;if(!rc)return;
 /* guarda rolagem e foco: a tela é redesenhada a cada escolha */
 const sh0=m.querySelector('.rcsh'),keep=sh0&&!!sh0.querySelector('.rcgrid')?{t:sh0.scrollTop,c:(sh0.querySelector('.rcch')||{}).scrollTop||0}:null,ae=document.activeElement,fk=ae&&sh0&&sh0.contains(ae)&&ae.dataset.c?[ae.dataset.c,ae.value]:null;
 let body;
 if(!rc.data)body=`<div class="rcload"><div class="note">Escolha um backup (.elo) e digite a senha dele. Nada é alterado até você aplicar.</div><div class="fld" style="margin-top:14px"><label for="rcf">Arquivo de backup (.elo)</label><input id="rcf" type="file" accept=".elo,application/json,text/plain,*/*"></div><div class="fld" style="margin-top:12px"><label for="rcp">Senha do backup</label><input id="rcp" type="password" autocomplete="off"></div><div class="row" style="margin-top:14px">${btn('rcLoad','Abrir backup','','')}</div></div>`;
 else{const d=rc.data,q=nrmG(rc.q||''),chs=(d.churches||[]).slice().sort((a,b)=>String(a.name).localeCompare(String(b.name),'pt-BR'));
  const R=rcCompute(),LOG=R?R.LOG:[],cnt={},rp=rc.mode==='repl',n=LOG.length,sel=rc.scope==='sel';LOG.forEach(l=>cnt[l.kind]=(cnt[l.kind]||0)+1);
  const radio=(nm,v,l,sub,tag,dg)=>{const on=rc[nm.slice(2)]===v;return `<label class="rco${on?' on':''}${dg?' dg':''}"><input type="radio" name="${nm}" value="${v}" data-c="${nm}"${on?' checked':''}><span class="rcot"><span class="rcoh"><b>${l}</b>${tag?`<span class="rctag">${tag}</span>`:''}${on?'<span class="rcon">Escolhido</span>':''}</span><span class="sml mut rcos">${sub}</span></span></label>`};
  const kinds={campo:'campo(s) preenchido(s)',item:'item(ns) dentro de registros',registro:'registro(s) recriado(s)','substituído':'registro(s) trocado(s)',anexo:'anexo(s)','coleção':'coleção(ões)'};
  const modeL={fill:'Só preencher o que está vazio',miss:'Preencher e trazer registros que sumiram',repl:'Trocar pelo que está no backup'}[rc.mode];
  body=`<div class="note blue">Backup de ${rc.created?fd(rc.created.slice(0,10)):'data desconhecida'}: ${(d.churches||[]).length} igrejas, ${(d.contacts||[]).length} contatos, ${(d.history||[]).length} históricos, ${(d.tasks||[]).length} tarefas. Nada muda até você aplicar.</div>
  <div class="rcgrid"><div class="rccol">
  <h4 class="fsec">1. O que comparar</h4><div class="rcos2">${radio('rcscope','all','Backup completo','Compara tudo: igrejas, pessoas, histórico, tarefas, ofertas, campos e configurações.')}${radio('rcscope','sel','Só algumas igrejas','Escolha uma ou mais igrejas. Entram também as pessoas ligadas, histórico, tarefas, ofertas e pedidos delas.')}</div>
  ${sel?`<div class="fld" style="margin:8px 0"><input id="rcq" type="search" placeholder="Buscar igreja…" value="${esc(rc.q||'')}" autocomplete="off"></div><div class="rcch">${chs.filter(c=>!q||nrmG(c.name).includes(q)).map(c=>`<label class="rcr"><input type="checkbox" data-c="rcsel" value="${esc(c.id)}"${rc.sel.has(c.id)?' checked':''}> <span>${esc(c.name)} <span class="sml mut">${esc(c.city||'')}${chById(c.id)?'':' · não existe mais hoje'}</span></span></label>`).join('')||'<div class="mut sml">Nenhuma igreja.</div>'}</div><div class="row" style="margin-top:8px">${btn('rcAllCh','Marcar todas','','ghost sm')}${btn('rcNoCh','Limpar','','ghost sm')}<span class="sml mut">${rc.sel.size} selecionada(s)</span></div>`:''}
  <h4 class="fsec">2. Como recuperar</h4><div class="rcos2">${radio('rcmode','fill','Só preencher o que está vazio','Mantém tudo o que você digitou depois do backup. Traz de volta campos vazios e itens que sumiram dentro dos registros (sociedades, períodos, telefones).','Recomendado')}${radio('rcmode','miss','Preencher e trazer registros que sumiram','Igual ao anterior, e também recria registros inteiros que existem no backup e não existem mais hoje. Use só se não apagou nada de propósito.')}${radio('rcmode','repl','Trocar pelo que está no backup',(sel?'Nas igrejas escolhidas e em tudo o que está ligado a elas':'Em todos os registros que também estão no backup')+', o registro inteiro volta a ser o do backup. O que foi digitado depois nesses registros é perdido (a versão atual fica guardada em Config › Sincronia › Versões substituídas).','Substitui dados',true)}</div>
  </div><div class="rccol rcprev">
  <h4 class="fsec">3. Prévia</h4><div class="rcsum">${n?`<b>${n}</b> alteração(ões): ${Object.keys(cnt).map(k=>cnt[k]+' '+(kinds[k]||k)).join(', ')}.`:`<span class="mut">${sel&&!rc.sel.size?'Escolha pelo menos uma igreja para ver a prévia.':'Nada a recuperar com estas opções.'}</span>`}</div>
  ${n?`<div class="rclog">${rcLogHtml(LOG)}</div>`:''}
  <label class="rcr" style="margin-top:10px"><input type="checkbox" data-c="rcbk"${rc.bk?' checked':''}> <span>Baixar um backup do estado atual antes de aplicar (recomendado)</span></label>
  <div class="row" style="margin-top:6px">${btn('rcExport','Baixar arquivo só com estes itens (.elo)','','ghost sm')}</div>
  </div></div>
  <div class="rcbar${rp?' dg':''}"><div class="rcbt"><b>${modeL}</b><span class="sml">${rp?'Atenção: o que foi digitado depois do backup nos registros trocados é perdido.':'O que você digitou depois do backup é mantido.'}</span></div>${btn('rcApply',rp?`Trocar pelo backup (${n})`:`Aplicar no app (${n})`,'',rp?'rcdg':'')}</div>`}
 m.innerHTML=`<div class="ov" data-a="rcClose"></div><div class="sheet full rcsh"><div class="sh-h rchd"><b>Recuperar de um backup</b><button type="button" class="btn ghost sm" data-a="rcClose">Fechar</button></div><div id="rcb">${body}</div></div>`;m.classList.add('on');
 if(keep){const sh=m.querySelector('.rcsh'),ch=sh.querySelector('.rcch');sh.scrollTop=keep.t;if(ch)ch.scrollTop=keep.c}
 if(fk){const e=[...m.querySelectorAll(`[data-c="${fk[0]}"]`)].find(x=>x.value===fk[1]);if(e)e.focus({preventScroll:true})}}
Object.assign(A,{
 rcOpen(){U.rc={data:null,scope:'all',mode:'fill',sel:new Set(),q:'',bk:true};rcRender()},
 rcClose(){rcClose()},
 async rcLoad(){const f=$('#rcf').files[0],p=$('#rcp').value;if(!f||!p){toast('Escolha o arquivo e digite a senha do backup.');return}
  try{const r=await Vault.readBackup(await f.text(),p);U.rc.data=r.data;U.rc.created=r.created;rcRender()}
  catch(e){toast(e.name==='OperationError'?'Senha do backup incorreta (ou arquivo danificado).':(e.message||'Não consegui abrir o backup.'))}},
 rcAllCh(){U.rc.sel=new Set((U.rc.data.churches||[]).map(c=>c.id));rcRender()},
 rcNoCh(){U.rc.sel=new Set();rcRender()},
 async rcApply(){const rc=U.rc,R=rcCompute();if(!R||!R.LOG.length){toast('Nada a recuperar com estas opções.');return}
  const go=async()=>{try{if(rc.bk)await doBackup(false);
   const out=R.out;let cfgDone=false;
   Object.keys(out).forEach(k=>{if(Array.isArray(out[k])&&rcIsArr(out[k])&&k!=='anexos'){const old=S[k]||[];out[k].forEach(n=>{const o=old.find(x=>x.id===n.id);if(o&&n!==o)verKeep(k,o,n,'recuperação de backup')})}
    else if(k!=='anexos'&&!cfgDone&&!RC_COLL.includes(k)){cfgDone=true;try{verKeepCfg()}catch(e){}}
    S[k]=out[k]});
   commit();rcClose();toast('Recuperado: '+R.LOG.length+' alteração(ões).')}catch(e){toast('Não consegui aplicar: '+(e.message||e))}};
  ask('Aplicar '+R.LOG.length+' alteração(ões) recuperadas do backup? '+(rc.mode==='repl'?'Os registros escolhidos serão trocados pelos do backup. ':'O que você digitou depois do backup é mantido. ')+(S.sync&&S.sync.on?'Com a sincronia ligada, o outro aparelho recebe o resultado.':''),go)},
 async rcExport(){const rc=U.rc;if(!rc||!rc.data)return;const o=rcOpts(),sc=o.inScope,d={};
  const keys=rc.scope==='sel'?RC_COLL.filter(x=>x!=='anexos'):Object.keys(rc.data).filter(x=>!RC_SKIP.has(x));
  keys.forEach(k=>{const v=rc.data[k];d[k]=rc.scope==='sel'&&Array.isArray(v)?v.filter(r=>sc(k,r)):v});
  const txt=await Vault.backup(d),f=new File([txt],'elo-itens-recuperados-'+TODAY+'.elo',{type:'application/octet-stream'}),a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);toast('Arquivo baixado.')}});
Object.assign(C,{rcscope(el){U.rc.scope=el.value;rcRender()},rcmode(el){U.rc.mode=el.value;rcRender()},rcsel(el){el.checked?U.rc.sel.add(el.value):U.rc.sel.delete(el.value);rcRender()},rcbk(el){U.rc.bk=el.checked}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='rcq'&&U.rc){U.rc.q=e.target.value;const pos=e.target.selectionStart;rcRender();const n=$('#rcq');if(n){n.focus();n.setSelectionRange(pos,pos)}}});
{const _st=window.securityTab;window.securityTab=function(){return _st()+`<div class="card" style="margin-top:12px"><h3>${ic('undo')} Recuperar de um backup</h3><div class="sml mut" style="margin:4px 0 8px">Compara um backup antigo com o que está no app e traz de volta só o que sumiu: o backup inteiro, ou apenas algumas igrejas. Nada do que você digitou depois é apagado, a menos que você escolha trocar.</div>${btn('rcOpen','Abrir recuperador','','soft')}</div>`}}
{const _bt=window.BLOCK_TEST;if(Array.isArray(_bt)){['rcApply'].forEach(n=>{const o=A[n];A[n]=function(){if(U.test){toast('Não disponível no Ambiente Teste.');return}return o.apply(this,arguments)}})}}
const A162CSS=`.hero2{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'g r' 's r';column-gap:16px;align-items:start}.hgreet{grid-area:g}.hsc{grid-area:s}.hring{grid-area:r;align-self:stretch;aspect-ratio:1/1;max-width:170px;min-width:96px;display:flex}.hring svg{width:100%;height:100%}
@media(max-width:700px){.hero2{grid-template-areas:'g r' 's s'}.hring{align-self:start;width:92px;height:92px;min-width:0}}
.sceb{margin-top:8px;display:flex;align-items:center;gap:8px}.scpen{opacity:.7}
.shc{position:relative}.shb{position:relative}.shx{position:absolute;top:-7px;left:-7px;width:22px;height:22px;border-radius:50%;background:#B24A62;color:#fff;display:flex;align-items:center;justify-content:center;z-index:2;cursor:pointer}.shx .ic{width:13px;height:13px}
.shc.sce .shb{touch-action:none;cursor:grab;animation:scw .3s ease-in-out infinite;user-select:none}.shc.sce .shb:nth-child(2n){animation-delay:-.12s}.shc.sce .shb:nth-child(3n){animation-delay:-.2s}
.shb.scdrag{animation:none!important;z-index:5;box-shadow:0 8px 20px rgba(0,0,0,.25);opacity:.92}
@keyframes scw{0%,100%{transform:rotate(-1.8deg)}50%{transform:rotate(1.8deg)}}
.scp{position:fixed;left:0;right:0;bottom:0;z-index:70;background:#fff;border-top:1px solid var(--line);border-radius:18px 18px 0 0;box-shadow:0 -10px 30px rgba(0,0,0,.18);padding:12px 14px calc(12px + env(safe-area-inset-bottom));max-height:46vh;overflow:auto}
.scph{display:flex;align-items:center;gap:8px;margin-bottom:8px}.scph .sp{flex:1}#scq{width:100%;margin-bottom:8px}
.scg{margin-top:6px}.scl{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.scpi{display:flex;align-items:center;gap:6px;padding:7px 10px;border:1px solid var(--line);border-radius:12px;background:#fff;color:var(--ink);font-size:13px;font-weight:600}.scpi .ic{width:16px;height:16px}.scpi:disabled{opacity:.4}
/* recuperador (16.3) */
#modal .rcsh{padding:0 16px;overflow-x:hidden}#modal.on .rcsh{display:flex;flex-direction:column}#rcb{flex:1 0 auto;display:flex;flex-direction:column}#rcb .rcgrid{flex:1 0 auto;align-content:start}#rcb,.rchd{width:100%;max-width:1240px;margin-left:auto;margin-right:auto}
.rchd{position:sticky;top:0;z-index:3;background:#fff;padding:14px 0 10px;margin-bottom:4px}
.rcload{width:100%;max-width:520px;margin:12px auto}
.rcgrid{display:grid;grid-template-columns:minmax(0,1fr);gap:0 28px;padding-bottom:16px}.rccol{min-width:0}.rccol .fsec{margin:18px 0 10px}
.rcsh input[type=radio],.rcsh input[type=checkbox]{width:18px;height:18px;padding:0;margin:2px 0 0;flex:none;accent-color:var(--pri)}
.rcr{display:flex;gap:10px;align-items:flex-start;padding:7px 4px;cursor:pointer}.rcr>span{min-width:0}
.rcos2{display:grid;gap:8px}
.rco{display:flex;gap:12px;align-items:flex-start;padding:12px 14px;border:2px solid var(--line);border-radius:14px;background:#fff;cursor:pointer}
.rco.on{border-color:var(--pri);background:#EFF8F3}.rco.dg input{accent-color:#B24A62}.rco.dg.on{border-color:#B24A62;background:#FDF1F3}
.rco:focus-within{box-shadow:0 0 0 3px var(--sage)}.rco input:focus{outline:none}
.rcot{flex:1;min-width:0}.rcoh{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.rcos{display:block;margin-top:3px;color:#5F6B67}
.rctag,.rcon{font-size:11.5px;font-weight:700;padding:1px 8px;border-radius:99px;background:var(--mint);color:#2E3B38}.rco.dg .rctag{background:var(--rose);color:#7a2636}
.rcon{background:var(--pri);color:#fff;margin-left:auto}.rco.dg .rcon{background:#B24A62}
.rcch{max-height:240px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:4px 10px}
.rcsum{font-size:14px;margin-bottom:8px}.rclog{max-height:340px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:0 12px}
.rcg{padding-bottom:6px}.rcgh{position:sticky;top:0;background:#fff;display:flex;gap:8px;align-items:baseline;padding:9px 0 5px;border-bottom:1px solid var(--line)}.rcgh b{min-width:0;overflow-wrap:anywhere}.rcgh .mut{font-size:12.5px}
.rcl{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 14px;padding:6px 0;border-bottom:1px solid #f0ece4;font-size:13px}.rcl:last-child{border-bottom:0}.rcl.dg{color:#7a2636}
.rcp,.rcv{min-width:0;overflow-wrap:anywhere}.rcp{color:#5F6B67}.rcl.dg .rcp{color:inherit}.rcv{font-weight:600}
.rcbar{position:sticky;bottom:0;z-index:3;display:flex;align-items:center;gap:12px;margin:0 -16px;padding:10px 16px calc(10px + env(safe-area-inset-bottom));background:#fff;border-top:1px solid var(--line);box-shadow:0 -6px 18px rgba(80,100,90,.08)}
.rcbt{flex:1;min-width:0}.rcbt b,.rcbt span{display:block}.rcbar .btn{flex:none}.rcbar.dg{background:#FDF1F3;border-top-color:#B24A62;color:#7a2636}
.btn.rcdg{background:#B24A62;color:#fff}.btn.rcdg:hover{background:#963b51}
@media(max-width:560px){.rcbar{flex-direction:column;align-items:stretch;gap:8px}.rcbar .btn{justify-content:center}}
@media(min-width:960px){.rcgrid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.rcprev{position:sticky;top:56px;align-self:start}.rclog{max-height:max(220px,calc(100vh - 380px))}.rcbar{margin:0;border-radius:14px 14px 0 0;border:1px solid var(--line);border-bottom:0}.rcbar.dg{border-color:#B24A62}}`;
{const st=document.createElement('style');st.textContent=A162CSS;document.head.appendChild(st)}

/* ============================================================
   ATUALIZAÇÃO 17
   ============================================================ */
Object.assign(ICO,{
 play:'<path d="M7 4l13 8-13 8z"/>',pause:'<path d="M8 5v14M16 5v14"/>',stop:'<rect x="6" y="6" width="12" height="12" rx="2"/>',
 pray:'<path d="M12 4.8C11.2 3 9.8 3.4 9.6 5l-1.2 6.6L4 16l4.4 4.6L12 17z"/><path d="M12 4.8c.8-1.8 2.2-1.4 2.4.2l1.2 6.6L20 16l-4.4 4.6L12 17z"/>',
 shuffle:'<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
 list:'<path d="M9 6h12M9 12h12M9 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'});

/* ---------- 17 · texto com estilo ----------
   Texto novo com estilo é guardado como Markdown simples, com um sinal invisível na frente (TXM).
   Texto sem o sinal é o texto antigo: aparece exatamente como sempre, sem interpretar nada. */
const TXM='\u2060\u200B';
const isRich=s=>typeof s==='string'&&s.startsWith(TXM);
const TX_COR={vermelho:'#b3263f',laranja:'#b65a12',verde:'#2e6a4d',azul:'#1f5fa8',roxo:'#6a45a8',cinza:'#6b7672'};
const TX_MARCA={amarelo:'#fff0a3',verde:'#cdebdd',rosa:'#fad4dc',azul:'#cfe4f7'};
const TX_AL={centro:'center',direita:'right',justo:'justify'};
const TX_TAG=/^<(\/?)(u|b|i|s|grande|pequeno|cor-[a-z]+|marca-[a-z]+)>/;
const TX_ESC=/[\\*~=<>|#.`\[\]_-]/;
/* parte em linha: negrito, itálico, sublinhado… Tudo o que não é sinal conhecido passa por esc() */
function txInl(s){
 let o='',buf='',i=0;const fl=()=>{if(buf){o+=esc(buf);buf=''}};
 const close=(tok,from)=>{let k=from;for(;;){k=s.indexOf(tok,k);if(k<0)return -1;if(s[k-1]==='\\'){k++;continue}
   if(tok==='**'){while(s[k+2]==='*')k++}
   if(tok==='*'&&s[k+1]==='*'){k+=2;continue}
   if(k===from||/\s/.test(s[k-1])){k++;continue}return k}};
 const wrap=(tok,html)=>{if(!s.startsWith(tok,i)||/\s/.test(s[i+tok.length]||' '))return false;const k=close(tok,i+tok.length);if(k<0)return false;
  fl();o+='<'+html+'>'+txInl(s.slice(i+tok.length,k))+'</'+html+'>';i=k+tok.length;return true};
 while(i<s.length){const c=s[i];
  if(c==='\\'&&i+1<s.length&&TX_ESC.test(s[i+1])){buf+=s[i+1];i+=2;continue}
  if(c==='*'){if(s.startsWith('***',i)&&!/[\s*]/.test(s[i+3]||' ')){const k=s.indexOf('***',i+3);if(k>0&&s[k-1]!=='\\'&&!/\s/.test(s[k-1])){fl();o+='<b><i>'+txInl(s.slice(i+3,k))+'</i></b>';i=k+3;continue}}
   if(wrap('**','b')||wrap('*','i'))continue}
  if(c==='~'&&wrap('~~','s'))continue;
  if(c==='='&&s.startsWith('==',i)&&!/[\s=]/.test(s[i+2]||' ')){const k=close('==',i+2);if(k>0){fl();o+=`<span style="background-color:${TX_MARCA.amarelo}">${txInl(s.slice(i+2,k))}</span>`;i=k+2;continue}}
  if(c==='`'){const k=s.indexOf('`',i+1);if(k>i+1){fl();o+='<code>'+esc(s.slice(i+1,k))+'</code>';i=k+1;continue}}
  if(c==='['){const m=/^\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/.exec(s.slice(i));if(m){fl();o+=`<a href="${esc(m[2])}" target="_blank" rel="noopener noreferrer">${txInl(m[1])}</a>`;i+=m[0].length;continue}}
  if(c==='<'){
   if(s.startsWith('<br>',i)){fl();o+='<br>';i+=4;continue}
   const m=TX_TAG.exec(s.slice(i));
   if(m&&!m[1]){const t=m[2],end='</'+t+'>';let d=1,k=i+m[0].length;
    while(d&&k<s.length){const a=s.indexOf('<'+t+'>',k),b=s.indexOf(end,k);if(b<0){k=-1;break}if(a>=0&&a<b){d++;k=a+t.length+2}else{d--;k=b+end.length}}
    if(k>0&&!d){const inn=txInl(s.slice(i+m[0].length,k-end.length));let r=null;
     if(/^[ubis]$/.test(t))r=`<${t}>${inn}</${t}>`;
     else if(t==='grande')r=`<font size="5">${inn}</font>`;else if(t==='pequeno')r=`<font size="2">${inn}</font>`;
     else if(t.startsWith('cor-'))r=TX_COR[t.slice(4)]?`<span style="color:${TX_COR[t.slice(4)]}">${inn}</span>`:inn;
     else if(t.startsWith('marca-'))r=TX_MARCA[t.slice(6)]?`<span style="background-color:${TX_MARCA[t.slice(6)]}">${inn}</span>`:inn;
     fl();o+=r;i=k;continue}}}
  buf+=c;i++}
 fl();return o}
const TX_LI=/^(\s*)(-|\d{1,3}\.)\s+(.*)$/;
const TX_SEP=/^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/;
const txCells=l=>{const a=[];let c='',i=0;l=l.trim();if(l[0]==='|')i=1;for(;i<l.length;i++){if(l[i]==='\\'&&l[i+1]==='|'){c+='\\|';i++}else if(l[i]==='|'){a.push(c.trim());c=''}else c+=l[i]}if(c.trim())a.push(c.trim());return a};
/* ed=true: uma <div> por linha (editor); ed=false: parágrafos (leitura) */
function mdHtml(src,ed){
 const L=String(src).replace(/\r\n?/g,'\n').split('\n');let o='',p=[],i=0;
 const fp=()=>{if(p.length){o+='<p>'+p.join('<br>')+'</p>';p=[]}};
 const list=rows=>{/* aninha pelo recuo */
  let h='';const st=[];
  rows.forEach(r=>{const ty=r.m==='-'?'ul':'ol';
   while(st.length&&r.ind<st[st.length-1].ind){h+='</li></'+st.pop().ty+'>'}
   const top=st[st.length-1];
   if(!top||r.ind>top.ind){const n=ty==='ol'?parseInt(r.m):1;h+='<'+ty+(n>1?` start="${n}"`:'')+'><li>';st.push({ind:r.ind,ty})}
   else if(top.ty!==ty){h+='</li></'+st.pop().ty+'><'+ty+'><li>';st.push({ind:r.ind,ty})}
   else h+='</li><li>';
   h+=r.t.map(txInl).join('<br>')||(ed?'<br>':'')});
  while(st.length)h+='</li></'+st.pop().ty+'>';return h};
 while(i<L.length){const l=L[i];let m;
  if(!l.trim()){if(ed)o+='<div><br></div>';else fp();i++;continue}
  if((m=/^(#{1,6})\s+(.*?)\s*#*$/.exec(l))){fp();const n=Math.min(3,m[1].length);o+=`<h${n}>${txInl(m[2])}</h${n}>`;i++;continue}
  if(/^\s*(-{3,}|_{3,}|\*{3,})\s*$/.test(l)){fp();o+='<hr>';i++;continue}
  if(l.includes('|')&&i+1<L.length&&/-/.test(L[i+1])&&L[i+1].includes('|')&&TX_SEP.test(L[i+1])){fp();
   const hd=txCells(l),rows=[];i+=2;while(i<L.length&&L[i].includes('|')&&L[i].trim()){rows.push(txCells(L[i]));i++}
   o+=`<div class="txt-t"><table><thead><tr>${hd.map(c=>`<th>${txInl(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${hd.map((_,k)=>`<td>${txInl(r[k]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;continue}
  if(TX_LI.test(l)){fp();const rows=[];
   while(i<L.length){m=TX_LI.exec(L[i]);if(m){rows.push({ind:m[1].replace(/\t/g,'    ').length,m:m[2],t:[m[3]]});i++;continue}
    if(/^\s{2,}\S/.test(L[i])){rows[rows.length-1].t.push(L[i].trim());i++;continue}
    if(!L[i].trim()&&i+1<L.length&&TX_LI.test(L[i+1])&&(TX_LI.exec(L[i+1])[2]==='-')===(rows[rows.length-1].m==='-')){i++;continue}break}
   o+=list(rows);continue}
  if((m=/^>\s?(.*)$/.exec(l))){fp();const q=[];while(i<L.length&&(m=/^>\s?(.*)$/.exec(L[i]))){q.push(m[1]);i++}o+='<blockquote>'+q.map(x=>`<div>${txInl(x)||'<br>'}</div>`).join('')+'</blockquote>';continue}
  if((m=/^<(centro|direita|justo)>(.*)<\/\1>$/.exec(l))){fp();const h=/^(#{1,3})\s+(.*)$/.exec(m[2]),t=h?'h'+h[1].length:'div';o+=`<${t} style="text-align:${TX_AL[m[1]]}">${txInl(h?h[2]:m[2])||'<br>'}</${t}>`;i++;continue}
  if(ed)o+=`<div>${txInl(l)}</div>`;else p.push(txInl(l));i++}
 fp();return o}
/* Markdown de fora (IA) → a forma que o Elo guarda */
function mdNorm(t){
 let L=String(t).replace(/\r\n?/g,'\n').replace(/\u00a0/g,' ').split('\n').map(l=>l.replace(/\s+$/,'')
  .replace(/^(\s*)[*+•·▪◦●○‣]\s+(?=\S)/,'$1- ').replace(/^(\s*)(\d{1,3})\)\s+/,'$1$2. ')
  .replace(/^(\s*-)\s+\[[ xX]\]\s+/,'$1 ')
  .replace(/__([^\s_][^_\n]*?)__/g,'**$1**').replace(/(^|[\s(])_([^\s_][^_\n]*?)_(?=[\s).,;:!?]|$)/g,'$1*$2*')
  .replace(/<(\/?)(strong|em|del|strike|ins|mark)>/gi,(m,a,b)=>'<'+a+({strong:'b',em:'i',del:'s',strike:'s',ins:'u',mark:'marca-amarelo'}[b.toLowerCase()])+'>')
  .replace(/<(\/?)(U|B|I|S)>/g,(m,a,b)=>'<'+a+b.toLowerCase()+'>').replace(/<br\s*\/>/gi,'<br>'));
 L=L.filter(l=>!/^\s*```\w*\s*$/.test(l));
 const out=[];L.forEach((l,i)=>{if(!l.trim()){const pv=out[out.length-1];if(pv===undefined||!pv.trim()||/^#{1,6}\s/.test(pv))return;const nx=L.slice(i+1).find(x=>x.trim());if(nx===undefined)return}out.push(l)});
 return out.join('\n')}
function mdLooks(t){t=String(t||'');if(!t||isRich(t))return false;try{if(parseChat(t))return false}catch(e){}
 return /^#{1,6} \S/m.test(t)||/\*\*[^\s*][^\n]*?\*\*/.test(t)||/^\s*\|.*\|\s*\n\s*\|?[\s:|-]*--[\s:|-]*\|?\s*$/m.test(t)||/<u>[^<\n]+<\/u>/i.test(t)}
const mdLists=t=>(String(t).match(/^\s*([-*•]|\d{1,2}[.)])\s+\S/gm)||[]).length>=2;
/* texto puro, para resumos, buscas e leitura em uma linha */
function txPlain(s){if(!isRich(s))return String(s||'');
 const h=mdHtml(s.slice(TXM.length),false).replace(/<\/(p|h\d|li|tr|div|blockquote)>|<br>|<hr>/g,'\n').replace(/<\/t[dh]>/g,' ').replace(/<(ul|ol)[^>]*>/g,'\n').replace(/<[^>]+>/g,'');
 return h.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&').replace(/\n{2,}/g,'\n').trim()}
const txHtml=s=>isRich(s)?`<div class="txr">${mdHtml(s.slice(TXM.length),false)}</div>`:esc(s||'');
const sayBtn='<button type="button" class="btn ghost sm sayb" data-a="say">'+ic('play')+' Ouvir</button>';
/* bloco de leitura: o texto antigo continua com o mesmo visual (cls); ganha só o botão Ouvir quando é longo */
function txBlock(s,cls='',o={}){s=String(s||'');const long=txPlain(s).length>(o.min||60);
 return `<div class="txw">${long?sayBtn:''}<div class="txc${isRich(s)?'':' '+cls}"${isRich(s)?'':` style="white-space:pre-wrap;overflow-wrap:anywhere"`}>${s?txHtml(s):(o.empty||'')}</div>${(m=>m?`<button type="button" class="btn soft sm" style="margin-top:8px" data-a="cpMsg" data-m="${esc(m)}">${ic('copy')} Copiar mensagem</button>`:'')(msgOf(s))}</div>`}

/* ---------- editor com barra em uma linha ---------- */
const hexOf=c=>{c=String(c||'').trim().toLowerCase();if(/^#[0-9a-f]{6}$/.test(c))return c;const m=/^rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)/.exec(c);return m?'#'+[1,2,3].map(i=>(+m[i]).toString(16).padStart(2,'0')).join(''):''};
const keyOf=(o,c)=>{const h=hexOf(c);return Object.keys(o).find(k=>o[k]===h)||''};
const RT_BLK=new Set(['DIV','P','H1','H2','H3','H4','H5','H6','LI','UL','OL','BLOCKQUOTE','PRE','SECTION','ARTICLE','HEADER','FOOTER','MAIN','DL','DT','DD','FIGURE','ASIDE','DETAILS','SUMMARY']);
const RT_SKIP=new Set(['SCRIPT','STYLE','META','TITLE','LINK','HEAD','IMG','SVG','BUTTON','INPUT','SELECT','TEXTAREA','IFRAME','NOSCRIPT','OBJECT']);
function rtStyle(n,st,paste){
 const t=n.tagName,s=n.style||{},r=Object.assign({},st);
 if(t==='B'||t==='STRONG')r.b=1;if(t==='I'||t==='EM')r.i=1;if(t==='U'||t==='INS')r.u=1;if(t==='S'||t==='STRIKE'||t==='DEL')r.s=1;if(t==='MARK')r.m='amarelo';
 if(t==='FONT'&&n.getAttribute('size')){const z0=+n.getAttribute('size');r.z=z0>=4?'grande':z0<=2?'pequeno':''}
 if(t==='A'&&!paste||t==='A'&&/^https?:/i.test(n.getAttribute('href')||'')){const h=n.getAttribute('href')||'';if(/^https?:\/\/[^\s)]+$/i.test(h))r.a=h}
 if(s.fontWeight)r.b=s.fontWeight==='bold'||+s.fontWeight>=600?1:0;
 if(s.fontStyle)r.i=s.fontStyle==='italic'?1:0;
 const td=(s.textDecoration||'')+' '+(s.textDecorationLine||'');if(/underline/.test(td)&&t!=='A')r.u=1;if(/line-through/.test(td))r.s=1;
 if(!paste){const c=s.color||(t==='FONT'&&n.getAttribute('color'));if(c)r.c=keyOf(TX_COR,c);if(s.backgroundColor)r.m=keyOf(TX_MARCA,s.backgroundColor)}
 return r}
const RT_K=['a','c','z','m','u','s','b','i'];
function rtRuns(runs){
 /* une trechos iguais e tira os espaços das pontas para fora dos sinais */
 const R=[];runs.forEach(r=>{if(!r.t)return;const k=RT_K.map(x=>r.s[x]||'').join('|'),L=R[R.length-1];if(L&&L.k===k)L.t+=r.t;else R.push({t:r.t,s:r.s,k})});return R}
const rtEsc=t=>t.replace(/\\(?=[\\*~=<>|#.`\[\]_-])/g,'\\\\').replace(/\*/g,'\\*').replace(/~~/g,'\\~\\~').replace(/==/g,'\\=\\=').replace(/`/g,'\\`').replace(/\[(?=[^\]\n]+\]\(https?:)/g,'\\[').replace(/<(?=\/?(u|b|i|s|br|grande|pequeno|centro|direita|justo|cor-|marca-))/g,'\\<');
function rtLine(runs){
 const go=(R,k)=>{
  if(k>=RT_K.length)return R.map(r=>rtEsc(r.t)).join('');
  const key=RT_K[k];let o='',i=0;
  while(i<R.length){const v=R[i].s[key]||'';let j=i+1;while(j<R.length&&(R[j].s[key]||'')===v)j++;
   const g=R.slice(i,j);
   if(!v)o+=go(g,k+1);
   else{const c=g.map(x=>Object.assign({},x));let a='',b='';
    let m=/^\s+/.exec(c[0].t);if(m){a=m[0];c[0].t=c[0].t.slice(a.length)}const L=c[c.length-1];m=/\s+$/.exec(L.t);if(m){b=m[0];L.t=L.t.slice(0,-b.length)}
    const body=go(c.filter(x=>x.t),k+1);
    if(!body)o+=a+b;
    else{let w;const near=o.endsWith('*')||body.startsWith('*')||body.endsWith('*')||(j<R.length&&!b);
     if(key==='b')w=near&&(o.endsWith('*')||body.startsWith('*')||body.endsWith('*'))?['<b>','</b>']:['**','**'];
     else if(key==='i')w=near||R.some(x=>x.s.b)?['<i>','</i>']:['*','*'];
     else if(key==='s')w=['~~','~~'];else if(key==='u')w=['<u>','</u>'];
     else if(key==='m')w=v==='amarelo'?['==','==']:['<marca-'+v+'>','</marca-'+v+'>'];
     else if(key==='z')w=['<'+v+'>','</'+v+'>'];else if(key==='c')w=['<cor-'+v+'>','</cor-'+v+'>'];
     else w=['[','](' +v+')'];
     o+=a+w[0]+body+w[1]+b}}
   i=j}
  return o};
 return go(rtRuns(runs),0)}
/* DOM do editor (ou do HTML colado) → texto guardado */
function rteMd(root,paste){
 const out=[];let cur=[],rich=false;
 const has=()=>cur.some(r=>r.t);
 const end=(b)=>{out.push(Object.assign({r:cur},b));cur=[];if(b.li&&b.li.first)b.li.first=0};
 const blk=b=>({h:b.h,al:b.al,q:b.q,li:b.li,liF:b.li?b.li.first:0,dep:b.dep,ty:b.ty,n:b.li?b.li.n:0});
 const cell=td=>{const r=rteMd(td,paste);return (isRich(r)?(rich=true,r.slice(TXM.length)):rtEsc(r)).replace(/\n+/g,'<br>').replace(/\|/g,'\\|')};
 const walk=(n,st,b)=>{
  if(n.nodeType===3){let t=n.nodeValue.replace(/[\u200B\u2060]/g,'').replace(/\u00a0/g,' ');
   if(paste){t=t.replace(/\s+/g,' ');if(!has())t=t.replace(/^ /,'');if(t)cur.push({t,s:st})}
   else t.split('\n').forEach((x,i)=>{if(i)end(blk(b));if(x)cur.push({t:x,s:st})});return}
  if(n.nodeType!==1)return;const T=n.tagName.toUpperCase();if(RT_SKIP.has(T))return;
  if(T==='BR'){end(blk(b));return}
  if(T==='HR'){if(has())end(blk(b));out.push({raw:'---'});rich=true;return}
  if(T==='TABLE'){if(has())end(blk(b));const rows=[...n.querySelectorAll('tr')].map(tr=>[...tr.children].filter(x=>/^T[DH]$/.test(x.tagName)).map(cell)).filter(r=>r.length);
   if(rows.length){const w=Math.max(...rows.map(r=>r.length)),f=r=>'| '+Array.from({length:w},(_,i)=>r[i]||' ').join(' | ')+' |';out.push({raw:f(rows[0])+'\n|'+' --- |'.repeat(w)+(rows.length>1?'\n'+rows.slice(1).map(f).join('\n'):'')});rich=true}return}
  const s2=rtStyle(n,st,paste);
  if(RT_BLK.has(T)){
   if(has())end(blk(b));
   const nb=Object.assign({},b),al=(n.style&&n.style.textAlign)||n.getAttribute('align')||'';
   if(al&&!paste)nb.al=Object.keys(TX_AL).find(k=>TX_AL[k]===al)||'';
   const hm=/^H([1-6])$/.exec(T);if(hm){nb.h=Math.min(3,+hm[1]);s2.b=0;s2.z=''}
   if(T==='BLOCKQUOTE')nb.q=1;
   if(T==='UL'||T==='OL'){nb.dep=(b.dep===undefined?0:b.dep+1);nb.ty=T==='UL'?'ul':'ol';nb.cnt={n:(parseInt(n.getAttribute('start'))||1)-1};nb.li=undefined}
   if(T==='LI'){if(nb.dep===undefined){nb.dep=0;nb.ty='ul'}nb.li={first:1,n:nb.cnt?++nb.cnt.n:1}}
   n.childNodes.forEach(c=>walk(c,hm?Object.assign({},s2,{b:0}):s2,nb));
   if(has())end(blk(nb));else if(T==='LI'&&nb.li.first&&!paste)end(blk(nb));
   return}
  n.childNodes.forEach(c=>walk(c,s2,b))};
 root.childNodes.forEach(c=>walk(c,{},{}));if(has())end({});
 out.forEach(l=>{if(l.raw!==undefined)return;if(l.h||l.al||l.q||l.li||l.r.some(r=>r.t.trim()&&RT_K.some(k=>r.s[k])))rich=true;
  if(paste&&!l.li&&!l.h){const m=/^\s*[·•▪◦●○§]\s*/.exec(l.r.map(r=>r.t).join(''));if(m&&l.r[0]){let k=m[0].length;for(const r of l.r){const c=Math.min(k,r.t.length);r.t=r.t.slice(c);k-=c;if(!k)break}l.li={};l.liF=1;l.dep=0;l.ty='ul';rich=true}}});
 if(!rich)return out.map(l=>l.r.map(r=>r.t).join('')).join('\n');
 return TXM+out.map(l=>{if(l.raw!==undefined)return l.raw;
  let t=rtLine(l.r);
  if(l.li){const ind='   '.repeat(l.dep||0);return l.liF?ind+(l.ty==='ol'?l.n+'. ':'- ')+(t||' '):ind+'   '+t}
  if(l.h)t=t.trim()?'#'.repeat(l.h)+' '+t.trim():'';
  else t=t.replace(/^(\s*)(#{1,6}\s|-\s|>|-{3,}\s*$|_{3,}\s*$|\|)/,(m,a,x)=>a+'\\'+x).replace(/^(\s*\d{1,3})\.(\s)/,'$1\\.$2');
  if(l.al&&t.trim())return '<'+l.al+'>'+t+'</'+l.al+'>';
  if(l.q)return '> '+t;return t}).join('\n')}
const rtSrcHtml=v=>isRich(v)?mdHtml(v.slice(TXM.length),true):String(v||'').split(/\r?\n/).map(l=>`<div>${esc(l)||'<br>'}</div>`).join('');

const RT_AL='<path d="M4 6h16M4 12h10M4 18h14"/>';
function rteBar(){const b=(c,t,h,x='')=>`<button type="button" class="rtb${x}" data-r="${c}" title="${t}" aria-label="${t}">${h}</button>`,sv=p=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
 return `<div class="rtbar" role="toolbar" aria-label="Formatação">${b('tit','Título','<span>Título ▾</span>',' w')}${b('tam','Tamanho','<span>A<small>A</small> ▾</span>',' w')}${b('bold','Negrito','<b>N</b>')}${b('italic','Itálico','<i>I</i>')}${b('underline','Sublinhado','<u>S</u>')}${b('strikeThrough','Tachado','<s>T</s>')}${b('marca','Marca-texto','<span class="rtm">ab</span>')}${b('cor','Cor do texto','<span class="rtc">A</span>')}${b('insertUnorderedList','Marcadores',ic('list'))}${b('insertOrderedList','Numeração','<span class="rtn">1.</span>')}${b('al','Alinhamento',sv(RT_AL))}${b('limpa','Limpar formatação','<span class="rtx">T<sub>x</sub></span>')}${b('ouvir','Ouvir',ic('play'))}</div>`}
const exec=(c,v)=>{try{document.execCommand(c,false,v)}catch(e){}};
function rtPop(btn,items,cb){
 const o=$('#rtpop'),same=o&&o._b===btn;if(o)o.remove();if(same)return;
 const p=document.createElement('div');p.id='rtpop';p._b=btn;p.innerHTML=items.map((x,i)=>`<button type="button" data-i="${i}">${x[1]}</button>`).join('');document.body.appendChild(p);
 const r=btn.getBoundingClientRect(),w=p.offsetWidth,h=p.offsetHeight;p.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left))+'px';p.style.top=(r.bottom+h+8>innerHeight?Math.max(6,r.top-h-4):r.bottom+4)+'px';
 p.onmousedown=e=>e.preventDefault();p.onclick=e=>{const b=e.target.closest('button');if(!b)return;p.remove();cb(items[+b.dataset.i][0])}}
document.addEventListener('pointerdown',e=>{const p=$('#rtpop');if(p&&!p.contains(e.target)&&!(p._b&&p._b.contains(e.target)))p.remove()},true);
function rteUp(ta){
 if(ta._rte||ta.readOnly)return;const w=document.createElement('div');w.className='rteW';
 const nat=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value'),raw=()=>nat.get.call(ta);
 const lab=ta.closest('.fld')&&ta.closest('.fld').querySelector('label');
 w.innerHTML=rteBar()+`<div class="rte" contenteditable="true" role="textbox" aria-multiline="true" spellcheck="true"></div>`;
 const ed=w.querySelector('.rte');if(lab)ed.setAttribute('aria-label',lab.textContent.trim());
 ed.style.minHeight=Math.max(4,+ta.getAttribute('rows')||3)*1.45+1.2+'em';if(ta.placeholder)ed.dataset.ph=ta.placeholder;
 let dirty=false,cache=null;const ph=()=>ed.classList.toggle('vz',!ed.textContent.trim()&&!ed.querySelector('li,table,hr'));
 const load=v=>{ed.innerHTML=v?rtSrcHtml(v):'';ph();hint(v)};
 const hint=v=>{const o=w.querySelector('.rth');if(o)o.remove();if(mdLooks(v)){const d=document.createElement('div');d.className='rth';d.innerHTML='<span>Este texto tem sinais de formatação (**, #).</span> <button type="button" class="btn soft sm">Aplicar estilo</button>';ed.before(d);d.querySelector('button').onclick=()=>{ed.innerHTML=mdHtml(mdNorm(txPlain(api.value())),true);api.touch();d.remove()}}};
 const api=ta._rte={ed,w,get dirty(){return dirty},touch(){dirty=true;cache=null;ph()},value(){if(!dirty)return raw();if(cache===null){cache=rteMd(ed);if(!txPlain(cache).trim()&&!/\|/.test(cache))cache=''}return cache},
  set(v){nat.set.call(ta,v);dirty=false;cache=null;load(v)},clean(){dirty=false}};
 Object.defineProperty(ta,'value',{configurable:true,get(){return api.value()},set(v){api.set(v);dirty=true;cache=String(v)}});
 ta.focus=()=>ed.focus();ta.style.display='none';ta.after(w);load(raw());
 if(msgOf(raw())){const b=document.createElement('button');b.type='button';b.className='btn soft sm';b.style.marginTop='8px';b.innerHTML=ic('copy')+' Copiar mensagem';b.onclick=()=>{const t=msgOf(api.value());t?cpMsg(t):toast('Não achei a linha “Mensagem pronta:” no texto.')};w.after(b)}
 ed.addEventListener('input',()=>api.touch());
 ed.addEventListener('focus',()=>{try{document.execCommand('defaultParagraphSeparator',false,'div');document.execCommand('styleWithCSS',false,false)}catch(e){}});
 ed.addEventListener('keydown',e=>{if(e.key==='Tab'){const s=getSelection(),n=s.anchorNode&&(s.anchorNode.nodeType===1?s.anchorNode:s.anchorNode.parentElement);if(n&&n.closest('li')&&ed.contains(n)){e.preventDefault();exec(e.shiftKey?'outdent':'indent')}}});
 ed.addEventListener('paste',e=>{
  const cd=e.clipboardData;if(!cd)return;const tx=cd.getData('text/plain')||'',ht=cd.getData('text/html')||'';
  if(!tx.trim()&&!ht)return;if(!tx.trim()&&cd.files&&cd.files.length)return;
  e.preventDefault();e.stopPropagation();
  let v=tx,chat=false;try{chat=!!parseChat(tx)}catch(_){}
  if(!chat){
   if(mdLooks(tx))v=TXM+mdNorm(tx);
   else if(/<(b|strong|em|i|u|h[1-6]|li|table|s|del|mark)[\s>]/i.test(ht)||/font-weight:\s*(bold|[6-9]00)|font-style:\s*italic|text-decoration[^;"]*(underline|line-through)|mso-list/i.test(ht)){const d=new DOMParser().parseFromString(ht,'text/html');const r=rteMd(d.body,true);if(isRich(r))v=r.replace(/\n{3,}/g,'\n\n').replace(/\s+$/,'')}
   else if(mdLists(tx))v=TXM+mdNorm(tx).split('\n').map(l=>TX_LI.test(l)?l.replace(TX_LI,(m,a,b,c)=>a+b+' '+rtEsc(c)):rtEsc(l)).join('\n')}
  rtInsert(ed,v);api.touch()});
 w.querySelector('.rtbar').addEventListener('mousedown',e=>e.preventDefault());
 w.querySelector('.rtbar').addEventListener('click',e=>{const b=e.target.closest('.rtb');if(!b)return;const c=b.dataset.r;
  if(c==='ouvir'){sayStart(ed.innerText,'Texto em edição');return}
  if(!ed.contains(getSelection().anchorNode)){ed.focus();const r=document.createRange();r.selectNodeContents(ed);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r)}
  if(!ed.firstChild){ed.innerHTML='<div><br></div>';getSelection().collapse(ed.firstChild,0)}
  const run=(cmd,v)=>{exec(cmd,v);api.touch();rtState()};
  if(c==='tit')rtPop(b,[['h1','<b style="font-size:19px">Título 1</b>'],['h2','<b style="font-size:17px">Título 2</b>'],['h3','<b style="font-size:15px">Título 3</b>'],['div','Texto normal']],v=>run('formatBlock',v));
  else if(c==='tam')rtPop(b,[['5','<span style="font-size:18px">Grande</span>'],['3','Normal'],['2','<span style="font-size:12px">Pequeno</span>']],v=>run('fontSize',v));
  else if(c==='cor')rtPop(b,[['#2e3b38','Padrão']].concat(Object.keys(TX_COR).map(k=>[TX_COR[k],`<span style="color:${TX_COR[k]};font-weight:800">${k[0].toUpperCase()+k.slice(1)}</span>`])),v=>run('foreColor',v));
  else if(c==='marca')rtPop(b,[['#ffffff','Sem marca']].concat(Object.keys(TX_MARCA).map(k=>[TX_MARCA[k],`<span style="background:${TX_MARCA[k]};padding:1px 8px;border-radius:5px">${k[0].toUpperCase()+k.slice(1)}</span>`])),v=>{exec('styleWithCSS',true);run('hiliteColor',v);exec('styleWithCSS',false)});
  else if(c==='al')rtPop(b,[['justifyLeft','À esquerda'],['justifyCenter','No centro'],['justifyRight','À direita'],['justifyFull','Justificado']],v=>run(v));
  else if(c==='limpa'){exec('removeFormat');exec('justifyLeft');if(document.queryCommandState('insertUnorderedList'))exec('insertUnorderedList');if(document.queryCommandState('insertOrderedList'))exec('insertOrderedList');run('formatBlock','div')}
  else run(c)})}
function rtInsert(ed,v){
 const h=rtSrcHtml(v),empty=!ed.textContent.trim()&&!ed.querySelector('li,table');
 if(empty){ed.innerHTML=h;const r=document.createRange();r.selectNodeContents(ed);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);return}
 if(!isRich(v)){if(!v.includes('\n')){exec('insertText',v);return}exec('insertHTML',v.split(/\r?\n/).map((l,i)=>(i?'<br>':'')+esc(l)).join(''));return}
 if(!/\n/.test(v)&&/^<div>/.test(h)){exec('insertHTML',h.replace(/^<div>|<\/div>$/g,''));return}
 /* bloco com títulos, listas ou tabelas: entra depois da linha onde está o cursor */
 const s=getSelection();let n=s.rangeCount?s.getRangeAt(0).endContainer:null;if(s.rangeCount&&!s.isCollapsed)exec('delete');
 while(n&&n.parentNode!==ed)n=n.parentNode;const t=document.createElement('div');t.innerHTML=h;const fr=document.createDocumentFragment();let last=null;while(t.firstChild){last=t.firstChild;fr.appendChild(last)}
 if(n){const vazio=n.nodeType===1&&!n.textContent.trim()&&!n.querySelector('li,table');n.after(fr);if(vazio)n.remove();}else ed.appendChild(fr);
 {const p0=ed.firstChild;if(p0&&p0!==last&&p0.nodeType===1&&!p0.textContent.trim()&&!p0.querySelector('li,table'))p0.remove()}
 if(last){const r=document.createRange();r.selectNodeContents(last);r.collapse(false);s.removeAllRanges();s.addRange(r)}}
function rtState(){const a=document.activeElement;if(!a||!a.classList||!a.classList.contains('rte'))return;const W=a.closest('.rteW');['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList'].forEach(c=>{const b=W.querySelector('[data-r="'+c+'"]');let on=false;try{on=document.queryCommandState(c)}catch(e){}if(b)b.classList.toggle('on',on)})}
document.addEventListener('selectionchange',()=>{clearTimeout(rtState.t);rtState.t=setTimeout(rtState,60)});
/* liga o editor em todo campo de texto longo que aparecer na tela */
const RTE_SEL='#modal textarea[data-rte],#app textarea[data-rte]';
function rteScan(){document.querySelectorAll(RTE_SEL).forEach(rteUp);ymScan()}
['#modal','#app'].forEach(s=>{const e=$(s);if(e)new MutationObserver(rteScan).observe(e,{childList:true,subtree:true})});
/* a tela pode ser redesenhada pela sincronia enquanto alguém digita: o rascunho é devolvido ao lugar */
{const _r=window.render;window.render=function(){
 const kp=[...document.querySelectorAll('#app textarea[data-rte]')].filter(t=>t._rte&&t._rte.dirty&&t.dataset.rk).map(t=>({k:t.dataset.rk,v:t.value,h:t._rte.ed.innerHTML,f:document.activeElement===t._rte.ed,y:t._rte.ed.scrollTop}));
 const r=_r.apply(this,arguments);
 if(kp.length&&!U.rtDone){rteScan();kp.forEach(k=>{const t=[...document.querySelectorAll('#app textarea[data-rte]')].find(x=>x.dataset.rk===k.k);if(t&&t._rte){t._rte.ed.innerHTML=k.h;t._rte.touch();t._rte.ed.scrollTop=k.y;if(k.f){t._rte.ed.focus();const g=document.createRange();g.selectNodeContents(t._rte.ed);g.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(g)}}})}
 U.rtDone=0;return r}}
['saveNotes','taskSave'].forEach(a=>{const o=A[a];A[a]=function(){U.rtDone=1;try{return o.apply(this,arguments)}finally{U.rtDone=0}}});

/* ---------- ouvir o texto ---------- */
const SAY={q:[],i:0,on:false,paused:false,rate:1,title:''};
function sayVoice(){try{const v=speechSynthesis.getVoices();return v.find(x=>/pt[-_]BR/i.test(x.lang))||v.find(x=>/^pt/i.test(x.lang))||null}catch(e){return null}}
function sayParts(t){const out=[];String(t||'').replace(/\r/g,'').split(/\n+/).map(x=>x.replace(/\s+/g,' ').trim()).filter(Boolean).forEach(p=>{
 (p.match(/[^.!?;:]+[.!?;:]*\s*/g)||[p]).forEach(s=>{while(s.length>200){let k=s.lastIndexOf(' ',200);if(k<60)k=200;out.push(s.slice(0,k));s=s.slice(k)}const L=out[out.length-1];if(L&&L.p===p&&L.s.length+s.length<200)L.s+=s;else out.push({p,s})})});
 return out.map(x=>typeof x==='string'?x:x.s).map(x=>x.trim()).filter(x=>/[\p{L}\p{N}]/u.test(x))}
function sayStart(t,title){
 if(!('speechSynthesis' in window)){toast('Este navegador não lê textos em voz alta.');return}
 if(!String(t||'').trim()){toast('Não há texto para ouvir.');return}
 const go=()=>{sayStop();SAY.q=sayParts(t);SAY.i=0;SAY.on=true;SAY.paused=false;SAY.rate=+devGet('sayr',1)||1;SAY.title=title||'';sayBar();sayNext()};
 if(/\[\s*reservado\s*\]/i.test(t))ask('Este texto tem um item marcado como [Reservado]. Ler em voz alta mesmo assim?',go);else go()}
function sayNext(){
 if(!SAY.on||SAY.paused)return;if(SAY.i>=SAY.q.length){sayStop();return}
 const u=new SpeechSynthesisUtterance(SAY.q[SAY.i]);u.lang='pt-BR';const v=sayVoice();if(v)u.voice=v;u.rate=SAY.rate;const me0=SAY.i,tk=SAY.tk=(SAY.tk||0)+1;
 u.onend=()=>{if(SAY.tk!==tk||!SAY.on||SAY.paused)return;SAY.i=me0+1;sayBar();sayNext()};
 u.onerror=e=>{if(SAY.tk!==tk)return;if(e.error==='interrupted'||e.error==='canceled')return;sayStop();toast('Não consegui ler em voz alta. Confira se o aparelho tem voz em português instalada.')};
 SAY.u=u;speechSynthesis.speak(u)}
function sayStop(){SAY.on=false;SAY.tk=(SAY.tk||0)+1;try{speechSynthesis.cancel()}catch(e){}const b=$('#sayBar');if(b)b.remove()}
function sayBar(){let b=$('#sayBar');if(!b){b=document.createElement('div');b.id='sayBar';document.body.appendChild(b)}
 b.innerHTML=`<button type="button" class="ib" data-a="sayPause" aria-label="${SAY.paused?'Continuar':'Pausar'}">${ic(SAY.paused?'play':'pause')}</button><div class="sayp"><i style="width:${Math.round(SAY.i/Math.max(1,SAY.q.length)*100)}%"></i></div><button type="button" class="btn ghost sm" data-a="sayRate" aria-label="Velocidade">${String(SAY.rate).replace('.',',')}x</button><button type="button" class="ib" data-a="sayStop" aria-label="Parar">${ic('x')}</button>`}
Object.assign(A,{
 say(d,e){const w=e.target.closest('.txw'),c=w&&w.querySelector('.txc');if(c)sayStart(c.innerText)},
 sayPause(){if(!SAY.on)return;SAY.paused=!SAY.paused;if(SAY.paused){SAY.tk++;try{speechSynthesis.cancel()}catch(e){}}sayBar();if(!SAY.paused)sayNext()},
 sayRate(){const o=[1,1.25,1.5,.8],i=o.indexOf(SAY.rate);SAY.rate=o[(i+1)%o.length];devSet('sayr',SAY.rate);SAY.tk++;try{speechSynthesis.cancel()}catch(e){}sayBar();sayNext()},
 sayStop(){sayStop()}});
{const _l=window.lockNow;window.lockNow=async function(){sayStop();const p=$('#rtpop');if(p)p.remove();return _l.apply(this,arguments)}}
try{speechSynthesis.getVoices()}catch(e){}

/* ---------- aniversário só com dia e mês (guardado com o ano 1604, que quer dizer "sem ano") ---------- */
const NOY='1604',noYear=d=>String(d||'').startsWith(NOY+'-');
const YM_SEL='#frm input[name=f_aniv],#frm input[name=f_anivConjuge],#frm input[name=f_anivCasamento],#frm input[name=fx_a],#frm input[name=gx_a],#frm input[name=fx_c],#frm input[name=fam_a]';
function ymScan(){document.querySelectorAll(YM_SEL).forEach(i=>{if(i._ym||i.type!=='date')return;i._ym=1;
 const w=document.createElement('span');w.className='ymw';const v=noYear(i.value)?i.value:'';
 w.innerHTML=`<span class="yms"><select class="ymd" aria-label="Dia"><option value="">Dia</option>${Array.from({length:31},(_,k)=>`<option value="${z(k+1)}">${k+1}</option>`).join('')}</select><select class="ymm" aria-label="Mês"><option value="">Mês</option>${MESL.map((m,k)=>`<option value="${z(k+1)}">${m}</option>`).join('')}</select></span><label class="ymc"><input type="checkbox"> Sem o ano</label>`;
 i.after(w);const ck=w.querySelector('input'),d=w.querySelector('.ymd'),m=w.querySelector('.ymm');
 const show=()=>{const on=ck.checked;i.style.display=on?'none':'';w.querySelector('.yms').style.display=on?'':'none'};
 const fire=()=>i.dispatchEvent(new Event('input',{bubbles:true}));
 const put=()=>{const mx=m.value?new Date(1604,+m.value,0).getDate():31;if(+d.value>mx)d.value=z(mx);i.value=d.value&&m.value?NOY+'-'+m.value+'-'+d.value:'';fire()};
 if(v){ck.checked=true;d.value=v.slice(8);m.value=v.slice(5,7)}show();
 ck.onchange=()=>{if(ck.checked){const o=i.value;if(o){d.value=o.slice(8);m.value=o.slice(5,7);i.dataset.full=o}show();put()}else{const o=i.dataset.full;show();if(o&&d.value&&m.value)i.value=o.slice(0,4)+'-'+m.value+'-'+d.value;else i.value='';fire()}};
 d.onchange=m.onchange=put})}

/* sem o ano: não calcular idade */
{const f=window.ageParts;window.ageParts=d=>noYear(d)?null:f(d)}

/* ---------- 17 · repetição por dia da semana no mês ---------- */
const NTHP=[[1,'1ª','1º'],[2,'2ª','2º'],[3,'3ª','3º'],[4,'4ª','4º'],[-1,'Última','Último']];
const WDL=['domingo','segunda-feira','terça-feira','quarta-feira','quinta-feira','sexta-feira','sábado'];
const nthTxt=(p,d)=>{const m=d===0||d===6,x=NTHP.find(n=>n[0]===+p)||NTHP[0];return (m?x[2]:x[1]).toLowerCase()+' '+WDL[d]};
function nthDay(y,m,pos,dow){/* m de 0 a 11 */
 if(+pos===-1){const l=new Date(y,m+1,0,12);l.setDate(l.getDate()-((l.getDay()-dow+7)%7));return iso(l)}
 const f=new Date(y,m,1,12);f.setDate(1+((dow-f.getDay()+7)%7)+7*(pos-1));return iso(f)}
function nthDates(rep,start,from,to){
 const n=Math.max(1,+rep.n||1),off=+rep.off||0,out=[],lim=rep.until&&rep.until<to?rep.until:to,s=new Date(start+'T12:00');
 const at=k=>{const d=new Date(s.getFullYear(),s.getMonth()+k,1,12);return addDI(nthDay(d.getFullYear(),d.getMonth(),+rep.pos||1,+rep.dow||0),off)};
 let a=-2;while(a<4&&at(a)<start)a++;/* mês da primeira ocorrência: dele se conta o "a cada N meses" */
 for(let k=a,g=0;g<600;k+=n,g++){const d=at(k);if(d>lim)break;if(d>=from&&d>=start)out.push(d)}
 return out}
const nthLabel=r=>{const n=+r.n||1,o=+r.off||0;return (o?Math.abs(o)+(Math.abs(o)===1?' dia':' dias')+(o<0?' antes da ':' depois da '):'Toda ').replace(/ da $/,+r.dow===0||+r.dow===6?' do ':' da ').replace(/^Toda /,+r.dow===0||+r.dow===6?'Todo ':'Toda ')+nthTxt(r.pos,+r.dow)+(n>1?', a cada '+n+' meses':' do mês')};
const repFirst=(rep,date)=>repDates(rep,date,date,addDI(date,800))[0]||date;
window.repEd=function(rep){
 rep=rep||{};const k=rep.k||'';let sel='none';
 if(k==='daily')sel=(+rep.n||1)>1?'custom':'daily';else if(k==='weekdays')sel='weekdays';else if(k==='weekly')sel=((+rep.n||1)>1)?'custom':'weekly';else if(k==='monthly')sel=(+rep.n||1)>1?'custom':'monthly';else if(k==='yearly')sel='yearly';else if(k==='nth')sel='nth';
 const cu=k==='weekly'?'sem':k==='monthly'?'mes':'dia',o=+rep.off||0;
 return `<div class="fld full repB" style="margin-top:10px"><label>Repetir</label><select name="rp" data-nth="${k==='nth'?1:''}">${[['none','Não repete'],['daily','Todo dia'],['weekly','Toda semana'],['weekdays','Só dias úteis (seg a sex)'],['monthly','Todo mês (mesmo dia do mês)'],['nth','Por dia da semana no mês (ex.: toda 2ª quarta-feira)'],['yearly','Todo ano'],['custom','Personalizado…']].map(x=>`<option value="${x[0]}"${x[0]===sel?' selected':''}>${x[1]}</option>`).join('')}</select>
 <div id="rpWk" style="margin-top:6px;display:none"><span class="sml mut">Nos dias:</span> ${DOWL.map((l,i)=>`<label class="chk" style="margin-right:6px"><input type="checkbox" name="rpd" value="${i}"${(rep.days||[]).includes(i)?' checked':''}> ${WD[i]}</label>`).join('')}</div>
 <div id="rpNt" class="rpnt" style="display:none"><div class="row"><select name="rpp" aria-label="Posição no mês">${NTHP.map(p=>`<option value="${p[0]}"${p[0]===+rep.pos?' selected':''}>${p[0]===-1?'Última / Último':p[1]+' / '+p[2]}</option>`).join('')}</select><select name="rpw" aria-label="Dia da semana">${WDL.map((d,i)=>`<option value="${i}"${rep.dow!==undefined&&+rep.dow===i?' selected':''}>${d}</option>`).join('')}</select></div>
  <div class="row"><select name="rpo" aria-label="No dia, antes ou depois"><option value="0"${!o?' selected':''}>No próprio dia</option><option value="-1"${o<0?' selected':''}>Dias antes</option><option value="1"${o>0?' selected':''}>Dias depois</option></select><span class="rpoq row" style="display:none"><input type="number" min="1" max="27" name="rpq" value="${Math.abs(o)||5}" style="width:70px"><span class="sml mut">dia(s)</span></span></div>
  <div class="row"><span class="sml mut">A cada</span><input type="number" min="1" max="24" name="rpm" value="${k==='nth'?+rep.n||1:1}" style="width:70px"><span class="sml mut">mês(es)</span></div></div>
 <div id="rpCu" style="margin-top:6px;display:none" class="row"><span class="sml mut">A cada</span><input type="number" min="1" name="rpn" value="${+rep.n||1}" style="width:64px"><select name="rpu"><option value="dia"${cu==='dia'?' selected':''}>dias</option><option value="sem"${cu==='sem'?' selected':''}>semanas</option><option value="mes"${cu==='mes'?' selected':''}>meses</option></select></div>
 <div id="rpUn" style="margin-top:6px;display:none" class="row"><span class="sml mut">Termina em (opcional)</span><input type="date" name="rpe" value="${esc(rep.until||'')}"></div>
 <div id="rpPv" class="note blue" style="margin-top:8px;display:none"></div></div>`};
window.repToggle=function(frm){
 const sel=frm.elements['rp'];if(!sel)return;const v=sel.value;
 const set=(id,on)=>{const e=frm.querySelector('#'+id);if(e)e.style.display=on?'':'none'};
 if(v==='nth'&&!sel.dataset.nth){sel.dataset.nth=1;const d=frm.elements['f_date']&&frm.elements['f_date'].value;if(d){const p=Math.ceil(+d.slice(8)/7);frm.elements['rpp'].value=p>4?-1:p;frm.elements['rpw'].value=wdOf(d)}}
 set('rpWk',v==='weekly'||(v==='custom'&&frm.elements['rpu']&&frm.elements['rpu'].value==='sem'));set('rpCu',v==='custom');set('rpUn',v!=='none');set('rpNt',v==='nth');
 const q=frm.querySelector('.rpoq');if(q)q.style.display=frm.elements['rpo'].value==='0'?'none':'';
 const pv=frm.querySelector('#rpPv'),d=frm.elements['f_date']&&frm.elements['f_date'].value;if(!pv)return;
 if(v==='none'||!d){pv.style.display='none';return}
 let r=null;try{r=readRep(frm,d)}catch(e){}if(!r){pv.style.display='none';return}
 const L=repDates(r,d,d,addDI(d,r.k==='yearly'?2200:r.k==='nth'||r.k==='monthly'?150+185*(+r.n||1):60+14*(+r.n||1)*3)).slice(0,5);
 pv.style.display='';pv.innerHTML=(v==='nth'?`<b>${esc(repLabel(r))}</b><br>`:'')+(L.length?'Próximas datas: '+L.map(x=>WD[wdOf(x)].toLowerCase()+' '+fd(x)).join(', ')+'.':'Nenhuma data com esta regra.')};
{const _rr=window.readRep;window.readRep=function(frm,date){
 if(!frm.elements['rp'])return null;
 if(frm.elements['rp'].value!=='nth')return _rr(frm,date);
 const g=n=>frm.elements[n]?frm.elements[n].value:'',o=+g('rpo')||0;
 return{k:'nth',n:Math.max(1,+g('rpm')||1),pos:+g('rpp')||1,dow:+g('rpw')||0,off:o*Math.min(27,Math.max(1,+g('rpq')||1)),days:[],until:g('rpe')}}}
document.addEventListener('input',e=>{const f=e.target.closest&&e.target.closest('#frm');if(f&&f.elements['rp']&&(/^rp/.test(e.target.name||'')||e.target.name==='f_date'))repToggle(f)});
document.addEventListener('change',e=>{const f=e.target.closest&&e.target.closest('#frm');if(f&&f.elements['rp']&&(/^rp/.test(e.target.name||'')||e.target.name==='f_date'))repToggle(f)});

/* ---------- 17 · séries: mesma lógica para tarefas e compromissos ----------
   Compromissos que se repetem ficam em S.evSeries (coleção nova). Um aparelho na 16.x não conhece essa
   coleção e vê cada data como um compromisso comum, sem perder nada. */
const SK17={t:{c:'tasks',s:'series',p:'sr:',f:SERF},e:{c:'events',s:'evSeries',p:'se:',f:['title','frente','time','dur','kind','contactId','churchId','place','notes','al']}};
const evSer=()=>S.evSeries||(S.evSeries=[]);
const serOfE=e=>e&&e.ser&&(S.evSeries||[]).find(s=>s.id===e.ser);
function ensure17(k,to){
 const K=SK17[k],L=S[K.s];if(!L||!L.length)return 0;let made=0;to=to||addD(SER_AHEAD);const sy=S.sync||{};
 if(to>addDI(TODAY,1100))to=addDI(TODAY,1100);
 L.forEach(s=>{
  const have=new Set();S[K.c].forEach(t=>{if(t.ser===s.id)have.add(t.od||t.date)});
  const from=s.start>addD(-14)?s.start:addD(-14);
  repDates(s.rep,s.start,from,to).forEach(d=>{
   if(have.has(d)||(s.skip||[]).includes(d))return;
   const id=K.p+s.id+':'+d,key=K.c+':'+id;if(S[K.c].some(x=>x.id===id))return;
   if(k==='e'&&sy.tomb&&sy.tomb[key]>(s.mod||0))return;/* apagado em outro aparelho */
   const r=Object.assign({id,done:false,date:d,od:d,ser:s.id},JSON.parse(JSON.stringify(s.tpl||{})),{date:d,od:d,ser:s.id,done:false});
   /* uma data gerada sozinha nunca vence uma edição feita no outro aparelho */
   if(sy.h&&sy.tomb&&sy.h[key]===undefined&&!sy.tomb[key]){sy.h[key]=hashRec(r);r.u=1}
   S[K.c].push(r);made++})});
 return made}
window.ensureSeries=function(to){return ensure17('t',to)+ensure17('e',to)};
const repSame=(a,b)=>{const k=r=>r?[r.k,+r.n||1,(r.days||[]).slice().sort().join(),+r.pos||0,r.k==='nth'?+r.dow:0,+r.off||0,r.until||''].join('|'):'';return k(a)===k(b)};
const repShift=(rep,sh)=>{const r=JSON.parse(JSON.stringify(rep));if(!sh)return r;if(r.k==='weekly')r.days=(r.days||[]).map(d=>((d+sh)%7+7)%7);if(r.k==='nth')r.off=(+r.off||0)+sh;return r};
function makeSeries17(k,t,rep){
 const K=SK17[k],sid=(k==='t'?'sr':'se')+uid(),tpl={};K.f.forEach(f=>{tpl[f]=t[f]===undefined?(f==='al'?[]:''):t[f]});
 (S[K.s]||(S[K.s]=[])).push({id:sid,rep,start:t.date,skip:[],tpl,mod:Date.now()});t.ser=sid;t.od=t.date;ensureSeries()}
window.makeSeries=function(t,rep){makeSeries17('t',t,rep)};
function seriesEdit17(k,t,s,v,rep,sc){
 const K=SK17[k],od=t.od||t.date,pick=x=>{const o={};K.f.forEach(f=>{o[f]=x[f]===undefined?t[f]:x[f]});return o};
 if(sc==='this'){Object.assign(t,v);commit();return}
 const ch=!!rep&&!repSame(rep,s.rep);let sh=Math.round((new Date(v.date+'T12:00')-new Date(t.date+'T12:00'))/864e5);
 let r2=ch?rep:repShift(s.rep,sh);if(rep&&!ch)r2.until=rep.until||'';
 if(ch){v=Object.assign({},v,{date:repFirst(rep,v.date)})}
 const start=v.date,tp=pick(v),fut=x=>x.ser===s.id&&!x.done&&x.id!==t.id;
 if(sc==='all'){
  /* o que já passou e não foi concluído fica na data em que está; só recebe os dados novos */
  S[K.c].forEach(x=>{if(fut(x)&&(x.od||x.date)<TODAY)Object.assign(x,JSON.parse(JSON.stringify(tp)))});
  S[K.c]=S[K.c].filter(x=>!(fut(x)&&(x.od||x.date)>=TODAY));Object.assign(s.tpl,tp);s.mod=Date.now();
  if(ch)s.start=start;else if(sh)s.start=addDI(s.start,sh);
  s.rep=r2;if(sh&&!ch)s.skip=(s.skip||[]).map(d=>addDI(d,sh));
  Object.assign(t,v,{od:ch||sh?v.date:od});
  if(ch||sh)repDates(s.rep,s.start,addD(-14),addDI(TODAY,-1)).forEach(d=>{if(d!==v.date&&!(s.skip||(s.skip=[])).includes(d))s.skip.push(d)});
  ensureSeries();commit();return}
 /* este e os seguintes: encerra a série no dia anterior e abre outra */
 const prev=addDI(od,-1),nid=(k==='t'?'sr':'se')+uid(),old=JSON.parse(JSON.stringify(s.rep));
 S[K.c]=S[K.c].filter(x=>!(fut(x)&&(x.od||x.date)>=od));
 if(prev<s.start)S[K.s]=S[K.s].filter(x=>x.id!==s.id);else{s.rep=Object.assign({},old,{until:prev});s.mod=Date.now()}
 S[K.s].push({id:nid,rep:Object.assign({},r2,{until:(rep?rep.until:old.until)||''}),start,skip:sh?[]:(s.skip||[]).filter(d=>d>=od),tpl:tp,mod:Date.now()});
 Object.assign(t,v,{ser:nid,od:v.date});ensureSeries();commit()}
window.applySeriesEdit=function(t,s,v,rep,sc){seriesEdit17('t',t,s,v,rep,sc)};
/* a pergunta em forma de lista, com Cancelar e OK */
window.askScope=function(title,opts,cb){
 const d=$('#dlg');d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet scq"><div class="sh-h"><b>${esc(title)}</b></div><div role="radiogroup" class="scqr">${opts.map((o,i)=>`<label><input type="radio" name="scq" value="${o[0]}"${i?'':' checked'}><span>${esc(o[1])}</span></label>`).join('')}</div><div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeD">Cancelar</button><button type="button" class="btn" id="scqOk">OK</button></div></div>`;d.classList.add('on');
 $('#scqOk').onclick=()=>{const k=(d.querySelector('input[name=scq]:checked')||{}).value||opts[0][0];closeD();cb(k)}};
const SCO_E=[['this','Este evento'],['next','Este e os eventos seguintes'],['all','Todos os eventos']],SCO_T=[['this','Esta tarefa'],['next','Esta e as tarefas seguintes'],['all','Todas as tarefas']];
window.saveTaskA13=function(t,v,rep){
 const cf=conflicts(v.date,v.time,v.dur,t&&t.id),warn=()=>{if(cf.length)toast('Atenção: sobrepõe '+cf.length+' compromisso(s) neste horário.')};
 if(t){const s=serOf(t);
  if(s){
   if(!rep&&repDates(s.rep,s.start,s.start,addDI(s.start,800)).length){/* escolheu "Não repete" */
    dlgOpts('Parar de repetir?','Você marcou “Não repete”. O que fazer com as próximas datas desta série?',[['Mudar só esta',()=>{Object.assign(t,v);commit()},'soft'],['Encerrar a série aqui',()=>{seriesStop('t',t,s,v)},'']]);return}
   askScope('Editar tarefa recorrente',SCO_T,sc=>{applySeriesEdit(t,s,v,rep,sc);warn()});return}
  if(rep){const d0=v.date;v.date=repFirst(rep,v.date);Object.assign(t,v);makeSeries(t,rep);commit();toast(d0===v.date?'Série criada.':'Série criada. Primeira data: '+fd(v.date)+'.');return}
  Object.assign(t,v);commit()}
 else{const d0=v.date;if(rep)v.date=repFirst(rep,v.date);const n=Object.assign({id:uid(),done:false},v);S.tasks.push(n);if(rep)makeSeries(n,rep);commit();if(rep&&d0!==v.date)toast('Primeira data: '+fd(v.date)+'.')}
 warn()};
function seriesStop(k,t,s,v){const K=SK17[k],od=t.od||t.date;S[K.c]=S[K.c].filter(x=>!(x.ser===s.id&&!x.done&&x.id!==t.id&&(x.od||x.date)>od));
 const prev=addDI(od,-1);if(prev<s.start)S[K.s]=S[K.s].filter(x=>x.id!==s.id);else{s.rep.until=prev;s.mod=Date.now()}
 Object.assign(t,v);delete t.ser;delete t.od;commit();toast('Série encerrada nesta data.')}
function dlgOpts(title,msg,opts){const d=$('#dlg');d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>${esc(title)}</b></div><p>${esc(msg)}</p><div class="sh-f" style="flex-wrap:wrap"><button type="button" class="btn ghost" data-a="closeD">Cancelar</button><span class="sp"></span>${opts.map((o,i)=>`<button type="button" class="btn ${o[2]||''}" data-i="${i}">${esc(o[0])}</button>`).join('')}</div></div>`;d.classList.add('on');
 d.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{closeD();opts[+b.dataset.i][1]()})}
function delSeries17(k,t,s,after){
 const K=SK17[k];askScope(k==='t'?'Apagar tarefa que se repete':'Apagar evento que se repete',k==='t'?DEL_T:DEL_E,sc=>{const od=t.od||t.date;undoPoint();
  if(sc==='this'){(s.skip=s.skip||[]).push(od);S[K.c]=S[K.c].filter(x=>x.id!==t.id)}
  else if(sc==='next'){S[K.c]=S[K.c].filter(x=>x.id!==t.id&&!(x.ser===s.id&&!x.done&&(x.od||x.date)>=od));const prev=addDI(od,-1);if(prev<s.start)S[K.s]=S[K.s].filter(x=>x.id!==s.id);else{s.rep.until=prev;s.mod=Date.now()}}
  else{S[K.c]=S[K.c].filter(x=>x.id!==t.id&&!(x.ser===s.id&&!x.done));S[K.s]=S[K.s].filter(x=>x.id!==s.id)}
  commit();toastUndo('Apagado');after&&after()})}
window.askDelTask=function(t){const s=serOf(t);if(!s){ask('Apagar esta tarefa?',()=>{rmTask(t.id);commit()});return}delSeries17('t',t,s)};
{const _dt=A.delTask;A.delTask=function(d){const t=S.tasks.find(x=>x.id===d.id);if(t&&serOf(t)){delSeries17('t',t,serOf(t),()=>{U.tsel=null;closeM();render()});return}return _dt.call(this,d)}
 const _de=A.delEvent;A.delEvent=function(d){const e=S.events.find(x=>x.id===d.id);if(e&&serOfE(e)){delSeries17('e',e,serOfE(e));return}return _de.call(this,d)}
 const _cd=A.cmDel;A.cmDel=function(d){if(d.k==='e'){const e=S.events.find(x=>x.id===d.id);if(e&&serOfE(e)){closeM();delSeries17('e',e,serOfE(e));return}}return _cd.call(this,d)}
 const _cu=A.cmDup;A.cmDup=function(d){_cu.call(this,d);if(d.k==='e'){const n=S.events[S.events.length-1];if(n&&n.id!==d.id&&n.ser){delete n.ser;delete n.od;closeM();eventForm(n.id)}}}}
{const _up=window.undoPoint;window.undoPoint=function(){_up();U.undoS.v=JSON.stringify(S.evSeries||[])};
 const _du=A.doUndo;A.doUndo=function(){const v=U.undoS&&U.undoS.v;if(v!==undefined&&U.undoS&&(S.evSeries||v!=='[]')){S.evSeries=JSON.parse(v);S.evSeries.forEach(s=>s.mod=Date.now())}return _du.apply(this,arguments)}}
{const _mi=window.moveItem;window.moveItem=function(k,id,date,time){
 if(k!=='e'){const t=S.tasks.find(x=>x.id===id),s=t&&serOf(t);if(!s)return _mi(k,id,date,time);
  askScope('Mover tarefa recorrente',SCO_T,sc=>mv17('t',t,s,date,time,sc));return}
 const e=S.events.find(x=>x.id===id),s=e&&serOfE(e);if(!s)return _mi(k,id,date,time);
 askScope('Mover evento recorrente',SCO_E,sc=>mv17('e',e,s,date,time,sc))}}
function mv17(k,t,s,date,time,sc){undoPoint();const cf=conflicts(date,time,t.dur,t.id),v={};if(sc!=='this')SK17[k].f.forEach(f=>v[f]=t[f]);v.date=date;v.time=time;seriesEdit17(k,t,s,v,null,sc);toastUndo((k==='t'?'Movida para ':'Movido para ')+fdm(date)+' '+time+(cf.length?' · ⚠ conflito':''))}
/* compromisso: agora com repetição */
window.eventForm=function(id,preset={}){
 const e=id?S.events.find(x=>x.id===id):null,s=serOfE(e);
 const base=e?Object.assign({},e):Object.assign({date:U.calDay||TODAY,kind:'Zoom',dur:60,frente:'fr_outros'},preset);
 const al0=preset.__al||(e?(e.al||[]):alCopy(frById(base.frente)||{})),rep0=preset.__rep!==undefined?preset.__rep:(s?s.rep:null);if(e&&preset.__v)Object.assign(base,preset.__v);
 openForm({title:e?'Editar compromisso':'Novo compromisso',vals:base,
  defs:[{k:'title',label:'Título',type:'text',full:1},{k:'frente',label:'Frente',type:'select',opts:frOpts()},{k:'date',label:'Dia',type:'date'},{k:'time',label:'Hora',type:'time'},{k:'dur',label:'Duração (minutos)',type:'number'},{k:'kind',label:'Tipo',type:'select',opts:['Zoom','Visita','Reunião','Culto','Outro']},{k:'contactId',label:'Parceiro ou contato',type:'select',src:'contacts'},{k:'churchId',label:'Igreja',type:'select',src:'churches'},{k:'place',label:'Local ou link',type:'text'},{k:'notes',label:'Notas',type:'textarea'}],
  extra:repEd(rep0)+alEd(al0),
  save:(v,frm)=>{const al=readAl(frm);
   if(!v.date||!v.time){toast('Todo compromisso precisa de dia e hora.');let rp=null;try{rp=readRep(frm,v.date||TODAY)}catch(_){}setTimeout(()=>eventForm(id,e?{__v:v,__al:al,__rep:rp}:Object.assign({},preset,v,{__al:al,__rep:rp})),120);return}
   v.dur=Math.max(5,+v.dur||60);v.al=al;const rep=readRep(frm,v.date),cf=conflicts(v.date,v.time,v.dur,e&&e.id),warn=()=>{if(cf.length)toast('Atenção: sobrepõe '+cf.length+' compromisso(s).')};
   if(e&&s){if(!rep){dlgOpts('Parar de repetir?','Você marcou “Não repete”. O que fazer com as próximas datas desta série?',[['Mudar só este',()=>{Object.assign(e,v);commit()},'soft'],['Encerrar a série aqui',()=>seriesStop('e',e,s,v),'']]);return}
    askScope('Editar evento recorrente',SCO_E,sc=>{seriesEdit17('e',e,s,v,rep,sc);warn()});return}
   const d0=v.date;if(rep)v.date=repFirst(rep,v.date);let x=e;
   if(e)Object.assign(e,v);else{x=Object.assign({id:uid()},v);S.events.push(x)}
   if(rep){evSer();makeSeries17('e',x,rep)}commit();if(rep&&d0!==v.date)toast('Primeira data: '+fd(v.date)+'.');else warn()},
  del:null});
 const f=$('#frm');if(!f)return;['rp','rpu','rpo'].forEach(n=>{const el=f.elements[n];if(el)el.onchange=()=>repToggle(f)});repToggle(f);
 const fr=f.elements['f_frente'];if(fr)fr.onchange=()=>{const x=frById(fr.value),box=$('#alBox');if(x&&box)box.innerHTML=(x.al||[]).map(a=>alRow(a.m)).join('')};
 if(e){const b=document.createElement('button');b.type='button';b.className='btn danger';b.innerHTML=ic('trash')+' Excluir';b.onclick=()=>{if(s){delSeries17('e',e,s,closeM);return}ask('Excluir este item? Isso não pode ser desfeito.',()=>{U.undo={k:'event',v:JSON.parse(JSON.stringify(e))};S.events=S.events.filter(x=>x.id!==id);commit();closeM()})};f.querySelector('.sh-f').prepend(b)}};
{const _tf=window.taskForm;window.taskForm=function(id,preset){const r=_tf(id,preset||{}),f=$('#frm'),t=id&&S.tasks.find(x=>x.id===id);
 if(f&&t&&serOf(t)){const b=f.querySelector('#fdel');if(b)b.onclick=()=>delSeries17('t',t,serOf(t),closeM)}return r}}

/* ---------- 17 · concluir com arquivo; tudo o que é concluído vai para o Histórico ---------- */
const attJoin=(a,b)=>{const o=(a||[]).map(x=>({...x}));(b||[]).forEach(x=>{if(!o.some(y=>y.id===x.id))o.push({...x})});return o};
window.finishTask=function(t,v){
 fqDone(t,v);
 t.done=true;t.doneDate=v.date;t.doneTime=v.time||'';if(v.ini)t.realIni=v.ini;else delete t.realIni;if(v.fim)t.realFim=v.fim;else delete t.realFim;
 const h={id:uid(),title:tkTitle(t),frente:t.frente||'',contactId:t.contactId||'',date:v.date,time:v.time||'',type:t.type,purpose:t.purpose||'',by:t.resp||me(),desc:(v.narr&&v.narr.trim())?v.narr:tkHist(t),result:'Concluído',fromTask:t.id,modo:modoByType(t.type),presencial:modoByType(t.type)==='presencial',realIni:v.ini||'',realFim:v.fim||''};
 const at=attJoin(t.att,v.att);if(at.length)h.att=at;S.history.push(h);
 if(t.rec){const n=new Date(t.date+'T12:00');t.rec==='Semanal'?n.setDate(n.getDate()+7):t.rec==='Mensal'?n.setMonth(n.getMonth()+1):n.setFullYear(n.getFullYear()+1);S.tasks.push({...t,id:uid(),done:false,doneDate:undefined,doneTime:undefined,realIni:undefined,realFim:undefined,date:iso(n)});toast('Próxima repetição agendada.')}
 commit();if(!t.rec)toast('Concluída e registrada no histórico.')};
window.taskDoneDlg=function(t,keep){
 const now=new Date(),nowS=z(now.getHours())+':'+z(now.getMinutes()),dt=t.date<=TODAY?t.date:TODAY;
 const endPl=tmin(t.time)!==null?hhmm((tmin(t.time)+(+t.dur||durOf(t.type)))%1440):'';
 U.tdCur=t.id;
 openForm({title:'Concluir tarefa',saveLabel:'Concluído',vals:keep||{date:dt,ini:t.time||'',fim:dt===TODAY?nowS:endPl,narr:''},
  defs:[{k:'date',label:'Data em que foi feito (obrigatória)',type:'date'},{k:'ini',label:'Início real',type:'time'},{k:'fim',label:'Término real',type:'time'},{k:'narr',label:'Texto do encontro (opcional, sem limite: cole aqui a conversa, o relato ou o texto organizado pela IA)',type:'textarea',full:1,rows:10}],
  extra:`<div class="note" id="tdInfo" style="margin-top:8px"></div><div class="row" style="margin-top:8px">${btn('tdNoTime','Concluir sem horário','','ghost sm').replace('<button','<button type="button"')}</div>`,
  save:v=>{if(!v.date){toast('A data é obrigatória.');setTimeout(()=>taskDoneDlg(t,v),150);return}
   v.time=v.fim||'';finishTask(t,v)}});
 setTimeout(tdRefresh,0)};
window.doneForm=function(title,def,ok,keep){
 openForm({title,vals:keep||{date:def<=TODAY?def:TODAY,time:'',narr:''},saveLabel:'Concluído',defs:[{k:'date',label:'Data em que foi feito (obrigatória)',type:'date'},{k:'time',label:'Hora (opcional)',type:'time'},{k:'narr',label:'Texto do encontro (opcional, sem limite: cole aqui a conversa, o relato ou o texto organizado pela IA)',type:'textarea',full:1,rows:12}],
  save:v=>{if(!v.date){toast('A data é obrigatória.');setTimeout(()=>doneForm(title,def,ok,v),150);return}ok(v)}})};
Object.assign(A,{
 tdNoTime(){const f=$('#frm'),t=S.tasks.find(x=>x.id===U.tdCur);if(!f||!t)return;const dt=f.elements.f_date.value;if(!dt){toast('A data é obrigatória.');return}
  const narr=f.elements.f_narr.value,att=$('#anxBox')?FRD.anx(f,{}):[];closeM();finishTask(t,{date:dt,time:'',ini:'',fim:'',narr,att})},
 evDone(d){const e=S.events.find(x=>x.id===d.id);if(!e)return;
  doneForm('Concluir '+(e.kind||'evento').toLowerCase(),e.date,v=>{e.done=true;e.date=v.date;if(v.time)e.time=v.time;
   const who=e.contactId||e.churchId||'',tx=(e.kind||'')+' '+(e.title||''),on=/online|virtual/i.test(tx);
   const h={id:uid(),title:e.title||e.kind||'Compromisso',frente:e.frente||'',contactId:who,date:v.date,time:v.time||'',type:e.kind||'Visita',purpose:'',by:me(),desc:(v.narr&&v.narr.trim())?v.narr:(isRich(e.notes)?TXM+'**'+rtEsc(e.title||'')+'**\n'+e.notes.slice(TXM.length):e.title+(e.notes?'\n'+e.notes:'')),result:'Concluído',fromEvent:e.id,modo:on?'online':(/visita|culto|reuni|encontro/i.test(e.kind||'')?'presencial':'online'),presencial:!on&&/visita|culto|reuni/i.test(e.kind||'')};
   if(!who)h.titulo=e.title||e.kind||'Compromisso';if(v.att&&v.att.length)h.att=v.att;
   S.history.push(h);commit();toast('Concluído e registrado no histórico.')})},
 toggleReq(d){const r=S.requests.find(x=>x.id===d.id);if(!r)return;
  if(r.done){r.done=false;S.history=S.history.filter(h=>h.fromReq!==r.id);commit();toast('Desmarcado.');return}
  doneForm('Concluir pedido da igreja',TODAY,v=>{r.done=true;const h={id:uid(),title:r.type||'Pedido atendido',contactId:r.churchId||'',date:v.date,time:v.time||'',type:'Pedido atendido',purpose:'',by:me(),desc:(v.narr&&v.narr.trim())?v.narr:(r.type+(r.text?': '+txPlain(r.text):'')),result:'Concluído',fromReq:r.id,modo:'online',presencial:false};if(v.att&&v.att.length)h.att=v.att;S.history.push(h);commit();toast('Concluído e registrado no histórico.')})}});
/* nome mostrado no histórico, também para o que não tem parceiro */
const hName=h=>h.contactId?nameOf(h.contactId):(h.titulo||'Sem parceiro');
/* registros de oração ficam no histórico, mas não contam como conversa com o parceiro nos números */
const noPray=f=>function(){const all=S.history,has=all.some(h=>h.pray);if(!has)return f.apply(this,arguments);const cut=all.filter(h=>!h.pray);S.history=cut;try{return f.apply(this,arguments)}finally{if(S.history===cut)S.history=all}};
window.vPainel=noPray(window.vPainel);
{const _ch=noPray(window.churchHist);window.churchHist=function(ch){const ids=new Set([ch.id].concat(S.contacts.filter(p=>p.igrejaId===ch.id).map(p=>p.id))),L=S.history.filter(h=>h.pray&&ids.has(h.contactId)).sort((a,b)=>b.date.localeCompare(a.date));
 return _ch(ch)+(L.length?`<div class="card" style="margin-top:12px"><h3>${ic('pray')} Orações registradas (${L.length})</h3>${L.slice(0,20).map(h=>histRow(h,true)).join('')}</div>`:'')}}
{const _ci=window.chartItems;window.chartItems=noPray(function(k,L){return _ci(k,L.filter(h=>!h.pray))})}

/* ---------- 17 · Início: atalhos coloridos, painel ajustável e padrão editável ---------- */
const SC_COL={newContact:'var(--mint)',newGift:'var(--sun)',newTask:'var(--sky)',newHist:'var(--lav)',newEvent:'var(--peach)',newChurch:'var(--rose)',homeChurches:'var(--rose)',newReq:'var(--sky)',newCamp:'var(--mint)',prNew:'var(--lav)',mtgUp:'var(--peach)',backup:'#E9E3D6',rcOpen:'#E9E3D6','pg:inicio':'var(--sage)','pg:contatos':'var(--mint)','pg:agenda':'var(--sky)','pg:campanhas':'var(--peach)','pg:painel':'var(--lav)','pg:config':'#E9E3D6','pg:oracao':'var(--lav)'};
function scColor(id){if(SC_COL[id])return SC_COL[id];
 if(id.startsWith('pg:'))return SC_COL['pg:'+id.split(':')[1]]||'var(--mint)';
 if(id.startsWith('fr:')){const f=frById(id.slice(3));return f?`color-mix(in srgb,${f.color} 45%,#fff)`:'var(--sky)'}
 if(id.startsWith('ph:'))return pc(Math.max(0,S.phases.findIndex(p=>p.id===id.slice(3))));
 if(id.startsWith('cp:'))return 'var(--mint)';return 'var(--mint)'}
SC_ACT.push(['prNew','pray','Pedido de oração'],['mtgUp','upload','Subir reunião']);
SC_VIEW.oracao=['Oração','pray'];
const scDef=()=>{const d=S.settings&&S.settings.scDefault;return Array.isArray(d)?d:SC_DEF};
const scCur=()=>U.scd?scDef():((S.settings&&S.settings.shortcuts)||scDef());
function scItems(){const all=scAll();return scCur().map(id=>all.find(x=>x.id===id)).filter(Boolean)}
const scBtn17=(x,ed)=>`<button type="button" class="shb shc17" style="--c:${esc(scColor(x.id))}" data-sid="${esc(x.id)}" ${ed?'':`data-a="${x.a}" ${x.at}`}>${ed?`<span class="shx" data-a="scDel" data-sid="${esc(x.id)}" role="button" aria-label="Remover atalho">${ic('x')}</span>`:''}${ic(x.i)}<span>${esc(x.l)}</span></button>`;
window.scHtml=function(){const ed=!!U.sce,L=scItems();
 return `<div class="shc${ed?' sce':''}">${L.map(x=>scBtn17(x,ed)).join('')}</div><div class="sceb">${ed?`${btn('scEdit',U.scd?'Concluir o padrão':'Concluir edição','','soft sm')} <span class="sml mut">${U.scd?'<b>Editando o padrão</b> · ':''}${L.length}/10 · arraste para mudar a ordem</span>`:`<button type="button" class="ib sm scpen" data-a="scEdit" aria-label="Editar atalhos" title="Editar atalhos">${ic('edit')}</button>`}</div>`};
window.scPanel=function(){if(!U.sce)return '';const used=new Set(scCur()),full=used.size>=10,gs={},sz=devGet('scsz',null)||{};
 scAll().filter(x=>!used.has(x.id)).forEach(x=>(gs[x.g]=gs[x.g]||[]).push(x));
 return `<div class="scp scp17" id="scp" style="${sz.h?`height:min(${+sz.h}px,86vh);max-height:86vh;`:''}${sz.w&&innerWidth>=700?`width:min(${+sz.w}px,100vw);`:''}"><div class="scrz t" data-k="t" title="Puxe para ajustar a altura"><i></i></div><div class="scrz l" data-k="l"></div><div class="scrz r" data-k="r"></div>
 <div class="scpi0" id="scpi0"><div class="scph"><b>${U.scd?'Editar o padrão':'Adicionar atalho'}</b><span class="sml mut">${used.size}/10${full?' · limite atingido: remova um para adicionar':''}</span><span class="sp"></span>${U.scd?`<button type="button" class="btn ghost sm" data-a="scReset">Padrão original</button>`:`<button type="button" class="btn ghost sm" data-a="scReset">Padrão</button><button type="button" class="btn ghost sm" data-a="scDefEd">${ic('edit')} Editar padrão</button>`}<button type="button" class="btn sm" data-a="scEdit">Concluir</button></div>
 ${U.scd?'<div class="note blue" style="margin-bottom:8px">Você está montando o padrão. É para estes atalhos que o botão “Padrão” volta. Os seus atalhos atuais não mudam.</div>':''}
 <input id="scq" type="search" placeholder="Buscar atalho…" autocomplete="off" value="${esc(U.scq||'')}">
 ${Object.keys(gs).map(g=>`<div class="scg"><div class="sml mut">${esc(g)}</div><div class="scl">${gs[g].map(x=>`<button type="button" class="scpi" style="--c:${esc(scColor(x.id))}" data-a="scAdd" data-sid="${esc(x.id)}" data-t="${esc(nrmG(x.l))}"${full?' disabled':''}${U.scq&&!nrmG(x.l).includes(nrmG(U.scq))?' hidden':''}>${ic(x.i)}<span>${esc(x.l)}</span></button>`).join('')}</div></div>`).join('')}</div></div>`};
window.scSet=function(a){if(!S.settings)S.settings={};if(U.scd)S.settings.scDefault=a;else S.settings.shortcuts=a;const p=$('#scpi0'),y=p?p.scrollTop:0;commit();const q=$('#scpi0');if(q)q.scrollTop=y};
Object.assign(A,{
 scEdit(){if(U.scd){U.scd=false;U.scq='';render();toast('Padrão guardado.');return}U.sce=!U.sce;U.scq='';render()},
 scDefEd(){U.scd=true;U.sce=true;U.scq='';render()},
 scDel(d){scSet(scCur().filter(x=>x!==d.sid))},
 scAdd(d){const a=scCur().slice();if(a.length>=10){toast('Máximo de 10 atalhos.');return}if(!a.includes(d.sid))a.push(d.sid);scSet(a)},
 scReset(){scSet((U.scd?SC_DEF:scDef()).slice())}});
{const _g=A.go;A.go=function(d){U.scd=false;U.scq='';return _g.call(this,d)}}
document.addEventListener('input',e=>{if(e.target&&e.target.id==='scq'){U.scq=e.target.value;document.querySelectorAll('#scp .scpi').forEach(b=>{b.hidden=false})}});
/* puxar a borda do painel */
{let R=null;document.addEventListener('pointerdown',e=>{const h=e.target.closest&&e.target.closest('.scrz');if(!h)return;const p=$('#scp');if(!p)return;e.preventDefault();const r=p.getBoundingClientRect();R={k:h.dataset.k,x:e.clientX,y:e.clientY,w:r.width,h:r.height,p,id:e.pointerId};try{h.setPointerCapture(e.pointerId)}catch(_){}});
 document.addEventListener('pointermove',e=>{if(!R||e.pointerId!==R.id)return;const p=R.p;
  if(R.k==='t'){const h=Math.max(150,Math.min(innerHeight*.86,R.h+(R.y-e.clientY)));p.style.height=h+'px';p.style.maxHeight='86vh'}
  else{const w=Math.max(340,Math.min(innerWidth,R.w+2*(R.k==='r'?e.clientX-R.x:R.x-e.clientX)));p.style.width=w+'px'}});
 const up=e=>{if(!R||e.pointerId!==R.id)return;const r=R.p.getBoundingClientRect(),o=devGet('scsz',null)||{};if(R.k==='t')o.h=Math.round(r.height);else o.w=Math.round(r.width);devSet('scsz',o);R=null};
 document.addEventListener('pointerup',up);document.addEventListener('pointercancel',up)}

/* ---------- 17 · Contatos: várias fases ao mesmo tempo ---------- */
const PFM='__multi';
const pfmNow=()=>U.pfm||{ids:[],all:false};
const pfOk=c=>{if(!U.pf)return true;
 if(U.pf!==PFM)return inPhase(c,S.phases.find(p=>p.id===U.pf)||{});
 const m=pfmNow(),ps=m.ids.map(id=>S.phases.find(p=>p.id===id)).filter(Boolean);if(!ps.length)return true;return m.all?ps.every(p=>inPhase(c,p)):ps.some(p=>inPhase(c,p))};
const pfmLabel=()=>{const m=pfmNow(),n=m.ids.map(id=>(S.phases.find(p=>p.id===id)||{}).name).filter(Boolean);return n.join(m.all?' + ':' ou ')};
function pfSelect(){const on=U.pf===PFM&&pfmNow().ids.length;
 return `<select data-c="pf" aria-label="Filtrar por fase" style="margin-bottom:6px"><option value="">Todas as fases</option>${S.phases.map(p=>`<option value="${p.id}"${U.pf===p.id?' selected':''}>${esc(p.name)}</option>`).join('')}<option value="${PFM}"${on?' selected':''}>${on?'Múltiplas: '+esc(pfmLabel()):'Múltiplas fases…'}</option></select>${on?`<div class="row" style="margin-bottom:6px"><span class="chip" style="--c:var(--sun);white-space:normal">${esc(pfmLabel())}</span>${btn('pfmOpen','Mudar','','soft sm')}${btn('pfmClear','Limpar','','ghost sm')}</div>`:''}`}
Object.assign(A,{
 pfmOpen(){const m=pfmNow(),d=$('#modal'),ck=p=>`<label class="chk pfml"><input type="checkbox" name="pfm" value="${esc(p.id)}"${m.ids.includes(p.id)?' checked':''}> <i style="background:${pc(S.phases.indexOf(p))}"></i> ${esc(p.name)}</label>`;
  const a=S.phases.filter(p=>!p.partner),b=S.phases.filter(p=>p.partner);
  d.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>Várias fases</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div><div class="sml mut" style="margin-bottom:6px">Marque as fases e toque em OK.</div>${a.length?`<h4 class="fsec">Fases</h4>${a.map(ck).join('')}`:''}${b.length?`<h4 class="fsec">Tipos de parceria</h4>${b.map(ck).join('')}`:''}
  <h4 class="fsec">Mostrar</h4><label class="chk pfml"><input type="radio" name="pfma" value="0"${m.all?'':' checked'}> Quem está em qualquer uma das marcadas</label><label class="chk pfml"><input type="radio" name="pfma" value="1"${m.all?' checked':''}> Só quem está em todas as marcadas</label>
  <div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeM">Cancelar</button><button type="button" class="btn" data-a="pfmOk">OK</button></div></div>`;d.classList.add('on')},
 pfmOk(){const d=$('#modal'),ids=[...d.querySelectorAll('input[name=pfm]:checked')].map(x=>x.value),all=(d.querySelector('input[name=pfma]:checked')||{}).value==='1';
  U.pfm={ids,all};U.pf=ids.length?(ids.length===1?ids[0]:PFM):'';closeM();render()},
 pfmClear(){U.pfm=null;U.pf='';render()}});
C.pf=function(el){if(el.value===PFM){el.value=U.pf&&U.pf!==PFM?U.pf:'';A.pfmOpen();return}U.pf=el.value;render()};

/* ---------- 17 · Contatos: botões "Subir informação da reunião" e "Oração" ---------- */
{const _vc=window.vContatos;window.vContatos=function(){let h=_vc();const s=U.sub.contatos;
 if(!['pessoas','igrejas','grupos'].includes(s))return h;
 const open=s==='pessoas'?(U.cid&&S.contacts.some(c=>c.id===U.cid)):((U.chid&&chById(U.chid))||(s==='grupos'&&U.gsel)||(s==='grupos'&&U.cid));if(open)return h;
 const b=c=>`<div class="ct2 ${c}"><button type="button" class="ct2b" style="--c:var(--peach)" data-a="mtgUp">${ic('upload')}<span><b>Subir informação da reunião</b><small>Arquivo CSV com relatório, tarefas e pedidos</small></span></button><button type="button" class="ct2b" style="--c:var(--lav)" data-a="prOpen">${ic('pray')}<span><b>Oração</b><small>Análise e tempo de oração</small></span></button></div>`;
 const k=h.lastIndexOf('<div class="detail-pane">');if(k>=0){/* fim do painel central: antes dos dois </div> que fecham o painel e a grade */
  const e=h.lastIndexOf('</div></div>');if(e>k)h=h.slice(0,e)+b('pc')+h.slice(e)}
 const m=h.indexOf('<div class="md');return m>=0?h.slice(0,m)+b('cel')+h.slice(m):b('cel')+h}}

/* ---------- 17 · avisos ---------- */
const isAndr=/Android/i.test(navigator.userAgent),isIOS=/iPhone|iPad/i.test(navigator.userAgent);
const avDica=()=>isAndr?'Android › Configurações › Apps › Elo (ou Chrome) › Notificações, e confira se o modo Não perturbe está desligado':isIOS?'Ajustes › Notificações › Elo':/Windows/i.test(navigator.userAgent)?'Windows › Configurações › Sistema › Notificações: ligue as notificações e o item do navegador (Google Chrome), e confira o Não perturbe':'as configurações de notificação do sistema para o navegador, e o modo Não perturbe';
async function avMostrou(reg,tag){for(let i=0;i<10;i++){const l=await reg.getNotifications({tag});if(l.length)return l.length;await new Promise(r=>setTimeout(r,500))}return 0}
A.pushTest=async function(){
 if(!(window.Notification&&Notification.permission==='granted')){toast('Ative as notificações primeiro.');return}
 try{const reg=await pTO(navigator.serviceWorker.ready,8000,'Service worker');await reg.showNotification('Elo',{body:'Teste de aviso neste aparelho',tag:'elo-test',renotify:true,icon:'icon-192.png',badge:'icon-192.png'});
  const n=await avMostrou(reg,'elo-test');
  if(n)toast('Aviso criado. Veja '+(isAndr?'a barra de notificações (puxe a tela de cima).':'o canto da tela ou a central de notificações.'));
  else{U.pushErr='O navegador aceitou o aviso, mas ele não apareceu. Confira '+avDica()+'.';toast('O aviso não apareceu. Veja a orientação nesta tela.');render()}}catch(e){toast('Falhou: '+pErr(e))}};

/* pedido de oração também no menu Adicionar */
{const _pl=A.plus;A.plus=function(){_pl();const p=$('#modal .plus');if(p)p.insertAdjacentHTML('beforeend',`<button type="button" style="--c:var(--lav)" data-a="prNew">${ic('pray')}Pedido de oração</button>`)}}

/* ---------- 17 · Pedidos de oração ---------- */
const prL=()=>S.prayers||(S.prayers=[]),psL=()=>S.praySess||(S.praySess=[]);
const PR_G=['Urgente','Importante','Contínuo'],PR_C={Urgente:'var(--rose)',Importante:'var(--sun)','Contínuo':'var(--sky)'};
const prOpenL=()=>(S.prayers||[]).filter(p=>p.st!=='respondido');
const dDiff=(a,b)=>Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5);
const hojeD=()=>iso(new Date());
const prSoc=p=>{const ch=p.socId&&chById(p.contactId);return ch?(ch.societies||[]).find(s=>s.id===p.socId):null};
const prOwn=p=>{const s=prSoc(p);return (s?s.name+' · ':'')+(p.contactId?nameOf(p.contactId):'Sem dono')};
/* urgente com data aparece todos os dias até lá; os outros com data aparecem no próprio dia */
/* 4.7 · frequência do pedido (p.fq, em dias; vazio = rodízio normal): entra no dia quando já passou esse tempo desde a última oração por ele */
const PR_FQ=[['1','Todos os dias'],['7','Toda semana'],['15','A cada 15 dias'],['30','Todo mês']],prFqN=p=>(PR_FQ.find(x=>x[0]===String(p.fq||''))||[])[1]||'';
const prFqDue=(p,d)=>{const n=+p.fq||0;if(!n)return false;const s=prStats().rq[p.id];return !s||!s.size||dDiff([...s].sort().pop(),d)>=n};
const prHot=(p,d)=>p.st!=='respondido'&&((!!p.date&&(p.date===d||(p.grau==='Urgente'&&p.date>=d)))||prFqDue(p,d));
const prSort=(a,b)=>{const t=hojeD(),k=p=>(prHot(p,t)?(p.date===t?0:1):p.date&&p.date>t?2:3);return k(a)-k(b)||(k(a)<3?String(a.date||'9').localeCompare(String(b.date||'9')):0)||PR_G.indexOf(a.grau)-PR_G.indexOf(b.grau)||String(b.req||'').localeCompare(String(a.req||''))};
const prWhen=p=>{if(!p.date)return '';const n=dDiff(hojeD(),p.date);return n===0?'é hoje':n===1?'amanhã':n>1?'em '+n+' dias':n===-1?'foi ontem':'foi há '+(-n)+' dias'};
function prRow(p,own){const t=hojeD(),open=U.pro&&U.pro[p.id],an=p.st==='respondido',hj=!an&&p.date===t;
 return `<div class="prr${hj?' hj':''}${an?' an':''}"><div class="prh" data-a="prExp" data-id="${esc(p.id)}"><div class="grow"><b>${esc(p.title||'Pedido')}</b><span class="mut sml">${own?esc(prOwn(p)):(prSoc(p)?esc(prSoc(p).name):'')}${p.who?(own||prSoc(p)?' · ':'')+'por '+esc(p.who):''}</span></div><div class="prc">${p.date?`<span class="chip" style="--c:${hj?'var(--rose)':'var(--peach)'}">${fdm(p.date)}${p.time?' '+esc(p.time):''}${an?'':' · '+prWhen(p)}</span>`:''}${!an&&prFqN(p)?chip(prFqN(p),'var(--sky)'):''}${an?chip('Respondido'+(p.ans?' em '+fd(p.ans):''),'var(--mint)'):chip(p.grau||'Importante',PR_C[p.grau]||'var(--sun)')}</div></div>
 ${open?`<div class="prb">${p.text?txBlock(p.text,'sml'):'<div class="mut sml">Sem detalhes.</div>'}${(p.upd||[]).map(u=>`<div class="pru"><small class="mut">Atualização de ${fd(u.d)}</small>${txBlock(u.t,'sml')}</div>`).join('')}${an&&p.ansT?`<div class="pru"><small class="mut">Como Deus respondeu</small>${txBlock(p.ansT,'sml')}</div>`:''}<div class="sml mut" style="margin:6px 0">${p.req?'Pedido em '+fd(p.req)+'. ':''}${(()=>{const n=prStats().rq[p.id];return n?'Oramos por ele em '+n.size+' dia(s).':'Ainda não oramos por ele.'})()}</div>
  <div class="row">${btn('prEdit',ic('edit')+' Editar','data-id="'+esc(p.id)+'"','soft sm')}${an?btn('prReopen','Reabrir','data-id="'+esc(p.id)+'"','ghost sm'):btn('prAns',ic('check')+' Respondido','data-id="'+esc(p.id)+'"','soft sm')+btn('prUpd','+ Atualização','data-id="'+esc(p.id)+'"','ghost sm')}</div></div>`:''}</div>`}
function tOracao(c){
 const ch=isCh(c),all=(S.prayers||[]).filter(p=>p.contactId===c.id),op=all.filter(p=>p.st!=='respondido').sort(prSort),an=all.filter(p=>p.st==='respondido').sort((a,b)=>String(b.ans||'').localeCompare(String(a.ans||'')));
 const st=prStats().ct[c.id],P=prPer(c),n=st?[...st].filter(d=>dDiff(d,hojeD())<P).length:0,last=st?[...st].sort().pop():'';
 const ppl=ch?prOpenL().filter(p=>{const x=pById(p.contactId);return x&&x.igrejaId===c.id}).sort(prSort):[];
 return `<div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Pedidos de oração</h3>${btn('prNew',ic('plus')+' Pedido','data-cid="'+c.id+'"','soft sm')}</div>
 <div class="sml mut" style="margin-bottom:8px">${last?'Última oração em '+fd(last)+'. ':'Ainda sem oração registrada. '}Neste período (${P} dias): ${n} de ${Math.min(3,P)} dias de oração.</div>
 ${op.map(p=>prRow(p,false)).join('')||empty('Nenhum pedido em aberto.')}
 ${ppl.length?`<h4 class="fsec" style="margin-top:14px">Das pessoas desta igreja</h4>${ppl.map(p=>prRow(p,true)).join('')}`:''}
 ${an.length?`<details class="pran"><summary>Respondidos (${an.length})</summary>${an.map(p=>prRow(p,false)).join('')}</details>`:''}`}
{const i=TABS.findIndex(t=>t[0]==='historico');TABS.splice(i+1,0,['oracao','Pedidos de oração']);const j=CTABS.findIndex(t=>t[0]==='historico');CTABS.splice(j+1,0,['oracao','Pedidos de oração'])}

function prForm(id,preset={}){
 const p=id?prL().find(x=>x.id===id):null,base=p?Object.assign({},p):Object.assign({grau:'Importante',req:hojeD()},preset);
 const socs=cid=>{const ch=cid&&chById(cid);return ch?(ch.societies||[]).map(s=>({v:s.id,l:s.name})):[]};
 openForm({title:p?'Editar pedido de oração':'Novo pedido de oração',vals:base,
  defs:[{k:'title',label:'Pedido em poucas palavras',type:'text',full:1},{k:'contactId',label:'De quem é o pedido (pessoa ou igreja)',type:'select',src:'contacts'},{k:'socId',label:'Sociedade (vazio = a própria igreja)',type:'select',opts:socs(base.contactId)},{k:'who',label:'Por quem orar, se for outra pessoa (ex.: mãe dele)',type:'text'},{k:'grau',label:'Grau',type:'select',opts:PR_G},{k:'fq',label:'Frequência de oração (vazio = rodízio normal)',type:'select',opts:PR_FQ.map(x=>({v:x[0],l:x[1]}))},{k:'date',label:'Data do acontecimento (cirurgia, prova, entrevista)',type:'date'},{k:'time',label:'Hora (opcional)',type:'time'},{k:'req',label:'Data do pedido',type:'date'},{k:'text',label:'Detalhes',type:'textarea',full:1,rows:5}],
  extra:'<div class="note" id="prAv" style="margin-top:8px;display:none"></div>'+alEd(p?(p.al||[]):(preset.al||[{m:0}]))+'<div class="sml mut" style="margin-top:4px">Os avisos só valem para pedidos com data. Sem hora marcada, o aviso conta a partir das 8h.</div>',
  save:()=>{},del:p?()=>{S.prayers=prL().filter(x=>x.id!==id);commit()}:null});
 const f=$('#frm'),cs=f.elements['f_contactId'],ss=f.elements['f_socId'],sw=ss.closest('.fld');
 const soc=()=>{const L=socs(cs.value),v=ss.value;sw.style.display=L.length?'':'none';ss.innerHTML='<option value=""></option>'+L.map(o=>`<option value="${esc(o.v)}"${o.v===v?' selected':''}>${esc(o.l)}</option>`).join('')};
 const vv=base.socId||'';soc();if(vv)ss.value=vv;cs.addEventListener('change',soc);
 const say=t=>{const a=$('#prAv');a.textContent=t;a.style.display='';a.scrollIntoView({block:'nearest'})};
 f.onsubmit=e=>{e.preventDefault();const g=k=>f.elements['f_'+k].value;
  const v={title:g('title').trim(),contactId:g('contactId'),socId:sw.style.display==='none'?'':g('socId'),who:g('who').trim(),grau:g('grau')||'Importante',fq:g('fq'),date:g('date'),time:g('time'),req:g('req')||hojeD(),text:g('text')};
  if(!v.title){const t=txPlain(v.text).split('\n')[0].trim();if(!t){say('Escreva o pedido em poucas palavras.');f.elements['f_title'].focus();return}v.title=t.slice(0,80)}
  if(!v.contactId){say('Escolha de quem é o pedido.');cs.focus();return}
  if(v.grau==='Urgente'&&!v.date&&!f.dataset.okd){f.dataset.okd=1;say('Pedido urgente pede uma data. Preencha a data do acontecimento ou toque em Salvar de novo para guardar sem data.');f.elements['f_date'].focus();return}
  v.al=v.date?readAl(f):(p?p.al||[]:[]);
  if(p)Object.assign(p,v);else prL().push(Object.assign({id:'pr'+uid(),st:'aberto',by:me()},v));closeM();commit();toast('Pedido guardado.')}}
Object.assign(A,{
 prNew(d){closeM();prForm(null,d&&d.cid?{contactId:d.cid}:(U.view==='contatos'&&(U.cid||U.chid)?{contactId:U.cid||U.chid}:{}))},
 prEdit(d){prForm(d.id)},
 prExp(d){U.pro=U.pro||{};U.pro[d.id]=!U.pro[d.id];render()},
 prReopen(d){const p=prL().find(x=>x.id===d.id);if(p){p.st='aberto';commit();toast('Pedido em aberto de novo.')}},
 prAns(d){const p=prL().find(x=>x.id===d.id);if(!p)return;openForm({title:'Pedido respondido',saveLabel:'Guardar',vals:{ans:hojeD(),ansT:p.ansT||''},defs:[{k:'ans',label:'Data da resposta',type:'date'},{k:'ansT',label:'Como Deus respondeu (opcional)',type:'textarea',full:1,rows:4}],save:v=>{p.st='respondido';p.ans=v.ans||hojeD();p.ansT=v.ansT;commit();toast('Marcado como respondido.')}})},
 prUpd(d){const p=prL().find(x=>x.id===d.id);if(!p)return;openForm({title:'Atualização do pedido',saveLabel:'Guardar',vals:{d:hojeD()},defs:[{k:'d',label:'Data',type:'date'},{k:'t',label:'O que mudou',type:'textarea',full:1,rows:4}],save:v=>{if(!txPlain(v.t).trim())return;(p.upd||(p.upd=[])).push({d:v.d||hojeD(),t:v.t});commit()}})}});

/* lembretes dos pedidos com data */
{const _aa=window.alarmAll;window.alarmAll=function(from,to){const out=_aa(from,to);
 (S.prayers||[]).forEach(p=>{if(p.st==='respondido'||!p.date||!(p.al||[]).length)return;const o={id:p.id,date:p.date,time:p.time||'08:00',resp:''},b=atMs(o.date,o.time);
  p.al.forEach(a=>{const at=b-(+a.m||0)*60000;if(at>=from&&at<=to)out.push({key:'o:'+p.id+':'+p.date+':'+(+a.m||0),k:'o',id:p.id,at,m:+a.m||0,title:'Orar: '+(p.title||'pedido')+' · '+prOwn(p),o})})});
 return out};
 const _ad=A.alDone;A.alDone=function(d){if(d.k!=='o')return _ad.call(this,d);const st=alSt();st.dis[d.key]=Date.now();alSave(st);U.alOpen=0;closeM();pushSoon();U.view='oracao';U.prt='pedidos';U.prf=null;U.pro={[d.id]:true};render();scrollTo(0,0);setTimeout(bellUpdate,400)}}

/* ---------- 17 · contas da oração ---------- */
function prStats(){
 const L=S.praySess||[],k=L.length+'|'+(L.length?L[L.length-1].id:'')+'|'+L.reduce((a,s)=>a+(s.u||0)%1e6+(s.items||[]).length,0);
 if(U._prs&&U._prs.k===k&&U._prs.L===L)return U._prs;
 const ct={},rq={};L.forEach(s=>(s.items||[]).forEach(i=>{(ct[i.c]=ct[i.c]||new Set()).add(s.date);(i.p||[]).forEach(p=>(rq[p]=rq[p]||new Set()).add(s.date))}));
 return U._prs={k,L,ct,rq}}
/* período do contato regular em dias; sem contato regular, 30 dias */
const prPer=c=>{const f=c&&c.freq;if(!f||!f.unit)return 30;const n=Math.max(1,+f.n||1);return f.unit==='dias'?n:f.unit==='semanas'?7*n:30*n};
const PR_MIN=3;
function prPool(o){/* quem pode ser sorteado, com a situação de cada um no período */
 const t=hojeD(),st=prStats(),by={};prOpenL().forEach(p=>{if(p.contactId)(by[p.contactId]=by[p.contactId]||[]).push(p)});
 return allX().filter(c=>(by[c.id]||(o.semPed&&!c.falecido&&(isPartner(c)||(c.freq&&c.freq.mode))))&&(!o.only||o.only.includes(c.id))&&prMatch(c,by[c.id]||[])).map(c=>{
  const P=prPer(c),need=Math.min(PR_MIN,P),ds=st.ct[c.id]?[...st.ct[c.id]].sort():[],last=ds[ds.length-1]||'',cnt=ds.filter(d=>dDiff(d,t)<P).length,gap=last?dDiff(last,t):null;
  const ps=(by[c.id]||[]).filter(p=>prFmatch(p)),hot=ps.filter(p=>prHot(p,t));
  /* razão entre o tempo sem oração e o intervalo ideal: 1 = está na hora */
  const ratio=gap===null?1.6:gap/(P/need);
  return{c,P,need,cnt,last,gap,ps,hot,ratio,today:last===t,tier:hot.length&&last!==t?0:last===t?3:cnt<need?1:2}})}
const prNear=(x,t)=>Math.min(...x.hot.map(p=>p.date&&p.date>=t?dDiff(t,p.date):999));
function prDraw(n,o={}){
 const st=prStats(),t=hojeD(),skip=new Set(o.skip||[]),L=prPool(o).filter(x=>!skip.has(x.c.id)).map(x=>Object.assign(x,{r:x.ratio*(.85+Math.random()*.3)}));
 L.sort((a,b)=>a.tier-b.tier||b.r-a.r);
 const hot=L.filter(x=>x.tier===0),rest=L.filter(x=>x.tier>0),pick=hot.concat(rest.slice(0,Math.max(0,n-hot.length)));
 const sh=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const ord=pick.filter(x=>x.tier===0).sort((a,b)=>prNear(a,t)-prNear(b,t)).concat(sh(pick.filter(x=>x.tier>0)));
 return ord.map(x=>{/* os do dia primeiro; os outros giram, começando pelos que há mais tempo não recebem oração */
  const lastR=p=>{const s=st.rq[p.id];return s?[...s].sort().pop():''},o2=x.ps.filter(p=>!x.hot.includes(p)).map(p=>({p,l:lastR(p),r:Math.random()})).sort((a,b)=>a.l.localeCompare(b.l)||PR_G.indexOf(a.p.grau)-PR_G.indexOf(b.p.grau)||a.r-b.r).map(y=>y.p);
  const ps=x.hot.concat(o2).slice(0,Math.max(3,x.hot.length));
  return{c:x.c.id,p:ps.map(p=>p.id),h:x.hot.length?1:0,d:0}})}

/* ---------- filtro (nome, igreja, cidade, estado, fase, data) ---------- */
const PRF=()=>U.prf||(U.prf={q:'',ig:'',ci:'',es:'',ph:'',d:''});
const prAny=()=>{const f=PRF();return !!(f.q||f.ig||f.ci||f.es||f.ph||f.d)};
const prLoc=c=>{const ch=isCh(c)?c:(chById(c.igrejaId)||{});return{ig:isCh(c)?c.id:(c.igrejaId||''),ci:(isCh(c)?c.city:c.cidade)||ch.city||'',es:(isCh(c)?c.state:c.estado)||ch.state||''}};
const prFmatch=p=>{const f=PRF();return !f.d||p.date===f.d||p.req===f.d};
function prMatch(c,ps){const f=PRF(),l=prLoc(c);
 if(f.ig&&l.ig!==f.ig)return false;if(f.ci&&nrmG(l.ci)!==nrmG(f.ci))return false;if(f.es&&nrmG(l.es)!==nrmG(f.es))return false;
 if(f.ph&&!inPhase(c,S.phases.find(p=>p.id===f.ph)||{}))return false;if(f.d&&!ps.some(prFmatch))return false;
 if(f.q&&!fzScore(f.q,[c.nome||c.name,(chById(l.ig)||{}).name,l.ci,l.es].filter(Boolean).join(' '))&&!ps.some(p=>nrmG(p.title+' '+(p.who||'')+' '+((prSoc(p)||{}).name||'')).includes(nrmG(f.q))))return false;return true}
function prFilt(){const f=PRF(),E=allX().map(prLoc),un=k=>[...new Map(E.map(x=>[nrmG(x[k]),x[k]]).filter(x=>x[0])).values()].sort((a,b)=>a.localeCompare(b,'pt')),op=(L,v)=>L.map(x=>{const a=Array.isArray(x)?x:[x,x];return `<option value="${esc(a[0])}"${a[0]===v?' selected':''}>${esc(a[1])}</option>`}).join('');
 return `<div class="prf"><input id="q" data-k="prq" type="search" placeholder="Buscar nome, igreja, cidade ou pedido" value="${esc(f.q)}"><select data-c="prfs" data-k="ig" aria-label="Igreja"><option value="">Todas as igrejas</option>${op(S.churches.slice().sort(byNm).map(c=>[c.id,c.name]),f.ig)}</select><select data-c="prfs" data-k="ci" aria-label="Cidade"><option value="">Todas as cidades</option>${op(un('ci'),f.ci)}</select><select data-c="prfs" data-k="es" aria-label="Estado"><option value="">Todos os estados</option>${op(un('es'),f.es)}</select><select data-c="prfs" data-k="ph" aria-label="Fase ou tipo"><option value="">Todas as fases e tipos</option>${op(S.phases.map(p=>[p.id,p.name]),f.ph)}</select><label class="prfd">Data <input type="date" data-c="prfs" data-k="d" value="${esc(f.d)}"></label>${prAny()?btn('prfClear','Limpar','','ghost sm'):''}</div>`}
Object.defineProperty(U,'prq',{get(){return PRF().q},set(v){PRF().q=v},enumerable:false});
C.prfs=function(el){PRF()[el.dataset.k]=el.value;render()};

/* ---------- 17 · tela Oração ---------- */
const prKey=()=>U.test?'prayT':'pray',prLive=()=>{const s=devGet(prKey(),null);return s&&s.items?s:null},prPut=s=>devSet(prKey(),s);
const prSecs=s=>Math.max(0,Math.floor(((s.pa||Date.now())-s.st-(s.pd||0))/1000));
const mmss=t=>{const a=Math.abs(t),h=Math.floor(a/3600),m=Math.floor(a%3600/60);return (t<0?'+':'')+(h?h+':'+z(m):m)+':'+z(a%60)};
const minTxt=m=>{m=Math.round(m);return m<60?m+' min':Math.floor(m/60)+'h'+(m%60?z(m%60):'')};
function vOracao(){
 const s=prLive(),t=U.prt||(U.prt='analise');
 return `<div class="row" style="margin-bottom:8px">${btn('prBack',ic('chev').replace('<svg','<svg style="transform:rotate(180deg)"')+' Contatos','','ghost sm')}<span class="sp"></span>${btn('prNew',ic('plus')+' Pedido','','soft sm')}</div>
 ${seg([['analise','Análise'],['orar','Orar'],['pedidos','Pedidos']],t,'prTab')}
 ${s&&t!=='orar'?`<div class="note prlv">${ic('clock')} Tempo de oração em andamento: <b class="prT">${mmss(s.pl*60-prSecs(s))}</b> ${btn('prTab','Voltar para a lista','data-s="orar"','sm')}</div>`:''}
 ${({analise:prAnal,orar:()=>s?prLiveV(s):prSetup(),pedidos:prPeds}[t]||prAnal)()}`}
function prSetup(){
 const m=U.prm||(U.prm=+devGet('prm',30)||30),o=prO(),pool=prPool(o),hot=pool.filter(x=>x.hot.length&&!x.today),falta=pool.filter(x=>x.cnt<x.need).length,n=Math.max(hot.length,Math.min(pool.length,prQt(m)));
 return `<div class="stack"><div class="card prck"><div class="prnumw"><input id="prnum" type="number" inputmode="numeric" min="1" max="600" value="${m}" aria-label="Minutos de oração"><span>minutos</span></div><div class="sml mut">Toque no número para digitar o tempo que quiser.</div>
 <div class="prch">${[[15,'15 min'],[30,'30 min'],[45,'45 min'],[60,'1 hora']].map(x=>`<button type="button" class="${m===x[0]?'on':''}" data-a="prMin" data-m="${x[0]}">${x[1]}</button>`).join('')}<button type="button" class="${[15,30,45,60].includes(m)?'':'on'}" data-a="prCust">Personalizado</button></div>
 <button type="button" class="btn prgo" data-a="prStart"${pool.length?'':' disabled'}>${ic('play')} Iniciar</button>
 <div class="sml mut" style="margin-top:8px">${pool.length?`<span id="prqt">O Elo vai sortear ${n} de ${pool.length} parceiro(s)</span>. ${falta?falta+' ainda não chegou(aram) ao mínimo de oração do período.':'Todos já chegaram ao mínimo de oração do período.'}`:'Nenhum parceiro com pedido para orar'+(prAny()?' com este filtro':'')+'.'}</div>
 <div class="row propt"><label class="sml">Tempo por parceiro <select data-c="prpp">${[1,2,3,4,5,10].map(x=>`<option value="${x}"${x===prPP()?' selected':''}>${x} min</option>`).join('')}</select></label><label class="chk sml"><input type="checkbox" data-c="prsem"${o.semPed?' checked':''}> Incluir parceiros sem pedido registrado</label></div></div>
 ${U.prOnly?`<div class="note">Sorteio limitado aos ${U.prOnly.length} parceiros menos orados. ${btn('prOnlyX','Usar todos','','ghost sm')}</div>`:''}
 <div class="card"><h3>${ic('search')} Escolher quem entra no sorteio</h3>${prFilt()}</div>
 <div class="card"><h3>${ic('calendar')} Pedidos para hoje</h3>${hot.length?hot.flatMap(x=>x.hot).sort(prSort).map(p=>prRow(p,true)).join(''):empty('Nenhum pedido com data ou frequência para hoje.')}</div></div>`}
const prPP=()=>+devGet('prpp',3)||3,prQt=m=>Math.max(1,Math.round(m/prPP())),prO=()=>({semPed:devGet('prsem',true),only:U.prOnly||null});
function prLiveV(s){
 const it=s.items.filter(i=>cById(i.c)),left=s.pl*60-prSecs(s),n=it.filter(i=>i.d).length;
 return `<div class="stack"><div class="card prck lv"><div class="prclk prT${left<0?' ov2':''}">${mmss(left)}</div><div class="prog"><i class="prP" style="width:${Math.min(100,prSecs(s)/(s.pl*60)*100)}%"></i></div><div class="row" style="justify-content:center;margin-top:10px">${btn('prPause',s.pa?ic('play')+' Continuar':ic('pause')+' Pausar','','soft')}${btn('prMore',ic('shuffle')+' Sortear mais','','ghost')}</div></div>
 <div class="card"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Orar por</h3><span class="sml mut">${n} de ${it.length} marcados</span></div>
 ${it.map(i=>{const c=cById(i.c),ps=i.p.map(id=>(S.prayers||[]).find(p=>p.id===id)).filter(Boolean),ch=isCh(c)?null:chById(c.igrejaId);
  return `<div class="pri${i.d?' ok':''}"><button type="button" class="chkbox ${i.d?'on':''}" data-a="prTick" data-id="${esc(i.c)}" aria-label="Já orei por ${esc(nameOf(i.c))}">${i.d?ic('check'):''}</button><div class="grow"><div class="prn" data-a="prTick" data-id="${esc(i.c)}"><b>${esc(nameOf(i.c))}</b>${ch?`<span class="mut sml"> · ${esc(ch.name)}</span>`:''}</div>
  ${ps.length?ps.map(p=>{const pl=txPlain(p.text).replace(/\s+/g,' ').trim(),op=U.pro&&U.pro['l'+p.id];return `<div class="prm">${prHot(p,hojeD())?(p.date&&p.date>=hojeD()?chip(p.date===hojeD()?'Hoje':fdm(p.date),'var(--rose)'):chip(prFqN(p)||'Hoje','var(--sky)')):''}<b>${esc(p.title)}</b>${prSoc(p)?` <span class="mut sml">(${esc(prSoc(p).name)})</span>`:''}${p.who?` <span class="mut sml">por ${esc(p.who)}</span>`:''}${pl?(op?txBlock(p.text,'sml'):`<div class="sml mut">${esc(pl.slice(0,140))}${pl.length>140?'…':''}</div>`):''}${pl.length>140||isRich(p.text)?`<button type="button" class="lnk sml" data-a="prExpL" data-id="${esc(p.id)}">${op?'Recolher':'Ler tudo'}</button>`:''}</div>`}).join(''):'<div class="sml mut">Sem pedido registrado. Ore pela vida, pela família e pelo ministério.</div>'}</div></div>`}).join('')}</div>
 <button type="button" class="btn prgo" data-a="prFinish">${ic('check')} Finalizar tempo de oração</button><div class="row" style="justify-content:center">${btn('prCancel','Cancelar sem registrar','','ghost sm')}</div></div>`}
function prPeds(){const all=prOpenL().filter(p=>{const c=cById(p.contactId);return c?prMatch(c,[p])&&prFmatch(p):!prAny()}).sort(prSort),t=hojeD(),g=[['Para hoje',all.filter(p=>prHot(p,t))],['Com data marcada',all.filter(p=>!prHot(p,t)&&p.date&&p.date>t)],['No rodízio',all.filter(p=>!prHot(p,t)&&!(p.date&&p.date>t))]];
 const an=(S.prayers||[]).filter(p=>p.st==='respondido'&&(c=>c?prMatch(c,[p])&&prFmatch(p):!prAny())(cById(p.contactId))).sort((a,b)=>String(b.ans||'').localeCompare(String(a.ans||'')));
 return `<div class="stack"><div class="card">${prFilt()}<div class="sml mut" style="margin-top:8px">${all.length} pedido(s) em aberto</div></div>${g.filter(x=>x[1].length).map(x=>`<div class="card"><h3>${x[0]} (${x[1].length})</h3>${x[1].map(p=>prRow(p,true)).join('')}</div>`).join('')||`<div class="card">${empty('Nenhum pedido em aberto'+(prAny()?' com este filtro':'')+'.')}</div>`}${an.length?`<div class="card"><details class="pran"><summary>Respondidos (${an.length})</summary>${an.slice(0,100).map(p=>prRow(p,true)).join('')}</details></div>`:''}</div>`}
function prAnal(){
 const t=hojeD(),R=U.prr||'30',from=R==='all'?'':addDI(t,1-+R),L=S.praySess||[],inR=L.filter(s=>s.date>=from),mins=a=>a.reduce((x,s)=>x+(s.sec||0)/60,0);
 const wk=(k)=>{const a=addDI(sun0(t),-7*k);return[a,addDI(a,6)]},inW=k=>{const w=wk(k);return L.filter(s=>s.date>=w[0]&&s.date<=w[1])},uniq=a=>new Set(a.flatMap(s=>s.items||[]).map(i=>i.c)).size;
 const nd=7,dias=Array.from({length:nd},(_,i)=>{const d=addDI(t,i-nd+1);return{l:WD[wdOf(d)],v:uniq(L.filter(s=>s.date===d)),c:'#B9D8F0'}});
 const sem=Array.from({length:6},(_,i)=>{const k=5-i,w=wk(k),a=inW(k);return{l:fdm(w[0]),p:uniq(a),m:Math.round(mins(a)),d:new Set(a.map(s=>s.date)).size}});
 const mes=Array.from({length:6},(_,i)=>{const ym=monthKey(5-i),a=L.filter(s=>ymOf(s.date)===ym);return{l:MES[+ym.slice(5)-1],d:new Set(a.map(s=>s.date)).size}});
 const cnt={};inR.forEach(s=>(s.items||[]).forEach(i=>{(cnt[i.c]=cnt[i.c]||new Set()).add(s.date)}));
 const top=Object.keys(cnt).filter(id=>cById(id)).map(id=>({id,v:cnt[id].size})).sort((a,b)=>b.v-a.v||nameOf(a.id).localeCompare(nameOf(b.id))).slice(0,8);
 const keep=U.prf;U.prf=null;const pool=prPool({semPed:devGet('prsem',true)});U.prf=keep;
 const low=pool.slice().sort((a,b)=>((cnt[a.c.id]||{size:0}).size-(cnt[b.c.id]||{size:0}).size)||b.ratio-a.ratio).slice(0,8),okN=pool.filter(x=>x.cnt>=x.need).length;U.prLow=low.map(x=>x.c.id);
 const quem=S.phases.map((p,i)=>({l:p.name,v:Object.keys(cnt).filter(id=>{const c=cById(id);return c&&inPhase(c,p)}).length,c:pc(i)})).filter(x=>x.v);
 const byU=(S.users||[]).map((u,i)=>({l:u,v:Math.round(mins(inR.filter(s=>s.by===u))),c:i?'var(--peach)':'var(--sky)'})).filter(x=>x.v).map(x=>Object.assign(x,{t:minTxt(x.v)}));
 let sq=0;{const ds=new Set(L.map(s=>s.date));let d=ds.has(t)?t:addDI(t,-1);while(ds.has(d)){sq++;d=addDI(d,-1)}}
 const kp=(c,b,l)=>`<div class="kpi" style="--c:var(--${c})"><b>${b}</b><span>${l}</span></div>`,card=(h,b,x='')=>`<div class="card"><h3>${h}</h3>${b}${x}</div>`;
 const none=!L.length;
 return `<div class="stack"><div class="card prhero"><div><div class="h2">${none?'Comece o primeiro tempo de oração':(sq>1?sq+' dias seguidos orando':'Tempo de oração')}</div><div class="mut">${pool.length} parceiro(s) no rodízio · ${prOpenL().length} pedido(s) em aberto · ${prOpenL().filter(p=>prHot(p,t)).length} para hoje</div></div><button type="button" class="btn prgo sm2" data-a="prTab" data-s="orar">${ic('pray')} Orar</button></div>
 <div class="row prrg">${[['7','7 dias'],['30','30 dias'],['90','3 meses'],['365','12 meses'],['all','Tudo']].map(o=>`<button type="button" class="chip chipb ${R===o[0]?'on':''}" style="--c:var(--sky)" data-a="prRange" data-r="${o[0]}">${o[1]}</button>`).join('')}</div>
 <div class="kpis">${kp('mint',minTxt(mins(inR)),'Tempo investido')}${kp('sky',Object.keys(cnt).length,'Parceiros por quem oramos')}${kp('lav',new Set(inR.map(s=>s.date)).size,'Dias com oração')}${kp('sun',okN+' de '+pool.length,'Já no mínimo do período deles')}</div>
 <div class="grid2" style="align-items:start">
 ${card('Parceiros por dia',bars(dias,{h:120,fmt:v=>v||''}))}
 ${card('Parceiros por semana',bars(sem.map(x=>({l:x.l,v:x.p,c:'#CDEBDD'})),{h:120,fmt:v=>v||''}))}
 ${card('Tempo por semana (minutos)',bars(sem.map(x=>({l:x.l,v:x.m,c:'#A8D5BA'})),{h:120,fmt:v=>v||''}),'<div class="sml mut">Cada barra é a semana que começa na data indicada (domingo).</div>')}
 ${card('Dias de oração por semana',bars(sem.map(x=>({l:x.l,v:x.d,c:'#F7E7A9'})),{h:120,fmt:v=>v||''}))}
 ${card('Dias de oração por mês',bars(mes.map(x=>({l:x.l,v:x.d,c:'#D9CCF0'})),{h:120,fmt:v=>v||''}))}
 ${card('Por quem oramos',quem.length?`<div class="row" style="gap:16px">${donut(quem,{center:Object.keys(cnt).length+''})}${legend(quem)}</div>`:empty('Sem registros no período.'),byU.length>1?'<h4 class="fsec" style="margin-top:12px">Tempo de cada um</h4>'+hbars(byU):'')}
 ${card('Mais orados (em dias de oração)',top.length?hbars(top.map((x,i)=>({l:nameOf(x.id),v:x.v,c:'#A8D5BA',a:`data-a="openEnt" data-id="${esc(x.id)}"`}))):empty('Sem registros no período.'))}
 ${card('Menos orados',low.length?low.map(x=>`<div class="li"><div class="grow clk" data-a="openEnt" data-id="${esc(x.c.id)}"><b>${esc(nameOf(x.c.id))}</b><span class="mut sml">${x.last?'Última oração em '+fd(x.last):'Ainda não oramos'}${x.ps.length?' · '+x.ps.length+' pedido(s)':''}</span></div><span class="sml mut" style="flex:none">${(n=>n+(n===1?' dia':' dias'))((cnt[x.c.id]||{size:0}).size)}</span></div>`).join('')+`<div style="margin-top:10px">${btn('prLowGo',ic('pray')+' Orar por estes agora','','')}</div>`:empty('Cadastre pedidos de oração para começar.'))}
 </div></div>`}

/* ---------- ações ---------- */
let WKL=null;const wakeOn=async()=>{try{if(navigator.wakeLock)WKL=await navigator.wakeLock.request('screen')}catch(e){}},wakeOff=()=>{try{WKL&&WKL.release()}catch(e){}WKL=null};
function prBeep(){try{const a=new (window.AudioContext||window.webkitAudioContext)(),g=a.createGain();g.connect(a.destination);g.gain.setValueAtTime(.0001,a.currentTime);[0,.45,.9].forEach((d,i)=>{const o=a.createOscillator();o.type='sine';o.frequency.value=[523,659,784][i];o.connect(g);o.start(a.currentTime+d);o.stop(a.currentTime+d+.4)});g.gain.exponentialRampToValueAtTime(.25,a.currentTime+.05);g.gain.exponentialRampToValueAtTime(.0001,a.currentTime+1.5);setTimeout(()=>a.close(),2200)}catch(e){}try{navigator.vibrate&&navigator.vibrate([200,120,200])}catch(e){}}
function prTickT(){
 if(!U.auth||!S)return;const s=prLive();if(!s)return;const el=prSecs(s),left=s.pl*60-el;
 document.querySelectorAll('.prT').forEach(e=>{e.textContent=mmss(left);e.classList.toggle('ov2',left<0)});const p=document.querySelector('.prP');if(p)p.style.width=Math.min(100,el/(s.pl*60)*100)+'%';
 if(!s.pa&&document.visibilityState==='visible'&&U.view==='oracao'&&left>-600)idleReset();/* não bloquear o app no meio da oração */
 if(left<=0&&!s.bp&&!s.pa){s.bp=1;prPut(s);if(left>-120){prBeep();toast('O tempo terminou. Continue se quiser ou toque em Finalizar.')}}}
if(!window._prTimer)window._prTimer=setInterval(()=>{try{prTickT()}catch(e){}},1000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&U.auth&&S&&prLive()&&U.view==='oracao')wakeOn()});
Object.assign(A,{
 prOpen(){U.view='oracao';U.prt=prLive()?'orar':'analise';U.cid=null;U.chid=null;U.kid=null;U.q='';U.prOnly=null;render();scrollTo(0,0)},
 prBack(){U.view='contatos';render();scrollTo(0,0)},
 prTab(d){U.prt=d.s;if(d.s!=='orar')U.prOnly=null;render();scrollTo(0,0)},
 prRange(d){U.prr=d.r;render()},
 prfClear(){U.prf=null;render()},prOnlyX(){U.prOnly=null;render()},
 prMin(d){U.prm=+d.m;devSet('prm',U.prm);render()},
 prCust(){const i=$('#prnum');if(i){i.focus();i.select()}},
 prLowGo(){U.prf=null;U.prOnly=(U.prLow||[]).slice();U.prt='orar';render();scrollTo(0,0)},
 prStart(){if(prLive()){render();return}
  const i=$('#prnum'),m=Math.min(600,Math.max(1,Math.round(+(i?i.value:U.prm))||0));if(!m){toast('Escolha o tempo de oração.');return}U.prm=m;devSet('prm',m);
  const items=prDraw(U.prOnly?Math.max(U.prOnly.length,prQt(m)):prQt(m),prO());if(!items.length){toast('Nenhum parceiro para orar.');return}
  prPut({st:Date.now(),pl:m,pd:0,pa:0,items,by:me(),o:prO()});U.pro={};wakeOn();render();scrollTo(0,0)},
 prPause(){const s=prLive();if(!s)return;if(s.pa){s.pd=(s.pd||0)+(Date.now()-s.pa);s.pa=0;wakeOn()}else{s.pa=Date.now();wakeOff()}prPut(s);render()},
 prMore(){const s=prLive();if(!s)return;const n=prDraw(3,Object.assign({},s.o||prO(),{only:null,skip:s.items.map(i=>i.c)})).slice(0,Math.max(3,0));if(!n.length){toast('Todos os parceiros já estão na lista.');return}s.items=s.items.concat(n);prPut(s);render();toast(n.length+' parceiro(s) a mais.')},
 prTick(d){const s=prLive();if(!s)return;const i=s.items.find(x=>x.c===d.id);if(!i)return;i.d=i.d?0:1;prPut(s);render()},
 prExpL(d){U.pro=U.pro||{};U.pro['l'+d.id]=!U.pro['l'+d.id];render()},
 prCancel(){ask('Cancelar este tempo de oração? Nada será registrado.',()=>{prPut(null);wakeOff();render()})},
 prFinish(){const s=prLive();if(!s)return;const dn=s.items.filter(i=>i.d&&cById(i.c));
  const go=()=>{const d0=new Date(s.st),date=iso(d0),time=z(d0.getHours())+':'+z(d0.getMinutes()),sid='ps'+uid(),sec=prSecs(s);
   psL().push({id:sid,date,start:time,pl:s.pl,sec,by:s.by||me(),n:s.items.length,items:dn.map(i=>({c:i.c,p:i.p}))});
   dn.forEach(i=>{const ps=i.p.map(id=>(S.prayers||[]).find(p=>p.id===id)).filter(Boolean);
    S.history.push({id:uid(),contactId:i.c,date,time,type:'Oração',purpose:'',by:s.by||me(),desc:ps.length?'Oramos por estes motivos:\n'+ps.map(p=>'• '+(p.title||'Pedido')+(prSoc(p)?' ('+prSoc(p).name+')':'')+(p.who?', por '+p.who:'')).join('\n'):'Oramos pela vida, pela família e pelo ministério.',result:'Concluído',modo:'online',presencial:false,pray:sid,prs:i.p})});
   prPut(null);wakeOff();U.prOnly=null;U.prt='analise';commit();scrollTo(0,0);toast(dn.length?'Registrado no histórico de '+dn.length+' parceiro(s).':'Tempo de oração registrado.')};
  if(!dn.length)dlgOpts('Ninguém foi marcado','Só entram no histórico os parceiros marcados. Guardar apenas o tempo de oração?',[['Guardar o tempo',go,'']]);else go()}});
Object.assign(C,{prpp(el){devSet('prpp',+el.value);render()},prsem(el){devSet('prsem',el.checked);render()}});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='prnum'){const m=Math.min(600,Math.max(0,Math.round(+e.target.value||0)));if(m){U.prm=m;devSet('prm',m);document.querySelectorAll('.prch button').forEach(b=>b.classList.toggle('on',b.dataset.m?+b.dataset.m===m:![15,30,45,60].includes(m)));const q=$('#prqt'),p=prPool(prO());if(q)q.textContent='O Elo vai sortear '+Math.max(p.filter(x=>x.hot.length&&!x.today).length,Math.min(p.length,prQt(m)))+' de '+p.length+' parceiro(s)'}}});
document.addEventListener('focusin',e=>{if(e.target&&e.target.id==='prnum')setTimeout(()=>e.target.select(),0)});

/* ---------- 17 · Subir informação da reunião (CSV elo-reuniao-2) ---------- */
const MT_COLS='registro,titulo,texto,tipo,grau,proposito,frente,data,hora,duracao_min,prazo,responsavel,com_quem,origem'.split(',');
const MT_EV=['Zoom','Visita','Reunião','Culto','Outro'];
/* leitor de CSV que respeita aspas e quebras de linha dentro das células */
function mtCsv(t){t=String(t||'').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');const L=t.split('\n')[0]||'',sep=(L.match(/;/g)||[]).length>(L.match(/,/g)||[]).length?';':',';
 const R=[];let r=[],c='',q=false,i=0;for(;i<t.length;i++){const x=t[i];
  if(q){if(x==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=x}
  else if(x==='"'&&c==='')q=true;else if(x===sep){r.push(c);c=''}else if(x==='\n'){r.push(c.replace(/\r$/,''));R.push(r);r=[];c=''}else c+=x}
 if(q)throw Error('O arquivo parece cortado: há aspas abertas no fim. Baixe de novo o CSV.');
 if(c!==''||r.length){r.push(c.replace(/\r$/,''));R.push(r)}return R.filter(x=>x.some(y=>y.trim()))}
const mtDate=s=>{s=String(s||'').trim();let m=/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/.exec(s),y,mo,d;if(m)[y,mo,d]=[+m[3],+m[2],+m[1]];else if(m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s))[y,mo,d]=[+m[1],+m[2],+m[3]];else return '';const x=new Date(y,mo-1,d,12);return x.getMonth()===mo-1&&x.getDate()===d?iso(x):''};
const mtBday=s=>{const f=mtDate(s);if(f)return f;const m=/^\s*(\d{1,2})[\/.\-](\d{1,2})\s*$/.exec(String(s||''));return m?mtDate(m[1]+'/'+m[2]+'/'+NOY):''};
const mtTime=s=>{const m=/^\s*(\d{1,2})[:hH](\d{2})?/.exec(String(s||''));return m&&+m[1]<24&&+(m[2]||0)<60?z(+m[1])+':'+(m[2]||'00'):''};
const mtHash=s=>{let h=5381;s=String(s);for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return(h>>>0).toString(36)};
const mtMd=t=>mdLooks(t)?TXM+mdNorm(t):t;
const mtIn=(L,v)=>(L||[]).find(x=>nrmG(x)===nrmG(v));
/* textos iguais aos campos que a importação grava; servem para saber se alguém editou depois */
const MT_F={h:['contactId','date','time','type','purpose','by','desc'],t:['contactId','type','purpose','frente','date','time','dur','resp','desc'],e:['title','kind','contactId','churchId','frente','date','time','dur','notes'],p:['title','text','contactId','socId','who','grau','date','time']};
/* 17.2: título e mensagem entram na conta só quando existem, para as tarefas antigas não parecerem editadas */
const mtSig=(k,o)=>mtHash(JSON.stringify((k==='t'&&(o.title||o.msg)?MT_F.t.concat('title','msg'):k==='h'&&o.title?MT_F.h.concat('title'):MT_F[k]).map(f=>o[f]===undefined||o[f]===null?'':String(o[f]))));
function mtFind(name,o={}){/* só nome igual (sem acento e maiúsculas); o resto filtra quando há mais de um */
 const n=nrmG(name).replace(/^(rev|pr|pastor|reverendo|dona|sr|sra)\.?\s+/,'').trim();if(!n)return[];
 const ck=x=>o.ch?x.replace(/^igreja presbiteriana\b/,'ip').replace(/\bd[oae]s?\b/g,' ').replace(/\s+/g,' ').trim():x,n1=ck(n),same=x=>ck(nrmG(x).replace(/^(rev|pr|pastor|reverendo|dona|sr|sra)\.?\s+/,'').trim())===n1;
 let L=(o.ch?S.churches:o.pp?S.contacts:allEnts()).filter(c=>same(c.nome||c.name));
 [['ig',o.ig],['ci',o.ci],['es',o.es]].forEach(([k,v])=>{if(!v||L.length<2)return;const M=L.filter(c=>{const l=prLoc(c);return k==='ig'?nrmG((chById(l.ig)||{}).name)===nrmG(v):nrmG(l[k])===nrmG(v)});if(M.length)L=M});return L}
function mtLoad(txt,file){
 const R=mtCsv(txt);if(!R.length)throw Error('O arquivo está vazio.');
 const hd=R[0].map(x=>nrmG(x).trim()).map(x=>x==='canal'?'tipo':x),miss=MT_COLS.filter(c=>!hd.includes(c));
 if(miss.length)throw Error(hd.includes('registro')?'Este arquivo é de um formato antigo ou incompleto (falta: '+miss.join(', ')+'). Gere de novo com as instruções atuais.':'Este não é um arquivo de reunião do Elo.');
 const rows=R.slice(1).map(r=>{const o={};MT_COLS.concat('mensagem','repetir').forEach(c=>{const j=hd.indexOf(c);o[c]=j<0?'':String(r[j]||'').trim()});o.reg=nrmG(o.registro).toUpperCase();return o});
 const id={};rows.filter(r=>r.reg==='IDENTIFICACAO').forEach(r=>id[nrmG(r.titulo)]=r.texto);
 ['igreja','cidade','estado'].forEach(k=>{if(id[k])id[k]=id[k].replace(/^a confirmar\s*:?\s*/i,'')});
 if(!/^elo-reuniao-[23]$/.test(id.formato||''))throw Error('Formato não reconhecido ('+(id.formato||'sem a linha “formato”')+'). O Elo espera elo-reuniao-3 (o elo-reuniao-2 também serve).');
 if(!id.contato_principal)throw Error('O arquivo não diz quem é o contato principal.');
 if(!mtDate(id.data_reuniao))throw Error('A data da reunião está vazia ou inválida.');
 const loc={ig:id.igreja,ci:id.cidade,es:id.estado},isC=/igreja/.test(nrmG(id.tipo_contato));
 const M={file,id,cod:id.codigo_reuniao||mtDate(id.data_reuniao)+'_'+nrmG(id.contato_principal).replace(/[^a-z0-9]+/g,'-'),isC,date:mtDate(id.data_reuniao),time:mtTime(id.hora_reuniao),rows,it:[],warn:[]};
 const pf=mtFind(id.contato_principal,Object.assign({ch:isC,pp:!isC},isC?{ci:loc.ci,es:loc.es}:loc)),cf=isC?pf:(id.igreja?mtFind(id.igreja,{ch:true,ci:loc.ci,es:loc.es}):[]);
 M.pn=pf.length;M.cn=cf.length;M.p=pf.length===1?pf[0].id:'';M.c=isC?M.p:cf.length===1?cf[0].id:(M.p&&cById(M.p).igrejaId)||'';M.ig=isC?id.contato_principal:id.igreja;
 const pr=nrmG(id.contato_principal),ig=nrmG(M.ig||'');
 const who=(s)=>{s=String(s||'').trim();const n=nrmG(s);if(!n||n===pr)return['@p',''];if(ig&&n===ig)return['@c',''];
  const ch=M.c&&chById(M.c),so=ch&&(ch.societies||[]).find(x=>nrmG(x.name)===n||n===nrmG(x.name+' da '+ch.name));if(so)return['@c','',so.id];
  const f=mtFind(s,loc);return f.length===1?[f[0].id,'']:['@p',s]};
 const sec=(L)=>L.map(r=>'## '+r.titulo+'\n\n'+r.texto).join('\n\n'),rs=rows.filter(r=>r.reg==='RESUMO'),rl=rows.filter(r=>r.reg==='RELATORIO'),sg=rows.filter(r=>r.reg==='SUGESTAO');
 const info=[['Participantes',id.participantes],['Local',id.local],['Modalidade',id.modalidade]].filter(x=>x[1]);
 const md=[info.map(x=>'**'+x[0]+':** '+x[1]).join('\n'),rs.length?'# Resumo\n\n'+rs.map(r=>'- **'+r.titulo+':** '+r.texto.replace(/\n+/g,' ')).join('\n'):'',rl.length?'# Relatório\n\n'+sec(rl):'',sg.length?'# Sugestões da IA\n\n'+sg.map(r=>'- **'+r.titulo+(r.com_quem?' ('+r.com_quem+')':'')+':** '+r.texto.replace(/\n+/g,' ')).join('\n'):''].filter(Boolean).join('\n\n');
 const modo=/presenc/.test(nrmG(id.modalidade))?'presencial':'online';
 M.it.push({k:'h',key:'h',on:true,w:'@p',v:{title:id.titulo_registro||(id.tipo_registro||'Encontro')+' com '+id.contato_principal,date:M.date,time:M.time,type:id.tipo_registro||'Encontro',purpose:mtIn(S.purposes,id.proposito)||id.proposito||'',by:mtIn(S.users,id.quem_conversou)||id.quem_conversou||me(),desc:TXM+md,result:'Concluído',modo,presencial:modo==='presencial'}});
 const seen={},ky=(a,r)=>{let k=a+':'+mtHash(nrmG(r.titulo));seen[k]=(seen[k]||0)+1;return seen[k]>1?k+'-'+seen[k]:k};
 rows.filter(r=>r.reg==='TAREFA').forEach(r=>{const w=who(r.com_quem),ev=mtIn(MT_EV,r.tipo),fr=(S.frentes||[]).find(f=>nrmG(f.name)===nrmG(r.frente))||(/expans|novos parceiros/.test(nrmG(r.frente))&&(S.frentes||[]).find(f=>/expans|novos parceiros/.test(nrmG(f.name))))||frById('fr_outros')||{},sp=r.mensagem?{text:r.texto,msg:r.mensagem}:msgSplit(r.texto),dt=mtDate(r.data),pz=mtDate(r.prazo),un=[];
  const v={title:r.titulo,text:sp.text,msg:sp.msg,type:ev?ev:(mtIn(S.taskTypes,r.tipo)||''),purpose:mtIn(S.purposes,r.proposito)||'',frente:fr.id||'fr_outros',date:dt||pz||'',time:mtTime(r.hora),dur:Math.max(5,+r.duracao_min||(ev?60:durOf(r.tipo))||15),resp:mtIn(S.responsaveis,r.responsavel)||r.responsavel||me(),pz,com:w[1],org:r.origem};
  if(!v.type){un.push('canal “'+(r.tipo||'vazio')+'”');v.type=mtIn(S.taskTypes,'A Fazer')||S.taskTypes[0]}if(!v.purpose){if(r.proposito)un.push('propósito “'+r.proposito+'”');v.purpose=mtIn(S.purposes,'Pessoal/Outros')||S.purposes[0]}if(r.frente&&nrmG(fr.name)!==nrmG(r.frente)&&!(/expans|novos parceiros/.test(nrmG(r.frente))&&/expans|novos parceiros/.test(nrmG(fr.name))))un.push('frente “'+r.frente+'”');
  const rp=repParse(r.repetir,v.date);if(rp&&v.date)v.date=repFirst(rp,v.date);
  M.it.push({k:'t',key:ky('t',r),on:!!v.date,w:w[0],soc:w[2],v,un,auto:!v.time,rep:rp||null,rbad:rp===undefined?r.repetir:''})});
 rows.filter(r=>r.reg==='RESOLVIDA').forEach(r=>{const w=who(r.com_quem);M.it.push({k:'r',key:ky('r',r),w:w[0],v:{title:r.titulo,text:r.texto,com:w[1],org:r.origem,key:'t:'+mtHash(nrmG(r.titulo))}})});
 rows.filter(r=>r.reg==='ASSUNTO').forEach(r=>{const w=who(r.com_quem);M.it.push({k:'a',key:ky('a',r),on:true,w:w[0],v:{title:r.titulo,text:r.texto,msg:r.mensagem,date:mtDate(r.data),com:w[1]},rep:repParse(r.repetir,mtDate(r.data)||M.date)||null,rbad:repParse(r.repetir,mtDate(r.data)||M.date)===undefined?r.repetir:''})});
 rows.filter(r=>r.reg==='ORACAO').forEach(r=>{const w=who(r.com_quem),tp=nrmG(r.tipo),v={title:r.titulo,text:r.texto,grau:mtIn(PR_G,r.grau)||'Importante',date:mtDate(r.data),time:mtTime(r.hora),who:w[1]};
  M.it.push({k:'p',key:ky('p',r),on:true,w:w[0],soc:w[2]||'',v,md:/^atual/.test(tp)?'upd':/^resp/.test(tp)?'ans':'new',lk:''})});
 rows.filter(r=>r.reg==='CADASTRO').forEach(r=>{const w=who(r.com_quem);M.it.push({k:'c',key:ky('c',r),w:w[0],v:{label:r.titulo,val:r.texto,com:w[1],who:w[0]==='@p'&&!w[1]||w[0]==='@c'?'':r.com_quem}})});
 mtPrev(M);return M}
/* o que já foi trazido deste mesmo arquivo */
const mtColl=k=>({h:S.history,t:S.tasks,e:S.events,p:S.prayers||[]})[k];
function mtOld(M,i){
 if(i.k==='a'){for(const c of allEnts()){const L=(c.assuntos||[]).filter(x=>x.cod===M.cod),r=L.find(x=>x.cok===i.key);if(r)return{k:'a',r,c:c.id}}return null}
 if(i.k==='r'){const h=S.history.find(x=>x.cod===M.cod&&x.cok===i.key);return h?{k:'h',r:h}:null}
 const ks=i.k==='t'?['t','e','h']:i.k==='c'?[]:[i.k];for(const k of ks){const r=(mtColl(k)||[]).find(x=>x.cod===M.cod&&x.cok===i.key);if(r)return{k,r}}
 /* mesmo título com outra grafia (Thales / Tales): é a mesma tarefa */
 if(i.k==='t'||i.k==='p'){const us=new Set(M.it.map(x=>x.key)),nm=(k,r)=>k==='t'?tkTitle(r):r.title;for(const k of ks){if(k==='h')continue;const r=(mtColl(k)||[]).find(x=>x.cod===M.cod&&x.cok&&!us.has(x.cok)&&mtLike(nm(k,x),i.v.title));if(r)return{k,r}}}
 return null}
function mtPrev(M){M.dup=[...S.history,...S.tasks,...S.events,...(S.prayers||[])].some(x=>x.cod===M.cod);
 M.it.forEach(i=>{const o=mtOld(M,i);i.old=o;
  if(i.k==='a'){if(o){if(!i.rep&&o.r.rep)i.rep=PJ(o.r.rep);i.ed=o.r.coh!==asSig(o.r);i.on=!i.ed;i.w=o.c}return}
  if(i.k==='r'){if(o){i.dn=true;i.on=false;return}const x=mtRes(M,i);i.op=x.op.map(t=>t.id);i.dn=x.dn;i.tk=x.hit?x.hit.id:'';i.on=!!x.hit;return}
  if(o){const dn=i.k==='t'&&(o.k==='h'||o.r.done);i.ed=o.r.coh!==mtSig(o.k,o.r);i.dn=dn;i.on=!dn&&!i.ed;
   if(i.ed&&!dn&&o.k==='t'){const s=tkS(o.r),f={};if(i.v.msg&&!s.msg)f.msg='mensagem pronta';if(i.v.text&&!s.desc)f.desc='descrição';if(i.rep&&!o.r.ser)f.rep='repetição';i.fl=Object.keys(f).length?f:null;i.fo=!!i.fl}
   if(!dn&&i.k!=='h')i.w=o.r.contactId||o.r.churchId||i.w}});}
const mtWho=(M,w)=>w==='@p'?M.p:w==='@c'?M.c:w;
const mtNm=(M,w)=>{const id=mtWho(M,w);return id==='+'?(w==='@c'?M.ig:M.id.contato_principal)+' (novo)':id?nameOf(id):'escolher'};
/* campo da ficha com aquele nome */
function mtField(c,label){const ch=isCh(c),fs=ch?S.fieldsIgr:S.fields,n=nrmG(label).trim();const al=ch?{telefone:'tels',cidade:'city',estado:'state',nome:'name',endereco:'address'}:{conjuge:'conjuge',esposa:'conjuge',esposo:'conjuge',marido:'conjuge',aniversario:'aniv','data de nascimento':'aniv',nascimento:'aniv','aniversario do conjuge':'anivConjuge','aniversario de casamento':'anivCasamento',casamento:'anivCasamento',filhos:'filhos',filho:'filhos',filha:'filhos',interesses:'interesses',email:'email','e-mail':'email',profissao:'profissao',telefone:'tels',whatsapp:'tels'};
 const all=Object.keys(fs||{}).flatMap(t=>fs[t]||[]);return all.find(f=>nrmG(f.label)===n)||all.find(f=>f.k===al[n])||(al[n]&&['conjuge','filhos','aniv','anivConjuge','anivCasamento','interesses'].includes(al[n])&&!ch?{k:al[n],label,type:/^aniv/.test(al[n])?'date':al[n]==='filhos'?'filhos':'text'}:null)}
function mtSheet(){
 const M=U.mt,d=$('#modal');if(!M)return;mtCalc(M);const y=(d.querySelector('.sheet')||{}).scrollTop||0;
 const ents=allEnts().slice().sort(byPn),chs=S.churches.slice().sort(byNm);
 const opE=(v,L,x='')=>`<option value="">Escolher…</option>${x}${L.map(c=>`<option value="${esc(c.id)}"${c.id===v?' selected':''}>${esc(c.nome||c.name)}${isCh(c)?' ('+esc([c.city,c.state].filter(Boolean).join('/')||'igreja')+')':c.igrejaId&&chById(c.igrejaId)?' ('+esc(chById(c.igrejaId).name)+')':''}</option>`).join('')}`;
 const wSel=(i,n)=>{const sp=['@p'].concat(M.isC||!M.ig?[]:['@c']);return `<select data-c="mtF" data-i="${n}" data-f="w" aria-label="De quem é">${sp.map(s=>`<option value="${s}"${i.w===s?' selected':''}>${esc(mtNm(M,s)==='escolher'?(s==='@p'?M.id.contato_principal:M.ig):mtNm(M,s))}</option>`).join('')}${ents.map(c=>`<option value="${esc(c.id)}"${i.w===c.id?' selected':''}>${esc(c.nome||c.name)}</option>`).join('')}</select>`};
 const sel=(n,f,L,v)=>`<select data-c="mtF" data-i="${n}" data-f="${f}">${(L.some(o=>(o.v??o)===v)?L:[v].concat(L)).map(o=>`<option value="${esc(o.v??o)}"${(o.v??o)===v?' selected':''}>${esc(o.l??o)}</option>`).join('')}</select>`,inp=(n,f,t,v,x='')=>`<input type="${t}" data-c="mtF" data-i="${n}" data-f="${f}" value="${esc(v)}" ${x}>`;
 const st=i=>i.dn?'<div class="note sml">Já concluída no Elo. Não será mexida.</div>':i.old?`<div class="sml ${i.ed?'mtw':'mut'}">${i.ed?'Já está no Elo e foi editado depois. Desmarcado, o que você escreveu fica como está. Se marcar, o texto do arquivo substitui o que está lá.':'Já está no Elo. Será atualizado, sem duplicar.'}</div>${i.fl&&!i.on?`<label class="chk sml"><input type="checkbox" data-c="mtFo" data-i="${M.it.indexOf(i)}"${i.fo?' checked':''}> <span>Acrescentar só o que falta: ${esc(Object.values(i.fl).join(', '))}</span></label>`:''}`:'';
 const lb=(t,h)=>`<label class="mtl"><small>${t}</small>${h}</label>`,ms=v=>v.msg?`<details><summary class="sml">Ver a mensagem pronta</summary><div class="tkmt sml">${esc(v.msg)}</div></details>`:'';
 const row=(i,n,h,b)=>`<div class="mti${i.on?'':' off'}"><label class="chk mtk"><input type="checkbox" data-c="mtOn" data-i="${n}"${i.on?' checked':''}${i.dn?' disabled':''} aria-label="Trazer"></label><div class="grow">${h}${st(i)}${b}</div></div>`;
 const by=k=>M.it.map((i,n)=>[i,n]).filter(x=>x[0].k===k);
 const hi=M.it[0],T=by('t'),P=by('p'),Cd=by('c'),As=by('a'),Rs=by('r');
 d.innerHTML=`<div class="ov"></div><div class="sheet mts"><div class="sh-h"><b>Informação da reunião</b><button type="button" class="ib sm" data-a="mtClose" aria-label="Fechar">${ic('x')}</button></div>
 <div class="sml mut" style="margin-bottom:8px">${esc(M.file||'')} · reunião de ${fd(M.date)}${M.time?' às '+M.time:''}. Nada é gravado antes de você tocar em Salvar no Elo.</div>
 ${M.dup?'<div class="note" style="margin-bottom:8px">Esta reunião já foi trazida antes. O que estiver marcado será atualizado no lugar, sem duplicar.</div>':''}
 <div class="mtb"><h4 class="fsec">De quem é</h4><div class="fgrid"><div class="fld"><label>${M.isC?'Igreja':'Contato'}: ${esc(M.id.contato_principal)}</label><select data-c="mtP" data-f="p">${opE(M.p,M.isC?chs:pplAZ(),`<option value="+"${M.p==='+'?' selected':''}>+ Criar “${esc(M.id.contato_principal)}”</option>`)}</select>${M.pn===1&&M.p!=='+'?'':`<div class="sml ${M.p?'mut':'mtw'}">${M.pn>1?'Há '+M.pn+' com este nome. Escolha o certo.':M.p?'':'Não achei este nome no Elo. Escolha quem é ou crie.'}${M.pn||M.isC?'':(L=>L.length?' Parecido(s): '+esc(L.join(', '))+'.':'')(S.contacts.filter(x=>nmSame(x.nome,M.id.contato_principal)).map(x=>x.nome+(chById(x.igrejaId)?' ('+chById(x.igrejaId).name+')':'')).slice(0,4))}</div>`}</div>
 ${!M.isC&&M.ig?`<div class="fld"><label>Igreja: ${esc(M.ig)}</label><select data-c="mtP" data-f="c">${opE(M.c,chs,`<option value="+"${M.c==='+'?' selected':''}>+ Criar “${esc(M.ig)}”</option>`)}</select>${M.c?'':'<div class="sml mtw">Não achei esta igreja no Elo. Escolha, crie ou deixe em branco.</div>'}</div>`:''}</div></div>
 <div class="mtb"><h4 class="fsec">Relatório, vai para o Histórico</h4>${row(hi,0,`${mte(0,'title',hi.v.title,{b:1,one:1,l:'Título do registro'})}<div class="sml mut">${esc(hi.v.type)} em ${fd(hi.v.date)}</div>`,M.hed?`<textarea data-rte="1" rows="10" data-mt="0" data-f="desc">${esc(hi.v.desc)}</textarea><button type="button" class="btn soft sm" style="margin-top:6px" data-a="mtHed">Pronto</button>`:`<details><summary class="sml">Ver o texto</summary><div class="mtx">${txHtml(hi.v.desc)}</div></details><button type="button" class="btn ghost sm" style="margin-top:4px" data-a="mtHed">${ic('edit')} Editar o texto</button>`)}</div>
 ${T.length?`<div class="mtb"><h4 class="fsec">Tarefas e compromissos (${T.length}), vão para a Agenda</h4>${T.map(([i,n])=>{const v=i.v,ev=MT_EV.includes(v.type);return row(i,n,i.dn?`<b>${esc(v.title)}</b>`:`${mte(n,'title',v.title,{b:1,one:1,l:'Título da tarefa'})}${mte(n,'text',v.text,{l:'Descrição',p:'Descrição (opcional)'})}<details${v.msg&&i.mo?' open':''}><summary class="sml">${v.msg?'Mensagem pronta (ver e editar)':'Escrever mensagem pronta'}</summary>${mte(n,'msg',v.msg,{l:'Mensagem pronta',p:'Só o texto a enviar'})}</details>${v.com?mteL('Com',mte(n,'com',v.com,{one:1,l:'Com quem'})):''}`+`${i.un&&i.un.length?`<div class="sml mtw">Não existe no Elo: ${esc(i.un.join(', '))}. Confira a escolha abaixo.</div>`:''}${v.date?'':'<div class="sml mtw">Sem data no arquivo. Preencha para poder trazer.</div>'}`,
  `<div class="mtg">${lb('Parceiro',wSel(i,n))}${lb('Frente (objetivo maior)',sel(n,'frente',frOpts(),v.frente))}${lb('Responsável',sel(n,'resp',respOpts(),v.resp))}${lb('Canal',sel(n,'type',S.taskTypes.concat(MT_EV.filter(x=>!S.taskTypes.includes(x))),v.type))}${lb('Propósito (o que fazer)',sel(n,'purpose',S.purposes,v.purpose))}${lb('Dia',inp(n,'date','date',v.date))}${lb('Hora',inp(n,'time','time',v.time))}<div class="mtl"><small>Repetir</small>${mtRepB(i,n)}</div></div><div class="sml mut">${ev?'Compromisso':'Tarefa'} · ${v.dur} min${v.pz?' · prazo '+fd(v.pz):''}${v.time?'':' · sem hora: entra no primeiro horário livre'}</div>`)}).join('')}</div>`:''}
 ${Rs.length?`<div class="mtb"><h4 class="fsec">Tarefas que já podem ser concluídas (${Rs.length})</h4><div class="sml mut" style="margin-bottom:4px">A resposta veio nesta reunião. O que estiver marcado será concluído ao salvar.</div>${Rs.map(([i,n])=>{const v=i.v,L=(i.op||[]).map(id=>S.tasks.find(t=>t.id===id)).filter(t=>t&&!t.done),t=L.find(x=>x.id===i.tk);return row(i,n,`<b>${t?'Concluir: '+esc(tkTitle(t)):esc(v.title)}</b>`,`${i.dn?(v.text?`<div class="sml">Motivo: ${esc(v.text)}</div>`:''):mteL('Motivo',mte(n,'text',v.text,{l:'Motivo',p:'Motivo (opcional)'}))}${i.dn?'':`${t?`<div class="sml mut">${esc(nameOf(t.contactId))} · ${fd(t.date)}</div>`:'<div class="sml mtw">Não achei esta tarefa em aberto no Elo. Ela pode já ter saído. Se quiser, escolha qual é.</div>'}${L.length?`<select data-c="mtF" data-i="${n}" data-f="tk" aria-label="Qual tarefa"><option value="">Nenhuma</option>${L.map(x=>`<option value="${esc(x.id)}"${x.id===i.tk?' selected':''}>${esc(nameOf(x.contactId)+': '+tkTitle(x))}</option>`).join('')}</select>`:''}`}`)}).join('')}</div>`:''}
 ${As.length?`<div class="mtb"><h4 class="fsec">Assuntos para retomar (${As.length}), para as próximas conversas</h4><div class="sml mut" style="margin-bottom:4px">Ficam na ficha, em Parceria. O Elo usa um de cada vez na tarefa de Manter contato. Em Repetir, escolha de quanto em quanto tempo o assunto volta.</div>${As.map(([i,n])=>{const v=i.v,rs=mtRs(i);return row(i,n,mte(n,'title',v.title,{b:1,one:1,l:'Assunto'})+mte(n,'text',v.text,{l:'Contexto',p:'Contexto (opcional)'}),rs?'<div class="sml mtw">Reservado: fica guardado, mas nunca entra em mensagem.</div>':`${lb('Pergunta pronta',`${mte(n,'msg',v.msg,{l:'Pergunta pronta',p:'Pergunta que entra na mensagem'})}`)}<div class="mtg">${lb('Retomar a partir de (opcional)',inp(n,'date','date',v.date))}${lb('De quem',wSel(i,n))}${mtAsB(i,n)}</div>`)}).join('')}</div>`:''}
 ${P.length?`<div class="mtb"><h4 class="fsec">Pedidos de oração (${P.length})</h4>${P.map(([i,n])=>{const v=i.v,op=prOpenL().filter(p=>{const w=mtWho(M,i.w);return p.contactId===w||p.contactId===M.p||p.contactId===M.c});return row(i,n,mte(n,'title',v.title,{b:1,one:1,l:'Pedido'})+mte(n,'text',v.text,{l:'Detalhes',p:'Detalhes (opcional)'})+mteL('Por quem orar',mte(n,'who',v.who,{one:1,l:'Por quem orar',p:'Se for outra pessoa (opcional)'})),
  `${i.md!=='new'?`<div class="sml">${i.md==='ans'?'O arquivo diz que foi respondido':'É a atualização de um pedido'}. Ligar ao pedido: <select data-c="mtF" data-i="${n}" data-f="lk"><option value="">Guardar como pedido ${i.md==='ans'?'respondido novo':'novo'}</option>${op.map(p=>`<option value="${esc(p.id)}"${i.lk===p.id?' selected':''}>${esc(p.title)}</option>`).join('')}</select></div>`:''}<div class="mtg">${sel(n,'grau',PR_G,v.grau)}${inp(n,'date','date',v.date)}${wSel(i,n)}</div>`)}).join('')}</div>`:''}
 ${Cd.length?`<div class="mtb"><h4 class="fsec">Dados para a ficha (${Cd.length})</h4>${Cd.map(([i,n])=>{const o=i.o;if(i.on===undefined)i.on=o.mode==='fill'||o.mode==='kids'||o.mode==='note';const val=i.v.val;if(o.mode==='same')return `<div class="mti off"><label class="chk mtk"><input type="checkbox" disabled></label><div class="grow"><b>${esc(i.v.label)}</b><div class="sml mut">${esc(i.v.val)}: já está igual na ficha.</div></div></div>`;
  return row(i,n,`<b>${esc(i.v.label)}</b>`,`${mte(n,'val',val,{l:i.v.label})}${o.mode==='kids'?mtKids(o,n):''}${o.mode==='fill'&&o.sp?mtAskP(o.sp):''}${o.mode==='diff'?`<div class="sml mtw">Na ficha está: ${esc(txPlain(o.cur))}. Só marque se quiser trocar.${o.f&&o.f.k==='conjuge'&&W.contacts.some(x=>nrmG(x.nome)===nrmG(o.val))?' Já existe um cadastro com esse nome: se marcar, entra como pessoa nova.':''}</div>`:o.mode==='note'?'<div class="sml mut">Não há um campo certo para isto. Será acrescentado no fim das Notas.</div>':''}<div class="sml mut">Ficha de ${esc(mtLab(M,i))}</div>`)}).join('')}</div>`:''}
 <div class="sh-f">${M.p?'':'<span class="sml mtw">Escolha primeiro de quem é.</span>'}<span class="sp"></span><button type="button" class="btn ghost" data-a="mtClose">Cancelar</button><button type="button" class="btn" data-a="mtSave"${M.p?'':' disabled'}>Salvar no Elo</button></div></div>`;
 d.classList.add('on');const sh=d.querySelector('.sheet');if(sh)sh.scrollTop=y}
C.mtOn=el=>{const i=U.mt.it[+el.dataset.i];i.on=el.checked;el.closest('.mti').classList.toggle('off',!el.checked);if(i.fl)mtSheet()};
C.mtP=el=>{const M=U.mt;M[el.dataset.f]=el.value;if(M.isC&&el.dataset.f==='p')M.c=el.value;if(el.dataset.f==='p'&&!M.isC&&el.value&&el.value!=='+'&&!M.c)M.c=cById(el.value).igrejaId||'';M.it.forEach(i=>{if(i.k==='c')i.on=undefined});M.kc={};M.kr={};mtSheet()};
C.mtFo=el=>{U.mt.it[+el.dataset.i].fo=el.checked};
C.mtF=el=>{const i=U.mt.it[+el.dataset.i],f=el.dataset.f;if(f==='w'){i.w=el.value;i.soc='';if(i.k==='c')i.on=undefined}else if(f==='lk'){i.lk=el.value;return}else if(f==='tk'){i.tk=el.value;i.on=!!el.value}else if(f==='msg'){i.v.msg=el.value.trim();return}else{const was=i.v.date;i.v[f]=el.value;i.te=1;if(f==='date'&&!was&&el.value)i.on=true}mtSheet()};
/* prazo e responsável entram antes da mensagem pronta, para ela poder ser copiada até o fim */
function mtDesc(L,tx,ex){const i=String(tx||'').search(/(?:^|\n)[*_#\s]*(mensagem pronta|roteiro da liga[cç][aã]o)\s*[*_]*:/i);return (i<0?L.concat(tx,ex):L.concat(tx.slice(0,i).trim(),ex,tx.slice(i).trim())).filter(Boolean).join('\n\n')}
function mtSave(){
 const M=U.mt;if(!M||!M.p)return;if(mtPend(M)){toast('Escolha se é a mesma pessoa nos nomes parecidos, em “Dados para a ficha”.');const x=document.querySelector('#modal .mtk2 .mtw,#modal .mti .mtw+select');if(x)x.scrollIntoView({block:'center'});return}const base={fotos:[],groups:[],notas:'',userStatus:(S.userStatuses||[])[0]||'',pais:'Brasil',tipos:[],fase:(S.phases.find(p=>!p.partner)||{}).id},n={h:0,t:0,e:0,p:0,c:0,u:0};
 const newCh=nm=>{const c={id:'c'+uid(),name:nm,city:M.id.cidade||'',state:M.id.estado||'',pais:'Brasil',societies:[],tipos:[],fotos:[],fase:base.fase};S.churches.push(c);return c.id};
 if(M.isC){if(M.p==='+')M.p=newCh(M.id.contato_principal);M.c=M.p}
 else{if(M.c==='+')M.c=newCh(M.ig);if(M.p==='+'){const c=Object.assign({id:'p'+uid(),nome:M.id.contato_principal,igrejaId:M.c||''},base);S.contacts.push(c);M.p=c.id}}
 const put=(k,i,v)=>{const o=i.old&&i.old.k===k?mtColl(k).find(x=>x.id===i.old.r.id):null;
  if(o){Object.assign(o,v);o.coh=mtCoh(i,mtSig(k,o));n.u++;return o}
  const r=Object.assign({id:(k==='p'?'pr':'')+uid(),cod:M.cod,cok:i.key},v);r.coh=mtCoh(i,mtSig(k,r));mtColl(k).push(r);n[k]++;return r};
 prL();
 const mkRep=(k,o,i)=>{if(!i.rep||!o||o.ser)return;if(k==='e')evSer();makeSeries17(k,o,PJ(i.rep))};
 M.it.forEach(i=>{if(i.k==='t'&&!i.on&&!i.dn&&i.fl&&i.fo){const o=S.tasks.find(x=>x.id===i.old.r.id);if(o){if(i.fl.desc){if(!o.title)o.title=tkTitle(o);o.desc=mtMd(i.v.text)}if(i.fl.msg){if(!o.title)o.title=tkTitle(o);o.msg=i.v.msg}if(i.fl.rep)mkRep('t',o,i);n.u++}return}
  if(!i.on||i.dn||i.k==='a'||i.k==='r')return;const w=mtWho(M,i.w)||M.p,v=i.v;
  if(i.k==='h')put('h',i,Object.assign({contactId:w},v));
  else if(i.k==='t'){if(!v.date)return;const ev=MT_EV.includes(v.type)&&!S.taskTypes.includes(v.type)||MT_EV.includes(v.type)&&!(i.old&&i.old.k==='t'),fr=frById(v.frente)||{},dur=+v.dur||15;
   const time=v.time||(i.old&&i.old.r.time)||freeSlot(v.date,fr.time||'09:00',dur)||'09:00',ex=[v.com?'Com: '+v.com:'',v.pz&&v.pz!==v.date?'Prazo: '+fd(v.pz):'',ev&&v.resp?'Responsável: '+v.resp:''].filter(Boolean).join('\n');
   if(i.old&&i.old.k!==(ev?'e':'t')){const A0=i.old.k==='e'?'events':'tasks';S[A0]=S[A0].filter(x=>x.id!==i.old.r.id);i.old=null}
   if(ev){const isC=!!chById(w);mkRep('e',put('e',i,Object.assign({title:v.title,kind:v.type,contactId:isC?'':w,churchId:isC?w:((cById(w)||{}).igrejaId||''),frente:v.frente,date:v.date,time,dur,notes:mtMd([v.text,ex,v.msg?'Mensagem pronta:\n'+v.msg:''].filter(Boolean).join('\n\n'))},i.old?{}:{place:'',al:alCopy(fr)})),i)}
   else mkRep('t',put('t',i,Object.assign({contactId:w,title:v.title,msg:v.msg||'',type:v.type,purpose:v.purpose,frente:v.frente,date:v.date,time,dur,resp:v.resp,desc:mtMd([v.text,ex].filter(Boolean).join('\n\n'))},i.old?{}:{done:false,rec:'',al:alCopy(fr)})),i)}
  else if(i.k==='p'){const tx=mtMd(v.text),lk=i.lk&&S.prayers.find(p=>p.id===i.lk);
   if(lk){if(i.md==='ans'){lk.st='respondido';lk.ans=M.date;lk.ansT=[v.title,v.text].filter(Boolean).join('\n')}else{const u=lk.upd||(lk.upd=[]);if(!u.some(x=>x.cod===M.cod&&x.cok===i.key))u.push({d:M.date,t:mtMd([v.title,v.text].filter(Boolean).join('\n\n')),cod:M.cod,cok:i.key});if(v.date)lk.date=v.date}n.u++}
   else put('p',i,Object.assign({title:v.title,text:tx,contactId:w,socId:i.soc||'',who:v.who,grau:v.grau,date:v.date,time:v.time},i.old?{}:{req:M.date,by:me(),st:i.md==='ans'?'respondido':'aberto',ans:i.md==='ans'?M.date:'',al:v.date?(v.grau==='Urgente'?[{id:'a'+uid(),m:0},{id:'a'+uid(),m:1440}]:[{id:'a'+uid(),m:0}]):[]}))}
  });
 mtSaveC(M,n);mtSaveX(M,n);
 const p=M.p,isC=M.isC;U.mt=null;closeM();U.view='contatos';U.sub.contatos=isC?'igrejas':'pessoas';U.cid=isC?null:p;U.chid=isC?p:null;U.ctab='historico';U.tab='historico';try{const st=HS(),h=S.history.find(x=>x.cod===M.cod&&x.cok==='h');if(h){st.v='conv';st.c=h.contactId;st.q='';st.t='';st.r='all';st.open[h.id]=true}}catch(e){}commit();scrollTo(0,0);
 const L=[n.h?'relatório':'',n.t?n.t+' tarefa(s)':'',n.e?n.e+' compromisso(s)':'',n.p?n.p+' pedido(s) de oração':'',n.a?n.a+' assunto(s) para retomar':'',n.r?n.r+' tarefa(s) concluída(s)':'',n.c?n.c+' dado(s) da ficha':'',n.u?n.u+' atualizado(s)':''].filter(Boolean);toast(L.length?'Guardado: '+L.join(', ')+'.':'Nada foi marcado.')}
Object.assign(A,{
 mtgUp(){let i=$('#mtFile');if(!i){i=document.createElement('input');i.type='file';i.id='mtFile';i.hidden=true;i.accept='.csv,text/csv,text/comma-separated-values,application/csv,application/vnd.ms-excel,text/plain';document.body.appendChild(i);
   i.addEventListener('change',async()=>{const f=i.files[0];i.value='';if(!f)return;try{if(f.size>4e6)throw Error('Arquivo grande demais para uma reunião.');const b=await f.arrayBuffer();let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){t=new TextDecoder('windows-1252').decode(b)}U.mt=mtLoad(t,f.name);mtSheet()}catch(e){U.mt=null;dlgOpts('Não deu para ler o arquivo',e.message||String(e),[])}})}i.click()},
 mtClose(){U.mt=null;closeM()},mtSave(){try{mtSave()}catch(e){toast('Falhou: '+(e.message||e));throw e}}});
{const _ln=window.lockNow;if(typeof _ln==='function')window.lockNow=function(){U.mt=null;return _ln.apply(this,arguments)}}

/* ---------- 17 · dados: chegada das coleções novas ---------- */
/* Um aparelho que estava na 16.x recebeu pedidos de oração e séries de eventos sem saber guardá-los.
   Na primeira vez da 17 ele relê a sincronia desde o começo. Nada é alterado: registro com o mesmo carimbo é ignorado. */
{const _mm=window.migrateModel;window.migrateModel=function(){const r=_mm.apply(this,arguments);try{if(S&&S.sync&&!S.sync.a17){if(S.sync.on)S.sync.seq=0;S.sync.a17=1}}catch(e){}return r}}
const A17CSS=`
/* 17 · editor */
.rteW{border:1px solid var(--line);border-radius:14px;background:#fff;overflow:hidden}.rteW:focus-within{border-color:var(--pri);box-shadow:0 0 0 3px var(--mint)}
.rtbar{display:flex;flex-wrap:nowrap;gap:2px;overflow-x:auto;padding:4px 6px;background:#F7F3EB;border-bottom:1px solid var(--line);scrollbar-width:thin}
.rtb{flex:none;border:0;background:none;border-radius:8px;min-width:34px;height:34px;padding:0 7px;font-size:15px;color:var(--ink);display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
.rtb.w{font-size:13px;font-weight:700}.rtb:hover{background:#fff}.rtb.on{background:var(--mint);color:var(--pri2)}.rtb .ic{width:18px;height:18px}
.rtm{background:#fff0a3;padding:0 4px;border-radius:3px;font-size:13px}.rtc{border-bottom:3px solid #b3263f;line-height:1.1;font-weight:700}.rtn{font-weight:700;font-size:13px}
.rte{min-height:92px;max-height:46vh;overflow:auto;resize:vertical;padding:10px 12px;outline:none;white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.5;font-size:16px}
.rte.vz::before{content:attr(data-ph);color:var(--mut);pointer-events:none;float:left;height:0}
.rth{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 10px;background:#FFF9E3;border-top:1px solid var(--line);font-size:13px}.rth span{flex:1;min-width:180px}
#rtpop{position:fixed;z-index:95;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);padding:4px;display:flex;flex-direction:column;max-height:60vh;overflow:auto}
#rtpop button{border:0;background:none;text-align:left;padding:9px 14px;border-radius:8px;color:var(--ink);font-size:15px}#rtpop button:hover{background:var(--mint)}
.fgrid>*{min-width:0}.rteW{min-width:0;max-width:100%}@media(max-width:699px){.fgrid{grid-template-columns:minmax(0,1fr)}}
/* 17 · leitura */
.txr{overflow-wrap:anywhere;line-height:1.55;font-size:15px;color:var(--ink)}.txr p{margin:0 0 .7em}.txr>*:last-child,.txr p:last-child{margin-bottom:0}
.txr h1,.txr h2,.txr h3,.rte h1,.rte h2,.rte h3{line-height:1.25;margin:.9em 0 .35em;font-weight:800;color:var(--pri2)}.txr>*:first-child,.rte>*:first-child{margin-top:0}
.txr h1,.rte h1{font-size:1.3em}.txr h2,.rte h2{font-size:1.14em}.txr h3,.rte h3{font-size:1.02em;color:var(--ink)}
.txr ul,.txr ol,.rte ul,.rte ol{margin:.2em 0 .7em;padding-left:1.5em}.txr li,.rte li{margin:.15em 0}.txr ul,.rte ul{list-style:disc}.txr ol,.rte ol{list-style:decimal}.rte ul,.rte ol,.rte p{white-space:normal}
.txr blockquote,.rte blockquote{margin:.4em 0 .8em;padding:.2em .9em;border-left:3px solid var(--sage);color:#55625e}
.txr hr,.rte hr{border:0;border-top:1px solid var(--line);margin:1em 0}.txr a,.rte a{color:var(--pri);text-decoration:underline}.txr code,.rte code{background:#F4EFE5;border-radius:4px;padding:0 4px}
.txr font[size="5"],.rte font[size="5"]{font-size:1.25em}.txr font[size="2"],.rte font[size="2"]{font-size:.85em}
.txt-t{overflow-x:auto;margin:.3em 0 .9em}.txt-t table,.rte table{border-collapse:collapse;min-width:min(100%,320px);font-size:.93em}.txt-t th,.txt-t td,.rte th,.rte td{border:1px solid var(--line);padding:6px 9px;text-align:left;vertical-align:top;overflow-wrap:break-word;min-width:70px}.txt-t th,.rte th{background:#F2F7F3;font-weight:800}
.txw{min-width:0}.txw .sayb{float:right;margin:0 0 4px 8px}.sayb .ic{width:15px;height:15px}
#sayBar{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(84px + env(safe-area-inset-bottom));z-index:90;background:var(--ink);color:#fff;border-radius:99px;padding:7px 10px 7px 16px;display:flex;align-items:center;gap:6px;box-shadow:0 8px 24px rgba(0,0,0,.3);max-width:94vw;font-size:14px}
#sayBar button{border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:99px;min-width:36px;height:34px;padding:0 9px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}#sayBar b,#sayBar>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
@media(min-width:900px){#sayBar{bottom:24px}}
/* 17 · datas, repetição, escolha */
.ymw{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:6px}.yms{display:flex;gap:8px;flex:1;min-width:190px}.yms select{flex:1}.ymc{display:flex;align-items:center;gap:6px;font-size:13.5px}.ymc input{width:18px;height:18px}
.rpnt{display:grid;gap:8px;margin-top:8px}.rpnt .row{flex-wrap:nowrap}.rpnt .row>select{flex:1;width:auto;min-width:0}.rpoq{gap:8px;align-items:center}.rpoq select,.rpoq input{width:auto}
.scq{max-width:440px}.scqr label{display:flex;align-items:center;gap:12px;padding:11px 4px;font-size:16px;cursor:pointer}.scqr input{width:20px;height:20px;flex:none;accent-color:var(--pri)}
.pfml{display:flex;align-items:center;gap:10px;padding:8px 2px;font-size:15px}.pfml input{width:19px;height:19px;flex:none;accent-color:var(--pri)}.pfml i{width:12px;height:12px;border-radius:4px;flex:none}
/* 17 · Início */
.shc .shc17{background:var(--c);border-color:transparent;color:#2E3B38}.shc .shc17 .ic{color:#2E3B38}.scp17 .scpi{background:var(--c);border-color:transparent;color:#2E3B38}
.scp17{padding:0;overflow:hidden;display:flex;flex-direction:column;margin:0 auto;max-width:100vw;max-height:46vh}.scpi0{overflow:auto;flex:1;min-height:0;padding:0 14px calc(12px + env(safe-area-inset-bottom))}.scp17 .scph{flex-wrap:wrap;position:sticky;top:0;background:#fff;padding:2px 0 8px;margin:0;z-index:1}
.scrz{touch-action:none;flex:none}.scrz.t{height:22px;display:flex;align-items:center;justify-content:center;cursor:ns-resize}.scrz.t i{width:54px;height:5px;border-radius:9px;background:#CFC7B8}.scrz.t:hover i{background:var(--pri)}
.scrz.l,.scrz.r{position:absolute;top:22px;bottom:0;width:10px;cursor:ew-resize;display:none;z-index:2}.scrz.l{left:0}.scrz.r{right:0}@media(min-width:700px){.scrz.l,.scrz.r{display:block}.scrz.l:hover,.scrz.r:hover{background:var(--mint)}}
/* 17 · Contatos */
.ct2{display:grid;gap:10px;grid-template-columns:1fr 1fr}.ct2b{display:flex;align-items:center;gap:12px;border:0;border-radius:16px;background:var(--c);padding:14px;text-align:left;color:#2E3B38}.ct2b .ic{width:24px;height:24px;flex:none}.ct2b b,.ct2b small{display:block}.ct2b small{font-size:12.5px;opacity:.8;margin-top:2px}
.ct2.pc{margin-top:14px}.ct2.cel{margin-bottom:12px}@media(max-width:899px){.ct2.pc{display:none}.ct2.cel .ct2b{padding:11px;gap:9px}.ct2.cel small{display:none}.ct2.cel b{font-size:14px;line-height:1.2}}@media(min-width:900px){.ct2.cel{display:none}}
/* 17 · Oração */
.prr{border-top:1px solid var(--line);padding:9px 0}.prr:first-of-type{border-top:0}.prr.hj{background:#FDF1F3;border-radius:12px;padding:9px 10px;border-top:0;margin:4px 0}.prr.an{opacity:.85}
.prh{display:flex;gap:10px;align-items:flex-start;cursor:pointer}.prh>.grow,.pri>.grow,.mti>.grow{flex:1;min-width:0}.prm .chip{margin-right:6px}.prh b{display:block;overflow-wrap:anywhere}.prc{display:flex;flex-direction:column;gap:4px;align-items:flex-end;flex:none}.prb{padding:8px 0 2px}.pru{border-left:3px solid var(--sage);padding:2px 0 2px 10px;margin:8px 0}
.pran summary{cursor:pointer;font-weight:700;padding:10px 0}.prlv{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:10px 0}.prlv .ic{width:18px;height:18px}
.prck{text-align:center;padding:20px 16px}.prnumw{display:flex;align-items:baseline;justify-content:center;gap:10px}.prnumw input{width:3.1ch;box-sizing:content-box;font-size:68px;font-weight:800;text-align:center;border:0;border-bottom:3px solid var(--sage);border-radius:0;padding:0 6px;line-height:1.1;background:none;color:var(--pri2);-moz-appearance:textfield}.prnumw input::-webkit-inner-spin-button{display:none}.prnumw span{font-size:18px;font-weight:700;color:var(--mut)}
.prch{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;max-width:560px;margin:14px auto}.prch button{border:2px solid var(--line);border-radius:14px;background:#fff;padding:12px 4px;font-weight:800;font-size:15px;color:var(--ink)}.prch button:last-child{grid-column:1/-1}.prch button.on{background:var(--mint);border-color:var(--pri);color:var(--pri2)}
@media(min-width:700px){.prch{grid-template-columns:repeat(5,1fr)}.prch button:last-child{grid-column:auto}.prnumw input{font-size:92px}.prch button{padding:15px 6px}}
.prgo{font-size:18px;padding:15px 28px;border-radius:18px;justify-content:center;width:100%;max-width:420px;margin:0 auto}.prgo.sm2{width:auto;margin:0;padding:13px 24px}.prgo:disabled{opacity:.5}
.propt{justify-content:center;gap:8px 20px;margin-top:12px}.propt select{width:auto;padding:5px 8px}.prf{display:grid;gap:8px;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.prf input[type=search]{grid-column:1/-1}.prfd{grid-column:1/-1;display:flex;align-items:center;gap:8px;font-size:14px}.prfd input{flex:1;min-width:0}@media(min-width:900px){.prfd{grid-column:auto}.prf{grid-template-columns:repeat(5,1fr) auto}}
.prclk{font-size:68px;font-weight:800;color:var(--pri2);line-height:1.1;font-variant-numeric:tabular-nums;margin-bottom:10px}.prclk.ov2{color:#B24A62}@media(min-width:700px){.prclk{font-size:92px}}.prck.lv{position:sticky;top:64px;z-index:5;padding:12px 16px}@media(max-width:699px){.prck.lv .prclk{font-size:46px;margin-bottom:6px}}
.pri{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-top:1px solid var(--line)}.pri .chkbox{margin-top:1px}.prn{cursor:pointer}.pri.ok .prn b{text-decoration:line-through;color:var(--mut)}.pri.ok .prm{opacity:.55}.prm{margin-top:5px;overflow-wrap:anywhere}.lnk.sml{border:0;background:none;color:var(--pri);font-weight:700;padding:2px 0;text-decoration:underline}
.prhero{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;background:linear-gradient(120deg,#EDE6F8,#E4F3EA)}.prrg{gap:6px}
/* 17 · reunião */
.mts{width:min(900px,96vw)!important}@media(max-width:699px){.mts{width:auto!important}}.mtb{margin-bottom:14px}.mti{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-top:8px}.mti.off{background:#FAF7F1}.mti.off .grow>*:not(b){opacity:.7}.mti .grow{min-width:0;overflow-wrap:anywhere}
.mtk input{width:20px;height:20px;accent-color:var(--pri)}.mtw{color:#9A3B12;font-weight:700}.mtg{display:grid;gap:6px;grid-template-columns:1fr 1fr;margin-top:8px}.mtg input,.mtg select{padding:7px 8px;font-size:14px;min-width:0;width:100%}@media(min-width:700px){.mtg{grid-template-columns:repeat(4,1fr)}}
.mtx{max-height:320px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:12px;margin-top:6px;background:#fff}.mti details summary{cursor:pointer;color:var(--pri);font-weight:700}
.mts .sh-f{position:sticky;bottom:-16px;background:#fff;padding:12px 0;margin-bottom:-16px;border-top:1px solid var(--line);align-items:center}
`;
{const st=document.createElement('style');st.textContent=A17CSS;document.head.appendChild(st)}

/* ================= ATUALIZAÇÃO 17.1 ================= */
/* ---------- 17.1 · nomes: ordem alfabética sem contar o título ---------- */
const TIT_RX=/^(?:(?:rev|reverendo|reverenda|pr|pra|pastor|pastora|presb|presbitero|diac|diacono|diaconisa|miss|missionario|missionaria|dr|dra|sr|sra|dona)(?:\.\s*|\s+))+/;
const nmKey=s=>{const n=nrmG(s);return n.replace(TIT_RX,'').trim()||n};
const byPn=(a,b)=>nmKey(a.nome||a.name).localeCompare(nmKey(b.nome||b.name),'pt')||String(a.nome||a.name||'').localeCompare(String(b.nome||b.name||''),'pt');
const pplAZ=L=>(L||W.contacts).slice().sort(byPn);
/* som do nome: Isaque = Isaac, Thales = Tales, Talman = Tauman, Rennan = Renan */
function phon(w){return nrmG(w).replace(/[^a-z]/g,'').replace(/ph/g,'f').replace(/ch|sh/g,'x').replace(/lh/g,'l').replace(/nh/g,'n').replace(/h/g,'').replace(/q(u(?=[ei]))?/g,'k').replace(/c(?=[ei])/g,'s').replace(/ck?/g,'k').replace(/y/g,'i').replace(/w/g,'v').replace(/z/g,'s').replace(/l(?=[^aeiou]|$)/g,'u').replace(/(.)\1+/g,'$1').replace(/(?<=[^aeiou])e$/,'').replace(/m$/,'n')}
/* nome limpo: sem data, idade ou parênteses que tenham entrado por engano */
const nmClean=s=>String(s||'').replace(/\([^)]*\)?/g,' ').replace(/\d[\d\/.\-]*\)?/g,' ').replace(/[()]/g,' ').replace(/\s+/g,' ').replace(/[\s,;:.\-–]+$/,'').trim();
const badNm=s=>{const n=nrmG(s);return !n||/^\d+\s*(anos?|mes(es)?|dias?|semanas?)?\s*\)?\.?$/.test(n)||!/[a-z]/.test(n)};
const w1=s=>nmKey(s).split(/\s+/)[0]||'';
/* mesma pessoa? 2 = mesmo nome; 1 = nome parecido (perguntar); 0 = outra */
function nmSame(a,b){a=nmKey(nmClean(a));b=nmKey(nmClean(b));if(!a||!b)return 0;const A=a.split(' '),B=b.split(' ');
 if(a===b||((A.length===1||B.length===1)&&A[0]===B[0]))return 2;
 if(phon(A[0])!==phon(B[0]))return 0;
 return A.length===1||B.length===1||phon(A[A.length-1])===phon(B[B.length-1])?1:0}

/* ---------- 17.1 · família: quem é filho de quem ---------- */
let KIN=null;
const isPar=m=>!!m&&(m.rel==='Pai'||m.rel==='Mãe'||m.rel==='Pai/Mãe');
function kin(){if(KIN&&KIN.s===S)return KIN;
 const by=new Map(allP().map(c=>[c.id,c])),up=new Map(),dn=new Map();
 const add=(p,k)=>{if(!p||!k||p.id===k.id)return;if(!dn.has(p.id))dn.set(p.id,[]);if(!up.has(k.id))up.set(k.id,[]);if(!dn.get(p.id).includes(k))dn.get(p.id).push(k);if(!up.get(k.id).includes(p))up.get(k.id).push(p)};
 allP().forEach(c=>(c.fam||[]).forEach(m=>{const o=m.pid&&by.get(m.pid);if(!o)return;if(isKid(m))add(c,o);else if(isPar(m))add(o,c)}));
 KIN={s:S,up,dn};queueMicrotask(()=>{KIN=null});return KIN}
/* homem ou mulher, só para escolher a palavra na tela (não é gravado): gênero da ficha, título, cônjuge ou nome */
const NM_M=new Set('juan isaac isaque isac tito talman tauman thales tales tomas thomas rennan renan ruan joao jose davi david daniel samuel gabriel miguel rafael israel joel natanael emanuel manuel lucas matheus mateus marcos elias josias isaias jeremias zacarias ananias jonas nicolas henrique felipe filipe guilherme andre jorge vicente alexandre andrei josue noe caleb jaco abel levi benjamin heitor arthur artur vitor victor igor cesar edgar oscar oziel ezequiel gideao simao estevao ivan alan allan wilson nelson edson anderson robson jefferson washington tim luiz luis carlos moises ulisses hugo luca noah ryan brian kevin josimar valdir'.split(' '));
const NM_F=new Set('raquel rachel isabel mabel ester esther ruth rute miriam mirian raissa beatriz alice eunice berenice clarice denise elise louise lais tais thais iris agnes ines gleidys gleides leoni noemi abigail carmen karen ellen helen suelen elen jaqueline aline caroline josiane viviane cristiane tatiane eliane luciane fabiane rosane simone ivone marlene irene solange liz sarah sara sofia sophie'.split(' '));
function gName(c){const n=nrmG(c&&c.nome);if(/^(rev|reverendo|pr|pastor|presb|presbitero|diac|diacono|sr|dr|missionario)\b\.?/.test(n))return 'm';if(/^(reverenda|pra|pastora|diaconisa|sra|dra|dona|missionaria)\b\.?/.test(n))return 'f';
 const f=nmKey(n).split(/\s+/)[0]||'';return NM_M.has(f)?'m':NM_F.has(f)?'f':/a$/.test(f)?'f':/o$/.test(f)?'m':''}
function gOf(c){const g=genderOf(c);if(g)return g;const s=spOf(c),sg=s&&genderOf(s);if(sg)return sg==='f'?'m':'f';const a=gName(c);if(a)return a;const b=s&&gName(s);return b==='f'?'m':b==='m'?'f':''}
const joinE=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+' e '+L[L.length-1];
function parentsOf(c){const L=(kin().up.get(c.id)||[]).slice(),o={m:0,'':1,f:2};return L.sort((a,b)=>o[gOf(a)]-o[gOf(b)])}
const kidsOf=c=>(kin().dn.get(c.id)||[]).slice();
/* nomes escritos na família que ainda não têm cadastro ligado */
function looseFam(c,f,linked){const out=[];[c].forEach(x=>((x&&x.fam)||[]).forEach(m=>{if(!f(m)||m.pid&&!!pById(m.pid)||badNm(m.nome)||/[(\d]/.test(m.nome||''))return;if(!linked.concat(out).some(n=>nmSame(n,m.nome)===2))out.push(m.nome)}));return out}
const parLab=c=>{const g=gOf(c);return g==='f'?'Mãe':g==='m'?'Pai':'Pai/Mãe'};
const kidLab=c=>{const g=gOf(c);return g==='f'?'Filha de':g==='m'?'Filho de':'Filho(a) de'};
function kinParts(c){const P=parentsOf(c),K=kidsOf(c),pl=P.length?[]:(c.fam||[]).filter(m=>isPar(m)&&!badNm(m.nome)).map(m=>m.nome);return{P,K,pl,kl:looseFam(c,isKid,K.map(k=>k.nome))}}
/* a mesma informação em texto, para as listas */
function kinTxt(c,only){const {P,K,pl,kl}=kinParts(c),o=[],s=spOf(c),a=P.map(nmS).concat(pl),b=K.map(nmS).concat(kl);
 if(only!=='up'&&(s||c.conjuge))o.push('Cônjuge '+(s?s.nome:c.conjuge));if(a.length)o.push(kidLab(c)+' '+joinE(a));if(only!=='up'&&b.length)o.push(parLab(c)+': '+b.join(', '));return o.join(' · ')}
const kinLine=(c,only)=>{const t=kinTxt(c,only);return t?`<span class="kinl">${only==='up'?ic('kid')+' ':''}${esc(t)}</span>`:''};
/* traz para a lista da família o nome e a data que estão hoje no cadastro de cada um */
function famFresh(c){(c&&Array.isArray(c.fam)?c.fam:[]).forEach(m=>{const p=m.pid&&pById(m.pid);if(!p)return;if(m.nome!==p.nome)m.nome=p.nome;if(p.aniv&&m.aniv!==p.aniv)m.aniv=p.aniv})}

/* ---------- 17.1 · filhos vindos do CSV ---------- */
/* "Juan (22/03, 7 anos), Isaac (15/04)" vira nome + aniversário. ref = data da reunião, para achar o ano pela idade */
function kidsParse(txt,ref){
 const T=[];let cur='',dp=0;const s=String(txt||'');
 for(let i=0;i<s.length;i++){const x=s[i];if(x==='('||x==='[')dp++;if(x===')'||x===']')dp=Math.max(0,dp-1);
  if(!dp&&/[,;\n]/.test(x)){T.push(cur);cur='';continue}
  if(!dp&&/\s/.test(x)&&/^\s+e\s+/i.test(s.slice(i))){T.push(cur);cur='';i+=s.slice(i).match(/^\s+e\s+/i)[0].length-1;continue}
  cur+=x}
 T.push(cur);const out=[];
 T.forEach(t=>{t=t.trim();if(!t)return;let r=t,d='',age=null,at='';
  const m=/(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{4}|\d{2}))?/.exec(r);if(m){let y=m[3]||'';if(y.length===2)y=String(+y+(2000+ +y>+TODAY.slice(0,4)?1900:2000));d=mtBday(m[1]+'/'+m[2]+(y?'/'+y:''));if(d)r=r.replace(m[0],' ')}
  const a=/(\d{1,3})\s*anos?\b(\s*e\s*(\d{1,2})\s*m[eê]s(es)?)?/i.exec(r);if(a){age=+a[1];at=a[0];r=r.replace(a[0],' ')}
  const mo=/(\d{1,2})\s*m[eê]s(es)?\b/i.exec(r);if(mo){if(age===null){if(badNm(nmClean(r))&&out.length){const o=out[out.length-1];if(o.at)o.at+=' e '+mo[0]}else{age=0;at=mo[0]}}r=r.replace(mo[0],' ')}
  r=r.replace(/\b(nascid[oa]|nasceu|anivers[aá]rio|idade|faz|tem|com)\b\s*(em|de|no dia|dia)?\s*:?/gi,' ');
  const par=[];r=r.replace(/[(\[]([^)\]]*)[)\]]?/g,(_,q)=>{q=q.replace(/^[\s,;:.\-–]+|[\s,;:.\-–]+$/g,'').trim();if(q)par.push(q);return ' '});
  const nome=r.replace(/[)\]]/g,' ').replace(/\s+/g,' ').replace(/^[\s,;:.\-–]+|[\s,;:\-–]+$/g,'').trim();
  if(/^(nenhum|nenhuma|nao|nao tem|sem filhos|a confirmar|nao informado|nao sei)$/.test(nrmG(nome)))return;
  const k=badNm(nome)?null:{nome,aniv:'',age:null,nt:[]};const tg=k||out[out.length-1];if(!tg)return;
  if(d&&!tg.aniv)tg.aniv=d;if(age!==null&&tg.age===null){tg.age=age;tg.at=at}tg.nt.push(...par);if(k)out.push(k)});
 out.forEach(k=>{if(noYear(k.aniv)&&k.age!==null&&ref){const y=+ref.slice(0,4)-k.age-(ref.slice(5)<k.aniv.slice(5)?1:0),v=mtBday(k.aniv.slice(8,10)+'/'+k.aniv.slice(5,7)+'/'+y);if(v){k.aniv=v;k.calc=1}}
  else if(!k.aniv&&k.age!==null)k.nt.unshift(k.at)});
 return out}
/* o cadastro ainda não tem a data, ou tem o mesmo dia sem o ano */
const anivFill=(p,a)=>!!a&&(!p.aniv||(noYear(p.aniv)&&!noYear(a)&&p.aniv.slice(5)===a.slice(5)));

/* ---------- 17.1 · feriados ---------- */
/* h: id, date, name, cc e, a partir da 17.1: pais, loc, tipo (nac|reg), rep ('' | dia | sem), pos, dow, nb (1 = pode ter contato nesse dia) */
function holAt(h,y){y=+y;const b=+h.date.slice(0,4);if(y===b)return h.date;if(!h.rep||y<b)return '';
 if(h.rep==='sem')return nthDay(y,+h.date.slice(5,7)-1,+h.pos||1,+h.dow||0);const d=y+h.date.slice(4);return iso(new Date(d+'T12:00'))===d?d:''}
const holOn=ds=>((S&&S.feriados)||[]).filter(h=>h.date===ds||(h.rep&&h.date<ds&&holAt(h,ds.slice(0,4))===ds));
const isHolV=ds=>holOn(ds).length>0;
const holNm=ds=>holOn(ds).map(h=>h.name).join(' / ');
const holYear=y=>(S.feriados||[]).flatMap(h=>{const d=holAt(h,y);return d?[{h,d}]:[]}).sort((a,b)=>a.d.localeCompare(b.d)||a.h.name.localeCompare(b.h.name,'pt'));
const holPais=h=>h.pais||(COUNTRIES.find(c=>c[0]===h.cc)||[])[1]||'';
const holPos=d=>{const p=Math.ceil(+d.slice(8)/7);return p>4?-1:p};
const holRep=h=>h.rep==='dia'?'todo ano':h.rep==='sem'?'todo ano, '+nthTxt(h.pos,+h.dow)+' de '+MESL[+h.date.slice(5,7)-1].toLowerCase():'';
const holInfo=h=>[h.tipo==='reg'?'Regional':h.tipo==='nac'?'Nacional':'',[h.loc,holPais(h)].filter(Boolean).join(', '),holRep(h)?'repete '+holRep(h):'',h.nb?'pode ter contato':''].filter(Boolean).join(' · ');
const holHave=(h,ex)=>(S.feriados||[]).some(x=>x.id!==ex&&nrmG(x.name)===nrmG(h.name)&&holAt(x,h.date.slice(0,4))===h.date);
const holDefPais=()=>{if(U.hpais!==undefined)return U.hpais;const n={};(S.feriados||[]).forEach(h=>{const p=holPais(h);if(p)n[p]=(n[p]||0)+1});return Object.keys(n).sort((a,b)=>n[b]-n[a])[0]||''};
function feriadosCard(){
 const y=+TODAY.slice(0,4),next=holYear(y).concat(holYear(y+1)).filter(x=>x.d>=TODAY).slice(0,3),n=(S.feriados||[]).length;
 return `<div class="card"><h3>${ic('calendar')} Feriados do ano</h3>${next.length?next.map(x=>`<div class="sml"><b>${fdm(x.d)}</b> · ${esc(x.h.name)}</div>`).join(''):`<div class="sml mut">${n?'Nenhum feriado pela frente.':'Nenhum feriado cadastrado.'}</div>`}<div class="sml mut" style="margin:6px 0">${n} feriado(s). Contatos e agradecimentos não caem nesses dias.</div><div class="row">${btn('holNew',ic('plus')+' Adicionar','','sm')}${btn('holRm',ic('trash')+' Excluir','','danger sm')}${btn('holEdit','Editar','','soft sm')}${btn('holSearch','Pesquisar','','soft sm')}</div></div>`}
const holYrs=()=>[...new Set((S.feriados||[]).map(h=>h.date.slice(0,4)).concat([TODAY.slice(0,4),String(+TODAY.slice(0,4)+1)]))].sort();
const holYSel=(c,y)=>`<select data-c="${c}" aria-label="Ano" style="width:auto">${holYrs().map(a=>`<option${String(y)===a?' selected':''}>${a}</option>`).join('')}<option value="todos"${y==='todos'?' selected':''}>Todos</option></select>`;
const holL=y=>y==='todos'?(S.feriados||[]).map(h=>({h,d:h.date})).sort((a,b)=>a.d.localeCompare(b.d)):holYear(y);
const holSheet=(t,b,cls='')=>{const m=$('#modal'),y=(m.querySelector('.sheet')||{}).scrollTop||0;m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet ${cls}"><div class="sh-h"><b>${t}</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>${b}</div>`;m.classList.add('on');return y};
function holEditDlg(){
 const y=U.hy||+TODAY.slice(0,4),L=holL(y);
 holSheet('Feriados',`<div class="row" style="margin-bottom:8px">${holYSel('holyear',y)}${btn('holNew',ic('plus')+' Adicionar','','sm')}${btn('holRm',ic('trash')+' Excluir vários','','danger sm')}${btn('holSearch','Pesquisar na internet','','soft sm')}</div>
 <div style="max-height:56vh;overflow:auto">${L.map(({h,d})=>`<div class="li" data-hid="${h.id}"><div class="hdt"><b>${fdm(d)}</b><small class="mut">${y==='todos'?d.slice(0,4):WD[wdOf(d)]}</small></div><div class="grow"><b style="white-space:normal">${esc(h.name)}</b><span class="mut sml">${esc(holInfo(h))}</span></div>${ibtn('holOne','edit','data-id="'+h.id+'"','Editar feriado')}${ibtn('holDel','trash','data-id="'+h.id+'"','Apagar feriado')}</div>`).join('')||empty('Nenhum feriado neste período.')}</div>
 <div class="sh-f"><span class="sp"></span><button type="button" class="btn" data-a="closeM">Fechar</button></div>`)}
/* campos de um feriado: os mesmos no cadastro de um só e na tabela da lista colada */
function holFlds(h,i){const L=(t,x,c='')=>`<label class="hf ${c}"><span>${t}</span>${x}</label>`,a=f=>`data-c="hof" data-i="${i}" data-f="${f}"`,sel=(f,O,v)=>`<select ${a(f)}>${O.map(o=>`<option value="${o[0]}"${String(v)===String(o[0])?' selected':''}>${o[1]}</option>`).join('')}</select>`;
 const wd=h.date?WDL[wdOf(h.date)]:'';
 return L('Data'+(wd?` <i class="mut" data-wd="${i}">${wd}</i>`:''),`<input type="date" ${a('date')} value="${esc(h.date||'')}">`,'d')+L('Nome do feriado',`<input type="text" ${a('name')} value="${esc(h.name||'')}" placeholder="Ex.: Dia da Independência">`,'n')
 +L('Tipo',sel('tipo',[['nac','Nacional'],['reg','Regional']],h.tipo||'nac'))+L('País',`<input type="text" list="dlPais" ${a('pais')} value="${esc(h.pais||'')}" placeholder="Ex.: Malásia">`)
 +(h.tipo==='reg'?L('Estado ou cidade (opcional)',`<input type="text" ${a('loc')} value="${esc(h.loc||'')}">`):'')
 +L('Repete',sel('rep',[['','Não repete'],['dia','Todo ano, dia '+(h.date?fdm(h.date):'')],['sem','Todo ano, por dia da semana no mês']],h.rep||''),'r')
 +(h.rep==='sem'?L('Qual semana',sel('pos',NTHP.map(p=>[p[0],p[0]===-1?'Último / Última':p[2]+' / '+p[1]]),h.pos))+L('Dia da semana'+(h.date?` de ${MESL[+h.date.slice(5,7)-1].toLowerCase()}`:''),sel('dow',WDL.map((d,k)=>[k,d]),h.dow)):'')
 +`<label class="chk hfk"><input type="checkbox" ${a('blk')}${h.nb?'':' checked'}> Sem contatos neste dia</label>`}
const PAIS_DL=()=>`<datalist id="dlPais">${COUNTRIES.map(c=>`<option value="${c[1]}">`).join('')}</datalist>`;
function holDraw(){const F=U.hf;if(!F)return;const one=F.mode!=='list',cls=one?'':'hls';let y;
 if(one){const h=F.L[0];y=holSheet(F.id?'Editar feriado':'Adicionar feriado',`${PAIS_DL()}<div class="hfg one" id="holFm">${holFlds(h,0)}</div>
  ${h.rep&&h.date?`<div class="note blue" style="margin-top:10px">Próximos anos: ${[1,2,3].map(k=>holAt(h,+h.date.slice(0,4)+k)).filter(Boolean).map(d=>WD[wdOf(d)].toLowerCase()+' '+fd(d)).join(', ')||'nenhum'}.</div>`:''}
  <div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="${F.id?'holEdit':'closeM'}">Cancelar</button><button type="button" class="btn" data-a="holSave">Salvar</button></div>
  ${F.id?'':`<h4 class="fsec">Ou cole uma lista inteira</h4><div class="sml mut" style="margin-bottom:6px">Copie a lista de um site ou documento: um feriado por linha, com a data e o nome. Se a linha terminar com “regional”, ele entra como regional; sem a palavra, como nacional.</div><textarea id="holTx" rows="4" placeholder="Sexta 01/01/27 Ano Novo regional">${esc(F.tx||'')}</textarea><div class="row" style="margin-top:8px">${btn('holPaste',ic('copy')+' Colar da área de transferência','','soft')}${btn('holRead','Montar a tabela','','')}</div>`}`,cls)}
 else{const ys=[...new Set(F.L.map(h=>h.date.slice(0,4)))].sort(),on=F.L.filter(h=>h.on).length;let ly='';
  y=holSheet('Conferir a lista de feriados',`${PAIS_DL()}<div class="sml mut" style="margin-bottom:8px">${F.L.length} feriado(s) em ${ys.join(' e ')}. Confira, corrija o que quiser e toque em Salvar. Nada foi gravado ainda.</div>
  ${F.bad.length?`<div class="note" style="margin-bottom:8px"><b>${F.bad.length} linha(s) que não entendi:</b><br>${F.bad.slice(0,8).map(esc).join('<br>')}</div>`:''}
  <div class="hall"><label class="hf"><span>País para todos</span><input type="text" list="dlPais" data-c="hoall" data-f="pais" value="${esc(F.pais||'')}" placeholder="Ex.: Malásia"></label><label class="hf"><span>Repetir todos</span><select data-c="hoall" data-f="rep"><option value="*">Escolher…</option><option value="">Nenhum repete</option><option value="dia">Todo ano, no mesmo dia</option></select></label><label class="chk"><input type="checkbox" data-c="hoall" data-f="on"${on===F.L.length?' checked':''}> <b>Marcar todos</b></label><label class="chk"><input type="checkbox" data-c="hoall" data-f="blkr"${F.L.some(h=>h.tipo==='reg'&&!h.nb)?' checked':''}> Sem contatos também nos regionais</label></div>
  ${F.L.map((h,i)=>{const yy=h.date.slice(0,4),hd=yy!==ly?`<h4 class="fsec">${yy}</h4>`:'';ly=yy;return `${hd}<div class="hrow${h.on?'':' off'}"><label class="chk"><input type="checkbox" data-c="hoon" data-i="${i}"${h.on?' checked':''} aria-label="Trazer ${esc(h.name)}"></label><div class="hfg">${holFlds(h,i)}${h.have?'<div class="sml mtw">Já está na sua lista. Marque só se quiser repetir.</div>':''}${h.wdw?`<div class="sml mtw">A lista dizia ${esc(h.wdw)}, mas ${fd(h.date)} é ${WDL[wdOf(h.date)]}. Confira a data.</div>`:''}</div></div>`}).join('')}
  <div class="sh-f"><button type="button" class="btn ghost" data-a="holBack">Voltar</button><span class="sp"></span><button type="button" class="btn" data-a="holSave">Salvar ${on} feriado(s)</button></div>`,cls)}
 const sh=$('#modal .sheet');if(sh)sh.scrollTop=y}
/* lê "Sexta<tab>01/01/27<tab>Ano Novo regional" (também sem o dia da semana e com espaços sobrando) */
function holParse(t){const L=[],bad=[],pais=holDefPais();
 String(t||'').replace(/\u00a0/g,' ').split(/\r?\n/).forEach(ln=>{const s=ln.replace(/\s+/g,' ').trim();if(!s)return;
  const m=/^(.*?)(\d{1,2})[\/.\-](\d{1,2})(?:[\/.\-](\d{4}|\d{2}))?(?!\d)[\s,;:|\-–]*(.+)$/.exec(s),dt=m&&mtDate(z(+m[2])+'/'+z(+m[3])+'/'+(m[4]?(m[4].length===2?'20'+m[4]:m[4]):(typeof U.hy==='number'?U.hy:TODAY.slice(0,4))));
  if(!dt){if(/\d/.test(s)||L.length)bad.push(s);return}
  let name=m[5].trim(),tipo='nac';const r=/[\s,;:|(\-–]*\bregional\)?\.?$/i;if(r.test(name)&&name.replace(r,'').trim()){name=name.replace(r,'').trim();tipo='reg'}
  const w=nrmG(m[1]).replace(/[^a-z]/g,''),wi=w?['domingo','segunda','terca','quarta','quinta','sexta','sabado'].findIndex(x=>w.startsWith(x)||(w.length===3&&x.startsWith(w))):-1;
  const h={date:dt,name,tipo,pais,loc:'',rep:'',nb:0};h.wdw=wi>=0&&wi!==wdOf(dt)?WDL[wi]:'';h.have=holHave(h)||L.some(x=>x.date===dt&&nrmG(x.name)===nrmG(name));h.on=!h.have;L.push(h)});
 L.sort((a,b)=>a.date.localeCompare(b.date));return{L,bad,pais}}
function holList(t){const r=holParse(t);if(!r.L.length){toast('Não achei nenhuma linha com data e nome.');return false}/* lista da Malásia: já entra com o país certo */
 if(/\bnegeri\b|\bhari raya\b|\bkeputeraan\b|mal[aá]sia/i.test(t)){r.L.forEach(h=>h.pais='Malásia');r.pais='Malásia'}U.hf=Object.assign({mode:'list',tx:t},r);holDraw();const sh=$('#modal .sheet');if(sh)sh.scrollTop=0;return true}
function holRmDlg(){const y=U.hy||+TODAY.slice(0,4),L=holL(y);
 holSheet('Excluir feriados',`<div class="row" style="margin-bottom:8px">${holYSel('holyrm',y)}${L.length?'<label class="chk"><input type="checkbox" data-c="holrall"> <b>Marcar todos</b></label>':''}</div><div style="max-height:56vh;overflow:auto">${L.map(({h,d})=>`<label class="li clk"><input type="checkbox" class="holrx" value="${h.id}" style="width:20px;height:20px;flex:none"><div class="grow"><b style="white-space:normal">${fdm(d)} · ${esc(h.name)}</b><span class="mut sml">${esc(holInfo(h))}</span></div></label>`).join('')||empty('Nenhum feriado neste período.')}</div>
 <div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeM">Cancelar</button><button type="button" class="btn danger" data-a="holRmGo">Excluir marcados</button></div>`)}
const holPut=(o,h)=>{Object.assign(o,{date:h.date,name:h.name.trim(),tipo:h.tipo==='reg'?'reg':'nac',pais:(h.pais||'').trim(),loc:h.tipo==='reg'?(h.loc||'').trim():'',rep:h.rep||''});o.cc=(COUNTRIES.find(c=>nrmG(c[1])===nrmG(o.pais))||[''])[0];
 if(o.rep==='sem'){o.pos=+h.pos;o.dow=+h.dow}else{delete o.pos;delete o.dow}if(h.nb)o.nb=1;else delete o.nb;return o};
Object.assign(A,{
 holNew(){const y=typeof U.hy==='number'?U.hy:0;U.hf={mode:'one',L:[{date:y&&String(y)!==TODAY.slice(0,4)?y+'-01-01':TODAY,name:'',tipo:'nac',pais:holDefPais(),loc:'',rep:'',nb:0}]};holDraw();const i=$('#holFm [data-f=name]');if(i&&matchMedia('(hover:hover)').matches)i.focus()},
 holOne(d){const h=S.feriados.find(x=>x.id===d.id);if(!h)return;U.hf={mode:'one',id:h.id,L:[Object.assign({},h,{pais:holPais(h),tipo:h.tipo||'nac'})]};holDraw()},
 holBack(){const t=U.hf&&U.hf.tx;A.holNew();U.hf.tx=t;holDraw()},
 holRead(){const t=$('#holTx').value;if(!t.trim()){toast('Cole a lista no quadro primeiro.');return}holList(t)},
 async holPaste(){let t='';try{t=await navigator.clipboard.readText()}catch(e){toast('O aparelho não deixou ler a área de transferência. Toque no quadro e cole por ali.');const x=$('#holTx');if(x)x.focus();return}
  if(!t.trim()){toast('A área de transferência está vazia.');return}const x=$('#holTx');if(x)x.value=t;holList(t)},
 holSave(){const F=U.hf;if(!F)return;const one=F.mode!=='list',L=one?F.L:F.L.filter(h=>h.on);
  if(!L.length){toast('Marque ao menos um feriado.');return}
  if(L.some(h=>!h.date||!h.name.trim())){toast(one?'Informe a data e o nome.':'Há um feriado marcado sem data ou sem nome.');return}
  if(one&&holHave(L[0],F.id)){toast('Este feriado já está na lista.');return}
  if(F.id){const o=S.feriados.find(x=>x.id===F.id);if(o)holPut(o,L[0])}else L.forEach(h=>S.feriados.push(holPut({id:uid()},h)));
  U.hpais=(L[L.length-1].pais||'').trim();U.hy=+L[0].date.slice(0,4);U.hf=null;commit();holEditDlg();toast(F.id?'Feriado salvo.':L.length===1?'Feriado adicionado.':L.length+' feriados adicionados.')},
 holRm(){holRmDlg()},
 holRmGo(){const ids=new Set([...document.querySelectorAll('.holrx:checked')].map(i=>i.value));if(!ids.size){toast('Marque o que quer excluir.');return}
  const rp=S.feriados.some(h=>ids.has(h.id)&&h.rep);ask('Excluir '+(ids.size===1?'este feriado':'estes '+ids.size+' feriados')+'?'+(rp?' Os que se repetem saem de todos os anos.':''),()=>{S.feriados=S.feriados.filter(h=>!ids.has(h.id));commit();holRmDlg();toast('Excluído.')})},
 holEdit(){U.hf=null;holEditDlg()},
 holDel(d){const h=S.feriados.find(x=>x.id===d.id);if(!h)return;ask('Excluir “'+h.name+'”?'+(h.rep?' Ele sai de todos os anos.':''),()=>{S.feriados=S.feriados.filter(x=>x.id!==d.id);commit();holEditDlg()})}});
Object.assign(C,{
 holyrm(el){U.hy=el.value==='todos'?'todos':+el.value;holRmDlg()},
 holrall(el){document.querySelectorAll('.holrx').forEach(i=>i.checked=el.checked)},
 hoon(el){const h=U.hf.L[+el.dataset.i];h.on=el.checked;holDraw()},
 hoall(el){const F=U.hf,f=el.dataset.f,v=el.value;if(f==='pais'){F.pais=v;F.L.forEach(h=>h.pais=v)}else if(f==='rep'){if(v==='*')return;F.L.forEach(h=>h.rep=v)}else if(f==='on')F.L.forEach(h=>h.on=el.checked);else if(f==='blkr')F.L.forEach(h=>{if(h.tipo==='reg')h.nb=el.checked?0:1});holDraw()},
 hof(el){const h=U.hf&&U.hf.L[+el.dataset.i],f=el.dataset.f;if(!h)return;
  if(f==='blk'){h.nb=el.checked?0:1;return}
  if(f==='name'||f==='pais'||f==='loc'){h[f]=el.value;return}
  if(f==='date'){if(!el.value)return;h.date=el.value;h.wdw='';if(h.rep==='sem'){h.pos=holPos(h.date);h.dow=wdOf(h.date)}}
  else if(f==='pos'||f==='dow'){h[f]=+el.value;h.date=nthDay(+h.date.slice(0,4),+h.date.slice(5,7)-1,h.pos,h.dow)}
  else{h[f]=el.value;if(f==='rep'&&h.rep==='sem'){h.pos=holPos(h.date);h.dow=wdOf(h.date)}}
  holDraw()}});
/* o texto digitado vale mesmo sem sair do campo */
document.addEventListener('input',e=>{const el=e.target,F=U&&U.hf;if(!F||!el.dataset||el.dataset.c!=='hof'||!['name','pais','loc'].includes(el.dataset.f))return;const h=F.L[+el.dataset.i];if(h)h[el.dataset.f]=el.value});
/* Ctrl+V de uma lista em qualquer campo desta janela */
document.addEventListener('paste',e=>{if(!U||!U.hf||U.hf.mode==='list'||U.hf.id||!$('#holFm'))return;const t=(e.clipboardData&&e.clipboardData.getData('text'))||'';if((t.match(/\d{1,2}[\/.\-]\d{1,2}/g)||[]).length<2)return;e.preventDefault();holList(t)});
{const st=document.createElement('style');st.textContent=`
/* 17.1 */
.splink.kin{cursor:default;white-space:normal;margin-top:4px}.splink.kin:hover{background:#E6F3EC}.kn{cursor:pointer;text-decoration:underline;text-decoration-color:#a9cdbb;text-underline-offset:2px}.kn:hover{color:var(--pri2)}
.kinl{display:block;font-size:12.5px;font-weight:700;color:#3f6f5c;white-space:normal;overflow-wrap:anywhere}
.lph{position:sticky;top:57px;z-index:6;background:#fff;margin:-16px -16px 0;padding:16px 16px 6px;border-radius:var(--lphr,22px) var(--lphr,22px) 0 0;box-shadow:0 6px 8px -8px rgba(60,50,30,.25)}@media(min-width:900px){.lph{top:-16px}.md .list-pane:has(>.lph){overflow-x:hidden}}
.hdt{flex:none;width:52px;text-align:center}.hdt b,.hdt small{display:block}
.hf{display:block;min-width:0}.hf>span{display:block;font-size:12.5px;font-weight:700;color:var(--mut);margin-bottom:3px}.hf>span i{font-style:normal;font-weight:400}.hf input,.hf select{width:100%;min-width:0}
.hfg{display:grid;gap:8px;grid-template-columns:1fr 1fr;flex:1;min-width:0;align-items:end}.hfg .n,.hfg .r,.hfg>.sml,.hfg .hfk{grid-column:1/-1}.hfg .hfk{display:flex;align-items:center;gap:8px;font-size:14px}.hfg .hfk input{width:19px;height:19px;flex:none}
.hrow{display:flex;gap:10px;border:1px solid var(--line);border-radius:14px;padding:10px;margin-top:8px;align-items:flex-start}.hrow.off{background:#FAF7F1}.hrow.off .hfg{opacity:.55}.hrow>.chk input{width:20px;height:20px}
.hall{display:grid;gap:8px 14px;grid-template-columns:1fr 1fr;align-items:end;background:#F2F7F3;border-radius:14px;padding:10px}.hall .chk{grid-column:1/-1;display:flex;gap:8px;align-items:center}.hall .chk input{width:19px;height:19px;flex:none}
@media(min-width:700px){.hls{width:min(1180px,96vw)!important}.hall{grid-template-columns:1fr 1fr auto auto}.hall .chk{grid-column:auto;padding-bottom:8px}
.hls .hfg{grid-template-columns:140px minmax(150px,1.6fr) 105px minmax(90px,.8fr) minmax(150px,1fr)}.hls .hfg .n,.hls .hfg .r,.hls .hfg .hfk{grid-column:auto}.hls .hrow{padding:8px 10px;margin-top:6px}.hls .hfg input:not([type=checkbox]),.hls .hfg select{padding:7px 8px;font-size:14px}}
.mtk2{display:grid;gap:6px;margin-top:4px}.mtk2>div{border-top:1px dashed var(--line);padding-top:6px}.mtk2>div:first-child{border-top:0;padding-top:0}.mtk2 select{margin-top:4px;max-width:420px}
`;document.head.appendChild(st)}

/* ---------- 17.1 · mensagem pronta na descrição da tarefa ---------- */
const MSG_RX=/(?:^|\n)[*_#\s]*(?:mensagem pronta|roteiro da liga[cç][aã]o)\s*:?[*_]*\s*:?[*_]*[ \t]*\n?/i;
/* devolve só a mensagem, sem sinais de formatação e com as linhas em branco preservadas */
function msgOf(s){s=String(s||'');const rich=isRich(s),t=(rich?s.slice(TXM.length):s).replace(/\r\n?/g,'\n'),m=MSG_RX.exec(t);if(!m)return '';
 const b=t.slice(m.index+m[0].length);return (rich?b.split('\n').map(l=>{if(!l.trim())return '';const li=/^\s*(-|\d+\.)\s+/.exec(l);return (li?li[1]+' ':'')+txPlain(TXM+(li?l.slice(li[0].length):l))}).join('\n'):b).replace(/[\u200B\u2060]/g,'').replace(/\u00a0/g,' ').trim()}
const cpMsg=t=>{const bad=()=>toast('Não consegui copiar. Selecione o texto e copie.');if(!navigator.clipboard){bad();return}navigator.clipboard.writeText(t).then(()=>toast('Mensagem copiada. É só colar.'),bad)};
A.cpMsg=d=>cpMsg(d.m);

/* ---------- 17.1 · contatos repetidos ---------- */
const PJ=o=>JSON.parse(JSON.stringify(o));
const full8=c=>telsOf(c,false).map(x=>digits(x.n).slice(-8)).filter(x=>x.length===8);
const dupNo=(a,b)=>(a.nd||[]).includes(b.id)||(b.nd||[]).includes(a.id);
let DUPC={k:'',L:[]};
/* os dois aparecem na família de uma mesma pessoa (ex.: filho num cadastro e neto no outro) */
const relShare=(x,y)=>S.contacts.some(c=>c.id!==x&&c.id!==y&&(c.fam||[]).some(m=>m.pid===x)&&(c.fam||[]).some(m=>m.pid===y));
/* o que a pessoa x é de r: primeiro a lista de r, depois a lista de x */
const relOf=(x,r)=>{const m=(r.fam||[]).find(m=>m.pid===x.id);if(m&&m.rel)return m.rel;const n=(x.fam||[]).find(m=>m.pid===r.id);return n&&n.rel?REL_INV[n.rel]||'Outro':''};
/* parentes com quem os dois cadastros têm parentescos diferentes, juntos quando a dúvida é a mesma (pai e mãe) */
function relDif(a,b){const G=[];S.contacts.forEach(r=>{if(r===a||r===b)return;const ra=relOf(a,r),rb=relOf(b,r);if(!ra||!rb||ra===rb)return;const g=G.find(g=>g.ra===ra&&g.rb===rb);if(g)g.r.push(r);else G.push({ra,rb,r:[r]})});return G}
function dupList(){
 if(!S||!S.contacts)return[];
 const k=S.contacts.map(c=>[c.id,c.nome,c.igrejaId,c.conjugeId,c.aniv,c.email,c.telefone,(c.tels||[]).map(t=>t.n).join('/'),(c.nd||[]).join('/'),(c.fam||[]).map(m=>m.pid+m.rel).join('/')].join('|')).join('\n');
 if(DUPC.k===k)return DUPC.L;
 const X=S.contacts.filter(c=>!badNm(c.nome)).map(c=>{const n=nmKey(nmClean(c.nome)),w=n.split(' ').filter(x=>!/^(de|da|do|dos|das|e)$/.test(x));return{c,w,ph:w.map(phon),t:full8(c),m:nrmG(c.email),up:parentsOf(c),kd:kidsOf(c),sp:spOf(c)}}).filter(x=>x.w.length&&x.ph[0]),L=[];
 for(let i=0;i<X.length;i++)for(let j=i+1;j<X.length;j++){
  const a=X[i],b=X[j];if(a.ph[0]!==b.ph[0]&&!(a.m&&a.m===b.m))continue;if(dupNo(a.c,b.c)||a.sp===b.c||b.sp===a.c||a.up.includes(b.c)||b.up.includes(a.c))continue;
  const la=a.ph[a.ph.length-1],lb=b.ph[b.ph.length-1],one=a.w.length===1||b.w.length===1,nm=a.ph[0]===b.ph[0]&&(one||la===lb||a.ph.slice(1).some(p=>p.length>2&&b.ph.includes(p)));
  const pa=a.up.some(p=>b.up.includes(p)),pdif=a.up.length&&b.up.length&&!pa,ig=!!a.c.igrejaId&&a.c.igrejaId===b.c.igrejaId,tel=a.t.some(t=>b.t.includes(t)),em=!!a.m&&a.m===b.m,
   sps=a.sp&&b.sp&&(a.sp===b.sp||nmSame(a.sp.nome,b.sp.nome)>0),spd=a.sp&&b.sp&&!sps,ad=a.c.aniv&&b.c.aniv&&a.c.aniv.slice(5)!==b.c.aniv.slice(5),wh=[];
  const rl=relShare(a.c.id,b.c.id);if(pdif&&!rl)continue;let p=0;
  if(nm){if(pa){p=5;wh.push('mesmos pais')}else if(rl){p=5;wh.push('mesma família')}if(sps){p=Math.max(p,5);wh.push('mesmo cônjuge')}if(ig&&!spd&&!(ad&&!pa)){p=Math.max(p,one?2:4);wh.push('mesma igreja')}if(!one&&!spd&&!ad){p=Math.max(p,3);wh.push('nome completo parecido')}}
  if(tel&&nm){p=6;wh.push('mesmo telefone')}if(em&&nm){p=6;wh.push('mesmo e-mail')}
  if(ad&&p<5)p=0;if(p)L.push({a:a.c,b:b.c,p,wh})}
 L.sort((x,y)=>y.p-x.p||nmKey(x.a.nome).localeCompare(nmKey(y.a.nome),'pt'));DUPC={k,L};return L}
const dupN=()=>{try{return dupList().length}catch(e){return 0}};
const dupTag=()=>{const n=dupN();return n?` <button type="button" class="dupt" data-a="dupOpen">${n} possível(is) repetido(s)</button>`:''};
const dupBanner=()=>{const n=dupN();return n?`<div class="note dupb"><div class="grow"><b>${n===1?'Há 1 possível contato repetido.':'Há '+n+' possíveis contatos repetidos.'}</b><div class="sml">${esc(dupList().slice(0,3).map(x=>x.a.nome+' e '+x.b.nome).join('; '))}${n>3?'…':''}</div></div>${btn('dupOpen','Conferir','','sm')}</div>`:''};
/* quanto cada cadastro já tem de informação */
const dupCnt=c=>{const f=k=>(S[k]||[]).filter(x=>x.contactId===c.id).length;return{t:S.tasks.filter(x=>x.contactId===c.id&&!x.done).length,h:f('history'),g:f('gifts'),e:f('events'),p:f('prayers'),f:(c.fotos||[]).length}};
const dupPts=c=>{const n=dupCnt(c);return n.t+n.h*3+n.g*3+n.e*2+n.p*2+n.f*2+Object.values(c).filter(v=>typeof v==='string'&&v).length+(nmClean(c.nome)===c.nome?2:0)};
const dupSum=c=>{const n=dupCnt(c);return[n.t&&n.t+' tarefa(s)',n.h&&n.h+' no histórico',n.g&&n.g+' oferta(s)',n.e&&n.e+' compromisso(s)',n.p&&n.p+' pedido(s) de oração',n.f&&n.f+' foto(s)'].filter(Boolean).join(' · ')||'sem registros'};
const dupCard=(c)=>`<div class="dupc">${avatar(c)}<div class="grow"><b class="kn" data-a="dupSee" data-id="${esc(c.id)}">${esc(c.nome)}</b><span class="mut sml">${esc((chById(c.igrejaId)||{}).name||'Sem igreja')}</span>${kinLine(c)}${c.aniv?`<span class="mut sml">Aniversário ${fd(c.aniv)}</span>`:''}<span class="mut sml">${esc(dupSum(c))}</span></div></div>`;
function dupDlg(){const L=dupList(),nd=S.contacts.reduce((n,c)=>n+(c.nd||[]).filter(i=>S.contacts.some(x=>x.id===i)).length,0);U.dup=null;
 holSheet('Contatos repetidos',`<div class="sml mut" style="margin-bottom:8px">Nomes iguais ou parecidos na mesma família, na mesma igreja, com o mesmo telefone ou o mesmo e-mail. Nada muda sem você confirmar.</div>
 ${L.map(x=>`<div class="dupp"><div class="dup2">${dupCard(x.a)}${dupCard(x.b)}</div><div class="sml mut">Por quê: ${esc(x.wh.join(', '))}.</div><div class="row" style="margin-top:8px">${btn('dupUni','Unificar…',`data-x="${esc(x.a.id)}" data-y="${esc(x.b.id)}"`,'sm')}${btn('dupNot','Não são a mesma pessoa',`data-x="${esc(x.a.id)}" data-y="${esc(x.b.id)}"`,'ghost sm')}</div></div>`).join('')||empty('Nenhum contato repetido.')}
 <div class="sh-f">${nd?`<button type="button" class="btn ghost sm" data-a="dupReset">Rever os que marquei como diferentes (${nd})</button>`:''}<span class="sp"></span><button type="button" class="btn" data-a="closeM">Fechar</button></div>`,'dps')}
/* campos em que os dois têm valores diferentes */
const DUP_SK=new Set(['id','u','nome','fotos','groups','tipos','fam','notas','tels','telefone','whatsapp','conjuge','conjugeId','anivConjuge','nd','mg','nsp','cod','cok','coh','freq','filhos','irmaos','__need']);
const dupLab=k=>{for(const t of Object.keys(S.fields||{})){const f=(S.fields[t]||[]).find(x=>x.k===k);if(f)return f.label}return({relStatus:'Status do relacionamento',relOutro:'Relacionamento (outro)',conjugeAnt:'Cônjuge anterior',genero:'Gênero',viaIgrejaId:'Igreja da parceria'})[k]||''};
const dupVal=(k,v)=>{if(/Id$/.test(k)){const e=cById(v);return e?e.name||e.nome:v}if(k==='fase')return(S.phases.find(p=>p.id===v)||{}).name||v;if(/^\d{4}-\d{2}-\d{2}$/.test(v))return fd(v);return v===true?'Sim':v===false?'Não':typeof v==='object'?'(vários dados)':String(v)};
const vz=v=>v===undefined||v===null||v===''||v===false||(Array.isArray(v)&&!v.length);
/* data que entrou no nome por engano: "Isaac (15/04" */
const nmAniv=c=>{if(nmClean(c.nome)===c.nome)return '';const k=kidsParse(c.nome)[0];return k?k.aniv:''};
function dupAsk(a,b){const A0=Object.assign({},a),B0=Object.assign({},b);[A0,B0].forEach(c=>{if(!c.aniv)c.aniv=nmAniv(c)});
 return{A0,B0,F:[...new Set(Object.keys(A0).concat(Object.keys(B0)))].filter(k=>!DUP_SK.has(k)&&!vz(A0[k])&&!vz(B0[k])&&JSON.stringify(A0[k])!==JSON.stringify(B0[k])&&!(k==='aniv'&&false))}}
function dupUniDlg(){const D=U.dup,a=cById(D.x),b=cById(D.y);if(!a||!b){dupDlg();return}
 const {A0,B0,F}=dupAsk(a,b),keep=D.keep===b.id?b:a,sa=spOf(a),sb=spOf(b),spQ=(sa||a.conjuge)&&(sb||b.conjuge)&&!(sa&&sa===sb)&&nrmG(a.conjuge)!==nrmG(b.conjuge);
 const nms=[...new Set([a.nome,b.nome,nmClean(a.nome),nmClean(b.nome)])].filter(n=>n&&!/[(\d]/.test(n));if(D.nome===undefined)D.nome=nms.includes(keep.nome)?keep.nome:nms[0]||keep.nome;
 const def=k=>{if(D.f[k])return D.f[k];if(k==='aniv'&&noYear(A0.aniv)!==noYear(B0.aniv)&&A0.aniv.slice(5)===B0.aniv.slice(5))return noYear(A0.aniv)?'b':'a';if(k==='parceiroDesde')return A0[k]<B0[k]?'a':'b';if(k==='fase'){const f0=(S.phases.find(p=>!p.partner)||{}).id;if(A0.fase===f0)return 'b';if(B0.fase===f0)return 'a'}return keep===a?'a':'b'};
 const rad=(k,l,va,vb)=>{const v=D.f[k]=def(k);return `<div class="dupf"><small>${esc(l)}</small><label class="chk"><input type="radio" name="du_${esc(k)}" data-c="dupF" data-k="${esc(k)}" value="a"${v==='a'?' checked':''}> ${esc(va)}</label><label class="chk"><input type="radio" name="du_${esc(k)}" data-c="dupF" data-k="${esc(k)}" value="b"${v==='b'?' checked':''}> ${esc(vb)}</label></div>`};
 const RD=relDif(a,b),rds=RD.map((g,i)=>rad('rel'+i,'O que '+(D.nome||'esta pessoa')+' é de '+joinE(g.r.map(r=>r.nome)),g.ra,g.rb)).join('');
 const vis=F.filter(k=>dupLab(k));F.filter(k=>!dupLab(k)).forEach(k=>D.f[k]=def(k));
 holSheet('Unificar contatos',`<h4 class="fsec">Qual cadastro fica?</h4><div class="dup2">${[a,b].map(c=>`<label class="dupk${keep===c?' on':''}"><input type="radio" name="dukeep" data-c="dupK" value="${esc(c.id)}"${keep===c?' checked':''}>${dupCard(c)}</label>`).join('')}</div>
 <h4 class="fsec">Nome</h4><input type="text" id="dupNm" data-c="dupNm" value="${esc(D.nome)}">${nms.length>1?`<div class="row" style="margin-top:6px">${nms.map(n=>btn('dupName',esc(n),`data-n="${esc(n)}"`,'soft sm')).join('')}</div>`:''}
 ${vis.length||spQ||rds?`<h4 class="fsec">Os dois têm valores diferentes. Qual vale?</h4><div class="dupfs">${rds}${spQ?rad('conjuge','Cônjuge',sa?sa.nome:a.conjuge,sb?sb.nome:b.conjuge):''}${vis.map(k=>rad(k,dupLab(k),dupVal(k,A0[k]),dupVal(k,B0[k]))).join('')}</div>`:''}
 <div class="note blue" style="margin-top:12px">Tudo dos dois fica junto num cadastro só: tarefas, histórico, compromissos, ofertas, pedidos de oração, fotos, telefones, notas, família, grupos e sociedades. O outro cadastro deixa de existir, aqui e nos outros aparelhos.</div>
 <div class="sh-f"><button type="button" class="btn ghost" data-a="dupOpen">Voltar</button><span class="sp"></span><button type="button" class="btn" data-a="dupGo">Unificar</button></div>`,'dps')}
/* troca o id antigo pelo novo em qualquer lugar de um registro */
function idSwap(o,from,to){let n=0;
 if(Array.isArray(o)){for(let i=0;i<o.length;i++){if(o[i]===from){o[i]=to;n++}else if(o[i]&&typeof o[i]==='object')n+=idSwap(o[i],from,to)}
  if(n&&o.every(x=>typeof x==='string')){const u=[...new Set(o)];if(u.length!==o.length)o.splice(0,o.length,...u)}return n}
 Object.keys(o).forEach(k=>{const v=o[k];if(v===from){o[k]=to;n++}else if(v&&typeof v==='object')n+=idSwap(v,from,to);
  if(k===from){const x=o[k];delete o[k];n++;if(o[to]===undefined||o[to]==='')o[to]=x;else if(typeof x==='string'&&typeof o[to]==='string'&&x&&!nrmG(o[to]).split(/,\s*/).includes(nrmG(x))&&!/^\d{4}-/.test(x))o[to]=o[to]+', '+x}});
 return n}
const SWAPC=['churches','gifts','tasks','history','events','campaigns','requests','series','prayers','praySess','evSeries'];
const swapAll=(from,to)=>SWAPC.forEach(k=>(S[k]||[]).forEach(r=>idSwap(r,from,to)));
function dupMerge(D){
 const a=cById(D.x),b=cById(D.y),w=D.keep===b.id?b:a,l=w===a?b:a,{A0,B0,F}=dupAsk(a,b),W=w===a?A0:B0,X=w===a?B0:A0,sw=spOf(w),sl=spOf(l);
 try{verKeep('contacts',l,null,'unificado com '+(D.nome||w.nome));verKeep('contacts',w,null,'antes de unificar com '+l.nome)}catch(e){}
 relDif(a,b).forEach((g,i)=>{const v=D.f['rel'+i]||(w===a?'a':'b'),out=v==='a'?b:a;g.r.forEach(r=>{r.fam=(r.fam||[]).filter(m=>m.pid!==out.id);out.fam=(out.fam||[]).filter(m=>m.pid!==r.id)})});
 const oldN=[a.nome,b.nome].map(n=>nrmG(nmClean(n)));
 [w,l].forEach(famFresh);const lid=l.id,wid=w.id;
 /* tarefas automáticas em aberto que os dois tinham: fica uma só */
 const op=S.tasks.filter(t=>t.contactId===wid&&!t.done&&t.auto),dupT=new Set(S.tasks.filter(t=>t.contactId===lid&&!t.done&&t.auto&&op.some(o=>String(o.auto).split(':')[0]===String(t.auto).split(':')[0]&&(t.auto==='freq'||(o.date===t.date&&o.type===t.type)))).map(t=>t.id));
 if(dupT.size)S.tasks=S.tasks.filter(t=>!dupT.has(t.id));
 /* campos simples */
 new Set(Object.keys(W).concat(Object.keys(X))).forEach(k=>{if(DUP_SK.has(k))return;if(F.includes(k)){const c=D.f[k]==='b'?B0:D.f[k]==='a'?A0:W;w[k]=PJ(c[k])}else if(!vz(W[k]))w[k]=W[k];else if(!vz(X[k]))w[k]=PJ(X[k])});
 const uni=(k)=>{const u=[...new Set((w[k]||[]).concat(l[k]||[]))];if(u.length||w[k])w[k]=u};['fotos','groups','tipos'].forEach(uni);
 if(!w.freq&&l.freq)w.freq=PJ(l.freq);
 const T=telsOf(w,false).map(PJ);telsOf(l,false).forEach(t=>{if(!T.some(x=>digits(x.n).slice(-8)===digits(t.n).slice(-8)))T.push(PJ(t))});if(T.length){w.tels=T;telsPost(w,false)}
 const na=String(w.notas||''),nb=String(l.notas||'');if(nb.trim()&&!na.includes(nb))w.notas=!na.trim()?nb:isRich(na)||isRich(nb)?TXM+[na,nb].map(x=>isRich(x)?x.slice(TXM.length):rtEsc(x)).join('\n\n'):na+'\n\n'+nb;
 /* cônjuge */
 const pick=D.f.conjuge?(D.f.conjuge==='a'?a:b):(sw||w.conjuge)?(sw||!sl?w:l):l,sp=pick===w?sw:sl,cj=sp?sp.nome:pick.conjuge||'';
 [sw,sl].forEach(s=>{if(s&&s!==sp&&(s.conjugeId===wid||s.conjugeId===lid)){s.conjugeId='';s.conjuge='';s.anivConjuge=''}});
 if(cj||pick.conjugeId){w.conjuge=cj;w.conjugeId=sp?sp.id:'';if(pick.anivConjuge)w.anivConjuge=pick.anivConjuge}
 w.nome=D.nome.trim()||w.nome;
 if(sp){sp.conjugeId=wid;sp.conjuge=w.nome;if(w.aniv)sp.anivConjuge=w.aniv;if(sp.aniv)w.anivConjuge=sp.aniv}
 /* família e ligações */
 w.fam=(w.fam||[]).concat(PJ(l.fam||[]));w.nd=[...new Set((w.nd||[]).concat(l.nd||[]))].filter(x=>x!==wid&&x!==lid);if(!w.nd.length)delete w.nd;
 w.mg=[...new Set((w.mg||[]).concat(l.mg||[],[lid]))];
 S.contacts=S.contacts.filter(c=>c.id!==lid);
 S.contacts.forEach(c=>{if(c===w)return;if(idSwap(c,lid,wid)&&Array.isArray(c.nd))c.nd=c.nd.filter(x=>x!==c.id)});
 w.fam.forEach(m=>{if(m.pid===lid)m.pid=wid});
 S.contacts.forEach(c=>{if(!Array.isArray(c.fam))return;if(c!==w&&!c.fam.some(m=>m.pid===wid))return;const seen=new Map(),f=[];c.fam.forEach(m=>{if(m.pid===c.id)return;const k=m.pid||'n:'+nrmG(m.nome)+m.rel,o=seen.get(k);if(o){Object.keys(m).forEach(x=>{if(vz(o[x])&&!vz(m[x]))o[x]=m[x]});return}seen.set(k,m);f.push(m)});c.fam=c===w?f:f.filter(m=>m.pid||!f.some(x=>x.pid===wid)||!oldN.includes(nrmG(nmClean(m.nome))));c.fam.forEach(m=>{if(m.pid===wid){m.nome=w.nome;if(w.aniv)m.aniv=w.aniv}})});
 famFresh(w);swapAll(lid,wid);
 try{socReconcile&&socReconcile()}catch(e){}
 KIN=null;try{famSync(w);syncDates(w);if(sp)syncDates(sp)}catch(e){console.error(e)}KIN=null;
 if(U.cid===lid)U.cid=wid;return w}
/* registro que chega de outro aparelho ainda apontando para o cadastro que foi unido */
function dupRelink(){const mp=new Map();S.contacts.forEach(c=>(c.mg||[]).forEach(o=>mp.set(o,c.id)));if(!mp.size)return 0;let n=0;const ids=new Set(S.contacts.map(c=>c.id));
 mp.forEach((to,from)=>{if(ids.has(from))return;SWAPC.forEach(k=>(S[k]||[]).forEach(r=>{n+=idSwap(r,from,to)}));S.contacts.forEach(c=>{if(c.id!==to){const m=PJ(c.mg||[]);const q=idSwap(c,from,to);if(q&&c.mg)c.mg=m;n+=q}})});return n}
Object.assign(A,{
 dupOpen(){dupDlg()},dupSee(d,e){if(e&&e.preventDefault)e.preventDefault();closeM();A.selP({id:d.id})},
 dupNot(d){const a=cById(d.x),b=cById(d.y);if(!a||!b)return;a.nd=[...new Set((a.nd||[]).concat(b.id))];commit();dupDlg();toast('Certo, não aviso mais sobre estes dois.')},
 dupReset(){S.contacts.forEach(c=>{delete c.nd});commit();dupDlg()},
 dupUni(d){const a=cById(d.x),b=cById(d.y);if(!a||!b)return;U.dup={x:a.id,y:b.id,keep:dupPts(b)>dupPts(a)?b.id:a.id,f:{}};dupUniDlg();const sh=$('#modal .sheet');if(sh)sh.scrollTop=0},
 dupName(d){U.dup.nome=d.n;$('#dupNm').value=d.n},
 dupGo(){const D=U.dup;if(!D)return;D.nome=$('#dupNm').value.trim();if(!D.nome){toast('Escreva o nome.');return}const l=cById(D.keep===D.x?D.y:D.x);
  ask('Unificar em “'+D.nome+'”? O cadastro “'+l.nome+'” deixa de existir e tudo o que era dele passa para este.',()=>{
   const K=SWAPC.concat(['contacts']),snap=JSON.stringify(K.map(k=>S[k]||[]));
   try{const w=dupMerge(D);U.dupU={K,snap};commit();dupDlg();toastUndo('Contatos unificados em '+w.nome+'.');const b=$('#utoast [data-a=doUndo]');if(b)b.dataset.a='dupUndo'}
   catch(e){const v=JSON.parse(snap);K.forEach((k,i)=>S[k]=v[i]);KIN=null;commit();toast('Não consegui unificar. Nada foi mudado.');console.error(e)}})},
 dupUndo(){const u=U.dupU;if(!u)return;const v=JSON.parse(u.snap);u.K.forEach((k,i)=>S[k]=v[i]);U.dupU=null;KIN=null;const el=$('#utoast');if(el)el.classList.remove('on');commit();if($('#modal .dps'))dupDlg();toast('Desfeito.')}});
Object.assign(C,{dupK(el){U.dup.keep=el.value;U.dup.f={};U.dup.nome=undefined;dupUniDlg()},dupF(el){U.dup.f[el.dataset.k]=el.value},dupNm(el){U.dup.nome=el.value}});
{const _ln=window.lockNow;window.lockNow=function(){U.hf=U.dup=U.dupU=null;DUPC={k:'',L:[]};KIN=null;return _ln.apply(this,arguments)}}
{const st=document.createElement('style');st.textContent=`
.dupt{border:0;background:#FBE3B8;color:#7A4B00;font-weight:700;font-size:12px;border-radius:99px;padding:3px 10px;margin-left:4px;cursor:pointer}
.dupb{display:flex;align-items:center;gap:12px;flex-wrap:wrap}.dupb .grow{flex:1;min-width:200px}
.dupp{border:1px solid var(--line);border-radius:16px;padding:12px;margin-top:10px}.dup2{display:grid;gap:10px;grid-template-columns:1fr}@media(min-width:620px){.dup2{grid-template-columns:1fr 1fr}}
.dupc{display:flex;gap:10px;align-items:flex-start;min-width:0;flex:1}.dupc .grow{min-width:0}.dupc .grow>*{display:block;overflow-wrap:anywhere}.dupp .sml{margin-top:4px}
.dupk{display:flex;gap:10px;align-items:flex-start;border:2px solid var(--line);border-radius:16px;padding:10px;cursor:pointer}.dupk.on{border-color:var(--pri);background:#F2F7F3}.dupk input{width:20px;height:20px;flex:none;margin-top:10px}
.dupfs{display:grid;gap:8px}.dupf{border:1px solid var(--line);border-radius:12px;padding:8px 12px;display:grid;gap:4px}.dupf small{font-weight:700;color:var(--mut)}.dupf .chk{display:flex;gap:8px;align-items:flex-start;overflow-wrap:anywhere}.dupf input{width:18px;height:18px;flex:none}
`;document.head.appendChild(st)}

/* ---------- 17.1 · símbolos: bolo = aniversário, coração = casado, criança = filho(a) ---------- */
Object.assign(ICO,{cake:'<path d="M3 20.5h18M5 20.5V13a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v7.5M5 15.500c1.2 1.3 2.3 1.3 3.5 0s2.3-1.3 3.5 0 2.3 1.3 3.5 0 2.3-1.3 3.5 0M8 11V8M12 11V8M16 11V8M8 4.200v1M12 4.200v1M16 4.200v1"/>',kid:'<circle cx="12" cy="6.5" r="3.5"/><path d="M6.5 12.500l5.5 1.7 5.5-1.700M12 14.200v2.800M12 17l-3 4M12 17l3 4"/>'});

/* ---------- 17.1 · idade exata ---------- */
const plN=(n,a,b)=>n+' '+(n===1?a:b);
/* menos de 3 meses: só dias; até 1 ano: meses e dias; depois: anos, meses e dias */
function ageFull(d){const a=ageParts(d);if(!a)return '';if(a.y<1&&a.m<3)return a.d?plN(a.d,'dia','dias'):'nasceu hoje';
 const b=new Date(d+'T12:00'),t=new Date(TODAY+'T12:00'),x=new Date(b.getFullYear(),b.getMonth()+a.y*12+a.m,1,12);x.setDate(Math.min(b.getDate(),new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));
 return joinE([a.y?plN(a.y,'ano','anos'):'',a.m?plN(a.m,'mês','meses'):'',(n=>n>0?plN(n,'dia','dias'):'')(Math.round((t-x)/864e5))].filter(Boolean))}
const ageHint=v=>v&&!noYear(v)&&v>TODAY?'Data no futuro: confira o ano.':(a=>a?'Idade hoje: '+a:'')(ageTxt(v));
function ageRefresh(el){
 const n=el.name;
 if(n==='fx_a'||n==='gx_a'){const b=el.closest('.fxd').querySelector('.fxa');if(b)b.textContent=ageHint(el.value);return}
 let t='';if(n==='f_aniv'||n==='f_anivConjuge')t=ageHint(el.value);else if(n==='f_anivCasamento')t=wedTxt(el.value);else return;
 let b=el.parentElement.querySelector(':scope>.ageh');if(!b){b=document.createElement('div');b.className='ageh';el.insertAdjacentElement('afterend',b)}b.textContent=t}

/* ---------- 17.1 · cabeçalho da ficha: família com o aniversário embaixo de cada nome ---------- */
const anv=d=>d?`<small class="anv" title="Aniversário ${esc(fd(d))}">ANIV ${fdm(d)}</small>`:'';
function headKin(c){
 const {P,K,pl,kl}=kinParts(c),s=spOf(c),cell=(h,d)=>`<span class="kc">${h}${anv(d)}</span>`,ln=x=>`<span class="kn" data-a="selP" data-id="${esc(x.id)}" title="Abrir o cadastro">${esc(x.nome)}</span>`,lo=n=>`<span class="kn" data-a="tab" data-t="familia" title="Sem cadastro: ver na guia Família">${esc(n)}</span>`;
 const a=P.map(ln).concat(pl.map(lo));
 return `<span class="kc"><span class="hkn">${esc(c.nome)}</span>${anv(c.aniv)}</span>`
  +(s||c.conjuge?cell(spLink(c),(s&&s.aniv)||c.anivConjuge):'')
  +(a.length?cell(`<span class="splink kin">${ic('kid')} ${kidLab(c)} ${joinE(a)}</span>`,''):'')
  +(K.length||kl.length?`<span class="hkg"><span class="hkl">${parLab(c)}:</span>${K.map(k=>cell(`<span class="splink kin">${ln(k)}</span>`,k.aniv)).join('')}${kl.map(n=>cell(`<span class="splink kin">${lo(n)}</span>`,'')).join('')}</span>`:'')}
/* aniversários subiram para o cabeçalho; aqui fica só o casamento */
function famExtra(c){return c.anivCasamento?`<div class="row" style="margin-top:14px"><span class="chip" style="--c:var(--rose)">${ic('heart')} Casamento ${fdm(c.anivCasamento)}${wedTxt(c.anivCasamento)?' · '+wedTxt(c.anivCasamento):''}</span></div>`:''}

/* ---------- 17.1 · guia Família: filhos, nora/genro, netos e nomes sem cadastro ---------- */
/* parentes que se deduzem das ligações dos filhos; não são gravados */
function kinAuto(c){const out=[],K=kidsOf(c),has=x=>x===c||K.includes(x)||out.some(o=>o.p===x)||(c.fam||[]).some(m=>m.pid===x.id||(!m.pid&&!isKid(m)&&nmSame(m.nome,x.nome)===2));
 K.forEach(k=>{const s=spOf(k);if(s&&!has(s))out.push({p:s,rel:(g=>g==='f'?'Nora':g==='m'?'Genro':'Genro/Nora')(gOf(s)),via:'cônjuge de '+k.nome})});
 K.forEach(k=>kidsOf(k).forEach(n=>{if(!has(n))out.push({p:n,rel:(g=>g==='f'?'Neta':g==='m'?'Neto':'Neto(a)')(gOf(n)),via:joinE(parentsOf(n).filter(x=>K.includes(x)).map(x=>(gOf(n)==='f'?'filha de ':gOf(n)==='m'?'filho de ':'filho(a) de ')+x.nome))})}));
 return out}
function kinView(c,kids){
 const a=(c.fam||[]).filter(m=>kids?isKid(m):!isKid(m)),au=kids?[]:kinAuto(c);if(!a.length&&!au.length)return '<span class="mut">—</span>';
 const row=(p,nm,bits,x='')=>`<div class="kinr${p?' clk':''}"${p?` data-a="selP" data-id="${esc(p.id)}"`:''}>${p?avatar(p):`<div class="av" style="--c:${pc(2)}">${esc(initials(nmClean(nm)||nm))}</div>`}<div class="grow"><b>${esc(nm)}</b><span class="mut sml kinb">${bits.filter(Boolean).join(' · ')}</span>${x}</div></div>`;
 const info=(p,m)=>{const an=(p&&p.aniv)||m.aniv,ag=ageTxt(an),s=p&&spOf(p),sn=s?s.nome:(p&&p.conjuge)||m.sp,ec=m.ec&&m.ec!=='Casado(a)'?m.ec:sn?'Casado(a)':m.ec||'',cas=(p&&p.anivCasamento)||m.cas;
  return[an?`<span class="nw">${ic('cake')} ${fdm(an)}</span>`:'',ag,ec==='Casado(a)'?`<span class="nw">${ic('heart')} Casado(a)</span>${sn?' com '+esc(sn):''}${cas?' · '+fd(cas):''}`:esc(ec)]};
 return `<div class="kinL">${a.map(m=>{const p=m.pid&&pById(m.pid),nm=p?nmS(p):nmOf(m),rel=kids?'':esc(m.rel==='Esposa'||m.rel==='Marido'?'Cônjuge':m.rel==='Pai/Mãe'&&p?parLab(p):m.rel||'');
  return row(p,nm,[rel].concat(info(p,m)),p?(isPar(m)||spOf(c)===p?'':`<button type="button" class="lnk fspl" data-a="famSplit" data-id="${esc(c.id)}" data-k="${esc(p.id)}">Não é a mesma pessoa?</button>`):`<span class="sml mut" style="display:block">Sem cadastro no Elo.</span><span class="row" style="margin-top:4px;gap:6px">${btn('famLoDel','Remover da família',`data-id="${esc(c.id)}" data-m="${esc(m.id)}"`,'ghost sm')}${btn('famLoNew','Criar contato',`data-id="${esc(c.id)}" data-m="${esc(m.id)}"`,'soft sm')}</span>`)}).join('')}${au.map(o=>row(o.p,o.p.nome,[esc(o.rel+(o.via?', '+o.via:''))].concat(info(o.p,{}).slice(0,o.via.startsWith('cônjuge')?2:3)))).join('')}</div>`}

/* ---------- 17.1 · edição da família ---------- */
const fxDate=(n,v,t)=>`<span class="fxd"><input type="date" name="${n}" title="${t}" aria-label="${t}" value="${esc(v||'')}"><span class="fxa"></span></span>`;
/* fxgRow: ver Atualização 17.5 */
function fxRow(m,kind){
 m=m||{};const p=m.pid&&S.contacts.find(x=>x.id===m.pid),ph=p&&p.fotos&&p.fotos[0],s=p&&spOf(p),sn=s?s.nome:m.sp||'',ec=m.ec||(s?'Casado(a)':''),nm=nmOf(m),gk=p&&kind==='f'?kidsOf(p):[];
 const rels=(S.relacoes||REL_PAD).filter(r=>!['Filho(a)','Marido','Esposa','Cônjuge'].includes(r)),rr=m.rel&&!rels.includes(m.rel)&&m.rel!=='Filho(a)'?rels.concat([m.rel]):rels;
 return `<div class="fxr ${kind==='p'?'fp':'ff'}" data-k="${kind}"><div class="fxm"><input type="text" name="fx_n" placeholder="${kind==='f'?'Nome do filho(a)':'Nome'}" value="${esc(nm)}">${kind==='p'?`<select name="fx_r" aria-label="Parentesco"><option value="">Parentesco</option>${rr.map(o=>`<option value="${esc(o)}"${o===m.rel?' selected':''}>${esc(o)}</option>`).join('')}</select>`:''}${fxDate('fx_a',(p&&p.aniv)||m.aniv,'Data de nascimento')}<select name="fx_e" aria-label="Estado civil"><option value="">Estado civil</option>${EC.map(o=>`<option${o===ec?' selected':''}>${esc(o)}</option>`).join('')}</select><label class="btn soft sm fxph" title="Foto"><span class="fxi">${ph?`<img src="${ph}" alt="">`:ic('camera')}</span><input type="file" accept="image/*" hidden name="fx_file"></label><button type="button" class="ib sm fxx" data-a="fxDel" aria-label="Remover ${esc(nm)}">${ic('x')}</button></div>
 <div class="fxs" style="${ec==='Casado(a)'?'display:flex':''}"><div class="fxl"><small>Nome do cônjuge</small><input type="text" name="fx_sp" value="${esc(sn)}"></div><div class="fxl"><small>Data do casamento</small><span class="fxd"><input type="date" name="fx_c" aria-label="Data do casamento" value="${esc((p&&p.anivCasamento)||m.cas||'')}"></span></div></div>
 ${kind==='f'?`<div class="fxg">${gk.length?`<div class="sml mut">Filhos de ${esc(nm)}: ${esc(joinE(gk.map(x=>x.nome)))}</div>`:''}<div class="fxgb"></div><button type="button" class="lnk" data-a="fxgAdd">+ Filho(a) ${nm?'de '+esc(nm):'dele(a)'}</button></div>`:''}
 <input type="hidden" name="fx_id" value="${esc(m.id||'')}"><input type="hidden" name="fx_pid" value="${esc(m.pid||'')}"><input type="hidden" name="fx_foto" value=""></div>`}
function readFx(frm,kind){return [...frm.querySelectorAll('.fxr[data-k="'+kind+'"]')].map(r=>{const g=n=>{const e=r.querySelector('[name='+n+']');return e?e.value:''},ec=g('fx_e');
 return{id:g('fx_id')||uid(),pid:g('fx_pid'),nome:g('fx_n').trim(),rel:kind==='f'?'Filho(a)':(g('fx_r')||'Outro'),aniv:g('fx_a'),ec,sp:ec==='Casado(a)'?g('fx_sp').trim():'',cas:ec==='Casado(a)'?g('fx_c'):'',foto:g('fx_foto'),
  g:[...r.querySelectorAll('.fxgr')].map(x=>({nome:x.querySelector('[name=gx_n]').value.trim(),aniv:x.querySelector('[name=gx_a]').value})).filter(x=>x.nome)}}).filter(m=>m.nome)}
Object.assign(A,{
 fxgAdd(d,e){const b=e.target.closest('.fxg').querySelector('.fxgb');b.insertAdjacentHTML('beforeend',fxgRow());b.lastElementChild.querySelector('input').focus()},
 fxgDel(d,e){e.target.closest('.fxgr').remove()},
 famLoDel(d){const c=cById(d.id),m=c&&(c.fam||[]).find(x=>x.id===d.m);if(!m)return;const s=spOf(c),n=nrmG(m.nome),q=x=>!x.pid&&nrmG(x.nome)===n,ds=s&&(s.fam||[]).some(q);
  ask('Remover “'+m.nome+'” da família de '+c.nome+(ds?' e de '+s.nome:'')+'?',()=>{c.fam=c.fam.filter(x=>x.id!==m.id);if(ds)s.fam=s.fam.filter(x=>!q(x));commit();toast('Removido da família.')})},
 famLoNew(d){const c=cById(d.id),m=c&&(c.fam||[]).find(x=>x.id===d.m);if(!m)return;const k=kidsParse(m.nome)[0],old=m.nome;if(k){m.nome=k.nome;if(!m.aniv&&k.aniv)m.aniv=k.aniv}
  famSync(c,new Set([m.id]));const s=spOf(c);if(s&&m.pid)(s.fam||[]).forEach(x=>{if(!x.pid&&nrmG(x.nome)===nrmG(old)&&!s.fam.some(y=>y.pid===m.pid)){x.pid=m.pid;x.nome=m.nome;const p=cById(m.pid);if(isKid(x)&&p)kidLink(s,p)}});commit()}});

/* cadastro novo para um parente, com a igreja e o endereço da família */
function kinNew(c,nome,aniv){const p=Object.assign({id:'p'+uid(),fotos:[],groups:(c.groups||[]).slice(),notas:'',tipos:[]},{nome,igrejaId:c.igrejaId||'',fase:(S.phases.find(p=>!p.partner)||{}).id,userStatus:c.userStatus||(S.userStatuses||[])[0]||'',genero:'',aniv:aniv||'',pais:c.pais||'Brasil'});
 ADDR_K.forEach(k=>{if(c[k])p[k]=c[k]});S.contacts.push(p);KIN=null;return p}
/* liga pai/mãe e filho nos dois cadastros */
function kidLink(p,k,m){if(!p||!k||p.id===k.id)return;p.fam=Array.isArray(p.fam)?p.fam:[];k.fam=Array.isArray(k.fam)?k.fam:[];
 const o=p.fam.find(x=>x.pid===k.id);if(!o)p.fam.push({id:uid(),nome:k.nome,rel:'Filho(a)',aniv:k.aniv||'',ec:(m&&m.ec)||'',sp:(m&&m.sp)||'',cas:(m&&m.cas)||'',pid:k.id});
 if(!k.fam.some(x=>x.pid===p.id))k.fam.push({id:uid(),nome:p.nome,rel:parRel(p),aniv:'',pid:p.id});KIN=null}
const kinCut=(a,b)=>{if(a&&Array.isArray(a.fam))a.fam=a.fam.filter(m=>m.pid!==b.id);if(b&&Array.isArray(b.fam))b.fam=b.fam.filter(m=>m.pid!==a.id);KIN=null};
/* grava a lista editada. Devolve quem saiu e quais linhas são novas (só essas podem criar cadastro) */
function famApply(c,v){
 const hasF='filhos' in v,hasP='parentes' in v;delete c.filhos;delete c.parentes;if(!hasF&&!hasP)return{rem:[],nov:new Set()};
 const old=Array.isArray(c.fam)?c.fam:[],nf=hasF?v.filhos:old.filter(isKid),np=hasP?v.parentes:old.filter(m=>!isKid(m)),nw=nf.concat(np);
 const rem=old.filter(o=>!nw.some(n=>(o.pid&&n.pid===o.pid)||n.id===o.id));
 rem.forEach(o=>{const p=o.pid&&S.contacts.find(x=>x.id===o.pid);if(p&&Array.isArray(p.fam))p.fam=p.fam.filter(x=>x.pid!==c.id)});
 c.fam=nw;KIN=null;return{rem:rem.filter(isKid),nov:new Set(nw.filter(n=>!n.pid&&!old.some(o=>o.id===n.id&&nrmG(o.nome)===nrmG(n.nome))).map(n=>n.id))}}

/* ---------- 17.1 · reproduzir a família para o cônjuge ---------- */
function spDiff(c,rem){const s=c&&spOf(c);if(!s)return null;const sf=(s.fam||[]).filter(isKid),K=(c.fam||[]).filter(m=>isKid(m)&&m.pid&&cById(m.pid)),no=c.nsp||[],it=[],lk=m=>sf.find(x=>x.pid===m.pid);
 K.forEach(m=>{const x=lk(m),p=cById(m.pid);if(!x){if(!no.includes(m.pid))it.push({k:'add',pid:m.pid,ec:m.ec,sp:m.sp,cas:m.cas,t:'Incluir '+p.nome+' como filho(a)'})}else if(m.ec&&m.ec!==(x.ec||''))it.push({k:'upd',pid:m.pid,ec:m.ec,sp:m.sp,cas:m.cas,t:p.nome+': estado civil '+m.ec})});
 (rem||[]).forEach(o=>{const x=o.pid?lk(o):sf.find(x=>!x.pid&&nrmG(x.nome)===nrmG(o.nome));if(x)it.push({k:'del',fid:x.id,pid:o.pid,t:'Tirar '+nmOf(x)})});
 sf.forEach(x=>{if(!x.pid&&!it.some(i=>i.fid===x.id)&&!(c.fam||[]).some(m=>!m.pid&&nrmG(m.nome)===nrmG(x.nome)))it.push({k:'del',fid:x.id,t:'Tirar “'+x.nome+'”, que não tem cadastro'})});
 return it.length?{c:c.id,s:s.id,it}:null}
function spCopy(D,on){const c=cById(D.c),s=cById(D.s);if(!c||!s)return;s.fam=(s.fam||[]).slice();
 D.it.forEach((i,n)=>{const p=i.pid&&cById(i.pid);if(!on.has(n)){if(i.k==='add')c.nsp=[...new Set((c.nsp||[]).concat(i.pid))];return}
  if(i.k==='add'){if(p){const o=s.fam.find(x=>x.pid===p.id);if(o)kinCut(s,p);kidLink(s,p,i)}}
  else if(i.k==='upd'){const o=s.fam.find(x=>x.pid===i.pid);if(o)Object.assign(o,{ec:i.ec||'',sp:i.sp||'',cas:i.cas||''})}
  else{s.fam=s.fam.filter(x=>x.id!==i.fid);if(p)kinCut(s,p)}});KIN=null}
/* pergunta depois de salvar, uma janela por vez */
function spAsk(L){L=(L||[]).slice();const nx=()=>{if(!S||!U.auth)return;const d=$('#dlg');if(d.classList.contains('on')||$('#modal').classList.contains('on')){if(L.length)setTimeout(nx,300);return}
  let D=null;while(L.length&&!D){const q=L.shift();D=spDiff(cById(q.id),q.rem)}if(!D)return;const c=cById(D.c),s=cById(D.s);
  d.innerHTML=`<div class="ov"></div><div class="sheet spq"><div class="sh-h"><b>Reproduzir as informações para o cônjuge?</b></div><p class="sml">Na família de <b>${esc(s.nome)}</b> (cônjuge de ${esc(c.nome)}):</p>${D.it.map((i,n)=>`<label class="chk"><input type="checkbox" value="${n}" checked> <span>${esc(i.t)}</span></label>`).join('')}<p class="sml mut">Nomes e aniversários já valem para os dois, porque ficam no cadastro de cada filho.</p><div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" id="spN">Não</button><button type="button" class="btn" id="spY">Sim, reproduzir</button></div></div>`;d.classList.add('on');
  const go=on=>{closeD();spCopy(D,on);commit();if(on.size)toast('Reproduzido em '+s.nome+'.');if(L.length)setTimeout(nx,200)};
  $('#spN').onclick=()=>go(new Set());$('#spY').onclick=()=>go(new Set([...d.querySelectorAll('.spq input:checked')].map(x=>+x.value)))};
 setTimeout(nx,150)}
/* salvar a família de uma vez: grava, liga e pergunta */
function famSave(c,v){const r=famApply(c,v),pr=famSync(c,r.nov);if('filhos' in v||'parentes' in v)spAsk([{id:c.id,rem:r.rem}].concat(pr.map(id=>({id}))))}

/* ---------- 17.1 · CSV: de quem é cada dado, filhos e outros parentes ---------- */
const pcGet=(M,n,row)=>M.pc.get(nmKey(n))||[...M.pc.values()].find(e=>e.row!==row&&nmSame(e.nome,n)===2)||null;
function famAll(c){if(!c||!cById(c.id))return[];const K=kidsOf(c),s=spOf(c);return[...new Set([...K,s,...parentsOf(c),...K.map(spOf),...K.flatMap(kidsOf),...(c.fam||[]).map(m=>m.pid&&cById(m.pid))].filter(x=>x&&x!==c))]}
/* pessoa citada em com_quem: primeiro quem está neste arquivo, depois a família, depois o Elo */
function mtRef(M,i,nm){const e=pcGet(M,nm);if(e)return e.ch==='+'?{nw:e.nome}:e.ch&&e.ch!=='-'?{id:e.ch}:null;
 const m=cById(M.p),F=m&&!isCh(m)?famAll(m):[],a=F.filter(x=>nmSame(x.nome,nm)===2),b=F.filter(x=>nmSame(x.nome,nm)===1);if(a.length===1)return{id:a[0].id};if(!a.length&&b.length===1)return{id:b[0].id};if(a.length)return null;
 const x=i&&i.w&&i.w[0]!=='@'&&cById(i.w);if(!x)return null;const ig=(m&&m.igrejaId)||M.c;return isCh(x)||nmKey(nm).split(' ').length>1||(ig&&x.igrejaId===ig)?{id:x.id}:null}
/* quem é a pessoa do arquivo: já é da família, já existe na igreja, parece com alguém, ou é nova */
function planP(M,k,c,fam,row){
 k.key=nmKey(k.nome);k.op=[];const e=pcGet(M,k.nome,row);if(e){k.ch=e.ch;k.rep=1;k.fam=fam.some(x=>x.id===e.ch);return k}
 const s=spOf(c),mn=cById(M.p),ig=(c&&c.igrejaId)||(M.c&&M.c!=='+'?M.c:''),all=[...new Set(famAll(mn).concat(famAll(c)))],us=new Set([...M.pc.values()].map(x=>x.ch));
 const ok=x=>x!==c&&x!==mn&&!us.has(x.id)&&!isCh(x)&&nmSame(x.nome,k.nome),F=fam.filter(ok).sort((x,y)=>k.rel?(relNow(c,y)===k.rel)-(relNow(c,x)===k.rel):0),f1=F.find(x=>nmSame(x.nome,k.nome)===2)||F[0];
 k.op=[...new Set([...(f1?[f1]:[]),...F,...S.contacts.filter(x=>x!==s&&(all.includes(x)||(ig&&x.igrejaId===ig))&&ok(x))])];
 const g=f1?[]:k.op.filter(x=>nmSame(x.nome,k.nome)===2&&(all.includes(x)||(k.aniv&&x.aniv&&k.aniv.slice(5)===x.aniv.slice(5)))),v=M.kc[k.key];
 k.ch=v==='+'||v==='-'||k.op.some(x=>x.id===v)?v:f1?f1.id:g.length===1?g[0].id:k.op.length?'':'+';k.fam=fam.some(x=>x.id===k.ch);
 M.pc.set(k.key,{nome:k.nome,ch:k.ch,row});return k}
const RELW={nora:'Genro/Nora',genro:'Genro/Nora',neto:'Neto(a)',neta:'Neto(a)',pai:'Pai',mae:'Mãe',irmao:'Irmão(ã)',irma:'Irmão(ã)',primo:'Primo(a)',prima:'Primo(a)',cunhado:'Cunhado(a)',cunhada:'Cunhado(a)',sogro:'Sogro(a)',sogra:'Sogro(a)',avo:'Avô/Avó',tio:'Tio(a)',tia:'Tio(a)',sobrinho:'Sobrinho(a)',sobrinha:'Sobrinho(a)',amigo:'Amigo(a)',amiga:'Amigo(a)',filho:'Filho(a)',filha:'Filho(a)'};
/* "Priscila (nora, esposa do Bruno); Davi (neto, filho do Bruno)" */
function parParse(txt,ref){const L=[];kidsParse(txt,ref).forEach(k=>{const n=nrmG(k.nome);if(RELW[n]&&L.length){L[L.length-1].nt.push(k.nome);return}
   const w=n.split(/[\s:]+/);if(RELW[w[0]]&&w.length>1){k.nt.unshift(k.nome.split(/[\s:]+/)[0]);k.nome=k.nome.replace(/^\S+?[\s:]+/,'').trim()}L.push(k)});
 return L.map(k=>{const rest=[];k.rel='';k.sp='';k.of='';k.nt.join(', ').split(/\s*[,;]\s*/).filter(Boolean).forEach(q=>{const n=nrmG(q),w=n.split(/\s+/)[0],o=/^\S+\s+(?:(?:com|d[oae]s?)\s+(?:(?:o|a)\s+)?)?(.+)$/i.exec(q),who=o&&o[1].split(/\s+e\s+/i)[0].trim();
   if(/^(espos[ao]|marido|mulher|casad[ao]|conjuge)$/.test(w)){if(who)k.sp=who}
   else if(/^filh[ao]$/.test(w)&&who)k.of=who;else if(RELW[w]&&!k.rel)k.rel=RELW[w];else rest.push(q)});
  k.nt=rest;if(!k.rel)k.rel=k.of&&!k.sp?'Neto(a)':k.sp?'Genro/Nora':'Outro';return k})}
/* o que a pessoa já é do contato, contando nora, genro e netos deduzidos */
const relNow=(c,p)=>{if(!p||!cById(c.id))return '';if(kidsOf(c).includes(p))return 'Filho(a)';const r=relOf(p,c);if(r)return r;const K=kidsOf(c);return K.some(k=>spOf(k)===p)?'Genro/Nora':K.some(k=>kidsOf(k).includes(p))?'Neto(a)':''};
const mtRank=i=>{const f={filhos:0,conjuge:1,parentes:2}[({esposa:'conjuge',esposo:'conjuge',marido:'conjuge',conjuge:'conjuge',filho:'filhos',filha:'filhos',filhos:'filhos','outros parentes':'parentes',parentes:'parentes'})[nrmG(i.v.label).trim()]];return(i.v.com||i.w[0]!=='@'?4:0)+(f===undefined?3:f)};
const mtOrd=M=>M.it.filter(i=>i.k==='c').map((i,n)=>[i,n]).sort((a,b)=>mtRank(a[0])-mtRank(b[0])||a[1]-b[1]).map(x=>x[0]);
function mtCalc(M){M.pc=new Map();M.kc=M.kc||{};M.kr=M.kr||{};KIN=null;mtOrd(M).forEach(i=>{i.o=mtCad(M,i)})}
function mtCad(M,i){
 const nm=i.v.who||'',o={c:null,cur:'',mode:'note',val:i.v.val};let c=null;
 const mn=M.p==='+'?{id:'~p',nome:M.id.contato_principal,fam:[],igrejaId:M.c&&M.c!=='+'?M.c:''}:cById(M.p);
 if(i.w==='@c')c=M.c&&M.c!=='+'?cById(M.c):null;
 else if(i.w==='@p'&&!i.v.com)c=M.isC&&M.p==='+'?null:mn;
 else{const r=mtRef(M,i,nm);if(!r)return o;c=r.nw?{id:'~n',nome:r.nw,fam:[],igrejaId:mn&&mn.igrejaId||''}:cById(r.id)}
 if(!c)return o;o.c=c;const f=o.f=mtField(c,i.v.label);if(!f)return o;
 const cur=c[f.k],s=spOf(c);
 if(f.k==='filhos'||f.type==='filhos'){const fam=cById(c.id)?kidsOf(c):[];o.kids=kidsParse(i.v.val,M.date).map(k=>planP(M,k,c,fam,i));if(!o.kids.length)return o;
  o.sk=s?s.nome:(x=>x?(kidsParse(x.v.val)[0]||{}).nome:'')(M.it.find(x=>x.k==='c'&&nrmG(x.v.label)==='conjuge'&&(x.v.who||'')===nm&&x.on!==false));const ns=c.nsp||[];
  o.mode=o.kids.every(k=>k.fam&&!k.nt.length&&!anivFill(cById(k.ch)||{},k.aniv)&&(!s||ns.includes(k.ch)||kidsOf(s).some(x=>x.id===k.ch)))?'same':'kids';return o}
 if(f.k==='parentes'||f.type==='parentes'){const fam=famAll(c);o.par=1;o.kids=parParse(i.v.val,M.date).map(k=>{planP(M,k,c,fam,i);const p=cById(k.ch);k.now=p?relNow(c,p):'';const R=n=>{const r=n&&mtRef(M,null,n);return r&&r.id?cById(r.id):null},a=R(k.sp),b=R(k.of);
   k.ok=!!p&&k.now===k.rel&&!k.nt.length&&!anivFill(p,k.aniv)&&(!k.sp||!!a&&(!!spOf(a)))&&(!k.of||!!b&&kidsOf(b).includes(p));return k});if(!o.kids.length)return o;
  o.mode=o.kids.every(k=>k.ok)?'same':'kids';return o}
 if(f.k==='conjuge'){const p=kidsParse(i.v.val,M.date)[0];if(p){o.val=p.nome;o.sa=p.aniv;o.cur=String(cur||'');const sg=nmSame(o.cur,p.nome);
   if(o.cur){if(sg&&s&&!pcGet(M,p.nome,i))M.pc.set(nmKey(p.nome),{nome:p.nome,ch:s.id,row:i})}
   else{const k=planP(M,p,c,[],i);o.sp=k}
   o.mode=!o.cur?'fill':sg?'same':'diff';return o}}
 if(f.type==='date'){const d=mtBday(i.v.val);if(!d)return o;const cu=f.k==='anivConjuge'&&s&&s.aniv||cur;o.val=d;o.cur=cu?fd(cu):'';o.mode=!cu?'fill':cu>TODAY&&f.k!=='anivCasamento'?'diff':(cu===d||(noYear(d)&&cu.slice(5)===d.slice(5)))?'same':'diff';return o}
 if(f.type==='select'){const L=optList(f),m=L.find(x=>nrmG(x.l)===nrmG(i.v.val));if(!m)return o;o.val=m.v;o.cur=cur?((L.find(x=>x.v===cur)||{}).l||cur):'';o.mode=!cur?'fill':cur===m.v?'same':'diff';return o}
 if(!['text','tel','email','textarea','conj',undefined].includes(f.type)||Array.isArray(cur)||(cur&&typeof cur==='object'))return o;
 o.cur=String(cur||'');o.mode=!o.cur?'fill':nrmG(txPlain(o.cur))===nrmG(i.v.val)?'same':'diff';return o}
const mtLab=(M,i)=>i.o.c?(i.o.c.nome||i.o.c.name)+(String(i.o.c.id)[0]==='~'?' (novo)':''):mtNm(M,i.w==='@c'&&M.c?'@c':'@p');
const mtAskP=k=>k.op.length?`<div class="sml ${k.ch?'mut':'mtw'}">${k.ch?(k.fam?'Já está na família.':k.ch==='+'||k.ch==='-'?'Há um nome igual ou parecido.':'Contato que já existe.'):'Há um nome igual ou parecido. É a mesma pessoa?'}</div><select data-c="mtKid" data-k="${esc(k.key)}" aria-label="Quem é ${esc(k.nome)}"><option value=""${k.ch?'':' selected'}>Escolher…</option>${k.op.map(x=>`<option value="${esc(x.id)}"${x.id===k.ch?' selected':''}>É a mesma pessoa: ${esc(x.nome)}${kinTxt(x,'up')?' ('+esc(kinTxt(x,'up'))+')':''}</option>`).join('')}<option value="+"${k.ch==='+'?' selected':''}>É outra pessoa: criar “${esc(k.nome)}”</option><option value="-"${k.ch==='-'?' selected':''}>Não trazer</option></select>`:`<div class="sml mut">${k.rep?'Mesma pessoa citada em outra linha deste arquivo.':k.fam?'Já está na família.':k.ch==='+'?'Contato novo.':''}</div>`;
/* pessoas do arquivo, uma por linha: quem já existe não é criado de novo */
function mtKids(o,n){const i=U.mt.it[n];return `<div class="mtk2">${o.kids.map(k=>{const p=k.ch&&k.ch!=='+'&&k.ch!=='-'&&cById(k.ch),an=k.aniv?`${fdm(k.aniv)}${noYear(k.aniv)?'':'/'+k.aniv.slice(0,4)}${k.calc?` <span class="mut">(ano calculado pela idade de ${k.age})</span>`:''}`:'',rl=o.par?[k.rel,k.sp?'cônjuge de '+k.sp:'',k.of?'filho(a) de '+k.of:''].filter(Boolean).join(', '):'';
 return `<div><b>${esc(k.nome)}</b>${rl?' · '+esc(rl):''}${an?' · aniversário '+an:''}${mtAskP(k)}${o.par&&k.now&&k.now!==k.rel?`<div class="sml mtw">Na família está como ${esc(k.now)}; o arquivo diz ${esc(k.rel)}.</div><select data-c="mtRel" data-k="${esc(k.key)}" aria-label="Parentesco de ${esc(k.nome)}"><option value="">Deixar como ${esc(k.now)}</option><option value="1"${M_kr(k)?' selected':''}>Trocar para ${esc(k.rel)}</option></select>`:''}${p&&k.aniv&&p.aniv&&p.aniv.slice(5)!==k.aniv.slice(5)?`<div class="sml mtw">Na ficha o aniversário é ${fdm(p.aniv)}. Não será trocado.</div>`:''}${k.nt.length?`<div class="sml mut">Vai para as Notas: ${esc(k.nt.join(', '))}</div>`:''}</div>`}).join('')}</div>${o.sk&&!o.par?`<label class="chk" style="margin-top:6px"><input type="checkbox" data-c="mtSk" data-i="${n}"${i.sk===false?'':' checked'}> <span class="sml">Colocar também na família de ${esc(o.sk)} (cônjuge)</span></label>`:''}`}
const M_kr=k=>U.mt&&U.mt.kr&&U.mt.kr[k.key];
C.mtKid=el=>{U.mt.kc[el.dataset.k]=el.value;mtSheet()};C.mtRel=el=>{U.mt.kr[el.dataset.k]=el.value;mtSheet()};C.mtSk=el=>{U.mt.it[+el.dataset.i].sk=el.checked};
/* falta decidir se é a mesma pessoa? */
const mtPend=M=>{mtCalc(M);return M.it.some(i=>i.k==='c'&&i.on&&((i.o.kids&&i.o.mode==='kids'&&i.o.kids.some(k=>!k.ch))||(i.o.mode==='fill'&&i.o.sp&&!i.o.sp.ch)))};
/* grava os dados da ficha */
function mtSaveC(M,n){M.pc=new Map();KIN=null;const both=[];
 const note=(c,li)=>{const k=isCh(c)?'notes':'notas',cu=String(c[k]||'');if(!cu.includes(li))c[k]=cu+(cu?(isRich(cu)?'\n\n':'\n'):'')+li},tail=' (reunião de '+fd(M.date)+')';
 const get=(k,c)=>{const e=pcGet(M,k.nome)||{};if(!k.ch||k.ch==='-')return null;let p=k.ch!=='+'&&cById(k.ch);if(!p){p=kinNew(c,k.nome,k.aniv);M.pc.set(k.key,{nome:k.nome,ch:p.id,row:e.row})}else if(anivFill(p,k.aniv)){p.aniv=k.aniv;syncDates(p)}return p};
 mtOrd(M).forEach(i=>{const o=mtCad(M,i);
  if(!i.on||o.mode==='same'){if(!i.on&&(o.kids||o.sp))(o.kids||[o.sp]).forEach(k=>{if(k.ch==='+'&&!k.rep)M.pc.delete(k.key)});return}n.c++;
  const c=o.c&&cById(o.c.id)||cById(mtWho(M,i.w[0]==='@'?i.w:'@p'))||cById(M.p);if(!c)return;
  if(o.mode==='note'){note(c,i.v.label+': '+i.v.val+(i.v.com?' ('+i.v.com+')':'')+tail);return}
  if(o.kids){famFresh(c);c.fam=(c.fam||[]).slice();const nt=[],R=nm=>{const r=nm&&mtRef(M,null,nm);return r&&r.id?cById(r.id):null};
   o.kids.forEach(k=>{const p=get(k,c);if(!p||p===c)return;if(k.nt.length)nt.push(p.nome+': '+k.nt.join(', '));
    if(!o.par){if(!kidsOf(c).includes(p)){if(c.fam.some(m=>m.pid===p.id))kinCut(c,p);kidLink(c,p)}if(i.sk!==false)both.push([c.id,p.id]);return}
    const now=relNow(c,p);if(now&&now!==k.rel){if(!M.kr[k.key])return;const s=spOf(c);kinCut(c,p);if(now==='Filho(a)'&&s)kinCut(s,p)}
    const a=R(k.sp),b=R(k.of);
    if(a&&a!==p&&!spOf(a)&&!spOf(p)&&(!a.conjuge||nmSame(a.conjuge,p.nome))){a.conjuge=p.nome;a.conjugeId=p.id;p.conjuge=a.nome;p.conjugeId=a.id;if(p.aniv)a.anivConjuge=p.aniv;if(a.aniv)p.anivConjuge=a.aniv;syncDates(a);syncDates(p)}
    if(b&&b!==p){kidLink(b,p);both.push([b.id,p.id])}KIN=null;
    if(!relNow(c,p)){c.fam.push({id:uid(),nome:p.nome,rel:k.rel,aniv:p.aniv||'',pid:p.id});p.fam=(p.fam||[]).slice();if(!p.fam.some(m=>m.pid===c.id))p.fam.push({id:uid(),nome:c.nome,rel:REL_INV[k.rel]||'Outro',aniv:'',pid:c.id});KIN=null}});
   if(nt.length)note(c,(o.par?'Parentes: ':'Filhos: ')+nt.join('; ')+tail);return}
  if(o.f.k==='conjuge'){let x=null;if(o.sp){x=get(o.sp,c);if(!x)return}const old=spOf(c);if(old&&old!==x&&!o.sp){old.conjugeId='';old.conjuge=''}c.conjuge=x?x.nome:o.val;c.conjugeId=x?x.id:'';if(x){x.fam=(x.fam||[]).filter(m=>m.pid!==c.id);const q=spOf(x);if(q&&q!==c)q.conjugeId=''}
   spouseSync(c,!x);famFresh(c);syncDates(c);KIN=null;return}
  c[o.f.k]=o.val;if(!isCh(c)){const s=spOf(c);if(o.f.k==='anivConjuge'&&s){s.aniv=o.val;syncDates(s)}if(o.f.k==='aniv'&&s)s.anivConjuge=o.val;syncDates(c)}});
 both.forEach(([a,b])=>{const c=cById(a),s=c&&spOf(c),k=cById(b);if(s&&k&&!kidsOf(s).includes(k)){if((s.fam||[]).some(m=>m.pid===k.id))kinCut(s,k);kidLink(s,k)}});KIN=null}
{const st=document.createElement('style');st.textContent=`
.tabs{overflow-y:hidden}
.h2.hk{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:flex-start}.kc{display:inline-flex;flex-direction:column;align-items:flex-start;min-width:0;max-width:100%}.hkn{overflow-wrap:anywhere}
.hk .splink{margin:3px 0 0;font-size:13.5px;line-height:1.35}.hk .splink .ic,.kinl .ic{width:14px;height:14px;vertical-align:-2px}
.anv{font-size:11px;font-weight:700;color:var(--mut);letter-spacing:.03em;line-height:1.3;white-space:nowrap}.hk .splink+.anv{padding-left:10px;margin-top:1px}
.hkg{display:flex;flex-wrap:wrap;gap:4px 6px;align-items:flex-start;min-width:0}.hkl{font-size:13.5px;font-weight:700;color:#3f6f5c;margin-top:6px}
.kinb{display:block}.kinb .ic{width:16px;height:16px;vertical-align:-3px}.nw{white-space:nowrap}
.fxm,.fxr.fp .fxm{display:grid;gap:8px;align-items:start;grid-template-columns:minmax(0,1.1fr) minmax(0,1.5fr) minmax(0,.8fr) auto auto}.fxr.fp .fxm{grid-template-columns:minmax(0,1fr) minmax(0,.8fr) minmax(0,1.4fr) minmax(0,.8fr) auto auto}
.fxd{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;min-width:0}.fxd>input[type=date]{flex:1 1 135px;width:auto;min-width:0}.fxd .ymw{margin:0;flex:0 1 auto}.fxd .yms{min-width:170px;gap:4px}.fxd .ymc{white-space:nowrap;margin:0}.fxd .fxa{font-size:12.5px;font-weight:700;color:#3f7f5c;margin:0;min-height:0}.fxd .fxa:empty{display:none}
.fxs{gap:8px 12px}.fxs .ymc input{flex:none;min-width:0}.fxl{flex:1 1 220px;min-width:0}.fxl small{display:block;font-size:12.5px;font-weight:700;color:var(--mut);margin-bottom:2px}.fxl input[type=text]{width:100%}
.fxg{margin-top:6px}.fxgr{display:grid;gap:8px;grid-template-columns:minmax(0,1fr) minmax(0,1.4fr) auto;align-items:start;margin:6px 0 0 14px}button.lnk{border:0;background:none;color:var(--pri);font-weight:700;font-size:13.5px;padding:6px 0;cursor:pointer}
.spq .chk{display:flex;gap:8px;align-items:flex-start;padding:5px 0}.spq .chk input{width:19px;height:19px;flex:none}
@media(max-width:640px){.fxr .fxm,.fxr.fp .fxm{grid-template-columns:minmax(0,1fr) auto auto}.fxr .fxm input[name=fx_n]{order:1;grid-column:auto}.fxm .fxph{order:2}.fxm .fxx{order:3}.fxm select,.fxm .fxd{order:4;grid-column:1/-1}.fxgr{grid-template-columns:minmax(0,1fr) auto;margin-left:0}.fxgr .fxd{order:3;grid-column:1/-1}}
`;document.head.appendChild(st)}

/* ================= ATUALIZAÇÃO 17.2 ================= */
/* ---------- 17.2 · tarefa: título, descrição e mensagem pronta ----------
   Tarefas antigas não são regravadas: título e mensagem são separados só na leitura. */
const MSG_LAB=/(?:^|\n)[*_#\s]*(?:mensagem pronta|roteiro da liga[cç][aã]o)[ \t]*[*_]*[ \t]*(?::|\n|$)/i;
const lnPl=l=>txPlain(TXM+l).replace(/[\u200B\u2060]/g,'').replace(/^\s*(?:[-•*]|\d+\.)\s+/,'').trim();
const FQ_DEF='Oi, como você está?';
/* separa um texto em antes / mensagem */
function msgSplit(s){s=String(s||'');const rich=isRich(s),b=(rich?s.slice(TXM.length):s).replace(/\r\n?/g,'\n'),m=MSG_LAB.exec(b),x=m?msgOf(s):'';if(!x)return{text:s,msg:''};const a=b.slice(0,m.index).trim();return{text:a?(rich?TXM:'')+a:'',msg:x}}
function tkS(t){
 let raw=String((t&&t.desc)||''),msg=String((t&&t.msg)||''),title=String((t&&t.title)||'').trim(),fq=t&&t.auto==='freq';
 if(!msg){const p=msgSplit(raw);raw=p.text;msg=p.msg}
 if(fq&&fqDefD(t,raw))raw='';
 const own=!!title;if(!title&&fq)title='Manter contato';
 const rich=isRich(raw),L=(rich?raw.slice(TXM.length):raw).replace(/\r\n?/g,'\n').split('\n'),i=L.findIndex(l=>l.trim()),f=i<0?'':lnPl(L[i]);
 if(f&&(title?nrmG(f)===nrmG(title):true)){
  if(title||f.length<=90){if(!title)title=f;L.splice(0,i+1);const r=L.join('\n').replace(/^\n+/,'');raw=r.trim()?(rich?TXM:'')+r:''}
  else title=f.slice(0,87).trim()+'…'}
 return{title:title||(t&&(t.purpose||t.type))||'Tarefa',desc:raw,msg,own}}
const tkTitle=t=>tkS(t).title;
const tkRep=t=>{const s=serOf(t);return s?repLabel(s.rep):t.rec||''};
/* o que ainda não foi feito em um contato regular ganha a sugestão do momento */
const tkMsg=t=>{const m=tkS(t).msg;return m||(t.auto==='freq'&&!t.done?fqSug(t).msg:'')};
const tkForm=t=>{const s=tkS(t);return{title:s.title,desc:s.desc,msg:tkMsg(t)}};
/* só grava o que mudou de verdade; o resto continua como estava */
function tkDiff(t,v){const f=tkForm(t),n=s=>String(s||'').replace(/\r\n?/g,'\n').trim(),eq=k=>n(v[k])===n(f[k]);
 if(eq('title')&&eq('desc')&&eq('msg')){delete v.title;delete v.desc;delete v.msg;return v}
 if(t.auto==='freq'&&!tkS(t).msg){const g=fqSug(t);if(n(v.msg)===n(g.msg)){delete v.msg}else v.sa=g.aid||''}
 if(t.auto==='freq'){if(!t.title&&eq('title'))delete v.title;if(eq('desc'))delete v.desc}
 return v}
const cpBtn=m=>m?`<button type="button" class="btn soft sm" style="margin-top:8px" data-a="cpMsg" data-m="${esc(m)}">${ic('copy')} Copiar mensagem</button>`:'';
const msgBox=m=>m?`<div class="tkm"><h4 class="fsec">Mensagem pronta</h4><div class="tkmt">${esc(m)}</div>${cpBtn(m)}</div>`:'';
/* leitura da tarefa: descrição, o que lembrar e a mensagem, cada um no seu lugar */
function tkBody(t,cls=''){const s=tkS(t),m=tkMsg(t),r=t.auto==='freq'&&!t.done?fqRem(t):'';
 return (s.desc?`<h4 class="fsec">Descrição</h4>${txBlock(s.desc,cls)}`:m||r?'':'<div class="mut sml" style="margin-top:8px">Sem descrição.</div>')+r+msgBox(m)+(t.auto==='freq'&&!t.done&&!s.msg&&fqList(t).length>1?`<div style="margin-top:6px">${btn('fqNext','Outra sugestão','data-id="'+t.id+'"','ghost sm')}</div>`:'')}
const tkSub=(t,nm)=>`<span class="mut sml tks">${[nm?fTag(t.contactId):'',nm||!t.contactId?(nm==='l'?nmLink(t.contactId):esc(nameOf(t.contactId))):'',esc(frOf(t).name),esc(t.resp||'')].filter(Boolean).join(' · ').replace('</i> · ','</i> ')}</span><span class="mut sml tks tks2">${[t.type,t.purpose,tkRep(t)?'↻ '+tkRep(t):''].filter(Boolean).map(esc).join(' · ')}</span>`;
/* texto que vai para o Histórico quando a tarefa é concluída sem relato */
function tkHist(t){const s=tkS(t);if(!t.title&&!t.msg&&t.auto!=='freq')return t.desc||'';const rich=isRich(s.desc),b=rich?s.desc.slice(TXM.length):s.desc;
 return (rich?TXM:'')+[s.title,b,s.msg?'Mensagem pronta:\n'+s.msg:''].filter(Boolean).join('\n\n')}
FT.msgt=(d,v)=>`<div class="fld full"><label>${esc(d.label)}</label><textarea name="f_${d.k}" rows="6" class="msgta">${esc(v||'')}</textarea><div class="row" style="margin-top:6px"><button type="button" class="btn soft sm" data-a="tkCp">${ic('copy')} Copiar mensagem</button><span class="sml mut">Copia só este campo, inteiro.</span></div></div>`;
A.tkCp=(d,e)=>{const b=e&&e.target.closest('.fld'),x=b&&b.querySelector('textarea'),v=x?x.value.trim():'';v?cpMsg(v):toast('Não há mensagem neste campo.')};
{const _w=window.wireTaskForm;window.wireTaskForm=function(frm){const r=_w.apply(this,arguments);if(!frm)return r;const h=(n,s)=>{const e=frm.elements[n],b=e&&e.closest('.fld');if(b&&!b.querySelector('.fhint'))b.insertAdjacentHTML('beforeend',`<div class="sml mut fhint">${s}</div>`)};
 h('f_frente','O objetivo maior: a que esta tarefa serve.');h('f_purpose','O que você vai fazer neste contato.');h('f_type','Por onde ou como: WhatsApp, ligação, encontro.');return r}}

/* ---------- 17.2 · contato regular: as datas ficam agendadas, em Tarefas aparece só a próxima ---------- */
function fqDefD(t,s){const d=nrmG(txPlain(s));return !d||d===nrmG(FQ_DEF)}
const fqOpen=id=>S.tasks.filter(t=>t.contactId===id&&t.auto==='freq'&&!t.done).sort((a,b)=>a.date.localeCompare(b.date));
/* alguém escreveu nesta tarefa? então ela nunca some da lista nem é apagada */
function fqEd(t,L){if(t.title||t.msg||t.cod||(t.att&&t.att.length))return true;const c=cById(t.contactId),d=String(t.desc||'');return !fqDefD(t,d)&&!(c&&c.freq&&c.freq.desc===d)&&!autosOf('freq').some(a=>a.desc===d)&&L.filter(x=>x.desc===d).length<2}
function fqPlan(all){const by=new Map(),H=new Set();(all||S.tasks).forEach(t=>{if(t.auto==='freq'&&!t.done){const L=by.get(t.contactId);L?L.push(t):by.set(t.contactId,[t])}});
 by.forEach(L=>{if(L.length<2)return;L.sort((a,b)=>a.date.localeCompare(b.date));L.slice(1).forEach(t=>{if(!fqEd(t,L))H.add(t.id)})});return H}
let FQALL=null;
const noPlan=f=>function(){const all=S.tasks,H=fqPlan(all);if(!H.size)return f.apply(this,arguments);const cut=all.filter(t=>!H.has(t.id)),p=FQALL;FQALL=p||all;S.tasks=cut;try{return f.apply(this,arguments)}finally{if(S.tasks===cut)S.tasks=all;FQALL=p}};
['vTarefas','homeDay','vInicio','tTarefas','alarmAll','overdueList','untimedList','relPerson','relView'].forEach(k=>{window[k]=noPlan(window[k])});
{const _l=window.loadMap;window.loadMap=function(){if(!FQALL)return _l();const c=S.tasks;S.tasks=FQALL;try{return _l()}finally{S.tasks=c}}}
/* no dia escolhido em Tarefas: contatos já agendados que ainda não são a próxima tarefa */
const fqDay=d=>{const H=d&&FQALL?fqPlan(FQALL):null,L=H?FQALL.filter(t=>t.date===d&&H.has(t.id)):[];return L.length?`<div class="note sml" style="margin-top:8px">Contatos regulares já agendados para este dia: ${L.map(t=>nmLink(t.contactId)).join(', ')}. Cada um vira tarefa quando o contato anterior for concluído.</div>`:''};
/* Balancear e Agendar mudam as datas, mas levam junto o que foi escrito na tarefa */
const FQ_K=['title','msg','desc','type','purpose','frente','sg','sa','att','cod','cok','coh'];
const fqKeep=c=>{const L=fqOpen(c.id);return L.filter(t=>fqEd(t,L)).map(PJ)};
function fqBack(c,K){if(!K.length)return;const N=fqOpen(c.id),us=new Set();K.forEach(o=>{const n=N.find(x=>x.id===o.id&&!us.has(x))||N.find(x=>!us.has(x));if(!n){S.tasks.push(o);return}us.add(n);FQ_K.forEach(k=>{if(o[k]!==undefined)n[k]=o[k]})})}
{const _s=window.schedule;window.schedule=function(c,b){const K=fqKeep(c),r=_s(c,b);fqBack(c,K);return r};
 const _r=window.rebalAll;window.rebalAll=function(){const M=allX().filter(c=>c.freq&&c.freq.mode).map(c=>[c,fqKeep(c)]),n=_r();M.forEach(([c,K])=>fqBack(c,K));return n}}
/* ao concluir: guarda a mensagem usada, marca o assunto como usado e pula datas que já passaram */
function fqDone(t,v){if(t.auto!=='freq')return;const s=tkS(t);let aid=t.sa||'';if(!s.msg){const g=fqSug(t);t.msg=g.msg;aid=g.aid||''}
 const c=cById(t.contactId),a=aid&&c&&(c.assuntos||[]).find(x=>x.id===aid);if(a){t.sa=aid;a.pl=a.last||'';a.last=v.date||TODAY;a.n=(+a.n||0)+1}
 const H=fqPlan(),rm=S.tasks.filter(x=>x!==t&&x.contactId===t.contactId&&H.has(x.id)&&x.date<=(v.date||TODAY)).map(x=>x.id);if(rm.length)S.tasks=S.tasks.filter(x=>!rm.includes(x.id))}
{const _t=A.toggleTask;A.toggleTask=function(d){const t=S.tasks.find(x=>x.id===d.id);if(t&&t.done&&t.auto==='freq'&&t.sa){const c=cById(t.contactId),a=c&&(c.assuntos||[]).find(x=>x.id===t.sa);if(a&&a.last===t.doneDate){a.last=a.pl||'';a.n=Math.max(0,(+a.n||1)-1)}}return _t.apply(this,arguments)}}

/* ---------- 17.2 · assuntos para retomar e sugestão de conversa ---------- */
const RESV=/\breservad/i,asRes=a=>!!a.res||RESV.test([a.t,a.x,a.q].join(' '));
const HONT=/^(rev|reverendo|pr|pastor|pastora|presb|dr|dra|missionari[oa])\.?$/i;
const callOf=c=>{const w=String(c.nome||'').trim().split(/\s+/);return HONT.test(w[0]||'')&&w[1]?w[0]+' '+w[1]:w[0]||''};
/* a pergunta pronta vira mensagem com saudação; se já vier com saudação, fica como está */
function msgWrap(c,q){q=String(q||'').trim();if(/^(oi|ol[áa]|bom dia|boa tarde|boa noite|abertura)\b/i.test(nrmG(q)))return q;return (isCh(c)?'Olá, irmãos, tudo bem?':'Oi'+(callOf(c)?', '+callOf(c):'')+', tudo bem?')+'\n\n'+q+'\n\nUm abraço!'}
/* assuntos que podem entrar numa mensagem nesta data: os nunca usados primeiro, depois o usado há mais tempo */
function asOpen(c,date){const d=date>TODAY?date:TODAY,lim=addDI(d,-60);return(c.assuntos||[]).filter(a=>a.q&&!asRes(a)&&(!a.de||a.de<=d)&&(!a.last||a.last<=lim)).sort((a,b)=>(a.last?1:0)-(b.last?1:0)||String(a.last||'').localeCompare(String(b.last||''))||String(b.d||'').localeCompare(String(a.d||'')))}
const lastTalk=c=>S.history.filter(h=>h.contactId===c.id&&h.date<=TODAY&&!h.pray&&h.type!=='Tarefa resolvida').sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')))[0]||null;
const intOf=c=>txPlain(c.interesses||'').split(/[,;\n]+|\s+e\s+/).map(x=>x.replace(/^[-•\s]+/,'').replace(/\.$/,'').trim()).filter(x=>x&&x.length<=50&&!RESV.test(x)).slice(0,6);
function fqTpl(c){const L=[],h=lastTalk(c),ch=isCh(c),K=ch?[]:kidsOf(c),s=ch?null:spOf(c);
 if(ch){L.push('Como vocês têm passado? Há algum motivo de oração em que possamos acompanhar a igreja nestes dias?','Queríamos saber como vai a igreja. O que o Senhor tem feito entre vocês nos últimos tempos?');return L}
 if(h&&(isPres(h)||h.cod)&&h.date>=addD(-150))L.push('Gostei muito da nossa conversa em '+fdm(h.date)+'. Como você tem passado desde então?');
 intOf(c).forEach(i=>L.push('Lembrei de você e de um assunto de que você gosta: '+i+'. Tem alguma novidade?'));
 if(s||K.length)L.push('Como está a família?'+(s?' E '+(gOf(s)==='f'?'a ':gOf(s)==='m'?'o ':'')+callOf(s)+', como vai?':'')+' Há algo em que eu possa orar por vocês?');
 L.push('Como você está? Há algum motivo de oração em que eu possa acompanhar você nestes dias?','Passei para saber de você. Como foram as últimas semanas?');return L}
function fqList(t){const c=cById(t.contactId);if(!c)return[];const A1=asOpen(c,t.date),T=fqTpl(c),n=S.tasks.filter(x=>x.contactId===c.id&&x.auto==='freq'&&x.done&&!x.sa).length,k=T.length?n%T.length:0;
 return A1.map(a=>({aid:a.id,a,q:a.q})).concat(T.slice(k).concat(T.slice(0,k)).map(q=>({q})))}
function fqSug(t){const c=cById(t.contactId),L=c?fqList(t):[];if(!L.length)return{msg:FQ_DEF};const g=L[(+t.sg||0)%L.length];return{msg:msgWrap(c,g.q),aid:g.aid||'',a:g.a}}
/* só para quem vai escrever; nada disto entra na mensagem */
function fqRem(t){const c=cById(t.contactId);if(!c)return '';const g=tkS(t).msg?null:fqSug(t).a,sa=g||(t.sa&&(c.assuntos||[]).find(a=>a.id===t.sa)),h=lastTalk(c),L=[],cut=(s,n)=>{s=txPlain(s).split('\n').filter(x=>!RESV.test(x)).join(' ').replace(/\s+/g,' ').trim();return s.length>n?s.slice(0,n).trim()+'…':s};
 if(sa)L.push(['Assunto',sa.t+(sa.x?'. '+sa.x:'')]);
 if(h){let r='';if(h.cod&&isRich(h.desc)){const m=/(?:^|\n)# Resumo\s*\n+([\s\S]*?)(?=\n# |$)/.exec(h.desc.slice(TXM.length));if(m)r=cut(TXM+m[1].trim().split('\n').slice(0,3).join('\n'),260)}else r=cut(txPlain(h.desc).replace(/^\s*Manter contato\s*\n/,'').replace(MSG_LAB,'\n'),160);L.push(['Último contato',fd(h.date)+' ('+(h.type||'')+')'+(r?'. '+r:'')])}
 if(intOf(c).length)L.push(['Interesses',intOf(c).join(', ')]);const nt=cut(c.notas||c.notes||'',200);if(nt)L.push(['Notas',nt]);
 const pr=prOpenL().filter(p=>p.contactId===c.id&&!RESV.test(p.title+' '+(p.text||''))).slice(0,3).map(p=>p.title);if(pr.length)L.push(['Orando por',pr.join('; ')]);
 return L.length?`<div class="tkr"><h4 class="fsec">Para lembrar antes de falar</h4>${L.map(x=>`<div><b>${x[0]}:</b> ${esc(x[1])}</div>`).join('')}<div class="mut sml">Só você vê isto. Não entra na mensagem.</div></div>`:''}
A.fqNext=d=>{const t=S.tasks.find(x=>x.id===d.id);if(!t)return;t.sg=((+t.sg||0)+1)%Math.max(1,fqList(t).length);const m=$('#modal'),big=m.classList.contains('on')&&m.querySelector('.sheet.full');commit();if(big)bigView('t',t.id)};
/* lista na ficha */
function asCard(c){const L=(c.assuntos||[]).slice().sort((a,b)=>String(a.t).localeCompare(String(b.t),'pt'));
 return `<div class="card asc" style="margin-top:12px"><div class="row" style="justify-content:space-between"><h3 style="margin:0">Assuntos para retomar</h3>${btn('asEd','+ Assunto','data-c="'+c.id+'"','soft sm')}</div><div class="sml mut" style="margin:4px 0 6px">O Elo usa estas perguntas, uma de cada vez, nas mensagens de Manter contato. Depois de usada, a pergunta espera 60 dias, ou o tempo que você escolher em Repetir.</div>${L.map(a=>`<div class="li"><div class="grow"><b>${esc(a.t)}</b>${asRes(a)?' '+chip('nunca entra em mensagem','var(--rose)'):''}<span class="mut sml" style="display:block;white-space:normal">${esc(a.q||a.x||'')}</span><span class="mut sml" style="display:block">${[a.rep?'↻ '+esc(asRepL(a.rep)):'',a.de&&a.de>TODAY?'a partir de '+fd(a.de):'',a.last?'usado em '+fd(a.last):'ainda não usado',a.d?'da reunião de '+fd(a.d):''].filter(Boolean).join(' · ')}</span></div>${ibtn('asEd','edit','data-c="'+c.id+'" data-id="'+a.id+'"','Editar assunto')}</div>`).join('')||'<div class="mut sml">Nenhum ainda. Eles chegam pelo arquivo da reunião, ou você acrescenta aqui.</div>'}</div>`}
A.asEd=d=>{const c=cById(d.c);if(!c)return;const a=d.id&&(c.assuntos||[]).find(x=>x.id===d.id);
 openForm({title:a?'Editar assunto':'Novo assunto para retomar',vals:a||{},defs:[{k:'t',label:'Assunto',type:'text',full:1},{k:'q',label:'Pergunta pronta, como você escreveria',type:'text',full:1},{k:'x',label:'Contexto (só para você)',type:'text',full:1},{k:'de',label:'Retomar a partir de (opcional)',type:'date'},{k:'res',label:'Reservado: nunca usar em mensagem',type:'check'}],
  save:v=>{if(!v.t.trim()&&!v.q.trim()){toast('Escreva o assunto.');return}v.t=v.t.trim()||v.q.trim();if(a)Object.assign(a,v);else c.assuntos=(c.assuntos||[]).concat([Object.assign({id:uid(),last:'',d:''},v)]);commit()},
  del:a?()=>{c.assuntos=c.assuntos.filter(x=>x.id!==a.id);commit()}:null})};
{const _f=window.freqCard;window.freqCard=function(c){return _f(c)+asCard(c)}}
/* dois cadastros unificados: os assuntos dos dois ficam */
{const _d=window.dupMerge;window.dupMerge=function(D){const a=cById(D.x),b=cById(D.y),L=[...((a&&a.assuntos)||[]),...((b&&b.assuntos)||[])].map(PJ),k=D.keep===D.y?D.y:D.x,r=_d.apply(this,arguments),w=cById(k)||cById(D.x)||cById(D.y);if(L.length&&w)w.assuntos=L.filter((x,i)=>L.findIndex(y=>y.id===x.id)===i);return r}}

/* ---------- 17.2 · Frente "Expansão / Novos parceiros" e Propósito "Pedido": só acrescenta, uma vez ---------- */
function cfg172(){const d=S.taskDur||(S.taskDur={});if(d._v172)return false;
 if(!(S.frentes||(S.frentes=[])).some(f=>/expans|novos parceiros/.test(nrmG(f.name))))S.frentes.push({id:'fr_expansao',name:'Expansão / Novos parceiros',color:'#F4A987',time:'10:00',dur:30,al:[]});
 if(!(S.purposes||(S.purposes=[])).some(p=>nrmG(p)==='pedido'))S.purposes.push('Pedido');d._v172=1;return true}
{const _m=window.migrateModel;window.migrateModel=function(){const r=_m.apply(this,arguments);try{const sy=S.sync,on=!!(sy&&sy.h&&sy.tomb);if(!(S.taskDur&&S.taskDur._v172)){if(on)stamp();cfg172();if(on)silentRehash()}}catch(e){}return r}}

/* ---------- 17.2 · cabeçalho da ficha ---------- */
window.headKin=function(c){
 const {P,K,pl,kl}=kinParts(c),s=spOf(c),av=d=>d?`<small class="anv" title="Aniversário ${esc(fd(d))}"><i>Aniv.</i> ${fdm(d)}${(a=>a?' <span class="anb">|</span> '+a:'')(ageShort(d))}</small>`:'',cell=(h,d)=>`<span class="kc">${h}${av(d)}</span>`;
 const hrt=`<span class="hkh" title="Casado(a)">${ic('heart')}</span>`,lk=(x,m)=>`<span class="kn" data-a="selP" data-id="${esc(x.id)}" title="Abrir o cadastro">${esc(x.nome)}</span>${m?hrt:''}`,lo=(n,m)=>`<span class="kn" data-a="tab" data-t="familia" title="Sem cadastro: ver na guia Família">${esc(n)}</span>${m?hrt:''}`;
 const mf=n=>(c.fam||[]).find(m=>isKid(m)&&nmSame(m.nome,n)===2)||{},wed=x=>!!spOf(x)||!!x.conjuge||(c.fam||[]).some(m=>m.pid===x.id&&m.ec==='Casado(a)');
 const isN=m=>/^net[oa]/.test(nrmG(m.rel)),G=[...new Set(K.flatMap(kidsOf).concat((c.fam||[]).filter(m=>isN(m)&&m.pid).map(m=>pById(m.pid)).filter(Boolean)))].filter(x=>x!==c&&!K.includes(x));
 const gl=(c.fam||[]).filter(m=>isN(m)&&!(m.pid&&!!pById(m.pid))&&!badNm(m.nome)&&!G.some(g=>nmSame(g.nome,m.nome)===2)),pa=P.map(x=>lk(x)).concat(pl.map(n=>lo(n))),p1=h=>`<span class="splink kin">${h}</span>`;
 const grp=(l,h)=>h?`<span class="hkg"><span class="hkl">${l}</span>${h}</span>`:'';
 return cell(`<span class="hkn">${esc(c.nome)}</span>`,c.aniv)
  +(s||c.conjuge?cell(spLink(c),(s&&s.aniv)||c.anivConjuge):'')
  +(pa.length?cell(p1(`${ic('kid')} ${kidLab(c)} ${joinE(pa)}`),''):'')
  +grp('Filhos:',K.map(k=>cell(p1(lk(k,wed(k))),k.aniv)).join('')+kl.map(n=>cell(p1(lo(n,mf(n).ec==='Casado(a)')),mf(n).aniv)).join(''))
  +grp('Netos:',G.map(k=>cell(p1(lk(k)),k.aniv)).join('')+gl.map(m=>cell(p1(lo(m.nome)),m.aniv)).join(''))};

/* ---------- 17.2 · CSV: repetição em texto ---------- */
const RPD=['dom','seg','ter','qua','qui','sex','sab'],RPN={um:1,uma:1,dois:2,duas:2,tres:3,quatro:4,cinco:5,seis:6};
/* null = não repete; undefined = não entendi */
function repParse(tx,date){let s=nrmG(tx).replace(/\s+/g,' ').replace(/[.\s]+$/,'');if(!s||/^nao( se)? repete/.test(s)||s==='nunca')return null;let until='',m;
 if(m=/,?\s*(?:\(?ate|termina em)\s+(?:o dia\s+|dia\s+)?(\d{1,2}\/\d{1,2}\/\d{4})\)?$/.exec(s)){until=mtDate(m[1]);if(!until)return undefined;s=s.slice(0,m.index).trim()}
 const mk=o=>Object.assign({n:1,days:[],until},o),wd=()=>[wdOf(date||TODAY)],num=x=>+x||RPN[x]||0,days=x=>{const L=(String(x||'').match(/[a-z]+/g)||[]).map(w=>RPD.indexOf(w.slice(0,3))).filter(i=>i>=0);return[...new Set(L)].sort()};
 if(/^(todo dia|todos os dias|diari[oa](mente)?)$/.test(s))return mk({k:'daily'});
 if(/^(so |em |todos os )?dias uteis$/.test(s))return mk({k:'weekdays'});
 if(m=/^(semanal(?:mente)?|toda semana)\s*(?::|\(|,| n[ao]s? | tod[ao] )?\s*(.*)$/.exec(s)){const d=days(m[2]);return m[2]&&!d.length?undefined:mk({k:'weekly',days:d.length?d:wd()})}
 if(/^(mensal(mente)?|todo mes)$/.test(s))return mk({k:'monthly'});
 if(/^(anual(mente)?|todo ano)$/.test(s))return mk({k:'yearly'});
 const F={quinzenal:['weekly',2],bimestral:['monthly',2],trimestral:['monthly',3],semestral:['monthly',6]}[s];if(F)return mk({k:F[0],n:F[1],days:F[0]==='weekly'?wd():[]});
 if(m=/^a cada (\w+) (dia|semana|mes|ano)(?:s|es)?\s*(?::|\()?\s*(.*)$/.exec(s)){const n=num(m[1]);if(!n)return undefined;const d=days(m[3]);if(m[3]&&(m[2]!=='semana'||!d.length))return undefined;return mk({k:{dia:'daily',semana:'weekly',mes:'monthly',ano:'yearly'}[m[2]],n,days:m[2]==='semana'?(d.length?d:wd()):[]})}
 if(m=/^(?:(\d+|\w+) dias? (antes|depois) d[ao] )?(?:tod[ao] )?(?:(\d)\s*[ªº°ao]?|(ultim[ao])) (domingo|segunda|terca|quarta|quinta|sexta|sabado)(?:[- ]feira)?(?: d[oe] (?:cada )?mes)?(?:,? a cada (\w+) mes(?:es)?)?$/.exec(s)){
  const o=m[1]?num(m[1]):0,p=m[4]?-1:+m[3]>=5?-1:+m[3];if((m[1]&&!o)||!p||o>27)return undefined;return mk({k:'nth',pos:p,dow:RPD.indexOf(m[5].slice(0,3)),off:m[2]==='antes'?-o:o,n:m[6]?num(m[6])||1:1})}
 return undefined}
/* janela com as mesmas opções de Repetir da tarefa */
A.mtRep=d=>{const i=U.mt&&U.mt.it[+d.i];if(!i)return;const g=$('#dlg');g.innerHTML=`<div class="ov" data-a="closeD"></div><form class="sheet" id="frm"><div class="sh-h"><b>Repetir</b></div><p class="sml">${esc(i.v.title)}</p><div class="fld"><label>Primeira data</label><input type="date" name="f_date" value="${esc(i.v.date||TODAY)}"></div>${repEd(i.rep||null)}<div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeD">Cancelar</button><button class="btn">OK</button></div></form>`;g.classList.add('on');
 const f=g.querySelector('form');['rp','rpu','rpo'].forEach(n=>{if(f.elements[n])f.elements[n].onchange=()=>repToggle(f)});repToggle(f);
 f.onsubmit=e=>{e.preventDefault();const dt=f.elements.f_date.value||TODAY,r=readRep(f,dt);i.rep=r;i.te=1;i.rbad='';i.v.date=r?repFirst(r,dt):dt;i.on=true;closeD();mtSheet()}};
const mtRepB=(i,n)=>{const s=i.old&&i.old.r.ser&&(i.old.k==='e'?serOfE(i.old.r):serOf(i.old.r));return s?`<span class="sml">↻ ${esc(repLabel(s.rep))} <span class="mut">(já se repete no Elo; para mudar, edite a tarefa)</span></span>`:`<button type="button" class="btn ghost sm mtrb" data-a="mtRep" data-i="${n}">${i.rep?'↻ '+esc(repLabel(i.rep)+(i.rep.until?', até '+fd(i.rep.until):'')):'Não repete'} ▾</button>${i.rbad?`<div class="sml mtw">Não entendi “${esc(i.rbad)}”. Toque para escolher.</div>`:''}`};
/* ---------- 17.2 · CSV: assuntos para retomar e tarefas resolvidas ---------- */
const asSig=a=>mtHash(JSON.stringify([a.t,a.x,a.q,a.de].map(x=>x||'').concat(a.rep?[a.rep]:[])));
const mtLike=(a,b)=>{a=nrmG(a);b=nrmG(b);return !!a&&!!b&&(a===b||(Math.min(a.length,b.length)>=12&&lev(a,b)<=Math.max(1,Math.floor(Math.min(a.length,b.length)*.06))))};
/* tarefa antiga que o arquivo diz que já foi respondida */
function mtRes(M,i){const v=i.v,own=t=>mtLike(tkTitle(t),v.title)||(v.key&&t.cok===v.key),byC=v.org?S.tasks.filter(t=>t.cod===v.org&&own(t)):[];
 const w=mtWho(M,i.w),c=w&&w!=='+'?cById(w):null,ig=(c&&(c.igrejaId||(isCh(c)?c.id:'')))||(M.c!=='+'?M.c:''),P=new Set([w,M.p].concat(ig?[ig,...S.contacts.filter(x=>x.igrejaId===ig).map(x=>x.id)]:[]));
 const op=S.tasks.filter(t=>!t.done&&t.auto!=='freq'&&P.has(t.contactId)&&t.cod!==M.cod).sort((a,b)=>(b.contactId===w)-(a.contactId===w)||a.date.localeCompare(b.date));
 const hit=byC.find(t=>!t.done)||op.find(t=>t.contactId===w&&own(t))||op.find(own)||null,dn=!hit&&byC.find(t=>t.done);
 return{hit,dn:!!dn,op:hit&&!op.includes(hit)?[hit].concat(op):op}}
function mtSaveX(M,n){
 M.it.forEach(i=>{const v=i.v;if(!i.on||i.dn)return;
  if(i.k==='a'){const c=cById(mtWho(M,i.w)||M.p);if(!c)return;const o=i.old&&i.old.r,x={t:v.title,x:v.text,q:v.msg,de:v.date,res:mtRs(i)};if(i.rep)x.rep=PJ(i.rep);if(o&&!i.rep)delete o.rep;if(o&&(cById(i.old.c)||{}).assuntos){Object.assign(o,x);o.coh=mtCoh(i,asSig(o));if(i.old.c!==c.id){const f=cById(i.old.c);f.assuntos=f.assuntos.filter(y=>y.id!==o.id);c.assuntos=(c.assuntos||[]).concat([o])}n.u++;return}
   const r=Object.assign({id:uid(),last:'',d:M.date,cod:M.cod,cok:i.key},x);r.coh=mtCoh(i,asSig(r));c.assuntos=(c.assuntos||[]).concat([r]);n.a=(n.a||0)+1}
  else if(i.k==='r'){const t=S.tasks.find(x=>x.id===i.tk);if(!t||t.done)return;const s=tkS(t);t.done=true;t.doneDate=M.date;t.doneTime='';
   S.history.push({id:uid(),title:s.title,frente:t.frente||'',contactId:t.contactId||'',date:M.date,time:'',type:'Tarefa resolvida',purpose:'',by:me(),desc:'“'+s.title+'” foi resolvida na reunião com '+(nameOf(M.p)||M.id.contato_principal)+'.'+(v.text?'\n\nMotivo: '+v.text:''),result:'Concluído',fromTask:t.id,modo:'online',presencial:false,cod:M.cod,cok:i.key});n.r=(n.r||0)+1}})}
{const st=document.createElement('style');st.textContent=`
.h2.hk{gap:8px 16px;align-items:flex-start}.hk .kc{align-items:center;text-align:center}.hk .hkg{gap:6px 16px}.hk .splink+.anv{padding-left:0;margin-top:2px}
.hk .anv{font-size:10.5px;font-weight:700;letter-spacing:0;line-height:1.25}.hk .anv i{font-style:normal;font-size:8.5px;font-weight:600}.hk .splink{margin:3px 0 0}.hk .hkl{margin-top:6px;margin-right:-6px}
.hkh .ic{width:12px;height:12px;vertical-align:-1px;margin-left:3px;color:#C2566F}
b.tkt{white-space:normal!important;overflow:visible!important}
.tks{display:block;white-space:normal}.tks2{opacity:.85}.li .grow>b{overflow-wrap:anywhere}
.tkmt{white-space:pre-wrap;overflow-wrap:anywhere;background:#F2F7F3;border:1px solid var(--line);border-radius:12px;padding:10px 12px}
.tkr{margin-top:10px;background:#FBFAF5;border-radius:12px;padding:2px 12px 10px;font-size:14px;overflow-wrap:anywhere}.tkr>div{margin-top:3px}
textarea.msgta{width:100%;line-height:1.45}.fhint{margin-top:3px}
.mtl{display:block;min-width:0}.mtl small{display:block;font-weight:700;color:var(--mut);font-size:11.5px;margin-bottom:1px}.mtl select,.mtl input,.mtl .mtrb{width:100%}.mtrb{text-align:left;white-space:normal;border:1px solid var(--line);min-height:40px}
.mts textarea{width:100%}
`;document.head.appendChild(st)}
{const _p=C.mtP;C.mtP=el=>{const M=U.mt;_p(el);if(!M)return;M.it.forEach(i=>{if(i.k==='r'&&!i.old){const x=mtRes(M,i);i.op=x.op.map(t=>t.id);i.dn=x.dn;i.tk=x.hit?x.hit.id:'';i.on=!!x.hit}});mtSheet()}}
/* ================= ATUALIZAÇÃO 17.3 ================= */
/* ---------- 17.3 · digitar para achar pessoa ou igreja em qualquer menu ----------
   O menu original continua na página, escondido: é ele que guarda a escolha. */
const PK_HON=/^(rev|reverendo|reverenda|pr|pastor|pastora|presb|presbitero|diac|diacono|dr|dra|dona|seu|sr|sra|missionari[oa]|miss)\.?\s+/,PK_CH=/^(igreja|presbiteriana|ip|ipb|ipi|d[aeo]s?|em|no|na)\s+/;
const pkPast=()=>new Set(W.churches.map(c=>nrmG(c.pastor).replace(PK_HON,'')).filter(Boolean));
/* o que comparar em cada nome: o texto inteiro, o nome sem "Rev."/"Igreja"/"IP" e os apelidos */
function pkItem(id,label,PS){const ch=id&&chById(id),p=!ch&&id&&pById(id),full=nrmG(String(label||'').replace(/^(Campo:\s*)?(Igreja:\s*)?/,''));let core=full,al='';
 if(ch){while(PK_CH.test(core)&&core.replace(PK_CH,''))core=core.replace(PK_CH,'');al='igreja'+(/presbiterian|^ip[bi]?\b/.test(full)?' ip presbiteriana':'')+' '+nrmG([ch.city,ch.state].filter(Boolean).join(' '))}
 else{while(PK_HON.test(core))core=core.replace(PK_HON,'');if(/^(rev|reverendo|pr|pastor)\b/.test(full)||(p&&PS&&PS.has(nrmG(p.nome).replace(PK_HON,''))))al='rev reverendo pastor pr';if(p&&isF(p.id))al+=' campo '+nrmG(p.nome)}
 return{full,core,al}}
/* 0 = começa com o que foi digitado; quanto maior, mais para o fim da lista; -1 = não tem */
function pkRank(q,x){q=nrmG(q).replace(/\s+/g,' ');if(!q)return 0;const al=(x.al||'').split(' ').filter(Boolean);
 if(x.core.startsWith(q))return 0;if(x.full.startsWith(q)||(q.length>1&&al.some(w=>w.startsWith(q))))return 1;if((' '+x.full).includes(' '+q))return 2;if(x.full.includes(q))return 3;
 const T=q.split(' ').filter(w=>!/^(d[aeo]s?|em|e)$/.test(w));if(T.length>1&&T.every(w=>x.full.includes(w)||al.some(a=>a.startsWith(w))))return 4;return -1}
function pkFind(q,L){if(!nrmG(q))return L.slice();const R=L.map((x,i)=>[x,pkRank(q,x.k),i]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]||a[0].k.core.localeCompare(b[0].k.core,'pt')||a[2]-b[2]).map(x=>x[0]);if(R.length)return R;
 return nrmG(q).length<4?[]:L.map(x=>[x,fzScore(q,x.k.core)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).map(x=>Object.assign({},x[0],{fz:1}))}
const PKN=Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype,'value');let PKO=null;
const pkLab=s=>{const o=s.options[s.selectedIndex];return o&&o.value?o.text.replace(/^(Campo:\s*)?(Igreja:\s*)?/,''):''};
function pkIs(s){if(s.multiple||s._pk||!s.closest('#app,#modal,#dlg'))return false;const o=s.options,n=o.length;for(let i=n-1;i>=0&&i>=n-2;i--){const v=o[i].value;if(v&&cById(v))return true}return false}
function pkUp(s){const w=document.createElement('span'),e0=[...s.options].find(o=>!o.value),x=document.createElement('input');w.className='pk';if(s.style.cssText)w.style.cssText=s.style.cssText;
 x.type='text';x.autocomplete='off';x.spellcheck=false;x.className='pki';x.setAttribute('role','combobox');x.setAttribute('aria-expanded','false');x.setAttribute('aria-label',s.getAttribute('aria-label')||((s.closest('.fld')||document).querySelector('label')||{}).textContent||'Pessoa ou igreja');
 x.placeholder=e0&&e0.text.trim()||'Digite o nome';x.disabled=s.disabled;w.append(x);s.after(w);s.classList.add('pkh');s.tabIndex=-1;s._pk=x;x._s=s;x.value=pkLab(s);
 Object.defineProperty(s,'value',{configurable:true,get(){return PKN.get.call(s)},set(v){PKN.set.call(s,v);if(PKO&&PKO.x===x)return;x.value=pkLab(s)}});
 s.addEventListener('change',()=>{if(!(PKO&&PKO.x===x&&PKO.d))x.value=pkLab(s)});
 x.addEventListener('focus',()=>{pkOpen(x);setTimeout(()=>{if(document.activeElement===x)x.select()},0)});
 x.addEventListener('click',()=>{if(!PKO||PKO.x!==x)pkOpen(x)});
 x.addEventListener('input',e=>{e.stopPropagation();if(!PKO||PKO.x!==x)pkOpen(x);PKO.d=true;pkPaint(true)});
 x.addEventListener('change',e=>e.stopPropagation());
 x.addEventListener('blur',()=>pkLeave(x));
 x.addEventListener('keydown',e=>{if(!PKO||PKO.x!==x){if(e.key==='ArrowDown'){e.preventDefault();pkOpen(x)}return}
  const n=PKO.R.length;if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(n){PKO.i=(PKO.i+(e.key==='ArrowDown'?1:-1)+n)%n;pkOn()}}
  else if(e.key==='Enter'){e.preventDefault();e.stopPropagation();if(PKO.R[PKO.i])pkPick(PKO.R[PKO.i])}
  else if(e.key==='Escape'){e.preventDefault();e.stopPropagation();x.value=pkLab(s);pkClose()}})}
function pkBox(){let b=$('#pkl');if(!b){b=document.createElement('div');b.id='pkl';b.setAttribute('role','listbox');document.body.appendChild(b);
  b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',e=>{const i=e.target.closest('[data-n]');e.stopPropagation();if(i&&PKO)pkPick(PKO.R[+i.dataset.n])})}return b}
function pkOpen(x){if(x.disabled)return;clearTimeout(pkOpen.t);const PS=pkPast();PKO={x,s:x._s,d:false,i:0,L:[...x._s.options].map(o=>({v:o.value,l:o.text,k:pkItem(o.value,o.text,PS)})),R:[]};x.setAttribute('aria-expanded','true');pkPaint(false)}
function pkPaint(f){const o=PKO,b=pkBox(),q=o.d?o.x.value.trim():'',cur=o.s.value;o.R=q?pkFind(q,o.L.filter(x=>x.v&&x.l.trim())):o.L.slice();o.i=q?0:Math.max(0,o.R.findIndex(x=>x.v===cur));
 b.innerHTML=o.R.length?(o.R[0].fz?'<div class="pkn">Não achei igual. Nomes parecidos:</div>':'')+o.R.map((x,i)=>{const c=chById(x.v);return `<div class="pko${x.v===cur&&x.v?' sel':''}" role="option" data-n="${i}">${x.v?esc(x.l.replace(/^(Campo:\s*)?(Igreja:\s*)?/,'')):`<span class="mut">${esc(x.l.trim()||'(nenhum)')}</span>`}${isF(x.v)?`<small>Campo${c?' · igreja':''}</small>`:c?`<small>${esc(/ · /.test(x.l)||!c.city?'igreja':c.city)}</small>`:''}</div>`}).join(''):'<div class="pkn">Nenhum nome com essas letras.</div>';
 b.classList.add('on');if(f)b.scrollTop=0;pkPos();pkOn()}
function pkOn(){const b=$('#pkl'),L=b.querySelectorAll('.pko');L.forEach((e,i)=>e.classList.toggle('on',i===PKO.i));const e=L[PKO.i];if(e){const t=e.offsetTop;if(t<b.scrollTop||t+e.offsetHeight>b.scrollTop+b.clientHeight)b.scrollTop=Math.max(0,t-60)}}
function pkPos(){if(!PKO)return;if(!PKO.x.isConnected){pkClose();return}const b=$('#pkl'),r=PKO.x.getBoundingClientRect(),v=window.visualViewport,top=v?v.offsetTop:0,h=v?v.height:innerHeight,bot=top+h,dn=bot-r.bottom-8,up=r.top-top-8,U0=dn<170&&up>dn,mx=Math.max(110,Math.min(320,U0?up:dn)),w=Math.max(r.width,220);
 b.style.width=Math.min(w,innerWidth-16)+'px';b.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';b.style.maxHeight=mx+'px';if(U0){b.style.top='auto';b.style.bottom=(innerHeight-r.top+4)+'px'}else{b.style.bottom='auto';b.style.top=(r.bottom+4)+'px'}}
function pkClose(){const b=$('#pkl');if(b){b.classList.remove('on');b.innerHTML=''}if(PKO)PKO.x.setAttribute('aria-expanded','false');PKO=null}
function pkPick(o){const x=PKO.x,s=PKO.s,ch=s.value!==o.v;pkClose();s.value=o.v;x.value=pkLab(s);if(ch){s.dispatchEvent(new Event('input',{bubbles:true}));s.dispatchEvent(new Event('change',{bubbles:true}))}}
/* saiu do campo sem escolher: só aceita quando não há dúvida; senão volta ao que estava, e avisa */
function pkLeave(x){const o=PKO;if(!o||o.x!==x)return;if(!o.d){pkOpen.t=setTimeout(()=>{if(PKO===o)pkClose()},180);return}
 const q=x.value.trim(),eq=o.R.filter(y=>!y.fz&&(y.k.full===nrmG(q)||y.k.core===nrmG(q))),one=eq.length===1?eq[0]:o.R.length===1&&!o.R[0].fz?o.R[0]:null;
 if(!q){const e=o.L.find(y=>!y.v);if(e)pkPick(e);else{x.value=pkLab(o.s);pkClose()}return}
 if(one){pkPick(one);return}
 pkOpen.t=setTimeout(()=>{if(PKO!==o)return;pkClose();if(!x.isConnected)return;x.value=pkLab(o.s);toast('Escolha um nome da lista. '+(x.value?'Ficou '+x.value+'.':'O campo ficou vazio.'))},180)}
function pkScan(){if(!S||!U||!U.auth)return;document.querySelectorAll('#app select,#modal select,#dlg select').forEach(s=>{if(s._pk){if(!(PKO&&PKO.s===s)&&s._pk.value!==pkLab(s))s._pk.value=pkLab(s)}else if(pkIs(s))pkUp(s)});document.querySelectorAll('input[data-money]:not([data-mok]),#goal:not([data-mok])').forEach(moneyUp);mteFit();if(PKO&&!PKO.x.isConnected)pkClose()}
['#modal','#app','#dlg'].forEach(q=>{const e=$(q);if(e)new MutationObserver(pkScan).observe(e,{childList:true,subtree:true})});
addEventListener('resize',pkPos);if(window.visualViewport){visualViewport.addEventListener('resize',pkPos);visualViewport.addEventListener('scroll',pkPos)}
document.addEventListener('scroll',e=>{if(PKO&&e.target.id!=='pkl')pkPos()},true);

/* ---------- 17.3 · valores em reais: 7.880, 7880 e 7.880,00 são o mesmo valor ---------- */
/* '' = vazio; NaN = não entendi */
function moneyVal(t){let s=String(t??'').replace(/r\$/i,'').replace(/\s/g,'');if(!s)return '';const m=/^(-?)([\d.,]+)$/.exec(s);if(!m||!/\d/.test(m[2]))return NaN;let v=m[2];
 const a=v.lastIndexOf('.'),b=v.lastIndexOf(',');
 if(a>=0&&b>=0){const th=a>b?',':'.',i=Math.max(a,b),in0=v.slice(0,i),d=v.slice(i+1);if(!/^\d{0,2}$/.test(d)||!new RegExp('^\\d{1,3}(\\'+th+'\\d{3})+$').test(in0))return NaN;v=in0.split(th).join('')+'.'+(d||'0')}
 else if(a>=0||b>=0){const c=a>=0?'.':',';if(new RegExp('^[1-9]\\d{0,2}(\\'+c+'\\d{3})+$').test(v))v=v.split(c).join('');else{const p=v.split(c);if(p.length!==2||p[1].length>2)return NaN;v=(p[0]||'0')+'.'+(p[1]||'0')}}
 return +(m[1]+v)}
const moneyTx=v=>v===''||v==null||!isFinite(+v)?'':(+v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
{const _F=window.F;window.F=function(d,val){const h=_F.apply(this,arguments);return d&&d.type==='number'&&(d.money||/R\$|\bvalor\b/i.test(d.label||''))?h.replace('<input type="number"','<input type="number" data-money="1"'):h}}
function moneyUp(n){n.dataset.mok='1';const x=document.createElement('input'),h=document.createElement('div');x.type='text';x.inputMode='decimal';x.autocomplete='off';x.className='mny';x.placeholder='0,00';x.style.cssText=n.style.cssText;x.setAttribute('aria-label',((n.closest('.fld')||document.createElement('i')).querySelector('label')||{}).textContent||'Valor em reais');x.value=moneyTx(n.value);h.className='sml mnyh';n.type='hidden';n.after(x);x.after(h);
 const show=()=>{const v=moneyVal(x.value),bad=v!==v;x.setCustomValidity(bad?'Não entendi este valor. Escreva, por exemplo, 7.880,00.':'');h.className='sml mnyh'+(bad?' mtw':'');h.textContent=bad?'Não entendi este valor. Escreva, por exemplo, 7.880,00.':v===''?'':'Será gravado: '+R$(v);return v};
 x.addEventListener('input',()=>{const v=show();n.value=v===''||v!==v?'':String(v);n.dispatchEvent(new Event('input',{bubbles:true}))});
 x.addEventListener('blur',()=>{const v=moneyVal(x.value);if(v===v&&v!=='')x.value=moneyTx(v)})}

/* ---------- 17.3 · idade debaixo do nome ---------- */
const ageShort=d=>{if(!d||noYear(d))return '';const a=ageParts(d);return !a?'':a.y?plN(a.y,'ano','anos'):a.m>=3?plN(a.m,'mês','meses'):a.d?plN(a.d,'dia','dias'):'nasceu hoje'};

/* ---------- 17.3 · tarefas da ficha: mostrar, buscar e ordenar ---------- */
const TT_F=[['fazer','A fazer'],['feitas','Concluídas'],['todas','Todas']],TT_O=[['perto','Data mais próxima'],['longe','Data mais distante'],['titulo','Título (A a Z)'],['canal','Canal'],['prop','Propósito']];
const ttSt=c=>{const t=U.tt3||(U.tt3={f:'fazer',o:'perto',q:'',c:''});if(t.c!==c.id){t.c=c.id;t.q=''}return t};
function ttHtml(c){const st=ttSt(c),A0=S.tasks.filter(t=>t.contactId===c.id),H=fqPlan(S.tasks),T=nrmG(st.q).split(/\s+/).filter(Boolean),dn=t=>t.doneDate||t.date,cmp=(a,b)=>String(a).localeCompare(String(b),'pt',{sensitivity:'base'});
 let L=A0.filter(t=>st.f==='todas'||(st.f==='feitas')===!!t.done);const hid=T.length?0:L.filter(t=>H.has(t.id)).length;
 L=T.length?L.filter(t=>{const s=tkS(t),x=nrmG([s.title,txPlain(s.desc),tkMsg(t),t.type,t.purpose,frOf(t).name,t.resp,fd(t.date)].join(' '));return T.every(w=>x.includes(w))}):L.filter(t=>!H.has(t.id));
 const d=(a,b)=>!!a.done!==!!b.done?(a.done?1:-1):a.done?cmp(dn(b),dn(a)):cmp(a.date+(a.time||''),b.date+(b.time||''));
 const k={perto:d,longe:(a,b)=>!!a.done!==!!b.done?(a.done?1:-1):-d(a,b),titulo:(a,b)=>cmp(tkTitle(a),tkTitle(b))||d(a,b),canal:(a,b)=>cmp(a.type||'~',b.type||'~')||d(a,b),prop:(a,b)=>cmp(a.purpose||'~',b.purpose||'~')||d(a,b)}[st.o]||d;L.sort(k);
 return (T.length?`<div class="sml mut" style="margin:2px 0 4px">${L.length} tarefa(s) com “${esc(st.q.trim())}”${st.f==='todas'?'':' em '+(st.f==='feitas'?'Concluídas':'A fazer')}</div>`:'')+(L.map(t=>taskRow(t,false)+(T.length&&H.has(t.id)?'<div class="sml mut" style="margin:-2px 0 6px 44px">Contato regular já agendado. Entra na lista quando o anterior for concluído.</div>':'')).join('')||empty(T.length?'Nada encontrado. '+(st.f==='todas'?'':'Experimente em “Todas”.'):st.f==='feitas'?'Nenhuma tarefa concluída.':st.f==='fazer'?'Nenhuma tarefa a fazer.':'Nenhuma tarefa agendada.'))
  +(hid?`<div class="note sml" style="margin-top:8px">Mais ${plN(hid,'contato regular já está agendado','contatos regulares já estão agendados')} para depois. A busca também procura neles.</div>`:'')}
window.tTarefas=function(c){const st=ttSt(c),n=k=>S.tasks.filter(t=>t.contactId===c.id&&(k==='todas'||(k==='feitas')===!!t.done)).length;
 return `<div class="row" style="justify-content:space-between;margin-bottom:8px;gap:8px"><h3 style="margin:0">Tarefas deste parceiro</h3>${btn('newTask','Agendar tarefa','data-cid="'+c.id+'"','soft sm')}</div>
 <div class="ttb"><div class="row ttf" role="group" aria-label="Mostrar">${TT_F.map(f=>`<button type="button" class="chip chipb${st.f===f[0]?' on':''}" style="--c:var(--sky)" aria-pressed="${st.f===f[0]}" data-a="ttF" data-f="${f[0]}">${f[1]}</button>`).join('')}</div><input type="search" id="ttq" value="${esc(st.q)}" placeholder="Buscar nas tarefas" aria-label="Buscar nas tarefas" autocomplete="off"><label class="tto"><span class="sml mut">Ordenar por</span><select data-c="ttO">${TT_O.map(o=>`<option value="${o[0]}"${st.o===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></label></div><div id="ttl">${ttHtml(c)}</div>`};
A.ttF=d=>{if(U.tt3)U.tt3.f=d.f;render()};C.ttO=el=>{if(U.tt3)U.tt3.o=el.value;render()};
document.addEventListener('input',e=>{if(e.target&&e.target.id==='ttq'&&U.tt3){U.tt3.q=e.target.value;const c=cById(U.tt3.c),l=$('#ttl');if(c&&l)l.innerHTML=ttHtml(c)}});
/* a sincronia pode redesenhar a tela enquanto alguém digita na busca */
{const _r=window.render;window.render=function(){const a=document.activeElement,f=a&&a.id==='ttq'?a.selectionStart:-1,r=_r.apply(this,arguments);if(f>=0){const n=$('#ttq');if(n&&n!==document.activeElement){n.focus();try{n.setSelectionRange(f,f)}catch(e){}}}return r}}

/* ---------- 17.3 · gráfico de ofertas: barras com o valor exato e a média do ano ---------- */
const GC={b:'#4FA27A',l:'#C8662F'};
/* média de janeiro até o mês, contando os meses sem oferta */
const gAvg=(gs,m)=>{const a=m.slice(0,4)+'-01';return gs.reduce((s,g)=>{const k=ymOf(g.date);return k>=a&&k<=m?s+(+g.amount||0):s},0)/+m.slice(5,7)};
function gTicks(mx){if(!(mx>0))return[0,50,100];const p=Math.pow(10,Math.floor(Math.log10(mx/4))),s=[1,2,2.5,5,10].map(x=>x*p).find(x=>x*5>=mx)||10*p,T=[];for(let i=0;i<=5;i++){T.push(Math.round(s*i*100)/100);if(s*i>=mx)break}return T}
/* L: {l rótulo, t nome completo, v valor, a média, y ano} */
function giftChart(L,{avg=false,end=''}={}){if(!L.length)return empty('Nenhuma oferta registrada.');
 const mob=innerWidth<760,W=mob?Math.max(300,innerWidth-58):innerWidth>=900?Math.min(1240,Math.max(560,innerWidth-($('.md .list-pane')?500:110))):innerWidth-70,T=gTicks(Math.max(...L.map(x=>x.v),...(avg?L.map(x=>x.a):[0]))),mx=T[T.length-1],tk=v=>'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}),fs=mob?10.5:12,n2=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const pl=Math.max(...T.map(t=>tk(t).length))*fs*.56+10,last=L[L.length-1],at=n2(last.a||0),pr=avg?Math.max(at.length+3,10)*fs*.58+12:8,sl=(W-pl-pr)/L.length,wd=Math.max(...L.map(x=>x.v?n2(x.v).length:0))*fs*.57,show=L.length<=24&&sl>=fs+1,rot=show&&wd+(sl>90?18:0)>sl-4,pt=rot?wd+12:26,ph=mob?170:210,H=pt+ph+26,y=v=>pt+ph*(1-v/mx),bw=Math.max(2,Math.min(46,sl*.58)),X=i=>pl+sl*(i+.5),lw=Math.max(...L.map(x=>x.l.length))*fs*.58+8,st=Math.max(1,Math.ceil(lw/sl)),pre=!rot&&show&&wd+18<=sl-4?'R$ ':'';
 let o=`<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" class="gch" role="img" aria-label="${esc('Ofertas: '+L.filter(x=>x.v).map(x=>x.t+' '+R$(x.v)).join('; '))}" style="font-size:${fs}px">`;
 T.forEach(t=>o+=`<line x1="${pl.toFixed(1)}" x2="${(W-pr).toFixed(1)}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" class="${t?'gg':'g0'}"/><text x="${(pl-8).toFixed(1)}" y="${(y(t)+fs*.35).toFixed(1)}" text-anchor="end" class="gt">${tk(t)}</text>`);
 L.forEach((x,i)=>{const cx=X(i),y0=y(0),yv=Math.min(y(x.v),y0-2),r=Math.min(5,bw/2,y0-yv);
  if(x.v>0)o+=`<path d="M${(cx-bw/2).toFixed(1)},${y0.toFixed(1)}V${(yv+r).toFixed(1)}q0,${-r} ${r},${-r}H${(cx+bw/2-r).toFixed(1)}q${r},0 ${r},${r}V${y0.toFixed(1)}Z" fill="${GC.b}"/>`;
  if((L.length-1-i)%st===0)o+=`<text x="${cx.toFixed(1)}" y="${(H-7).toFixed(1)}" text-anchor="middle" class="gt">${esc(x.l)}</text>`});
 if(avg){let seg=[];const out=()=>{if(seg.length>1)o+=`<polyline points="${seg.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${GC.l}" stroke-width="2.25" stroke-linejoin="round" stroke-linecap="round"/>`;if(L.length<=24)seg.forEach(p=>o+=`<circle cx="${p[0]}" cy="${p[1]}" r="${mob?3:4}" fill="${GC.l}" stroke="#fff" stroke-width="1.5"/>`);seg=[]};
  L.forEach((x,i)=>{if(i&&x.y!==L[i-1].y)out();seg.push([+X(i).toFixed(1),+y(x.a).toFixed(1)])});out();
  const ly=Math.min(Math.max(y(last.a),pt+fs),y(0)-fs*1.2),lx=X(L.length-1)+sl/2+4;o+=`<line x1="${X(L.length-1).toFixed(1)}" x2="${lx.toFixed(1)}" y1="${y(last.a).toFixed(1)}" y2="${ly.toFixed(1)}" stroke="${GC.l}" stroke-width="1.5" stroke-dasharray="3 3"/><text x="${(lx+4).toFixed(1)}" y="${(ly-1).toFixed(1)}" class="gt">${esc(end)}</text><text x="${(lx+4).toFixed(1)}" y="${(ly+fs*1.15).toFixed(1)}" class="gv">R$ ${at}</text>`}
 if(show)L.forEach((x,i)=>{if(!(x.v>0))return;const cx=X(i),yv=Math.min(y(x.v),y(0)-2);o+=rot?`<text transform="translate(${(cx+fs*.36).toFixed(1)},${(yv-7).toFixed(1)}) rotate(-90)" class="gv">${n2(x.v)}</text>`:`<text x="${cx.toFixed(1)}" y="${(yv-8).toFixed(1)}" text-anchor="middle" class="gv">${pre}${n2(x.v)}</text>`});
 L.forEach((x,i)=>o+=`<rect x="${(X(i)-sl/2).toFixed(1)}" y="0" width="${sl.toFixed(1)}" height="${H.toFixed(0)}" fill="transparent" class="ghit" data-t="${esc(x.t+'|'+(x.v?R$(x.v):'sem oferta')+(avg?'|Média de '+x.y+' até este mês: '+R$(x.a):''))}"/>`);
 return o+`</svg><div class="gleg sml"><span><i style="background:${GC.b}"></i>Oferta ${avg?'do mês':'do dia'}</span>${avg?`<span><i class="ln" style="background:${GC.l}"></i>Média mensal do ano até o mês, contando os meses sem oferta</span>`:''}</div>`}
const gMes=(gs,ms,src)=>ms.map(m=>({l:ymLab(m),t:ymLab(m)+(/\d/.test(ymLab(m))?'':' de '+m.slice(0,4)),v:Math.round(sumG((src||gs).filter(g=>ymOf(g.date)===m))*100)/100,a:gAvg(gs,m),y:m.slice(0,4)}));
const gEnd=m=>m===TODAY.slice(0,7)||m.slice(5)==='12'?'Média '+m.slice(0,4):'Média até '+ymLab(m).slice(0,3);
document.addEventListener('pointerover',e=>{const t=e.target,h=t.classList&&t.classList.contains('ghit');let b=$('#gtip');if(!h){if(b)b.classList.remove('on');return}if(!b){b=document.createElement('div');b.id='gtip';document.body.appendChild(b)}
 const p=t.dataset.t.split('|');b.innerHTML=p.map((x,i)=>i===1?`<b>${esc(x)}</b>`:`<div>${esc(x)}</div>`).join('');b.classList.add('on');const r=t.getBoundingClientRect(),w=b.offsetWidth;b.style.left=Math.max(6,Math.min(innerWidth-w-6,r.left+r.width/2-w/2))+'px';b.style.top=Math.max(6,r.top-b.offsetHeight-6)+'px'});
document.addEventListener('scroll',()=>{const b=$('#gtip');if(b)b.classList.remove('on')},true);

/* ---------- 17.3 · igrejas: foto principal e logo ---------- */
/* logo guardado em c.logo, com fundo branco e sem cortar as bordas */
function logoShrink(f,cb){const u=typeof f==='string'?f:URL.createObjectURL(f),im=new Image(),fim=()=>{if(typeof f!=='string')URL.revokeObjectURL(u)};im.onload=()=>{const k=Math.min(1,360/Math.max(im.width,im.height)),w=Math.max(1,Math.round(im.width*k)),h=Math.max(1,Math.round(im.height*k)),q=Math.max(w,h),c=document.createElement('canvas');c.width=c.height=q;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,q,q);g.drawImage(im,(q-w)/2,(q-h)/2,w,h);fim();cb(c.toDataURL('image/jpeg',.88))};im.onerror=()=>{fim();toast('Não consegui ler esta imagem.')};im.src=u}
{const _a=window.avatar;window.avatar=function(c,cls=''){if(!c||!c.logo||!chById(c.id))return _a.apply(this,arguments);const lg=cls.includes('lg'),z=lg?` data-a="zoomLg" data-id="${c.id}" title="Ampliar o logo" style="cursor:zoom-in"`:'';
  if(!(c.fotos&&c.fotos[0]))return `<div class="av avl ${cls}"${z}><img src="${c.logo}" alt=""></div>`;
  return lg?`<div class="avw">${_a.apply(this,arguments)}<div class="avb"${z}><img src="${c.logo}" alt="Logo"></div></div>`:_a.apply(this,arguments)}}
A.zoomLg=d=>{const c=chById(d.id);if(!c||!c.logo)return;const o=document.createElement('div');o.className='zoomov';o.innerHTML=`<img src="${c.logo}" alt="Logo ampliado" style="background:#fff">`;o.onclick=()=>o.remove();document.body.appendChild(o)};
const isChForm=()=>!!$('#nlogo');
{const _c=window.churchForm;window.churchForm=function(id){U.pendLogo=null;U.logoOld=null;const r=_c.apply(this,arguments),c=id&&chById(id),x=$('#nfoto'),row=x&&x.closest('.row');if(!row)return r;
  const pb=row.querySelector('[data-a=pasteImg]');if(pb)pb.dataset.w='foto';const hn=row.querySelector('span.mut');if(hn)hn.remove();
  row.insertAdjacentHTML('afterend',`<div class="row" id="nlrow" style="margin-top:10px"><label class="btn soft sm" style="cursor:pointer">${ic('camera')} ${c&&c.logo?'Trocar logo':'Adicionar logo'}<input type="file" accept="image/*" hidden id="nlogo"></label><button type="button" class="btn soft sm" data-a="pasteImg" data-w="logo">Colar imagem</button>${c&&c.fotos&&c.fotos.length?`<button type="button" class="btn ghost sm" data-a="logoFrom" data-id="${c.id}">Usar a foto atual como logo</button>`:''}<img id="nlprev" alt="Logo" src="${c&&c.logo||''}" style="${c&&c.logo?'':'display:none;'}width:56px;height:56px;border-radius:50%;object-fit:contain;background:#fff;border:1px solid var(--line)"></div><div class="sml mut" style="margin-top:6px">No computador: copie a imagem e use Ctrl+V. O Elo pergunta se é logo ou foto.</div>`);
  const f=$('#frm'),os=f.onsubmit;f.onsubmit=function(e){const lg=U.pendLogo,mv=U.logoMv,n0=new Set(W.churches.map(z=>z.id));U.pendLogo=null;U.logoMv=null;if(lg&&c)logoSet(c,lg,mv);const q=os.call(this,e);if(lg&&!c){const n=W.churches.find(z=>!n0.has(z.id)&&z.id===U.chid);if(n){n.logo=lg;commit()}}return q};U.logoMv=null;return r}}
/* mv: a foto virou logo; o logo que havia volta para as fotos, nada se perde */
function logoSet(c,u,mv){if(mv&&(c.fotos||[]).length){const i=c.fotos.indexOf(mv);if(i>=0){c.fotos.splice(i,1);if(c.fotoOr)c.fotoOr.splice(i,1)}if(c.logo)c.fotos.push(c.logo)}c.logo=u}
function logoPrev(u,mv){U.pendLogo=u;U.logoMv=mv||null;const i=$('#nlprev');if(i){i.src=u;i.style.display=''}toast('Logo escolhido. Salve para guardar.')}
A.logoFrom=d=>{const c=chById(d.id),i=+d.i||0,p=c&&c.fotos&&c.fotos[i];if(!p)return;const src=(c.fotoOr||[])[i]||p;logoShrink(src,u=>{if(isChForm()){logoPrev(u,p);return}logoSet(c,u,p);commit();toast('A foto agora é o logo.')})};
A.delLogo=d=>ask('Tirar o logo desta igreja?',()=>{const c=chById(d.id);if(c){c.logo='';delete c.logoOr;delete c.logoK;commit()}});
C.logo=el=>{const f=el.files[0],id=el.dataset.id;if(f)logoShrink(f,u=>{const c=chById(id);if(!c)return;c.logo=u;commit();toast('Logo guardado.');logoAsk(id)})};
document.addEventListener('change',e=>{if(e.target&&e.target.id==='nlogo'&&e.target.files[0])logoShrink(e.target.files[0],u=>logoPrev(u))});
{const _p=A.pasteImg;A.pasteImg=function(d){U.pasteTo=d&&d.w||'';return _p.apply(this,arguments)};document.addEventListener('paste',()=>{if(U)U.pasteTo=''},true)}
/* imagem colada: em igreja, pergunta se é logo ou foto */
{const _i=window.ingestImage;window.ingestImage=function(file){const to=U.pasteTo;U.pasteTo='';const fm=isChForm(),e=fm?null:(!$('#modal').classList.contains('on')&&ctxEnt());
  if(!fm&&!(e&&chById(e.id)))return _i.apply(this,arguments);
  const logo=()=>logoShrink(file,u=>{if(fm){if(isChForm())logoPrev(u);return}const c=chById(e.id);if(!c)return;c.logo=u;commit();toast('Logo guardado em '+c.name+'.');logoAsk(e.id)}),foto=()=>_i.call(this,file);
  if(to==='logo')return logo();if(to==='foto')return foto();
  dlgOpts('Logo ou foto?','Onde esta imagem deve ficar?',[['Foto da igreja',foto,'soft'],['Logo',logo,'']])}}
{const _f=window.tFotos;window.tFotos=function(c){let h=_f.apply(this,arguments);if(!chById(c.id))return h;
  h=h.replace('data-a="pasteImg"','data-a="pasteImg" data-w="foto"').replace('A primeira foto vira o retrato. Use "Ajustar" para mover e dar zoom até o rosto ficar no centro.','A primeira foto é a foto principal da igreja. Use "Ajustar" para mover e dar zoom.');
  const lg=`<div class="lgc"><div class="av avl lg">${c.logo?`<img src="${c.logo}" alt="Logo">`:ic('church')}</div><div class="grow"><b>Logo da igreja</b><div class="sml mut">Aparece na bolinha menor, em cima da foto principal.</div><div class="row" style="gap:6px;margin-top:6px"><label class="btn soft sm" style="cursor:pointer">${ic('camera')} ${c.logo?'Trocar logo':'Adicionar logo'}<input type="file" accept="image/*" hidden data-c="logo" data-id="${c.id}"></label>${btn('pasteImg','Colar imagem','data-w="logo"','soft sm')}${c.logo?btn('delLogo','Tirar','data-id="'+c.id+'"','ghost sm'):''}</div></div></div>`;
  return lg+h+((c.fotos||[]).length?`<div class="row" style="margin-top:10px;gap:6px">${c.fotos.map((p,i)=>btn('logoFrom','Usar a foto '+(i+1)+' como logo','data-id="'+c.id+'" data-i="'+i+'"','ghost sm')).join('')}</div>`:'')}}

/* ---------- 17.3 · prévia do CSV: todos os textos são editáveis ---------- */
function mte(n,f,v,o={}){return `<textarea rows="1" class="mte${o.b?' mteb':''}" data-mt="${n}" data-f="${f}"${o.one?' data-one="1"':''} aria-label="${esc(o.l||'Texto')}" placeholder="${esc(o.p||'Escrever')}">${esc(v||'')}</textarea>`}
const mteL=(l,h)=>`<div class="mtel"><small>${l}</small>${h}</div>`;
function mteFit(root){(root||document).querySelectorAll('textarea.mte').forEach(t=>{if(!t.offsetParent&&!root)return;t.style.height='auto';if(t.scrollHeight)t.style.height=t.scrollHeight+2+'px'})}
/* o reservado continua reservado mesmo que o título mude */
const mtRs=i=>RESV.test(i.t0||'')||RESV.test(i.v.title||'');
/* texto mudado na prévia: ao subir o mesmo arquivo de novo, vale como "editado depois" */
const mtCoh=(i,s)=>i.te?'e'+s:s;
document.addEventListener('input',e=>{const el=e.target;if(!el.dataset||el.dataset.mt===undefined||!U||!U.mt)return;const i=U.mt.it[+el.dataset.mt],f=el.dataset.f;if(!i||f==='desc')return;let v=el.value;if(el.dataset.one&&/\n/.test(v)){v=v.replace(/\s*\n+\s*/g,' ');el.value=v}
 if(f==='title'&&i.t0===undefined)i.t0=i.v.title;i.v[f]=v;i.te=1;el.style.height='auto';el.style.height=el.scrollHeight+2+'px'});
document.addEventListener('keydown',e=>{const el=e.target;if(e.key==='Enter'&&el.dataset&&el.dataset.mt!==undefined&&el.dataset.one){e.preventDefault();el.blur()}});
document.addEventListener('focusout',e=>{const el=e.target;if(!el.dataset||el.dataset.mt===undefined||!U||!U.mt)return;const M=U.mt,i=M.it[+el.dataset.mt],f=el.dataset.f;if(!i)return;
 if(f==='title'&&!el.value.trim()&&i.t0){i.v.title=i.t0;el.value=i.t0}
 if(f==='val'&&i.te&&i.v0!==i.v.val){i.v0=i.v.val;i.on=true;setTimeout(()=>{if(U.mt===M&&!document.querySelector('.mts textarea:focus,.mts input:focus'))mtSheet()},350)}});
document.addEventListener('toggle',e=>{if(e.target.closest&&e.target.closest('.mts'))mteFit(e.target)},true);
/* relatório: o editor de texto do app */
A.mtHed=()=>{const M=U.mt;if(!M)return;mtPull();M.hed=!M.hed;mtSheet()};
function mtPull(){const M=U.mt,t=document.querySelector('.mts textarea[data-f=desc]');if(!M||!t||!t._rte||!t._rte.dirty)return;const v=t.value,i=M.it[0];if(txPlain(v).trim()&&v!==i.v.desc){i.v.desc=v;i.te=1}}
{const _s=window.mtSheet;window.mtSheet=function(){mtPull();const r=_s.apply(this,arguments);mteFit();return r};
 const _v=window.mtSave;window.mtSave=function(){mtPull();if(U.mt)U.mt.it.forEach(i=>{['title','text','msg','who','com','val'].forEach(k=>{if(typeof i.v[k]==='string')i.v[k]=i.v[k].trim()});if(i.t0&&!i.v.title)i.v.title=i.t0});return _v.apply(this,arguments)}}

{const st=document.createElement('style');st.textContent=`
.pkh{display:none!important}.pk{display:block;position:relative;min-width:0;width:100%}.pki{width:100%;padding-right:28px!important;text-overflow:ellipsis;background:#fff url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%232E3B38' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 10px center}
#pkl{display:none;position:fixed;z-index:150;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);overflow:auto;padding:4px;overscroll-behavior:contain}#pkl.on{display:block}
.pko{display:flex;justify-content:space-between;gap:10px;align-items:center;padding:9px 11px;border-radius:9px;cursor:pointer;min-height:38px;overflow-wrap:anywhere}.pko small{color:var(--mut);flex:none;max-width:40%}.pko.on,.pko:hover{background:var(--mint)}.pko.sel{font-weight:800}.pkn{padding:9px 11px;color:var(--mut);font-size:13.5px}
.mnyh{min-height:0;margin-top:3px;font-weight:700;color:var(--pri2)}.mnyh.mtw{color:#B24A62}
.ttb{display:grid;gap:8px;grid-template-columns:minmax(0,1fr);margin-bottom:8px;align-items:center}.ttf{gap:6px;flex-wrap:nowrap}.tto{display:flex;align-items:center;gap:8px}.tto span{white-space:nowrap}@media(min-width:700px){.ttb{grid-template-columns:auto minmax(140px,1fr) auto}}
.gch{width:100%;height:auto;display:block;font-family:inherit}.gch .gg{stroke:#EFE9DD}.gch .g0{stroke:#CFC7B8}.gch .gt{fill:#6B7773;font-weight:600}.gch .gv{fill:#2E3B38;font-weight:800;paint-order:stroke;stroke:#fff;stroke-width:3px;stroke-linejoin:round}.ghit:hover{fill:rgba(46,59,56,.05)}
.gleg{display:flex;flex-wrap:wrap;gap:4px 16px;color:var(--mut);margin-top:4px}.gleg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:6px;vertical-align:-1px}.gleg i.ln{height:3px;width:18px;vertical-align:3px}
#gtip{display:none;position:fixed;z-index:130;background:var(--ink);color:#fff;border-radius:10px;padding:7px 11px;font-size:13px;pointer-events:none;max-width:260px}#gtip.on{display:block}#gtip b{font-size:15px}
.avw{position:relative;flex:none;margin:6px 0 0 8px}.avw .av.lg{width:76px;height:76px}.avb{position:absolute;left:-9px;top:-9px;width:34px;height:34px;border-radius:50%;overflow:hidden;background:#fff;border:2px solid #fff;box-shadow:0 1px 5px rgba(0,0,0,.28)}.avb img{width:100%;height:100%;object-fit:contain;display:block}
.avl{background:#fff!important;border:1px solid var(--line)}.avl img{object-fit:contain}
.lgc{display:flex;gap:12px;align-items:center;border:1px solid var(--line);border-radius:14px;padding:10px 12px;margin-bottom:14px}.lgc .grow{flex:1;min-width:0}
.mts textarea.mte{display:block;width:100%;border:1px dashed transparent;border-bottom-color:#D9D1C1;border-radius:8px;background:transparent;padding:3px 6px;margin:1px 0 3px -6px;resize:none;overflow:hidden;line-height:1.4;font-size:14px;color:#5d6a66;min-height:0}.mts textarea.mteb{font-weight:800;font-size:15.5px;color:var(--ink)}
.mts textarea.mte:hover{background:#FBF8F1;border-color:#D9D1C1}.mts textarea.mte:focus{background:#fff;border:1px solid var(--sage);color:var(--ink);outline:2px solid var(--sage)}.mtel{margin-top:4px}.mtel small{display:block;font-weight:700;color:var(--mut);font-size:11.5px}
@media(max-width:899px){.mts textarea.mte{font-size:16px}}
`;document.head.appendChild(st)}
/* ================= ATUALIZAÇÃO 17.5 ================= */
/* ---------- 17.5 · Campo: contatos do campo missionário, guardados à parte ----------
   S.campo = pessoas, S.campoIg = igrejas. Nada daqui entra nas listas, totais ou relatórios dos parceiros.
   Agenda, histórico, pedidos de oração e avisos são os mesmos: cada registro aponta para o id do contato. */
const newP=()=>(inW()?'fp_':'p')+uid(),newC=()=>(inW()?'fi_':'c')+uid();
function goV(k){U.view='contatos';if(inW()){U.sub.contatos='campo';U.fs=k}else U.sub.contatos=k}
const cjS=c=>{const s=isF(c.id)&&spOf(c);return s?nmS(s):c.conjuge||''};
const fTag=id=>isF(id)?'<i class="fct">Campo</i>':'';
/* aviso na tela: contato do campo aparece sem o assunto da tarefa */
const alTit=a=>{const o=a.o||{},id=a.k==='o'?((S.prayers||[]).find(p=>p.id===a.id)||o).contactId:o.contactId;return isF(id)?'Campo · '+nameOf(id):a.title};
{const _m=window.migrateModel;window.migrateModel=function(){const r=_m.apply(this,arguments);try{if(S){if(!Array.isArray(S.campo))S.campo=[];if(!Array.isArray(S.campoIg))S.campoIg=[];
 /* um aparelho que estava na 17.3 recebeu contatos do Campo sem saber guardá-los: relê a sincronia uma vez. Nada é alterado */
 if(S.sync&&!S.sync.a175){if(S.sync.on)S.sync.seq=0;S.sync.a175=1}}}catch(e){}return r}}
const F_EST=['Primeiro contato','Reencontro','Relacionamento em formação','Relacionamento maduro','Relacionamento profundo'],F_NEED=[1,2,3,20];
const F_PAP=[{v:'pessoa',l:'Pessoa do campo'},{v:'pastor',l:'Pastor'}],isPs=c=>c.papel==='pastor';
const F_WK=c=>isPs(c)?[['mentoria','Mentoria'],['treinamento','Treinamento'],['oracao','Oração']]:[['conversas','Conversas espirituais'],['historias','Histórias de Jesus'],['oracao','Oração'],['dbs','DBS (Discovery Bible Study)']];
const F_WS=[['ab','Há abertura'],['ja','Já fazemos']];
const F_PAIS=['Malásia','Índia','Indonésia','Singapura','Tailândia','Filipinas','Vietnã','Camboja','Mianmar','Bangladesh','Nepal','Sri Lanka','Paquistão','China','Taiwan','Japão','Coreia do Sul','Austrália','Brasil'];
/* encontros registrados no histórico, mais os que ele disser que houve antes do Elo */
const fEncL=c=>S.history.filter(h=>h.contactId===c.id&&!h.pray&&h.type!=='Tarefa resolvida'&&(isPres(h)||/reuni|encontro|visita/i.test(h.type||'')));
const fEnc=c=>fEncL(c).length+(+c.encAnt||0);
const fSug=c=>{const n=fEnc(c);let s=0;F_NEED.forEach((k,i)=>{if(n>=k)s=i+1});return s>(+c.estagio||0)&&s>(+c.estNo||0)?s:0};
const fPais=c=>c.pais?` <span class="chip fpa">${ic('map')} ${esc(c.pais)}</span>`:' <span class="chip fpa no">Sem país</span>';
const fEstC=c=>+c.estagio?`<span class="chip stk" style="--c:${pc(+c.estagio)}">${esc(F_EST[+c.estagio-1]||'')}</span>`:'<span class="mut sml">Sem estágio</span>';
{const _p=window.phChipS;window.phChipS=c=>c&&isF(c.id)?(chById(c.id)?'':fEstC(c)):_p(c)}
/* campos da ficha: os mesmos que ele configurou, menos os de parceria */
const FXK=new Set(['fase','tipos','via','viaIgrejaId']);
function fsOf(c,tab){const ch=isCh(c),fs=(ch||/^fi_/.test(c.id)?S.fieldsIgr:S.fields)[tab]||[];if(!isF(c.id))return fs;
 const L=fs.filter(f=>!FXK.has(f.k)&&f.k!=='pais'),ps={k:'pais',label:'País',type:'text',vis:true};
 if(tab!=='basico')return L;if(/^fi_/.test(c.id)){L.splice(1,0,ps);return L}
 const i=L.findIndex(f=>f.k==='nome')+1;L.splice(i,0,{k:'apelido',label:'Apelido (aparece no lugar do nome)',type:'text',vis:true},{k:'papel',label:'Função',type:'select',opts:F_PAP,vis:true},ps);return L}
const fDefs=(id,tabs)=>tabs.flatMap(t=>[{type:'section',label:{basico:'Dados básicos',endereco:'Endereço',familia:'Família'}[t]}].concat(fsOf({id},t).filter(f=>f.vis!==false)));
const fChDefs=()=>fDefs('fi_',['basico','endereco']);
/* país é obrigatório no Campo */
function paisReq(){const f=$('#frm'),p=f&&f.elements['f_pais'];if(!p)return;p.required=true;const l=p.closest('.fld').querySelector('label');if(l)l.append(' *');if(p.tagName!=='INPUT')return;
 p.autocomplete='off';p.setAttribute('list','dlPais');const L=[...new Map(allC().concat(S.campo||[]).filter(c=>isF(c.id)&&c.pais).map(c=>c.pais).concat(F_PAIS).map(x=>[nrmG(x),x])).values()];p.insertAdjacentHTML('afterend',`<datalist id="dlPais">${L.map(x=>`<option value="${esc(x)}">`).join('')}</datalist>`)}
function fldForm(c,preset,onSaved){
 const full=!!c||U.fullNew;U.fullNew=false;const B=fsOf({id:'fp_'},'basico'),pick=ks=>ks.map(k=>B.find(f=>f.k===k)).filter(Boolean).map(f=>Object.assign({},f));
 const defs=full?fDefs('fp_',['basico','endereco','familia']):pick(['nome','apelido','papel','pais','igrejaId','tels']).concat([{k:'conjuge',label:'Cônjuge (opcional)',type:'text'}]);if(!full)U.simpDefs=defs;
 openForm({title:c?'Editar contato do campo':'Novo contato do campo',defs,extra:(full?'<div id="depBox"></div>':'')+photoExtra()+(full?'':`<div class="row" style="margin-top:12px">${btn('fullNewOpen','Formulário completo','','ghost sm')}</div>`),
  vals:c?fv15(c):Object.assign({papel:'pessoa',userStatus:(S.userStatuses||[])[0]},preset),save:(v,frm)=>contactSave(c,v,frm,onSaved),del:c?delContact(c.id):null});
 const f=$('#frm');f.dataset.cid=c?c.id:'';if(!c)f.dataset.sug=U.leadCtx?'lider':'contato';if(full)depBox(f,c?c.id:'');paisReq();
 if(!c&&f.elements.f_nome){f.elements.f_nome.required=true;f.elements.f_nome.focus()}}
const fOpts=()=>pplAZ(S.campo||[]).map(c=>({v:c.id,l:'Campo: '+nmS(c)})).concat((S.campoIg||[]).slice().sort(byNm).map(c=>({v:c.id,l:'Campo: Igreja: '+c.name})));

/* --- telas do Campo --- */
const FF=()=>U.ff||(U.ff={pais:'',papel:'',est:'',wk:'',grp:'',rel:'',tra:''});
function vCampo(){
 if(!Array.isArray(S.campo))S.campo=[];if(!Array.isArray(S.campoIg))S.campoIg=[];if(U.fs!=='igrejas')U.fs='pessoas';const ig=U.fs==='igrejas';
 const hd=`<div class="fhead"><div class="grow"><b>${ic('map')} Campo</b><span class="sml">Contatos do campo missionário. Ficam separados dos parceiros.</span></div><div class="seg"><button class="${ig?'':'on'}" data-a="fSeg" data-s="pessoas">Pessoas (${S.campo.length})</button><button class="${ig?'on':''}" data-a="fSeg" data-s="igrejas">Igrejas (${S.campoIg.length})</button></div></div>`;
 return `<div class="fworld">${hd}${ig?fIgrejas():fPessoas()}</div>`}
/* lista separada por país: o país é a informação principal */
function fByPais(L,row,q){if(q)return L.map(row).join('');const m=new Map();L.forEach(c=>{const k=nrmG(c.pais)||'~';if(!m.has(k))m.set(k,{n:c.pais||'Sem país',L:[]});m.get(k).L.push(c)});
 return [...m].sort((a,b)=>a[0].localeCompare(b[0],'pt')).map(([,g])=>`<div class="fph">${ic('map')} ${esc(g.n)} <span>${g.L.length}</span></div>${g.L.map(row).join('')}`).join('')}
function fPessoas(){
 const f=FF(),q=U.q.trim(),sc=new Map(),uq=(L,lab)=>[...new Map(L.filter(Boolean).map(x=>[nrmG(x),x])).values()].sort((a,b)=>a.localeCompare(b,'pt'));
 const G=S.groupsCustom.filter(g=>g.fld);
 let L=S.campo.filter(c=>{if(f.pais&&nrmG(c.pais)!==nrmG(f.pais))return false;if(f.papel&&(c.papel||'pessoa')!==f.papel)return false;if(f.rel&&c.religiao!==f.rel)return false;if(f.tra&&c.transfundo!==f.tra)return false;if(f.est&&String(+c.estagio||0)!==f.est)return false;
  if(f.wk){const [k,v]=f.wk.split(':');if((c.walk||{})[k]!==v)return false}if(f.grp&&!(c.groups||[]).includes(f.grp))return false;
  if(!q)return true;const v=fzScore(q,[c.apelido,c.nome,c.conjuge,(chById(c.igrejaId)||{}).name,c.cidade,c.pais].filter(Boolean).join(' '));sc.set(c.id,v);return v>0});
 L.sort((a,b)=>(q?sc.get(b.id)-sc.get(a.id):0)||nmKey(nmS(a)).localeCompare(nmKey(nmS(b)),'pt'));
 const sel=U.cid&&S.campo.find(c=>c.id===U.cid),se=(k,l,os)=>os.length?`<select data-c="fF" data-k="${k}" aria-label="${l}"><option value="">${l}</option>${os.map(o=>`<option value="${esc(o[0])}"${f[k]===o[0]?' selected':''}>${esc(o[1])}</option>`).join('')}</select>`:'';
 const wk=[...new Map([...F_WK({}),...F_WK({papel:'pastor'})]).entries()].flatMap(([k,l])=>F_WS.map(s=>[k+':'+s[0],l+': '+s[1].toLowerCase()])),on=Object.values(f).some(Boolean);
 const row=c=>`<div class="li clk ${U.cid===c.id?'sel':''}" data-a="selP" data-id="${c.id}">${avatar(c)}<div class="grow"><b>${esc(nmS(c))}</b><span class="mut sml">${esc([c.pais,c.cidade,(chById(c.igrejaId)||{}).name].filter(Boolean).join(' · '))}</span></div><div style="text-align:right">${fEstC(c)}${isPs(c)?'<div class="sml mut">Pastor</div>':''}</div></div>`;
 return `<div class="md ${sel?'has-sel':''}"><div class="card list-pane"><div class="lph"><div class="row" style="margin-bottom:8px"><div style="flex:1"><input id="q" placeholder="Buscar nome, país, cidade ou igreja" value="${esc(U.q)}"></div>${btn('newContact',ic('plus')+' Novo')}</div>
 <div class="ffs">${se('pais','Todos os países',uq(S.campo.map(c=>c.pais)).map(x=>[x,x]))}${se('papel','Pastores e pessoas',F_PAP.map(p=>[p.v,p.v==='pastor'?'Só pastores':'Só pessoas do campo']))}${se('est','Todos os estágios',F_EST.map((x,i)=>[String(i+1),x]).concat([['0','Sem estágio']]))}${se('wk','Caminhada',wk)}${se('grp','Todos os grupos',G.map(g=>[g.id,g.name]))}${se('rel','Todas as religiões',uq(S.campo.map(c=>c.religiao)).map(x=>[x,x]))}${se('tra','Todos os transfundos',uq(S.campo.map(c=>c.transfundo)).map(x=>[x,x]))}</div>
 <div class="sml mut" style="margin:6px 2px 0">${L.length} contato(s) ${on?btn('fFx','Limpar filtros','','ghost sm'):''}</div></div>
 ${fByPais(L,row,q)||empty(S.campo.length?'Nenhum contato com esses filtros.':'Nenhum contato do campo ainda. Toque em “Novo” para cadastrar o primeiro.')}</div>
 <div class="detail-pane">${sel?campoDetail(sel):`<div class="card empty">${ic('users')}<br>Escolha um contato na lista ou toque em “Novo”.</div>`}</div></div>`}
function fIgrejas(){
 const q=U.q.trim(),sc=new Map(),L=S.campoIg.filter(c=>{if(!q)return true;const v=fzScore(q,[c.name,c.city,c.pais,c.pastor].filter(Boolean).join(' '));sc.set(c.id,v);return v>0}).sort((a,b)=>(q?sc.get(b.id)-sc.get(a.id):0)||byNm(a,b)),sel=U.chid&&S.campoIg.find(c=>c.id===U.chid);
 const row=c=>`<div class="li clk ${U.chid===c.id?'sel':''}" data-a="openChurch" data-id="${c.id}">${avatar(c)}<div class="grow"><b>${esc(c.name)}</b><span class="mut sml">${esc([c.pais,c.city].filter(Boolean).join(' · '))}${c.pais||c.city?' · ':''}${S.campo.filter(p=>p.igrejaId===c.id).length} contato(s)</span></div>${ic('chev')}</div>`;
 return `<div class="md ${sel?'has-sel':''}"><div class="card list-pane"><div class="lph"><div class="row" style="margin-bottom:8px"><div style="flex:1"><input id="q" placeholder="Buscar igreja, país ou cidade" value="${esc(U.q)}"></div>${btn('newChurch',ic('plus')+' Nova')}</div></div>
 ${fByPais(L,row,q)||empty(S.campoIg.length?'Nenhuma igreja encontrada.':'Nenhuma igreja do campo ainda.')}</div>
 <div class="detail-pane">${sel?churchDetail(sel):`<div class="card empty">${ic('church')}<br>Escolha uma igreja.</div>`}</div></div>`}
const FTABS=[['relac','Relacionamento'],['dados','Dados'],['tarefas','Tarefas'],['historico','Histórico'],['oracao','Pedidos de oração'],['familia','Família'],['grupos','Grupos'],['notas','Notas'],['fotos','Fotos']];
function campoDetail(c){
 const ch=chById(c.igrejaId),t=FTABS.some(x=>x[0]===U.ftab)?U.ftab:'relac',h1=h=>h.replace('deste parceiro','deste contato').replace('com este parceiro','com este contato').replace('a esse parceiro','a esse contato');
 const body={relac:()=>tRelac(c),dados:()=>fieldsView('basico',c)+'<div style="margin-top:12px">'+fieldsView('endereco',c)+'</div>',tarefas:()=>h1(tTarefas(c)),historico:()=>h1(tHistorico(c)),oracao:()=>tOracao(c),familia:()=>fieldsView('familia',c),grupos:()=>fGrupos(c),notas:()=>h1(tNotas(c)),fotos:()=>tFotos(c)}[t]();
 return `<div class="card"><button class="btn ghost sm back" data-a="back" style="margin-bottom:10px">${ic('chev')} Voltar</button>
 <div class="row" style="gap:14px">${avatar(c,'lg')}<div style="flex:1;min-width:180px"><div class="h2 hk">${headKin(c)}</div><div class="row" style="margin-top:10px">${fPais(c)}${isPs(c)?chip('Pastor','var(--lav)'):''}${+c.estagio?chip(F_EST[+c.estagio-1],pc(+c.estagio)):''}${ch?`<span class="tag" data-a="openChurch" data-id="${ch.id}">${ic('church')} ${esc(ch.name)}</span>`:''}</div></div>
 <div class="row">${c.telefone?`<a class="ib" href="tel:${esc(c.telefone)}" title="Ligar" aria-label="Ligar">${ic('phone')}</a>`:''}${c.email?`<a class="ib" href="mailto:${esc(c.email)}" title="E-mail" aria-label="E-mail">${ic('mail')}</a>`:''}${btn('editContact',ic('edit')+' Editar','data-id="'+c.id+'"','soft')}</div></div>
 ${kinBadBox(c)}<div class="tabs" role="tablist">${FTABS.map(x=>`<button class="${t===x[0]?'on':''}" data-a="tab" data-t="${x[0]}">${x[1]}</button>`).join('')}</div>${body}</div>`}
const fGrupos=c=>`<div class="row" style="justify-content:space-between"><h3>Grupos do campo</h3>${btn('newGroup','+ Novo grupo','','soft sm')}</div>${S.groupsCustom.filter(g=>g.fld).map(g=>`<label class="li"><input type="checkbox" data-c="grp" data-id="${g.id}" ${(c.groups||[]).includes(g.id)?'checked':''}><div class="grow"><b>${esc(g.name)}</b></div>${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</label>`).join('')||empty('Nenhum grupo do campo ainda.')}`;
function tRelac(c){
 const e=+c.estagio||0,n=fEnc(c),nr=n-(+c.encAnt||0),s=fSug(c),wk=c.walk||{},nx=F_NEED.find(k=>k>n);
 return `<h3 style="margin-bottom:6px">Estágio do relacionamento</h3><div class="steps">${F_EST.map((x,i)=>`<button class="step ${e===i+1?'on':''}" style="--c:${pc(i+1)}" data-a="fEst" data-i="${i+1}">${esc(x)}</button>`).join('')}</div>
 ${s?`<div class="note" style="margin-top:10px">Já são <b>${plN(n,'encontro','encontros')}</b>. Sugestão: passar para <b>${esc(F_EST[s-1])}</b>.<div class="row" style="margin-top:8px">${btn('fEst','Sim, passar','data-i="'+s+'"','sm')}${btn('fNo','Agora não','data-i="'+s+'"','ghost sm')}</div></div>`:''}
 <div class="fenc"><div><b>${n}</b><span class="mut sml">${n===1?'encontro':'encontros'}${nx&&nx>1&&!s?' · o próximo estágio é sugerido com '+nx:''}</span></div><label class="sml">Encontros antes do Elo <input type="number" min="0" step="1" inputmode="numeric" data-c="fAnt" value="${esc(c.encAnt||'')}" placeholder="0"></label>${btn('newHist',ic('plus')+' Registrar encontro','data-cid="'+c.id+'"','soft sm')}</div>
 <div class="sml mut">Contam os encontros presenciais e as reuniões do Histórico (${nr} no Elo). O app sugere, você decide. “Relacionamento profundo” só muda por você.</div>
 <h3 style="margin:18px 0 6px">${isPs(c)?'Acompanhamento do pastor':'Caminhada espiritual'}</h3><div class="sml mut" style="margin-bottom:4px">Marque quantos quiser. Tocar de novo desmarca.</div>
 ${F_WK(c).map(w=>`<div class="fwk"><b>${esc(w[1])}</b><span class="row">${F_WS.map(x=>`<button type="button" class="chip chipb ${wk[w[0]]===x[0]?'on':''}" style="--c:${x[0]==='ja'?'var(--mint)':'var(--sun)'}" aria-pressed="${wk[w[0]]===x[0]}" data-a="fWk" data-k="${w[0]}" data-v="${x[0]}">${wk[w[0]]===x[0]?ic('check')+' ':''}${x[1]}</button>`).join('')}</span></div>`).join('')}
 ${freqCard(c).replace(/deste parceiro/g,'deste contato').replace(/com este parceiro/g,'com este contato')}`}
Object.assign(A,{
 fSeg(d){U.fs=d.s;U.cid=null;U.chid=null;U.q='';render()},fFx(){U.ff=null;render()},
 fEst(d){const c=cById(U.cid),i=+d.i;if(!c||!isF(c.id))return;c.estagio=+c.estagio===i&&!d.keep?0:i;if(!c.estagio)c.estNo=i;commit()},
 fNo(d){const c=cById(U.cid);if(c){c.estNo=+d.i;commit()}},
 fWk(d){const c=cById(U.cid);if(!c||!isF(c.id))return;const w=Object.assign({},c.walk);if(w[d.k]===d.v)delete w[d.k];else w[d.k]=d.v;c.walk=w;commit()}});
C.fF=el=>{FF()[el.dataset.k]=el.value;render()};
C.fAnt=el=>{const c=cById(U.cid);if(!c)return;c.encAnt=Math.max(0,Math.floor(+el.value||0))||'';commit()};
/* abrir uma ficha leva sempre para a área certa */
{const _s=A.selP;A.selP=function(d){if(!isF(d.id)){return _s.apply(this,arguments)}closeM();U.view='contatos';U.sub.contatos='campo';U.fs='pessoas';if(U.cid!==d.id)U.ftab='relac';U.cid=d.id;U.chid=null;render();scrollTo(0,0)};
 const _o=A.openChurch;A.openChurch=function(d){if(!isF(d.id))return _o.apply(this,arguments);closeM();U.view='contatos';U.sub.contatos='campo';U.fs='igrejas';if(U.chid!==d.id)U.ctab='resumo';U.chid=d.id;U.cid=null;render();scrollTo(0,0)};
 const _t=A.tab;A.tab=function(d){if(isF(U.cid)){U.ftab=d.t;render();return}return _t.apply(this,arguments)};
 const _p=A.plus;A.plus=function(){_p.apply(this,arguments);if(!inFd())return;const m=$('#modal .plus');if(!m)return;m.querySelectorAll('[data-a]').forEach(b=>{if(['newGift','newReq','newCamp','mtgUp'].includes(b.dataset.a))b.remove();const x={newContact:'Novo contato do campo',newChurch:'Igreja do campo'}[b.dataset.a];if(x)b.innerHTML=b.innerHTML.replace(/[^>]*$/,x)})};
 const _a=window.scAll;window.scAll=function(){return _a().concat([{id:'pg:contatos:grupos',l:'Contatos › Grupos',i:'users',g:'Páginas',a:'scGo',at:'data-v="contatos" data-s="grupos"'}])}}

/* --- Agenda: todo mundo junto, com filtro --- */
const agW=()=>devGet('agw','todos'),agOk=id=>{const w=agW();return w==='todos'||(w==='campo')===isF(id)},evOk=e=>agOk(e.contactId||e.churchId);
/* troca as listas só enquanto a tela é montada; o que for criado nesse meio tempo é preservado */
function cutRun(ok,f){const K=[['tasks',t=>ok(t.contactId)],['events',e=>ok(e.contactId||e.churchId)],['history',h=>ok(h.contactId)]],Q=K.map(([k,t])=>{const all=S[k]||[],cut=all.filter(t);S[k]=cut;return{k,all,cut,was:cut.slice()}}),p=FQALL;if(!FQALL)FQALL=Q[0].all;
 try{return f()}finally{FQALL=p;Q.forEach(q=>{const now=S[q.k],ws=new Set(q.was),nw=now.filter(x=>!ws.has(x));let a=q.all;if(now.length-nw.length<q.was.length){const ns=new Set(now);a=a.filter(x=>!ws.has(x)||ns.has(x))}S[q.k]=nw.length?a.concat(nw):a})}}
{const _v=window.vAgenda;window.vAgenda=function(){if(!S.campo||!(S.campo.length+S.campoIg.length))return _v();
 const cal=U.sub.agenda==='calendario',h=agW()==='todos'||cal?_v():cutRun(agOk,_v),i=h.indexOf('</div>')+6;
 return h.slice(0,i)+`<div class="row fag" role="group" aria-label="Mostrar">${[['todos','Todos'],['parceiros','Parceiros'],['campo','Campo']].map(x=>`<button type="button" class="chip chipb${agW()===x[0]?' on':''}" style="--c:${x[0]==='campo'?'var(--sun)':'var(--sky)'}" aria-pressed="${agW()===x[0]}" data-a="agw" data-w="${x[0]}">${x[1]}</button>`).join('')}</div>`+h.slice(i)}}
A.agw=d=>{devSet('agw',d.w);render()};
{const on=()=>U.view==='agenda'&&S.campo&&S.campo.length+S.campoIg.length>0;
 const _c=window.calItems;window.calItems=function(){const L=_c.apply(this,arguments);return on()?L.filter(x=>evOk(x.o)):L};
 ['overdueList','untimedList'].forEach(k=>{const _f=window[k];window[k]=function(){const L=_f.apply(this,arguments);return on()?L.filter(evOk):L}})}
/* Painel e relatórios são só dos parceiros */
{const _p=window.vPainel;window.vPainel=function(){return S.campo&&S.campo.length+S.campoIg.length?cutRun(id=>!isF(id),()=>_p.apply(this,arguments)):_p.apply(this,arguments)}}

/* ---------- 17.5 · fotos: ampliar, centralizar o rosto e pôr em qualquer linha ---------- */
/* a foto nova vai para a frente e as originais guardadas continuam na posição certa */
function fotoPut(p,u){if(!p||!u)return;(p.fotos=p.fotos||[]).unshift(u);if(p.fotoOr)p.fotoOr.unshift(null)}
A.zoomPh=function(d){const c=cById(d.id);if(!c||!c.fotos||!c.fotos[0])return;const o=document.createElement('div');o.className='zoomov zoomf';
 o.innerHTML=`<img src="${(c.fotoOr||[])[0]||c.fotos[0]}" alt="Foto ampliada"><div class="zbar"><button type="button" class="btn" data-z="adj">${ic('users')} Centralizar rosto</button><button type="button" class="btn ghost" data-z="x">${ic('x')} Fechar</button></div>`;
 o.onclick=e=>{const b=e.target.closest('[data-z]');if(e.target.tagName==='IMG')return;e.stopPropagation();o.remove();if(b&&b.dataset.z==='adj')fotoAdjOpen(c.id,0)};document.body.appendChild(o)};
const phB=(n,src,t='Foto')=>`<label class="btn soft sm fxph" title="${esc(t)}" aria-label="${esc(t)}"><span class="fxi">${src?`<img src="${src}" alt="">`:ic('camera')}</span><input type="file" accept="image/*" hidden name="phf"><input type="hidden" name="${n}" value=""></label>`;
document.addEventListener('change',e=>{const el=e.target;if(el.name!=='phf'||!el.files||!el.files[0])return;const l=el.closest('.fxph');shrink(el.files[0],u=>{l.querySelector('input[type=hidden]').value=u;l.querySelector('.fxi').innerHTML=`<img src="${u}" alt="">`});el.value=''});
const ph0=p=>p&&p.fotos&&p.fotos[0]||'';

/* ---------- 17.5 · Editar família: procurar quem já existe, em todos os campos de nome ---------- */
/* 4.5 · regra: um nome só é ligado a um cadastro que já existe quando alguém toca nele na lista.
   Digitar e não tocar cria cadastro novo, mesmo com nome igual. Nome antigo, sem ligação e não alterado, fica como está. */
const FS_N=['fx_n','gx_n','fx_sp','f_conjuge','f_pastor','b_n','b_c'],fsF=i=>i.closest('#frm,#bfrm'),fsSpf=i=>['fx_sp','f_conjuge','b_c'].includes(i.name);
const fsPid=i=>i.name==='fx_n'?i.closest('.fxr').querySelector('[name=fx_pid]').value:i.name==='gx_n'?i.closest('.fxgr').querySelector('[name=gx_pid]').value:i.dataset.pid||'';
const fsMe=f=>{const c=f.dataset.cid&&cById(f.dataset.cid);if(c)return c;const g=f.elements['f_igrejaId']||f.elements['b_ch'];return{id:f.dataset.cid||'',nome:(f.elements['f_nome']||{}).value||'',igrejaId:g?g.value:'',fam:[]}};
/* de quem é a linha: o dono da ficha, ou o filho quando o campo é de neto ou de cônjuge do filho */
function fsOwn(i,f){const me=fsMe(f);if(['fx_n','f_conjuge','f_pastor','b_n'].includes(i.name))return me;if(i.name==='b_c'){const b=i.closest('.bt').querySelector('[name=b_n]');return pById(b.dataset.pid)||{id:'',nome:b.value,igrejaId:me.igrejaId,fam:[]}}const r=i.closest('.fxr'),p=pById(r.querySelector('[name=fx_pid]').value);return p||{id:'',nome:r.querySelector('[name=fx_n]').value,igrejaId:me.igrejaId,fam:[]}}
/* ok = ligado; ren = muda o nome do cadastro ligado; lo = nome antigo sem ligação; nw = cadastro novo (same = quem já tem o mesmo nome) */
function fsWho(i,f){const v=i.value.trim(),pid=fsPid(i),p=pid&&pById(pid),o=fsOwn(i,f),spf=fsSpf(i);if(!v)return{v};
 if(p&&nrmG(p.nome)===nrmG(v))return{v,p,ok:1};const cur=spf&&o.id&&spOf(o);if(cur&&nrmG(cur.nome)===nrmG(v))return{v,p:cur,ok:1};
 const same=W.contacts.filter(x=>x.id!==o.id&&nrmG(x.nome)===nrmG(v));if(i.dataset.nw==='1')return{v,nw:1,same};
 if(p&&i.name==='fx_n')return{v,p,ren:1};
 if((f.dataset.cid&&i.name!=='gx_n'&&nrmG(i.defaultValue)===nrmG(v))||(spf&&o.id&&nrmG(o.conjuge)===nrmG(v)))return{v,lo:1,same};
 return{v,nw:1,same}}
const fsCh=p=>(chById(p.igrejaId)||{}).name||'',fsSp=p=>{const s=spOf(p),n=s?s.nome:p.conjuge;return n?'casado(a) com '+n:''},fsPa=p=>parentsOf(p).length?kinTxt(p,'up'):'',fsId=p=>[fsCh(p)||'sem igreja',fsSp(p),fsPa(p)].filter(Boolean).join(' · ');
function fsMark(i){const f=fsF(i);if(!f)return;const bt=i.closest('.bt'),r=bt||(['f_conjuge','fx_sp','f_pastor'].includes(i.name)?i.parentElement:i.name==='gx_n'?i.closest('.fxgr'):i.closest('.fxr').querySelector('.fxm'));let b=i.name==='fx_n'?r.nextElementSibling:r.querySelector(':scope>.fst'+(bt?'[data-n='+i.name+']':''));
 if(!b||!b.classList.contains('fst')){b=document.createElement('div');b.className='fst';if(bt)b.dataset.n=i.name;i.name==='fx_n'?r.after(b):r.append(b)}
 const w=fsWho(i,f),n=p=>esc(p.nome)+(fsCh(p)?' · '+esc(fsCh(p)):''),lk=(a,t)=>` <button type="button" class="lnk" data-a="${a}">${t}</button>`,S0=w.same||[];b._i=i;b.classList.toggle('new',!!w.nw&&!S0.length);b.classList.toggle('amb',!!w.ren||!!w.lo||(!!w.nw&&!!S0.length));
 const tem=S0.length?`Já existe ${S0.length===1?'<b>'+esc(S0[0].nome)+'</b> ('+esc(fsId(S0[0]))+')':S0.length+' cadastros com este nome'}. Se for a mesma pessoa, toque no nome na lista.${lk('fsSee','Ver a lista')}`:'';
 b.innerHTML=!w.v?'':w.ok?`${ic('check')} Ligado a: ${n(w.p)}`:w.ren?`O cadastro “${esc(w.p.nome)}” passa a se chamar “${esc(w.v)}”.${lk('fsNew','É outra pessoa')}`:w.lo?`Nome sem cadastro ligado. ${tem}${lk('fsNew','Criar cadastro novo')}`:`<b>Pessoa nova:</b> o cadastro será criado ao salvar. ${tem}`}
A.fsNew=(d,e)=>{const i=e.target.closest('.fst')._i;i.dataset.nw='1';fsMark(i)};
A.fsSee=(d,e)=>{const i=e.target.closest('.fst')._i;i.focus();fsOpen(i)};
let FSO=null;
function fsBox(){let b=$('#fsl');if(!b){b=document.createElement('div');b.id='fsl';b.setAttribute('role','listbox');document.body.appendChild(b);b.addEventListener('mousedown',e=>e.preventDefault());b.addEventListener('click',e=>{e.stopPropagation();const x=e.target.closest('[data-id]');if(x&&FSO)fsPick(FSO.i,pById(x.dataset.id))})}return b}
const fsClose=()=>{const b=$('#fsl');if(b){b.classList.remove('on');b.innerHTML=''}FSO=null};
function fsPos(){if(!FSO)return;if(!FSO.i.isConnected){fsClose();return}const b=$('#fsl'),r=FSO.i.getBoundingClientRect(),v=window.visualViewport,h=v?v.offsetTop+v.height:innerHeight,dn=h-r.bottom-8,up=r.top-8,U0=dn<150&&up>dn,w=Math.min(Math.max(r.width,280),innerWidth-16);b.style.width=w+'px';b.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px';b.style.maxHeight=Math.max(110,Math.min(300,U0?up:dn))+'px';if(U0){b.style.top='auto';b.style.bottom=(innerHeight-r.top+4)+'px'}else{b.style.bottom='auto';b.style.top=(r.bottom+4)+'px'}}
/* começo do nome primeiro; entre iguais, família e mesma igreja primeiro */
function fsHits(i,f){const q=i.value.trim();if(!q)return[];const o=fsOwn(i,f),me=fsMe(f),s=spOf(me),fam=new Set([me,s,o].flatMap(x=>((x&&x.fam)||[]).map(m=>m.pid)).filter(Boolean)),bo=c=>(fam.has(c.id)?0:me.igrejaId&&c.igrejaId===me.igrejaId?1:2);
 const L=W.contacts.filter(c=>c.id!==me.id&&c.id!==o.id).map(c=>({c,k:pkItem(c.id,c.nome)}));let R=L.map(x=>[x,pkRank(q,x.k)]).filter(x=>x[1]>=0).sort((a,b)=>a[1]-b[1]||bo(a[0].c)-bo(b[0].c)||nmKey(a[0].c.nome).localeCompare(nmKey(b[0].c.nome),'pt')).map(x=>x[0]);if(!R.length)R=pkFind(q,L);return R.slice(0,12).map(x=>x.c)}
function fsOpen(i){const f=fsF(i);if(!f)return;const R=fsHits(i,f);if(!R.length){fsClose();return}const b=fsBox();FSO={i,R,n:-1};
 b.innerHTML=`<div class="pkn">Já cadastrados. Toque no nome só se for a mesma pessoa; sem tocar, entra como nova.</div>${R.map((c,n)=>`<div class="pko" role="option" data-id="${c.id}">${avatar(c)}<div class="grow"><b>${esc(c.nome)}</b><small>${esc(fsId(c))}</small></div></div>`).join('')}`;b.classList.add('on');b.scrollTop=0;fsPos()}
function fsPick(i,p){fsClose();if(!p||!i.isConnected)return;const f=fsF(i);i.value=p.nome;['nw','rn','two'].forEach(k=>delete i.dataset[k]);const img=(l,x)=>{if(l&&ph0(x)&&!l.querySelector('input[type=hidden]').value)l.querySelector('.fxi').innerHTML=`<img src="${ph0(x)}" alt="">`};
 if(i.name==='fx_n'){const r=i.closest('.fxr'),g=n=>r.querySelector('[name='+n+']');if(g('fx_pid').value!==p.id){/* a linha passa a ser de outra pessoa: nada da anterior fica */if(g('fx_pid').value){g('fx_a').value='';g('fx_e').value='';g('fx_sp').value='';g('fx_sp').dataset.pid='';g('fx_c').value='';r.querySelector('.fxs').style.display='none';r.querySelectorAll('.fxph').forEach(l=>{l.querySelector('input[type=hidden]').value='';l.querySelector('.fxi').innerHTML=ic('camera')})}
   g('fx_id').value=uid();g('fx_pid').value=p.id;i.dataset.pk='1';const x=r.querySelector('.fxg');if(x){x.querySelectorAll('.fxgr[data-ex]').forEach(y=>y.remove());const K=kidsOf(p);x.querySelector('.fxgb').insertAdjacentHTML('beforebegin',K.map(fxgRow).join(''));if(K.length)x.classList.remove('vz')}}if(p.aniv)g('fx_a').value=p.aniv;img(r.querySelector('.fxm>.fxph'),p);const s=spOf(p),sn=s?s.nome:p.conjuge||'';if(sn&&!g('fx_sp').value){g('fx_e').value='Casado(a)';r.querySelector('.fxs').style.display='flex';g('fx_sp').value=sn;if(s){g('fx_sp').dataset.pid=s.id;img(r.querySelector('.fxs .fxph'),s)}if(p.anivCasamento)g('fx_c').value=p.anivCasamento;fsMark(g('fx_sp'))}fxgT(r)}
 else if(i.name==='gx_n'){const r=i.closest('.fxgr');r.querySelector('[name=gx_pid]').value=p.id;if(p.aniv)r.querySelector('[name=gx_a]').value=p.aniv;img(r.querySelector('.fxph'),p)}
 else{i.dataset.pid=p.id;if(i.name==='fx_sp'||i.name==='f_conjuge')img(i.parentElement.parentElement.querySelector('.fxph'),p)}
 f.querySelectorAll('input[type=date]').forEach(ageRefresh);fsMark(i)}
/* escolheu na lista e depois mudou o nome: desfaz a escolha e o que veio com ela */
function fsUn(i){const r=i.closest('.fxr'),g=n=>r.querySelector('[name='+n+']'),p=pById(g('fx_pid').value);if(i.dataset.pk!=='1'||!p||nrmG(p.nome)===nrmG(i.value))return;delete i.dataset.pk;g('fx_pid').value='';g('fx_id').value=uid();
 if(g('fx_a').value===(p.aniv||''))g('fx_a').value='';const s=spOf(p),sn=s?s.nome:p.conjuge||'',ico=l=>{if(l&&!l.querySelector('input[type=hidden]').value)l.querySelector('.fxi').innerHTML=ic('camera')};ico(r.querySelector('.fxm>.fxph'));
 if(sn&&nrmG(g('fx_sp').value)===nrmG(sn)){g('fx_e').value='';g('fx_sp').value='';g('fx_sp').dataset.pid='';g('fx_c').value='';r.querySelector('.fxs').style.display='none';ico(r.querySelector('.fxs .fxph'));fsMark(g('fx_sp'))}
 r.querySelectorAll('.fxgr[data-ex]').forEach(x=>x.remove());r.querySelectorAll('input[type=date]').forEach(ageRefresh)}
document.addEventListener('input',e=>{const i=e.target;if(!i.name||!FS_N.includes(i.name)||!fsF(i))return;['nw','rn','two'].forEach(k=>delete i.dataset[k]);if(i.name==='fx_n')fsUn(i);if(i.name==='gx_n'&&!i.closest('.fxgr').dataset.ex){const h=i.closest('.fxgr').querySelector('[name=gx_pid]');h.value=''}if(i.dataset.pid&&i.dataset.pid!==''&&nrmG((pById(i.dataset.pid)||{}).nome)!==nrmG(i.value))i.dataset.pid='';fsOpen(i);fsMark(i);if(i.name==='fx_n')fxgT(i.closest('.fxr'))});
document.addEventListener('focusin',e=>{const i=e.target;if(FSO&&FSO.i!==i)fsClose();if(i.name&&FS_N.includes(i.name)&&fsF(i)&&i.value.trim()&&!fsPid(i)){const w=fsWho(i,fsF(i));if(!w.ok)fsOpen(i);if(w.lo)fsMark(i)}});
document.addEventListener('focusout',e=>{const i=e.target;if(FSO&&FSO.i===i)setTimeout(()=>{if(FSO&&FSO.i===i&&document.activeElement!==i)fsClose()},150)});
document.addEventListener('keydown',e=>{if(!FSO||e.target!==FSO.i)return;const L=[...$('#fsl').querySelectorAll('.pko')];if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();FSO.n=(FSO.n+(e.key==='ArrowDown'?1:-1)+L.length)%L.length;if(FSO.n<0)FSO.n=0;L.forEach((x,k)=>x.classList.toggle('on',k===FSO.n));L[FSO.n].scrollIntoView({block:'nearest'})}else if(e.key==='Enter'&&FSO.n>=0){e.preventDefault();fsPick(FSO.i,FSO.R[FSO.n])}else if(e.key==='Escape'){e.stopPropagation();fsClose()}},true);
addEventListener('resize',fsPos);if(window.visualViewport)visualViewport.addEventListener('resize',fsPos);document.addEventListener('scroll',e=>{if(FSO&&e.target.id!=='fsl')fsPos()},true);
/* escolha e foto do cônjuge principal, lidas na hora de salvar */
let SPK='',SPF='',SPN=false,PSK='';
document.addEventListener('submit',e=>{const f=e.target;if(!f||f.id!=='frm')return;SPK='';SPF='';SPN=false;PSK='';fsClose();
 const stop=(t,m,o)=>{e.preventDefault();e.stopImmediatePropagation();dlgOpts(t,m,o)},I=[...f.querySelectorAll(FS_N.map(n=>'[name='+n+']').join(','))].filter(i=>i.value.trim()&&!(i.name==='fx_sp'&&i.closest('.fxr').querySelector('[name=fx_e]').value!=='Casado(a)'));if(!I.length)return;
 /* a mesma pessoa não pode ser filho e outro parente */
 const T=I.filter(i=>i.name==='fx_n').map(i=>({i,k:i.closest('.fxr').dataset.k,p:(w=>w.ok?w.p.id:'')(fsWho(i,f)),n:nrmG(i.value)})),eq=(x,y)=>x.p&&y.p?x.p===y.p:x.n===y.n&&!x.i.dataset.two&&!y.i.dataset.two;
 const d=T.find((x,n)=>T.some((y,m)=>m<n&&eq(x,y)));
 if(d){const o=T.find(y=>y!==d&&eq(d,y)),dif=o.k!==d.k,nm=d.i.value.trim(),rm=k=>{const x=[o,d].find(z=>z.k===k),y=x===o?d:o;x.i.closest('.fxr').remove();/* é a mesma pessoa: a linha que fica herda o cadastro */if(x.p&&!y.p)fsPick(y.i,pById(x.p));f.requestSubmit()},two=d.p&&d.p===o.p?[]:[['São duas pessoas',()=>{d.i.dataset.two='1';f.requestSubmit()},'ghost']];
  if(dif){const rl=[o,d].find(z=>z.k==='p').i.closest('.fxr').querySelector('[name=fx_r]').value||'parente';stop('Filho(a) ou '+rl+'?','“'+nm+'” está em Filhos e também em Outros parentes ('+rl+'). Qual é o certo?',[['É filho(a)',()=>rm('p'),'soft'],['É '+rl,()=>rm('f'),'']].concat(two))}
  else stop('Nome repetido','“'+nm+'” aparece duas vezes na lista. Tire uma das linhas.',[['Tirar a repetida',()=>{(d.p&&!o.p?o:d).i.closest('.fxr').remove();f.requestSubmit()},'']].concat(two));return}
 const gd=I.find(i=>i.name==='gx_n'&&!i.dataset.two&&(r=>{const w=fsWho(i,f),q=i.closest('.fxgr');return [...r.querySelectorAll('.fxgr')].some(x=>{if(x===q)return false;const e=x.querySelector('[name=gx_ex]'),n=x.querySelector('[name=gx_n]');return e?(w.ok?w.p.id===e.value:nrmG((pById(e.value)||{}).nome)===nrmG(i.value)):!!(q.compareDocumentPosition(x)&2)&&nrmG(n.value)===nrmG(i.value)&&(!fsPid(n)||!fsPid(i)||fsPid(n)===fsPid(i))})})(i.closest('.fxr')));
 if(gd){stop('Nome repetido','“'+gd.value.trim()+'” aparece duas vezes entre os filhos da mesma pessoa.',[['Tirar a repetida',()=>{gd.closest('.fxgr').remove();f.requestSubmit()},''],['São duas pessoas',()=>{gd.dataset.two='1';f.requestSubmit()},'ghost']]);return}
 /* trocar o nome de quem já está ligado mudaria o cadastro dele: pergunta antes */
 const q=I.find(i=>!i.dataset.rn&&fsWho(i,f).ren);if(q){const w=fsWho(q,f);stop('Mudar o nome ou é outra pessoa?','Esta linha está ligada ao cadastro “'+w.p.nome+'” ('+fsId(w.p)+'). Você escreveu “'+w.v+'”.',[['Só corrigir o nome',()=>{q.dataset.rn='1';f.requestSubmit()},'soft'],['É outra pessoa: criar cadastro novo',()=>{q.dataset.nw='1';f.requestSubmit()},'']]);return}
 const c=f.elements['f_conjuge'],h=f.elements['f_conjF'];if(c&&c.dataset.pid)SPK=c.dataset.pid;if(c&&c.dataset.nw==='1')SPN=true;const pa=f.elements['f_pastor'];if(pa&&pa.dataset.pid)PSK=pa.dataset.pid;if(h&&h.value)SPF=h.value},true);
/* linhas da família */
const fxgT=r=>{const n=r.querySelector('[name=fx_n]').value.trim(),a=r.querySelector('.fxgt'),h=r.querySelector('.fxgh');if(a)a.textContent='+ Neto(a), filho(a) de '+(n||'…');if(h)h.textContent='Filhos de '+(n||'…')};
function fxgRow(k){return k?`<div class="fxgr" data-ex="1">${phB('gx_foto',ph0(k),'Foto de '+k.nome)}<b class="fxgn">${esc(k.nome)}</b><input type="hidden" name="gx_ex" value="${esc(k.id)}">${fxDate('gx_a',k.aniv,'Data de nascimento')}</div>`
 :`<div class="fxgr">${phB('gx_foto','')}<input type="text" name="gx_n" placeholder="Nome do neto(a)" autocomplete="off"><input type="hidden" name="gx_pid" value="">${fxDate('gx_a','','Data de nascimento')}<button type="button" class="ib sm" data-a="fxgDel" aria-label="Remover">${ic('x')}</button></div>`}
function fxRow(m,kind){
 m=m||{};const p=m.pid&&pById(m.pid),s=p&&spOf(p),sn=s?s.nome:m.sp||'',ec=m.ec||(s?'Casado(a)':''),nm=nmOf(m),gk=p&&kind==='f'?kidsOf(p):[];
 const rels=(S.relacoes||REL_PAD).filter(r=>!['Filho(a)','Marido','Esposa','Cônjuge'].includes(r)),rr=m.rel&&!rels.includes(m.rel)&&m.rel!=='Filho(a)'?rels.concat([m.rel]):rels;
 return `<div class="fxr ${kind==='p'?'fp':'ff'}" data-k="${kind}"><div class="fxm">${phB('fx_foto',ph0(p))}<input type="text" name="fx_n" autocomplete="off" placeholder="${kind==='f'?'Nome do filho(a)':'Nome'}" value="${esc(nm)}">${kind==='p'?`<select name="fx_r" aria-label="Parentesco"><option value="">Parentesco</option>${rr.map(o=>`<option value="${esc(o)}"${o===m.rel?' selected':''}>${esc(o)}</option>`).join('')}</select>`:''}${fxDate('fx_a',(p&&p.aniv)||m.aniv,'Data de nascimento')}<select name="fx_e" aria-label="Estado civil"><option value="">Estado civil</option>${EC.map(o=>`<option${o===ec?' selected':''}>${esc(o)}</option>`).join('')}</select><button type="button" class="ib sm fxx" data-a="fxDel" aria-label="Remover ${esc(nm)}">${ic('x')}</button></div>
 <div class="fxs" style="${ec==='Casado(a)'?'display:flex':''}">${phB('fx_spf',ph0(s),'Foto do cônjuge')}<div class="fxl"><small>Nome do cônjuge</small><input type="text" name="fx_sp" autocomplete="off" value="${esc(sn)}"></div><div class="fxl"><small>Data do casamento</small><span class="fxd"><input type="date" name="fx_c" aria-label="Data do casamento" value="${esc((p&&p.anivCasamento)||m.cas||'')}"></span></div></div>
 ${kind==='f'?`<div class="fxg${gk.length?'':' vz'}"><div class="fxgh">Filhos de ${esc(nm||'…')}</div>${gk.map(fxgRow).join('')}<div class="fxgb"></div><button type="button" class="lnk fxgt" data-a="fxgAdd">+ Neto(a), filho(a) de ${esc(nm||'…')}</button></div>`:''}
 <input type="hidden" name="fx_id" value="${esc(m.id||'')}"><input type="hidden" name="fx_pid" value="${esc(m.pid||'')}"></div>`}
A.fxgAdd=(d,e)=>{const g=e.target.closest('.fxg'),b=g.querySelector('.fxgb');g.classList.remove('vz');b.insertAdjacentHTML('beforeend',fxgRow());b.lastElementChild.querySelector('[name=gx_n]').focus()};
FT.filhos=(d,val)=>fxBox(d,val,'f').replace('class="btn soft sm" data-a="fxAdd"','class="btn fxadd" data-a="fxAdd"');
{const _c=FT.conj;FT.conj=(d,val)=>{const f=_c(d,val);return f.replace(/(<input type="text" name="f_conjuge")/,'$1 autocomplete="off"')}}
{const _h=window.formHook;window.formHook=function(){const r=_h.apply(this,arguments),f=$('#frm'),c=f&&f.elements['f_conjuge'];if(c&&!f.elements['f_conjF'])c.closest('.fld').insertAdjacentHTML('beforeend',`<div class="row fcj">${phB('f_conjF','','Foto do cônjuge')}<span class="sml mut">Foto do cônjuge</span></div>`);
 /* a ficha só é conhecida depois que o formulário abre */
 setTimeout(()=>{const g=$('#frm'),x=g&&g.dataset.cid&&cById(g.dataset.cid),s=x&&spOf(x),l=g&&g.querySelector('.fcj .fxph');if(l&&ph0(s)&&!l.querySelector('input[type=hidden]').value)l.querySelector('.fxi').innerHTML=`<img src="${ph0(s)}" alt="">`},0);return r}}
function readFx(frm,kind){return [...frm.querySelectorAll('.fxr[data-k="'+kind+'"]')].map(r=>{const e=n=>r.querySelector('[name='+n+']'),g=n=>{const x=e(n);return x?x.value:''},nw=e('fx_n').dataset.nw==='1';
 /* é outra pessoa: a linha sai do cadastro antigo e cria um novo */
 let id=g('fx_id')||uid(),pid=g('fx_pid'),out=0;const p=pid&&pById(pid),nm=g('fx_n').trim();if(p&&nrmG(p.nome)!==nrmG(nm)&&nw){pid='';id=uid();out=1}
 /* o que era da pessoa anterior não passa para a nova */
 const ps=out&&spOf(p),kS=out&&ps&&nrmG(ps.nome)===nrmG(g('fx_sp')),ec=kS?'':g('fx_e'),wed=ec==='Casado(a)',an=out&&g('fx_a')===(p.aniv||'')?'':g('fx_a');
 return{id,pid,nome:nm,rel:kind==='f'?'Filho(a)':(g('fx_r')||'Outro'),aniv:an,ec,sp:wed?g('fx_sp').trim():'',cas:wed?g('fx_c'):'',foto:g('fx_foto'),nw,spp:wed?e('fx_sp').dataset.pid||'':'',spn:wed&&e('fx_sp').dataset.nw==='1',spt:wed&&nrmG(e('fx_sp').defaultValue)!==nrmG(g('fx_sp')),spf:wed?g('fx_spf'):'',
  g:[...r.querySelectorAll('.fxgr')].map(x=>{const v=n=>{const y=x.querySelector('[name='+n+']');return y?y.value.trim():''};return{ex:v('gx_ex'),pid:v('gx_pid'),nome:v('gx_n'),aniv:v('gx_a'),foto:v('gx_foto')}}).filter(x=>x.nome||x.ex)}}).filter(m=>m.nome)}

/* ---------- 17.5 · parentesco: mudar de um lado corrige o outro ---------- */
/* chg = nome digitado agora: cria cadastro novo se ninguém foi tocado na lista. Sem mudança, um nome igual não é ligado nem duplicado */
function spouseSync(tg,chg){
 const pk=SPK,pf=SPF,fn=chg||SPN;SPK='';SPF='';SPN=false;return wIn(tg.id,()=>{const name=String(tg.conjuge||'').trim();let sp=spOf(tg);const pp=pk&&pById(pk);
 if(sp&&(nrmG(sp.nome)!==nrmG(name)||(pp&&pp!==sp&&nrmG(pp.nome)===nrmG(name)))){if(sp.conjugeId===tg.id){sp.conjugeId='';if(pp&&pp!==sp){sp.conjuge='';sp.anivConjuge=''}}tg.conjugeId='';sp=null}
 if(!name){tg.conjugeId='';return}
 if(!sp){
  sp=pp&&pp.id!==tg.id&&nrmG(pp.nome)===nrmG(name)&&isF(pp.id)===isF(tg.id)?pp:W.contacts.find(x=>x.conjugeId===tg.id&&x.id!==tg.id&&nrmG(x.nome)===nrmG(name));
  if(!sp&&!fn&&W.contacts.some(x=>x.id!==tg.id&&nrmG(x.nome)===nrmG(name)))return;
  if(sp){const o=sp.conjugeId&&pById(sp.conjugeId);if(o&&o.id!==tg.id&&o.conjugeId===sp.id)o.conjugeId=''}
  else{
   sp=Object.assign({id:newP(),fotos:[],groups:(tg.groups||[]).slice(),notas:''},{nome:name,igrejaId:tg.igrejaId||'',fase:tg.fase,tipos:(tg.tipos||[]).slice(),userStatus:tg.userStatus,genero:oppG(tg.genero),via:tg.via||'',viaIgrejaId:tg.viaIgrejaId||'',parceiroDesde:tg.parceiroDesde||''});
   if(isF(tg.id)){['fase','via','viaIgrejaId','parceiroDesde'].forEach(k=>delete sp[k]);sp.papel='pessoa';sp.walk={}}
   ADDR_K.forEach(k=>{if(tg[k])sp[k]=tg[k]});W.contacts.push(sp);toast('Também criei o cadastro de '+name+(isF(tg.id)?'.':' (mesma igreja e mesma fase).'))}}
 if(pf)fotoPut(sp,pf);
 tg.conjugeId=sp.id;sp.conjugeId=tg.id;sp.conjuge=tg.nome;
 if(tg.aniv)sp.anivConjuge=tg.aniv;if(sp.aniv)tg.anivConjuge=sp.aniv;
 const cas=tg.anivCasamento||sp.anivCasamento;if(cas){tg.anivCasamento=cas;sp.anivCasamento=cas}
 syncDates(sp)})}
function kinNew(c,nome,aniv){return wIn(c.id,()=>{const f=isF(c.id),p=Object.assign({id:newP(),fotos:[],groups:(c.groups||[]).slice(),notas:'',tipos:[]},{nome,igrejaId:c.igrejaId||'',fase:(S.phases.find(p=>!p.partner)||{}).id,userStatus:c.userStatus||(S.userStatuses||[])[0]||'',genero:'',aniv:aniv||'',pais:c.pais||(f?'':'Brasil')});
 if(f){delete p.fase;p.papel='pessoa';p.walk={}}ADDR_K.forEach(k=>{if(c[k])p[k]=c[k]});W.contacts.push(p);KIN=null;return p})}
const relInv=(m,par)=>isKid(m)?parRel(par):REL_INV[m.rel]||'Outro';
/* o outro lado já combina com esta relação? */
const relOk=(m,x)=>isKid(m)?isPar(x):isPar(m)?isKid(x):!isKid(x)&&!isPar(x)&&(x.rel===(REL_INV[m.rel]||'Outro')||!REL_INV[m.rel]);
function relPair(a,m,b){b.fam=Array.isArray(b.fam)?b.fam:[];const x=b.fam.find(y=>y.pid===a.id);if(!x)b.fam.push({id:uid(),nome:a.nome,rel:relInv(m,a),aniv:'',pid:a.id});else if(!relOk(m,x))x.rel=relInv(m,a);KIN=null}
function famApply(c,v){
 const hasF='filhos' in v,hasP='parentes' in v;delete c.filhos;delete c.parentes;if(!hasF&&!hasP)return{rem:[],nov:new Set(),chg:new Set()};
 const old=Array.isArray(c.fam)?c.fam:[],nf=hasF?v.filhos:old.filter(isKid),np=hasP?v.parentes:old.filter(m=>!isKid(m)),nw=nf.concat(np);
 const rem=old.filter(o=>!nw.some(n=>(o.pid&&n.pid===o.pid)||(n.id===o.id&&(!n.pid||n.pid===o.pid||!o.pid))));
 rem.forEach(o=>{const p=o.pid&&pById(o.pid);if(p&&Array.isArray(p.fam))p.fam=p.fam.filter(x=>x.pid!==c.id)});
 const was=n=>old.find(o=>(n.pid&&o.pid===n.pid)||o.id===n.id);
 c.fam=nw;KIN=null;return{rem:rem.filter(isKid),nov:new Set(nw.filter(n=>!n.pid&&!old.some(o=>o.id===n.id&&nrmG(o.nome)===nrmG(n.nome))).map(n=>n.id)),chg:new Set(nw.filter(n=>{const o=was(n);return !o||o.rel!==n.rel}).map(n=>n.id))}}
/* chg = linhas novas ou com parentesco mudado: nelas o outro lado é corrigido. Nas demais nada muda sozinho */
function famSync(c,nov,chg){return wIn(c.id,()=>{
 const pr=[];if(!Array.isArray(c.fam))return pr;const sp=spOf(c),made=[];KIN=null;
 c.fam.forEach(m=>{const gk=m.g,foto=m.foto,nw=m.nw,spp=m.spp,spf=m.spf,spn=m.spn,spt=m.spt;['g','foto','nw','spp','spf','spn','spt'].forEach(k=>delete m[k]);
  if(!m.nome&&!m.pid)return;let p=m.pid&&pById(m.pid),lk=!m.pid;
  if(!p){if(badNm(m.nome)||!(nw||(nov&&nov.has(m.id))))return}
  if(!p){p=kinNew(c,m.nome,m.aniv);made.push(p.nome)}
  else if(m.nome&&nrmG(p.nome)!==nrmG(m.nome)&&m.pid)p.nome=m.nome;
  m.pid=p.id;m.nome=p.nome;if(foto)fotoPut(p,foto);
  if(m.aniv)p.aniv=m.aniv;else if(p.aniv)m.aniv=p.aniv;
  p.fam=Array.isArray(p.fam)?p.fam:[];
  if(chg&&chg.has(m.id))relPair(c,m,p);else if(!p.fam.some(x=>x.pid===c.id))p.fam.push({id:uid(),nome:c.nome,rel:relInv(m,c),aniv:'',pid:c.id});
  if(isKid(m)&&sp&&(sp.fam||[]).some(x=>isKid(x)&&x.pid===p.id)&&!p.fam.some(x=>x.pid===sp.id))p.fam.push({id:uid(),nome:sp.nome,rel:parRel(sp),aniv:'',pid:sp.id});
  if(m.ec==='Casado(a)'){if(m.sp&&(nrmG(p.conjuge)!==nrmG(m.sp)||(spp&&p.conjugeId!==spp)||(spn&&!spOf(p)))){p.conjuge=m.sp;try{SPK=spp||'';SPF=spf||'';spouseSync(p,!!(spn||spt))}catch(e){}SPK='';SPF=''}else if(spf)fotoPut(spOf(p),spf);
   if(m.cas&&m.cas!==p.anivCasamento){p.anivCasamento=m.cas;const s=spOf(p);if(s)s.anivCasamento=m.cas}}
  KIN=null;let ng=0;(gk||[]).forEach(g=>{let k=g.ex?pById(g.ex):g.pid?pById(g.pid):null;if(g.ex){if(!k)return;if(g.foto)fotoPut(k,g.foto);if(g.aniv&&g.aniv!==k.aniv){k.aniv=g.aniv;try{syncDates(k)}catch(e){}}return}
   ng++;if(!k){k=kinNew(p,g.nome,g.aniv);made.push(k.nome)}else if(g.pid&&g.aniv)k.aniv=g.aniv;else if(anivFill(k,g.aniv))k.aniv=g.aniv;if(g.foto)fotoPut(k,g.foto);kidLink(p,k);const y=k.fam.find(z=>z.pid===p.id),w=p.fam.find(z=>z.pid===k.id);if(y&&!isPar(y))y.rel=parRel(p);if(w&&!isKid(w))w.rel='Filho(a)';try{syncDates(k)}catch(e){}});if(ng)pr.push(p.id);
  try{syncDates(p)}catch(e){}});
 {const seen=new Set();c.fam=c.fam.filter(m=>!m.pid||(!seen.has(m.pid)&&seen.add(m.pid)))}
 KIN=null;if(made.length)toast('Criei o cadastro de '+made.join(', ')+' (ligado à família).');return pr})}
function famSave(c,v){const r=famApply(c,v),pr=famSync(c,r.nov,r.chg);if('filhos' in v||'parentes' in v)spAsk([{id:c.id,rem:r.rem}].concat(pr.map(id=>({id}))))}
/* contradições: aparece como filho(a), mas também como irmão(ã), com os mesmos pais ou com idade que não combina. Só pergunta */
const isIrm=m=>/^irma/.test(nrmG(m&&m.rel));
function kinBad(c){const out=[],ck=(p,k)=>{if((p.kok||[]).includes(k.id)||(k.kok||[]).includes(p.id))return;const m=(p.fam||[]).find(x=>x.pid===k.id),x=(k.fam||[]).find(y=>y.pid===p.id),up=parentsOf(p).filter(z=>z!==k&&parentsOf(k).includes(z)),why=[];
  if(m&&!isKid(m))why.push('na ficha de '+nmS(p)+' está como '+(m.rel||'parente'));if(x&&!isPar(x))why.push('na ficha de '+nmS(k)+' '+nmS(p)+' está como '+(x.rel||'parente'));
  if(up.length)why.push('os dois são filhos de '+joinE(up.map(nmS)));if(p.aniv&&k.aniv&&!noYear(p.aniv)&&!noYear(k.aniv)&&+k.aniv.slice(0,4)-+p.aniv.slice(0,4)<12)why.push('a diferença de idade não combina com pai ou mãe e filho(a)');
  if(why.length)out.push({p,k,why,sib:!!up.length||isIrm(m)||isIrm(x)})};
 kidsOf(c).forEach(k=>ck(c,k));parentsOf(c).forEach(p=>ck(p,c));return out}
function kinBadBox(c){let L=[];try{L=kinBad(c)}catch(e){}return L.map(b=>`<div class="note kbad" style="margin-top:12px">${ic('users')} Confira o parentesco: <b>${esc(nmS(b.k))}</b> aparece como filho(a) de <b>${esc(nmS(b.p))}</b>, mas ${esc(b.why.join('; '))}.<div class="row" style="margin-top:8px">${btn('kinFix','São irmãos',`data-p="${b.p.id}" data-k="${b.k.id}" data-v="ir"`,b.sib?'sm':'soft sm')}${btn('kinFix','É filho(a) mesmo',`data-p="${b.p.id}" data-k="${b.k.id}" data-v="fi"`,'soft sm')}${btn('kinFix','Tirar a ligação',`data-p="${b.p.id}" data-k="${b.k.id}" data-v="no"`,'ghost sm')}</div></div>`).join('')+kinMixBox(c)}
function relSet(a,b,rel){a.fam=(a.fam||[]).slice();const m=a.fam.find(x=>x.pid===b.id);if(m)m.rel=rel;else a.fam.push({id:uid(),nome:b.nome,rel,aniv:b.aniv||'',pid:b.id})}
A.kinFix=d=>{const p=cById(d.p),k=cById(d.k);if(!p||!k)return;const s=spOf(p);
 if(d.v==='ir'){relSet(p,k,'Irmão(ã)');relSet(k,p,'Irmão(ã)');if(s&&s!==k&&((s.fam||[]).some(m=>m.pid===k.id&&isKid(m))||(k.fam||[]).some(m=>m.pid===s.id&&isPar(m)))){relSet(s,k,'Cunhado(a)');relSet(k,s,'Cunhado(a)')}toast('Corrigido nas duas fichas: irmãos.')}
 else if(d.v==='fi'){relSet(p,k,'Filho(a)');relSet(k,p,parRel(p));p.kok=[...new Set((p.kok||[]).concat(k.id))];toast('Certo: filho(a) nas duas fichas. Não pergunto de novo.')}
 else{kinCut(p,k);toast('Ligação tirada das duas fichas. Os cadastros continuam.')}KIN=null;commit()};
/* cabeçalho: mesma ordem da 17.3, com o grupo Irmãos */
window.headKin=function(c){
 const {P,K,pl,kl}=kinParts(c),s=spOf(c),av=d=>d?`<small class="anv" title="Aniversário ${esc(fd(d))}"><i>Aniv.</i> ${fdm(d)}${(a=>a?' <span class="anb">|</span> '+a:'')(ageShort(d))}</small>`:'',cell=(h,d)=>`<span class="kc">${h}${av(d)}</span>`;
 const hrt=`<span class="hkh" title="Casado(a)">${ic('heart')}</span>`,lk=(x,m)=>`<span class="kn" data-a="selP" data-id="${esc(x.id)}" title="Abrir o cadastro">${esc(nmS(x))}</span>${m?hrt:''}`,lo=(n,m)=>`<span class="kn" data-a="tab" data-t="familia" title="Sem cadastro: ver na guia Família">${esc(n)}</span>${m?hrt:''}`;
 const F0=c.fam||[],mf=n=>F0.find(m=>isKid(m)&&nmSame(m.nome,n)===2)||{},wed=x=>!!spOf(x)||!!x.conjuge||F0.some(m=>m.pid===x.id&&m.ec==='Casado(a)');
 const isN=m=>/^net[oa]/.test(nrmG(m.rel)),lkd=f=>F0.filter(m=>f(m)&&m.pid).map(m=>pById(m.pid)).filter(Boolean),los=(f,G)=>F0.filter(m=>f(m)&&!(m.pid&&pById(m.pid))&&!badNm(m.nome)&&!G.some(g=>nmSame(g.nome,m.nome)===2));
 const G=[...new Set(K.flatMap(kidsOf).concat(lkd(isN)))].filter(x=>x!==c&&!K.includes(x)),I=[...new Set(P.flatMap(kidsOf).concat(lkd(isIrm)))].filter(x=>x!==c&&!K.includes(x)&&!P.includes(x)&&x!==s);
 const gl=los(isN,G),il=los(isIrm,I),pa=P.map(x=>lk(x)).concat(pl.map(n=>lo(n))),p1=h=>`<span class="splink kin">${h}</span>`;
 const grp=(l,h)=>h?`<span class="hkg"><span class="hkl">${l}</span>${h}</span>`:'';
 return cell(`<span class="hkn">${esc(nmS(c))}</span>`,c.aniv)
  +(s||c.conjuge?cell(spLink(c),(s&&s.aniv)||c.anivConjuge):'')
  +(pa.length?cell(p1(`${ic('kid')} ${kidLab(c)} ${joinE(pa)}`),''):'')
  +grp('Irmãos:',I.map(k=>cell(p1(lk(k,wed(k))),k.aniv)).join('')+il.map(m=>cell(p1(lo(m.nome,m.ec==='Casado(a)')),m.aniv)).join(''))
  +grp('Filhos:',K.map(k=>cell(p1(lk(k,wed(k))),k.aniv)).join('')+kl.map(n=>cell(p1(lo(n,mf(n).ec==='Casado(a)')),mf(n).aniv)).join(''))
  +grp('Netos:',G.map(k=>cell(p1(lk(k)),k.aniv)).join('')+gl.map(m=>cell(p1(lo(m.nome)),m.aniv)).join(''))};
/* funções que recebem a ficha trabalham sempre no lado dela, mesmo fora da tela do Campo */
['contactSave','pastorEnsure'].forEach(k=>{const _f=window[k];window[k]=function(c){return c&&c.id?wIn(c.id,()=>_f.apply(this,arguments)):_f.apply(this,arguments)}});

/* ---------- 17.5 · gráfico de ofertas: a linha é a média do período escolhido ---------- */
function giftChart(L,{avg=null}={}){if(!L.length)return empty('Nenhuma oferta registrada.');
 const ln=avg!==null,mob=innerWidth<760,W0=mob?Math.max(300,innerWidth-58):(innerWidth>=900?Math.min(1240,Math.max(560,innerWidth-($('.md .list-pane')?500:110))):innerWidth-70)-206,Wd=Math.max(300,W0),T=gTicks(Math.max(...L.map(x=>x.v),avg||0)),mx=T[T.length-1],tk=v=>'R$ '+v.toLocaleString('pt-BR',{minimumFractionDigits:v%1?2:0,maximumFractionDigits:2}),fs=mob?10.5:12,n2=v=>v.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const pl=Math.max(...T.map(t=>tk(t).length))*fs*.56+10,pr=8,sl=(Wd-pl-pr)/L.length,wd=Math.max(...L.map(x=>x.v?n2(x.v).length:0))*fs*.57,show=L.length<=24&&sl>=fs+1,rot=show&&wd+(sl>90?18:0)>sl-4,pt=rot?wd+12:26,ph=mob?170:210,H=pt+ph+26,y=v=>pt+ph*(1-v/mx),bw=Math.max(2,Math.min(46,sl*.58)),X=i=>pl+sl*(i+.5),lw=Math.max(...L.map(x=>x.l.length))*fs*.58+8,st=Math.max(1,Math.ceil(lw/sl)),pre=!rot&&show&&wd+18<=sl-4?'R$ ':'';
 let o=`<svg viewBox="0 0 ${Wd.toFixed(0)} ${H.toFixed(0)}" class="gch" role="img" aria-label="${esc('Ofertas: '+L.filter(x=>x.v).map(x=>x.t+' '+R$(x.v)).join('; ')+(ln?'. Média do período: '+R$(avg):''))}" style="font-size:${fs}px">`;
 T.forEach(t=>o+=`<line x1="${pl.toFixed(1)}" x2="${(Wd-pr).toFixed(1)}" y1="${y(t).toFixed(1)}" y2="${y(t).toFixed(1)}" class="${t?'gg':'g0'}"/><text x="${(pl-8).toFixed(1)}" y="${(y(t)+fs*.35).toFixed(1)}" text-anchor="end" class="gt">${tk(t)}</text>`);
 L.forEach((x,i)=>{const cx=X(i),y0=y(0),yv=Math.min(y(x.v),y0-2),r=Math.min(5,bw/2,y0-yv);
  if(x.v>0)o+=`<path d="M${(cx-bw/2).toFixed(1)},${y0.toFixed(1)}V${(yv+r).toFixed(1)}q0,${-r} ${r},${-r}H${(cx+bw/2-r).toFixed(1)}q${r},0 ${r},${r}V${y0.toFixed(1)}Z" fill="${GC.b}"/>`;
  if((L.length-1-i)%st===0)o+=`<text x="${cx.toFixed(1)}" y="${(H-7).toFixed(1)}" text-anchor="middle" class="gt">${esc(x.l)}</text>`});
 if(ln)o+=`<line class="gavl" x1="${pl.toFixed(1)}" x2="${(Wd-pr).toFixed(1)}" y1="${y(avg).toFixed(1)}" y2="${y(avg).toFixed(1)}" stroke="${GC.l}" stroke-width="2.25" stroke-dasharray="7 5" stroke-linecap="round"/>`;
 if(show)L.forEach((x,i)=>{if(!(x.v>0))return;const cx=X(i),yv=Math.min(y(x.v),y(0)-2);o+=rot?`<text transform="translate(${(cx+fs*.36).toFixed(1)},${(yv-7).toFixed(1)}) rotate(-90)" class="gv">${n2(x.v)}</text>`:`<text x="${cx.toFixed(1)}" y="${(yv-8).toFixed(1)}" text-anchor="middle" class="gv">${pre}${n2(x.v)}</text>`});
 L.forEach((x,i)=>o+=`<rect x="${(X(i)-sl/2).toFixed(1)}" y="0" width="${sl.toFixed(1)}" height="${H.toFixed(0)}" fill="transparent" class="ghit" data-t="${esc(x.t+'|'+(x.v?R$(x.v):'sem oferta')+(ln?'|Média do período: '+R$(avg):''))}"/>`);
 return o+`</svg><div class="gleg sml"><span><i style="background:${GC.b}"></i>Oferta ${ln?'do mês':'do dia'}</span>${ln?`<span><i class="ln" style="background:${GC.l}"></i>Média do período escolhido</span>`:''}</div>`}
const mRange=(a,b)=>{const L=[];for(let m=a;m<=b;m=ymAdd(m,1))L.push(m);return L};
/* total ÷ meses, contando os meses sem oferta */
const mMed=(t,n)=>({t,n:Math.max(1,n),v:t/Math.max(1,n)});
function giftPanel(c){
 const st=U.gr[c.id]||(U.gr[c.id]={r:'6',from:addD(-90),to:TODAY});
 const ids=new Set([c.id].concat(isCh(c)?S.contacts.filter(p=>viaCh(p)&&p.viaIgrejaId===c.id).map(p=>p.id):[]));
 const gs=S.gifts.filter(g=>ids.has(g.contactId)).sort((a,b)=>b.date.localeCompare(a.date));
 const cur=TODAY.slice(0,7),first=gs.length?[gs[gs.length-1].date.slice(0,7),cur].sort()[0]:cur,inM=(a,b)=>sumG(gs.filter(g=>ymOf(g.date)>=a&&ymOf(g.date)<=b));let chart='',per=[],title='',M;
 if(['3','6','12'].includes(st.r)){
  const n=+st.r,ms=mRange(ymAdd(cur,1-n),cur);M=mMed(inM(ms[0],cur),n);
  chart=giftChart(gMes(gs,ms),{avg:M.v});per=gs.filter(g=>ymOf(g.date)>=ms[0]);title='nos últimos '+n+' meses'}
 else if(st.r==='all'){
  if(!gs.length)chart=empty('Nenhuma oferta registrada.');
  else{const ms=mRange(first,cur);M=mMed(inM(first,cur),ms.length);chart=giftChart(gMes(gs,ms),{avg:M.v})}
  per=gs;title='no período completo'}
 else{
  let a=st.from||addD(-90),b=st.to||TODAY;if(a>b)[a,b]=[b,a];
  per=gs.filter(g=>g.date>=a&&g.date<=b);title='de '+fd(a)+' a '+fd(b);
  const days=Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5)+1;
  if(days<=31){M=mMed(sumG(per),1);const ds=Array.from({length:days},(_,i)=>addDI(a,i)).filter(d=>per.some(g=>g.date===d));chart=ds.length?giftChart(ds.map(d=>({l:fdm(d),t:fd(d),v:sumG(per.filter(g=>g.date===d))}))):''}
  else{const ms=mRange(a.slice(0,7),b.slice(0,7));M=mMed(sumG(per),ms.length);chart=giftChart(gMes(gs,ms,per),{avg:M.v})}}
 const opts=[['3','3 meses'],['6','6 meses'],['12','12 meses'],['all','Período completo'],['custom','Personalizado']];
 const box=(l,m,s,x='')=>`<div class="gmd${x}"><small>${l}</small><b>${R$(m.v)}</b><span>${R$(m.t)} ÷ ${plN(m.n,'mês','meses')}${s?'<br>'+s:''}</span></div>`;
 const med=gs.length&&M?`<div class="gmeds">${box('Média do período',M,'',' on')}${box('Média do ano',mMed(inM(cur.slice(0,4)+'-01',cur),+cur.slice(5)),'desde janeiro de '+cur.slice(0,4))}${box('Média de toda a parceria',mMed(inM(first,cur),mRange(first,cur).length),'desde a primeira oferta, em '+ymLab(first)+(/\d/.test(ymLab(first))?'':'/'+first.slice(2,4)))}</div>`:'';
 return `<h3 style="margin:18px 0 6px">${ic('coin')} Ofertas ${isCh(c)?'desta igreja':'deste parceiro'} ${btn('newGift','+ Oferta','data-cid="'+c.id+'"','soft sm')}</h3>
 <div class="row" style="margin-bottom:8px">${opts.map(o=>`<button class="chip chipb ${st.r===o[0]?'on':''}" style="--c:var(--sky)" data-a="grange" data-id="${c.id}" data-r="${o[0]}">${o[1]}</button>`).join('')}</div>
 ${st.r==='custom'?`<div class="fgrid" style="margin-bottom:8px"><div class="fld"><label>De</label><input type="date" data-c="grfrom" data-id="${c.id}" value="${st.from||''}"></div><div class="fld"><label>Até</label><input type="date" data-c="grto" data-id="${c.id}" value="${st.to||''}"></div></div>`:''}
 <div class="note blue" style="margin-bottom:8px">${per.length?`${per.length} oferta(s) ${title}: <b>${R$(sumG(per))}</b>`:`Nenhuma oferta ${title}.`}</div>
 ${chart||med?`<div class="gwr"><div class="gwc">${chart}</div>${med}</div>`:''}
 ${advStrip(ids)}<div style="max-height:260px;overflow:auto">${per.slice(0,60).map(g=>giftRow(g,ids.size>1)).join('')}</div>`}

{const st=document.createElement('style');st.textContent=`
.back .ic,.back svg{transform:rotate(180deg)}
.gwr{display:flex;gap:16px;align-items:flex-start;margin-bottom:10px}.gwc{flex:1;min-width:0}.gmeds{flex:none;width:190px;display:grid;gap:8px}.gmd{border:1px solid var(--line);border-radius:14px;padding:9px 12px;background:#fff}.gmd small{display:block;font-weight:700;color:var(--mut);font-size:12px}.gmd b{display:block;font-size:18px}.gmd span{display:block;color:var(--mut);font-size:11.5px;line-height:1.35}.gmd.on{border-color:#C8662F;box-shadow:inset 4px 0 0 #C8662F}
@media(max-width:759px){.gwr{display:block}.gmeds{width:auto;margin-top:10px}}
.fct{font-style:normal;font-weight:800;font-size:10.5px;background:var(--sun);color:#5B4300;border-radius:7px;padding:1px 6px}
.segi{max-width:360px;margin-top:-4px}.fworld .steps{flex-wrap:wrap}.fworld .list-pane .li{flex-wrap:nowrap}.fworld .list-pane .li>div:last-child{flex:none;max-width:46%}
.fhead{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;background:linear-gradient(120deg,#FFF1CC,#E3F0E6);border-radius:16px;padding:10px 14px;margin-bottom:12px}.fhead .grow{flex:1;min-width:180px}.fhead b{display:block;font-size:17px}.fhead .sml{color:#5d6a66}.fhead .seg{margin:0}
.fworld .list-pane{border-top:4px solid #E9C46A}.fpa{--c:#FBE3A6;font-weight:800}.fpa .ic{width:13px;height:13px;vertical-align:-2px}.fpa.no{--c:#F2D5CF}
.fph{display:flex;align-items:center;gap:6px;font-weight:800;font-size:13px;margin:12px 2px 2px;padding-bottom:3px;border-bottom:2px solid #F1DFAF}.fph .ic{width:14px;height:14px}.fph span{color:var(--mut);font-weight:600}
.ffs{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ffs select{min-width:0;padding:7px 8px;font-size:13.5px}
.fenc{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;margin:14px 0 6px;padding:10px 12px;border:1px solid var(--line);border-radius:14px}.fenc>div{flex:1;min-width:130px}.fenc>div b{font-size:22px;margin-right:6px}.fenc input{width:76px;margin-left:6px;padding:6px 8px}
.fwk{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line)}
.fag{margin:0 0 10px;gap:6px}
.kbad{background:#FDEDE3;border:1px solid #EFC4A6}
.zoomf{flex-direction:column;gap:14px}.zoomf img{max-height:78vh}.zbar{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}.zbar .btn.ghost{background:#fff}
.fxm{grid-template-columns:auto minmax(0,1.5fr) minmax(0,1fr) minmax(0,1fr) auto}.fxr.fp .fxm{grid-template-columns:auto minmax(0,1.4fr) minmax(0,.9fr) minmax(0,.95fr) minmax(0,.9fr) auto}
.fxs{align-items:flex-end;flex-wrap:wrap}.fst{font-size:12px;color:#3f7f5c;font-weight:600;margin:4px 0 0;grid-column:1/-1;flex-basis:100%;overflow-wrap:anywhere}.fst:empty{display:none}.fst .ic{width:12px;height:12px;vertical-align:-1px}.fst.new{color:#7A5A12}.fst.amb{color:#9A3B12}.fst .lnk{font-size:12px;margin-left:4px}
.fxg{margin:8px 0 0 26px;border-left:3px solid var(--mint);padding:4px 0 2px 12px}.fxg.vz{border-left-color:transparent}.fxg.vz .fxgh{display:none}.fxgh{font-weight:800;font-size:13px;margin-bottom:4px}.fxgr{display:grid;grid-template-columns:auto minmax(0,1.4fr) minmax(0,1fr) auto;gap:6px;align-items:center;margin-bottom:6px}.fxgn{overflow-wrap:anywhere}
.fxadd{margin-top:4px}.fcj{gap:8px;margin-top:6px}.fxph{cursor:pointer}
@media(max-width:699px){.fxm,.fxr.fp .fxm{grid-template-columns:auto minmax(0,1fr) auto}.fxm>[name=fx_n]{grid-column:2}.fxm>.fxx{grid-column:3;grid-row:1}.fxm>select,.fxm>.fxd{grid-column:1/-1}.fxg{margin-left:8px}.fxgr{grid-template-columns:auto minmax(0,1fr) auto}.fxgr .fxd{grid-column:1/-1}}
#fsl{display:none;position:fixed;z-index:150;background:#fff;border:1px solid var(--line);border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);overflow:auto;padding:4px;overscroll-behavior:contain}#fsl.on{display:block}#fsl .pko{justify-content:flex-start}#fsl .av{width:36px;height:36px;flex:none;font-size:13px}#fsl b{display:block;line-height:1.2}#fsl small{display:block;max-width:none}
`;document.head.appendChild(st)}

/* ================= ATUALIZAÇÃO 17.6 ================= */
/* ---------- 17.6 · Histórico com título, busca e ordem ----------
   Registros antigos não são regravados: sem título próprio, vale o da tarefa que o gerou ou a 1ª linha do texto, só na leitura. */
const hTk=h=>h.fromTask?S.tasks.find(t=>t.id===h.fromTask):null;
function hS(h){
 const raw=String(h.desc||''),own=String(h.title||'').trim();let title=own;
 if(!title&&h.pray)return{title:'Oração',desc:raw,own:false};
 if(!title&&h.cod&&h.cok==='h')return{title:(h.type||'Reunião')+(h.contactId?' com '+nameOf(h.contactId):''),desc:raw,own:false};
 if(!title){const t=hTk(h);title=t?tkTitle(t):h.contactId?'':String(h.titulo||'').trim()}
 let chat=false;try{chat=!!parseChat(raw)}catch(e){}
 if(chat)return{title:title||'Conversa'+(h.contactId?' com '+nameOf(h.contactId):''),desc:raw,own:!!own};
 const rich=isRich(raw),L=(rich?raw.slice(TXM.length):raw).replace(/\r\n?/g,'\n').split('\n'),i=L.findIndex(l=>l.trim()),f=i<0?'':lnPl(L[i]);let desc=raw;
 if(f&&(title?nrmG(f)===nrmG(title):true)){
  if(title||f.length<=90){if(!title)title=f;L.splice(0,i+1);const r=L.join('\n').replace(/^\n+/,'');desc=r.trim()?(rich?TXM:'')+r:''}
  else title=f.slice(0,87).trim()+'…'}
 return{title:title||h.purpose||h.type||'Registro',desc,own:!!own}}
const hTit=h=>hS(h).title;
const hFr=h=>{if(h.frente)return(frById(h.frente)||{}).name||'';const t=hTk(h);return t?frOf(t).name:''};
/* tudo em que a busca procura */
const hTxt=h=>[hTit(h),h.contactId||h.titulo?hName(h):'',txPlain(h.desc),h.type,h.purpose,hFr(h),h.by,h.result,fd(h.date)].filter(Boolean).join(' ');
const hDt=h=>h.date.slice(0,4)===TODAY.slice(0,4)?fdm(h.date):fd(h.date);
const hSub=(h,nm)=>`<span class="mut sml tks">${[nm&&h.contactId?fTag(h.contactId):'',nm&&h.contactId?nmLink(h.contactId):'',esc(hFr(h)),esc(h.by||'')].filter(Boolean).join(' · ').replace('</i> · ','</i> ')}</span><span class="mut sml tks tks2">${[h.type,h.purpose].filter(Boolean).map(esc).join(' · ')}</span>`;
const H_O=[['novo','Data mais recente'],['antigo','Data mais antiga'],['titulo','Título (A a Z)'],['canal','Canal'],['prop','Propósito']],H_OP=H_O.concat([['pessoa','Pessoa']]);
function hSort(L,o){const cmp=(a,b)=>String(a).localeCompare(String(b),'pt',{sensitivity:'base'}),d=(a,b)=>cmp(b.date+(b.time||''),a.date+(a.time||'')),by=f=>{const m=new Map(L.map(h=>[h,f(h)||'~']));return(a,b)=>cmp(m.get(a),m.get(b))||d(a,b)};
 return L.slice().sort(o==='antigo'?(a,b)=>-d(a,b):o==='titulo'?by(hTit):o==='canal'?by(h=>h.type):o==='prop'?by(h=>h.purpose):o==='pessoa'?by(hName):d)}
const hWords=q=>nrmG(q).split(/\s+/).filter(Boolean),hHas=(h,T)=>{if(!T.length)return true;const x=nrmG(hTxt(h));return T.every(w=>x.includes(w))};
const hOpts=(L,v)=>L.map(o=>`<option value="${esc(o[0])}"${v===o[0]?' selected':''}>${esc(o[1])}</option>`).join('');
const hSortSel=(c,L,v)=>`<label class="tto"><span class="sml mut">Ordenar por</span><select data-c="${c}">${hOpts(L,v)}</select></label>`;
/* trecho do texto onde a palavra foi achada */
function hSnip(h,T){if(!T.length)return '';const t=txPlain(hS(h).desc).replace(/\s+/g,' '),n=nrmG(t),w=T.find(x=>n.includes(x));if(!w)return '';const k=n.indexOf(w),a=Math.max(0,k-35);return `<span class="mut sml tks">${a?'…':''}${esc(t.slice(a,k+w.length+60))}…</span>`}
function hDet(h){const s=hS(h),x=histBody(Object.assign({},h,{desc:s.desc})),md=modoOf(h);
 return `<div class="row" style="margin-bottom:6px">${h.pray?'':chip(md==='presencial'?'Presencial':'Online',md==='presencial'?'var(--mint)':'var(--peach)')}${h.result?chip(h.result,'var(--mint)'):''}${h.campaignId?chip(campName(h.campaignId),'var(--sun)'):''}${h.iniciou?chip('Iniciou: '+h.iniciou,'var(--rose)'):''}</div>${txPlain(s.desc).trim()?'':'<div class="mut sml">Sem texto além do título.</div>'}${x}`}
function hRow(h,nm,T){const open=!!HS().open[h.id];
 return `<div class="li hli"><div class="grow clk" data-a="hOpen" data-id="${h.id}" aria-expanded="${open}"><b class="tkt">${esc(hTit(h))}</b>${hSub(h,nm)}${open?'':hSnip(h,T||[])}</div><div class="sml mut hdt">${hDt(h)} ${esc(h.time||'')}</div>${ibtn('editHist','edit','data-id="'+h.id+'"','Editar registro')}${ibtn('delHist','trash','data-id="'+h.id+'"','Apagar registro')}</div>${open?`<div class="hbody hdet">${hDet(h)}</div>`:''}`}
window.histRow=(h,nm)=>hRow(h,nm);
A.delHist=d=>{const h=S.history.find(x=>x.id===d.id);if(h)ask('Apagar “'+hTit(h).slice(0,80)+'” do histórico? Isso não pode ser desfeito.',()=>{S.history=S.history.filter(x=>x.id!==h.id);if(U.hsel===h.id)U.hsel=null;commit()})};
/* na ficha da pessoa */
const HV=[['conv','Conversas',h=>!h.pray],['out','Online',h=>!h.pray&&!isPres(h)],['pres','Presencial',h=>!h.pray&&isPres(h)],['pray','Oração',h=>!!h.pray]];
const hvOf=st=>HV.find(v=>v[0]===st.v)||HV[0];
const hBase=(c,st)=>S.history.filter(h=>h.contactId===c.id&&hInRange(h.date,st)&&(!st.t||h.type===st.t));
function hhHtml(c){const st=HS(),T=hWords(st.q),v=hvOf(st),L=hSort(hBase(c,st).filter(h=>v[2](h)&&hHas(h,T)),st.o),flt=T.length||st.r!=='all'||st.t;
 return (T.length?`<div class="sml mut" style="margin:2px 0 4px">${plN(L.length,'registro','registros')} com “${esc(st.q.trim())}” em ${v[1]}</div>`:'')+(L.map(h=>hRow(h,false,T)).join('')||empty(flt?'Nada encontrado com esses filtros.':v[0]==='pray'?'Nenhuma oração registrada.':'Nada registrado ainda. Registre encontros, ligações e o que foi conversado.'))}
window.tHistorico=function(c){const st=HS();if(st.c!==c.id){st.c=c.id;st.q='';st.t=''}
 const all=S.history.filter(h=>h.contactId===c.id),B=hBase(c,st),ty=[...new Set(all.map(h=>h.type).concat(st.t).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'pt'));
 return `<div class="row" style="justify-content:space-between;margin-bottom:8px;gap:8px"><h3 style="margin:0">Histórico com este parceiro</h3>${btn('newHist','Registrar','data-cid="'+c.id+'"','soft sm')}</div>
 <div class="ttb"><div class="row ttf hvf" role="group" aria-label="Mostrar">${HV.map(v=>`<button type="button" class="chip chipb${hvOf(st)===v?' on':''}" style="--c:var(--sky)" aria-pressed="${hvOf(st)===v}" data-a="hv" data-v="${v[0]}">${v[1]} (${B.filter(v[2]).length})</button>`).join('')}</div><input type="search" id="hhq" value="${esc(st.q)}" placeholder="Buscar no histórico" aria-label="Buscar no histórico" autocomplete="off">${hSortSel('hhO',H_O,st.o)}</div>
 <div class="row hf2"><select data-c="hhT" aria-label="Canal"><option value="">Todos os canais</option>${hOpts(ty.map(x=>[x,x]),st.t)}</select><select data-c="hr" aria-label="Período">${hOpts([['all','Todo o período'],['3','Últimos 3 meses'],['6','Últimos 6 meses'],['9','Últimos 9 meses'],['custom','Por período…']],st.r)}</select></div>
 ${st.r==='custom'?`<div class="row" style="margin-bottom:8px"><label class="sml">De <input type="date" data-c="hfrom" value="${st.from}"></label><label class="sml">até <input type="date" data-c="hto" value="${st.to}"></label></div>`:''}<div id="hhl">${hhHtml(c)}</div>`};
C.hhO=el=>{HS().o=el.value;render()};C.hhT=el=>{HS().t=el.value;render()};
/* na ficha da igreja */
const chS=ch=>{const s=U.ch6||(U.ch6={q:'',o:'novo',c:''});if(s.c!==ch.id){s.c=ch.id;s.q=''}return s};
function chHtml(ch){const s=chS(ch),T=hWords(s.q),r=(U.hr[ch.id]||{r:'6'}).r,from=r==='all'?'':ymAdd(TODAY.slice(0,7),1-r)+'-01',ids=new Set([ch.id].concat((isF(ch.id)?S.campo:S.contacts).filter(p=>p.igrejaId===ch.id).map(p=>p.id)));
 const L=hSort(S.history.filter(h=>!h.pray&&ids.has(h.contactId)&&(!from||h.date>=from)&&hHas(h,T)),s.o);
 return (T.length?`<div class="sml mut" style="margin:2px 0 4px">${plN(L.length,'registro','registros')} com “${esc(s.q.trim())}”</div>`:'')+(L.map(h=>hRow(h,true,T)).join('')||empty(T.length?'Nada encontrado neste período.':'Nada registrado no período.'))}
const chBar=ch=>{const s=chS(ch);return `<div class="ttb tt2"><input type="search" id="chq" value="${esc(s.q)}" placeholder="Buscar no histórico" aria-label="Buscar no histórico" autocomplete="off">${hSortSel('chO',H_OP,s.o)}</div><div id="chl">${chHtml(ch)}</div>`};
C.chO=el=>{if(U.ch6)U.ch6.o=el.value;render()};
document.addEventListener('input',e=>{const i=e.target&&e.target.id;if(i==='hhq'){const st=HS(),c=cById(st.c),l=$('#hhl');st.q=e.target.value;if(c&&l)l.innerHTML=hhHtml(c)}else if(i==='chq'&&U.ch6){U.ch6.q=e.target.value;const c=chById(U.ch6.c),l=$('#chl');if(c&&l)l.innerHTML=chHtml(c)}});
{const _r=window.render;window.render=function(){const a=document.activeElement,id=a&&/^(hhq|chq)$/.test(a.id)?a.id:'',f=id?a.selectionStart:0,r=_r.apply(this,arguments);if(id){const n=$('#'+id);if(n&&n!==document.activeElement){n.focus();try{n.setSelectionRange(f,f)}catch(e){}}}return r}}
/* na Agenda */
C.hso=el=>{U.hso=el.value;render()};
const hLi=h=>`<div class="li clk ${U.hsel===h.id?'sel':''}" data-a="hsel" data-id="${h.id}"><div class="av" style="--c:${h.pray?'var(--lav)':pc(Math.max(0,S.taskTypes.indexOf(h.type)))};border-radius:12px;font-size:11px;line-height:1.1;text-align:center;flex:none">${fdm(h.date)}</div><div class="grow"><b class="tkt">${esc(hTit(h))}</b>${hSub(h,true)}</div><span class="mut sml" style="flex:none">${esc(h.time||'')}</span></div>`;
const hPanel=h=>`<div class="card"><button class="btn ghost sm back" data-a="hback" style="margin-bottom:8px">${ic('chev')} Voltar</button><h3 style="margin:0 0 2px;overflow-wrap:anywhere">${esc(hTit(h))}</h3><div style="margin-bottom:8px">${fTag(h.contactId)} ${h.contactId?nmLink(h.contactId):'Sem parceiro'}</div>
 <div class="kv" style="margin-bottom:10px"><div><small>Data</small>${fd(h.date)} ${esc(h.time||'')}</div><div><small>Frente</small>${esc(hFr(h)||'—')}</div><div><small>Quem conversou</small>${esc(h.by||'—')}</div><div><small>Canal</small>${esc(h.type||'—')}</div><div><small>Propósito</small>${esc(h.purpose||'—')}</div></div>
 ${hDet(h)}<div class="row" style="margin-top:12px">${btn('delHist',ic('trash'),'data-id="'+h.id+'" aria-label="Apagar"','danger')}<span class="grow"></span>${btn('editHist',ic('edit')+' Editar','data-id="'+h.id+'"','soft')}</div></div>`;
/* no formulário, o campo vazio mostra o título que o app usa enquanto não houver um */
{const _h=window.histForm;window.histForm=function(id){const r=_h.apply(this,arguments),h=id&&S.history.find(x=>x.id===id),f=$('#frm'),e=f&&f.elements.f_title;if(e)e.placeholder=h?hTit(h):'Ex.: Conversa sobre o culto de missões';return r}}
/* registro antigo salvo sem preencher os campos novos continua sem eles */
const hClean=(h,v)=>{v.title=String(v.title||'').trim();['title','frente'].forEach(k=>{if(!v[k]&&(!h||h[k]===undefined))delete v[k]});return v};

/* ---------- 17.6 · logo: arrastar e zoom, como na foto ----------
   c.logoOr guarda o logo inteiro; só vale enquanto o logo atual for o que saiu dele (c.logoK) */
const logoSrc=c=>c.logoOr&&c.logoK===mtHash(c.logo)?c.logoOr:c.logo;
function logoAdj(src,ok){const V=280,im=new Image();im.onerror=()=>toast('Não consegui abrir este logo.');
 im.onload=()=>{const d=$('#dlg');d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet" id="ladj"><div class="sh-h"><b>Ajustar logo</b><button type="button" class="ib sm" data-a="closeD" aria-label="Fechar">${ic('x')}</button></div>
  <div style="display:flex;justify-content:center"><div id="ljv" style="width:${V}px;height:${V}px;border-radius:50%;overflow:hidden;border:3px solid var(--pri);touch-action:none;cursor:grab;background:#fff;box-sizing:content-box"><canvas id="ljc" width="${V}" height="${V}" style="display:block"></canvas></div></div>
  <div class="row" style="justify-content:center;gap:10px;margin:12px 0"><span class="sml mut">Zoom</span><input id="ljz" type="range" min="0.5" max="4" step="0.01" value="1" aria-label="Zoom" style="width:220px"></div>
  <div class="sml mut" style="text-align:center">Arraste o logo para centralizar. Diminua o zoom para ele caber inteiro, com margem branca. No computador, a roda do mouse também dá zoom.</div>
  <div class="sh-f"><button type="button" class="btn ghost" id="ljr">Restaurar</button><span class="sp"></span><button type="button" class="btn ghost" data-a="closeD">Pular</button><button type="button" class="btn" id="ljs">Salvar ajuste</button></div></div>`;d.classList.add('on');
  const cx=$('#ljc').getContext('2d'),base=V/Math.max(im.width,im.height),zi=$('#ljz'),v=$('#ljv');let z=1,ox,oy,drag=null;
  const paint=(g,k)=>{g.fillStyle='#fff';g.fillRect(0,0,V*k,V*k);g.imageSmoothingQuality='high';g.drawImage(im,ox*k,oy*k,im.width*base*z*k,im.height*base*z*k)};
  /* o centro do círculo fica sempre dentro do logo, para ele não se perder */
  const draw=()=>{const w=im.width*base*z,h=im.height*base*z;ox=Math.min(V/2,Math.max(V/2-w,ox));oy=Math.min(V/2,Math.max(V/2-h,oy));paint(cx,1)};
  const reset=()=>{z=1;zi.value=1;ox=(V-im.width*base)/2;oy=(V-im.height*base)/2;draw()};
  const setZ=n=>{const k=n/z;ox=V/2-(V/2-ox)*k;oy=V/2-(V/2-oy)*k;z=n;zi.value=n;draw()};reset();
  zi.oninput=()=>setZ(+zi.value);v.onpointerdown=e=>{drag={x:e.clientX,y:e.clientY,ox,oy};try{v.setPointerCapture(e.pointerId)}catch(x){}v.style.cursor='grabbing'};
  v.onpointermove=e=>{if(!drag)return;ox=drag.ox+e.clientX-drag.x;oy=drag.oy+e.clientY-drag.y;draw()};v.onpointerup=v.onpointercancel=()=>{drag=null;v.style.cursor='grab'};
  v.onwheel=e=>{e.preventDefault();setZ(Math.min(4,Math.max(.5,z*(e.deltaY<0?1.08:.93))))};$('#ljr').onclick=reset;
  $('#ljs').onclick=()=>{const o=document.createElement('canvas');o.width=o.height=360;paint(o.getContext('2d'),360/V);closeD();ok(o.toDataURL('image/jpeg',.9),src)}};im.src=src}
A.logoAdj=d=>{const c=chById(d.id);if(c&&c.logo)logoAdj(logoSrc(c),(u,or)=>{const x=chById(d.id);if(!x)return;x.logo=u;x.logoOr=or;x.logoK=mtHash(u);commit();toast('Logo ajustado.')})};
const logoAsk=id=>setTimeout(()=>{const c=chById(id);if(c&&c.logo&&!$('#dlg').classList.contains('on'))A.logoAdj({id})},300);
{const _f=window.tFotos;window.tFotos=function(c){const h=_f.apply(this,arguments);return chById(c.id)&&c.logo?h.replace('<button class="btn ghost sm" data-a="delLogo"',m=>btn('logoAdj','Ajustar','data-id="'+c.id+'"','soft sm')+m):h}}
A.zoomLg=d=>{const c=chById(d.id);if(!c||!c.logo)return;const o=document.createElement('div');o.className='zoomov zoomf';o.innerHTML=`<img src="${logoSrc(c)}" alt="Logo ampliado" style="background:#fff"><div class="zbar"><button type="button" class="btn" data-z="adj">${ic('church')} Centralizar logo</button><button type="button" class="btn ghost" data-z="x">${ic('x')} Fechar</button></div>`;
 o.onclick=e=>{const b=e.target.closest('[data-z]');if(e.target.tagName==='IMG')return;e.stopPropagation();o.remove();if(b&&b.dataset.z==='adj')A.logoAdj({id:c.id})};document.body.appendChild(o)};
/* em Editar igreja, o ajuste vale quando ela for salva */
{const _p=window.logoPrev;window.logoPrev=function(){U.logoNw=null;const r=_p.apply(this,arguments),b=$('#nladj');if(b)b.style.display='';return r};
 const _c=window.churchForm;window.churchForm=function(id){U.logoNw=null;const r=_c.apply(this,arguments),c=id&&chById(id),p=$('#nlprev'),f=$('#frm');if(!p||!f)return r;
  p.insertAdjacentHTML('beforebegin',`<button type="button" class="btn soft sm" id="nladj" style="${c&&c.logo?'':'display:none'}">Ajustar logo</button>`);
  $('#nladj').onclick=()=>{const mv=U.logoMv,s=U.logoNw?U.logoNw.or:U.pendLogo||(c&&c.logo&&logoSrc(c));if(s)logoAdj(s,(u,or)=>{if(!document.contains(p))return;logoPrev(u,mv);U.logoNw={u,or}})};
  const os=f.onsubmit;f.onsubmit=function(e){const n=U.logoNw,n0=new Set(W.churches.map(x=>x.id)),put=x=>{x.logoOr=n.or;x.logoK=mtHash(n.u)};U.logoNw=null;if(n&&c)put(c);const q=os.call(this,e);if(n&&!c){const x=W.churches.find(y=>!n0.has(y.id)&&y.logo===n.u);if(x){put(x);commit()}}return q};return r}}

/* ---------- 17.6 · endereço colado inteiro ---------- */
const UFS=new Set(Object.values(UFNAME));
function adrParse(t){let s=String(t||'').replace(/\s*[\r\n]+\s*/g,', ').replace(/\s+/g,' ').replace(/(,\s*)+/g,', ').trim().replace(/[,.;]\s*$/,''),pais='',cep='';
 s=s.replace(/[,\s-]+(brasil|brazil)$/i,()=>{pais='Brasil';return ''});
 s=s.replace(/[,\s-]*(?:\bCEP\b\s*:?\s*)?\b(\d{5})-?(\d{3})\s*$/i,(m,a,b)=>{cep=a+'-'+b;return ''}).trim();
 let m=/^(.*?)\s*(?:[-–—\/,]|\s)\s*([A-Za-zÀ-ÿ ]+)$/.exec(s),uf='',rest='';
 {const k=/^(.+?)\s*[-–—\/,]\s*([^-–—\/,]+)$/.exec(s);if(k){const w=k[2].trim(),c=w.toUpperCase();uf=UFS.has(c)&&w.length===2?c:UFNAME[noAcc(w)]||'';rest=k[1].trim()}}
 if(!uf)return null;
 /* CEP também pode vir antes da cidade */
 if(!cep)rest=rest.replace(/[,\s-]*(?:\bCEP\b\s*:?\s*)?\b(\d{5})-(\d{3})\b(?=\s*[,-])/i,(x,a,b)=>{cep=a+'-'+b;return ''});
 const i=rest.lastIndexOf(',');let cid=rest.slice(i+1).trim(),rua=i<0?'':rest.slice(0,i).trim();
 const j=Math.max(cid.lastIndexOf(' - '),cid.lastIndexOf(' – '));if(j>=0){rua=(rua?rua+', ':'')+cid.slice(0,j).trim();cid=cid.slice(j+3).trim()}
 if(!cid||/\d/.test(cid)||(!rua&&!cep&&!pais))return null;
 let bairro='',r1=rua;const p=rua.split(/\s+[-–—]\s+/);if(p.length>1){const b=p[p.length-1].trim();if(b&&!/\d/.test(b.slice(0,1))&&!/^(sala|apto?|apartamento|bloco|bl|loja|casa|andar|conj|cj|conjunto|fundos|km|t[eé]rreo|lote|quadra|sobreloja)\b/i.test(b)){bairro=b;r1=p.slice(0,-1).join(' - ')}}
 else{/* "Rua X, 10, Centro" */const q=/^(.*,\s*(?:n[ºo°.]*\s*)?\d+\s*[A-Za-z]?),\s*([^,\d]+)$/.exec(rua);if(q){bairro=q[2].trim();r1=q[1]}}
 return{rua,r1,bairro,cidade:cid,estado:uf,cep,pais}}
function adrFill(el){const f=el.form,t=el.value;if(!f||t.length<8||el.dataset.adr===t)return;const p=adrParse(t);if(!p)return;
 const g=(...ks)=>{for(const k of ks)if(f.elements['f_'+k])return f.elements['f_'+k];return null},baE=g('bairro')||(l=>l&&l.querySelector('input,select'))([...f.querySelectorAll('.fld')].find(x=>{const l=x.querySelector('label');return l&&nrmG(l.textContent)==='bairro'}));
 const F0=[[baE,'Bairro',p.bairro],[g('cidade','city'),'Cidade',p.cidade],[g('estado','state'),'Estado',p.estado],[g('cep'),'CEP',p.cep],[g('pais'),'País',p.pais]].filter(x=>x[0]&&x[0]!==el&&x[2]);if(!F0.some(x=>x[1]==='Cidade'))return;
 const was=[[el,t]].concat(F0.map(x=>[x[0],x[0].value])),same=(l,a,b)=>{const n=x=>nrmG(x).replace(/[^a-z0-9]/g,'').replace(/^brazil$/,'brasil');return n(a)===n(b)||(l==='Estado'&&UFNAME[noAcc(a)]===b)};
 const put=(e,v)=>{if(e.tagName==='SELECT'&&![...e.options].some(o=>o.value===v))e.add(new Option(v,v));e.value=v};
 const add=F0.filter(x=>!x[0].value.trim()),bad=F0.filter(x=>x[0].value.trim()&&!same(x[1],x[0].value,x[2]));
 add.forEach(x=>put(x[0],x[2]));const nv=baE&&p.bairro?p.r1:p.rua;put(el,nv);el.dataset.adr=nv;
 const fl=el.closest('.fld');let n=fl.querySelector('.adrn');if(!n){n=document.createElement('div');n.className='sml adrn';fl.appendChild(n)}
 n.innerHTML=`<div>${ic('check')} Endereço separado nos campos${add.length?': '+add.map(x=>x[1]).join(', '):''}. <button type="button" class="lnk" data-x="un">Desfazer</button></div>${bad.length?`<div class="mtw">${bad.map(x=>`${x[1]} já estava como “${esc(x[0].value)}”; no endereço colado é “${esc(x[2])}”.`).join(' ')} <button type="button" class="lnk" data-x="sw">Trocar</button></div>`:''}`;
 n.onclick=e=>{const b=e.target.closest('[data-x]');if(!b)return;if(b.dataset.x==='un'){was.forEach(([x,v])=>{x.value=v});el.dataset.adr=t;n.remove()}else{bad.forEach(x=>put(x[0],x[2]));b.closest('div').remove()}}}
const isAdr=e=>e&&e.form&&e.form.id==='frm'&&/^f_(address|rua)$/.test(e.name||'');
document.addEventListener('paste',e=>{if(isAdr(e.target)){const el=e.target;setTimeout(()=>{delete el.dataset.adr;adrFill(el)},0)}});
document.addEventListener('change',e=>{if(isAdr(e.target))adrFill(e.target)});

/* ---------- 17.6 · Campo: religião e transfundo ---------- */
const RELIG=['Cristão evangélico','Católico romano','Cristão ortodoxo','Outro cristão','Muçulmano sunita','Muçulmano xiita','Muçulmano (outro)','Hindu','Budista','Taoista / religião tradicional chinesa','Confucionista','Sikh','Jainista','Animista / religião tribal','Judeu','Zoroastriano (parsi)','Bahá’í','Espírita','Nova Era','Agnóstico','Ateu','Sem religião','Não sei'];
/* a lista só é gravada quando alguém a muda em Configurações */
const relL=()=>Array.isArray(S.religioes)?S.religioes:RELIG;
FT.relig=(d,v)=>{v=v||'';const L=relL().slice();if(v&&!L.includes(v))L.push(v);return `<div class="fld"><label>${esc(d.label)}</label><select name="f_${d.k}" data-rlg="1"><option value=""></option>${L.map(x=>`<option value="${esc(x)}"${x===v?' selected':''}>${esc(x)}</option>`).join('')}<option value="__o">Outra (escrever)…</option></select><input type="text" name="f_${d.k}_o" placeholder="Escreva qual" aria-label="${esc(d.label)}: escreva qual" style="display:none;margin-top:6px"></div>`};
FRD.relig=(f,d)=>{const s=f.elements['f_'+d.k];if(!s)return '';return s.value==='__o'?f.elements['f_'+d.k+'_o'].value.trim():s.value};
document.addEventListener('change',e=>{const s=e.target;if(!s.dataset||!s.dataset.rlg)return;const o=s.form.elements[s.name+'_o'],on=s.value==='__o';o.style.display=on?'':'none';if(on)o.focus()});
const relF=()=>[{k:'religiao',label:'Religião',type:'relig',vis:true},{k:'transfundo',label:'Transfundo (de onde a pessoa vem)',type:'relig',vis:true}];
{const _f=window.fsOf;window.fsOf=function(c,tab){const L=_f.apply(this,arguments);if(tab!=='basico'||!/^fp_/.test(c.id||''))return L;const i=L.findIndex(f=>f.k==='pais')+1;return L.slice(0,i).concat(relF(),L.slice(i))}}
function relCard(){const had=Array.isArray(S.religioes);if(!had)S.religioes=RELIG.slice();try{return listEd('Religiões (Campo)','religioes','Usadas em Religião e Transfundo, no perfil das pessoas do Campo.').replace(/<span class="dh"[^>]*>[^<]*<\/span>/g,'')}finally{if(!had)delete S.religioes}}
{const own=f=>{const L=relL().slice();if(f(L)===false)return;S.religioes=L;commit()},wrap=(k,g)=>{const o=A[k];A[k]=function(d){return d.k==='religioes'?g(d):o.apply(this,arguments)}};
 wrap('ladd',()=>{const v=$('#add_religioes').value.trim();if(v)own(L=>L.some(x=>nrmG(x)===nrmG(v))?(toast('Já está na lista.'),false):L.push(v))});
 wrap('lmv',d=>own(L=>{const i=+d.i,j=i+ +d.d;if(j<0||j>=L.length)return false;[L[i],L[j]]=[L[j],L[i]]}));
 wrap('ldel',d=>ask('Remover este item da lista? Quem já usa esse nome continua como está.',()=>own(L=>{L.splice(+d.i,1)})));
 wrap('lren',d=>{const old=relL()[+d.i];openForm({title:'Renomear',defs:[{k:'n',label:'Novo nome',type:'text',full:1}],vals:{n:old},save:v=>{const n=v.n.trim();if(!n||n===old)return;(S.campo||[]).forEach(c=>['religiao','transfundo'].forEach(k=>{if(c[k]===old)c[k]=n}));own(L=>{const i=L.indexOf(old);if(i>=0)L[i]=n})}})})}

/* ---------- 17.6 · assuntos para retomar que se repetem ----------
   a.rep = de quanto em quanto tempo o assunto volta à tarefa Manter contato. Sem ela, 60 dias, como antes. */
const asPer=r=>{const n=+r.n||1;return{daily:n,weekdays:1,weekly:7*n/Math.max(1,(r.days||[]).length),monthly:30*n,yearly:365*n,nth:30*n}[r.k]||60};
function asDue(a,d){if(a.de&&a.de>d)return false;if(!a.last)return true;if(!a.rep)return a.last<=addDI(d,-60);
 /* usado pouco antes da data marcada: conta como aquela vez */
 return a.last<=addDI(d,-Math.ceil(asPer(a.rep)/2))&&repDates(a.rep,a.de||a.d||a.last,addDI(a.last,1),d).length>0}
window.asOpen=function(c,date){const d=date>TODAY?date:TODAY,rk=a=>a.rep?0:a.last?2:1;return(c.assuntos||[]).filter(a=>a.q&&!asRes(a)&&asDue(a,d)).sort((a,b)=>rk(a)-rk(b)||String(a.last||'').localeCompare(String(b.last||''))||String(b.d||'').localeCompare(String(a.d||'')))};
const asRepL=r=>r?repLabel(r)+(r.until?', até '+fd(r.until):''):'',AS_DEF='Padrão: volta depois de 60 dias';
const repK=r=>r?JSON.stringify(Object.keys(r).sort().map(k=>[k,r[k]])):'';
const asRepH=h=>h.replace('>Não repete<','>'+AS_DEF+'<');
const mtAsB=(i,n)=>`<div class="mtl"><small>Repetir</small><button type="button" class="btn ghost sm mtrb" data-a="mtRep" data-i="${n}">${i.rep?'↻ '+esc(asRepL(i.rep)):'Depois de 60 dias'} ▾</button>${i.rbad?`<div class="sml mtw">Não entendi “${esc(i.rbad)}”. Toque para escolher.</div>`:''}</div>`;
{const _r=A.mtRep;A.mtRep=function(d){const i=U.mt&&U.mt.it[+d.i],r=_r.apply(this,arguments);if(!i||i.k!=='a')return r;const f=$('#dlg form');if(!f)return r;const d0=f.elements.f_date.value,o=f.elements.rp.options[0];
 o.textContent=AS_DEF;f.querySelector('.fld label').textContent='Retomar a partir de';f.querySelector('.repB').insertAdjacentHTML('beforeend','<div class="sml mut" style="margin-top:6px">O assunto volta na tarefa de Manter contato mais próxima. Não cria uma tarefa separada.</div>');
 f.onsubmit=e=>{e.preventDefault();const dt=f.elements.f_date.value||TODAY,x=readRep(f,dt);i.rep=x;i.te=1;i.rbad='';if(x)i.v.date=repFirst(x,dt);else if(dt!==d0)i.v.date=dt;i.on=true;closeD();mtSheet()};return r}}
A.asEd=d=>{const c=cById(d.c);if(!c)return;const a=d.id&&(c.assuntos||[]).find(x=>x.id===d.id);
 openForm({title:a?'Editar assunto':'Novo assunto para retomar',vals:a?Object.assign({},a,{date:a.de}):{},defs:[{k:'t',label:'Assunto',type:'text',full:1},{k:'q',label:'Pergunta pronta, como você escreveria',type:'text',full:1},{k:'x',label:'Contexto (só para você)',type:'text',full:1},{k:'date',label:'Retomar a partir de (opcional)',type:'date'},{k:'res',label:'Reservado: nunca usar em mensagem',type:'check'}],extra:asRepH(repEd(a&&a.rep||null)),
  save:(v,f)=>{if(!v.t.trim()&&!v.q.trim()){toast('Escreva o assunto.');return}v.t=v.t.trim()||v.q.trim();let r=readRep(f,v.date||TODAY);const same=a&&repK(r)===repK(a.rep);if(same)r=a.rep;v.de=r&&!(same&&(v.date||'')===(a.de||''))?repFirst(r,v.date||TODAY):v.date||'';delete v.date;
   if(a){Object.assign(a,v);if(r)a.rep=r;else delete a.rep}else c.assuntos=(c.assuntos||[]).concat([Object.assign({id:uid(),last:'',d:''},v,r?{rep:r}:{})]);commit()},
  del:a?()=>{c.assuntos=c.assuntos.filter(x=>x.id!==a.id);commit()}:null});
 const f=$('#frm');['rp','rpu','rpo'].forEach(n=>{if(f.elements[n])f.elements[n].onchange=()=>repToggle(f)});repToggle(f)};

{const st=document.createElement('style');st.textContent=`
.kpi.lnk{text-align:center}
.nav .nlock{display:none}@media(min-width:900px){.nav .nlock{display:flex;margin-top:auto}header.top>[data-a=lock]{display:none}}
.hli .hdt{font-weight:700;text-align:right;flex:none}.hdet{padding:4px 6px 14px;border-bottom:1px solid var(--line)}
.ttb .hvf{flex-wrap:wrap;grid-column:1/-1}@media(min-width:700px){.ttb:has(.hvf){grid-template-columns:minmax(140px,1fr) auto}}.hf2{margin-bottom:8px;flex-wrap:nowrap}.hf2 select{flex:1;min-width:0}@media(min-width:700px){.hf2 select{flex:0 1 220px}.ttb.tt2{grid-template-columns:minmax(140px,1fr) auto}}
@media(max-width:480px){.hli .hdt{max-width:62px}}
.adrn{margin-top:4px;color:#3f7f5c;font-weight:600}.adrn .ic{width:12px;height:12px;vertical-align:-1px}.adrn .lnk{font-size:12.5px;padding:2px 0;text-decoration:underline}
`;document.head.appendChild(st)}
/* ================= ATUALIZAÇÃO 4.4 (a 17.6 equivale à 4.3) ================= */
/* ---------- 4.4 · ordenar tarefas no Início e em Agenda › Tarefas ----------
   A escolha fica só neste aparelho. O que não tem o valor vai para o fim, nos dois sentidos. */
const ORD_K=[['nome','A a Z','Z a A'],['data','Data'],['uf','Estado'],['fase','Status']];
const ordSt=k=>{const o=devGet(k,null);return o&&ORD_K.some(x=>x[0]===o.k)?{k:o.k,d:o.d===-1?-1:1}:{k:'data',d:1}};
const ordLab=(x,o)=>x[0]!==o.k?x[1]:x[2]?(o.d<0?x[2]:x[1]):x[1]+(o.d<0?' ↓':' ↑');
const ufOf=c=>{const s=entState(c);return s.length===2?s.toUpperCase():UFNAME[noAcc(s)]||s};
function ordT(L,key){
 const o=ordSt(key),dt=t=>t.date+(t.time||''),M=new Map(),cmp=(a,b)=>typeof a==='number'?a-b:a.localeCompare(b,'pt',{sensitivity:'base'});
 const of=c=>!c?'':o.k==='nome'?nmS(c).trim():o.k==='uf'?ufOf(c):tiposOf(c).length||phOf(c)?phIdx(c):'';
 const val=t=>{if(o.k==='data')return t.date?dt(t):'';const id=t.contactId||'';if(!M.has(id))M.set(id,of(id&&cById(id)));return M.get(id)};
 const V=new Map(L.map(t=>[t,val(t)]));
 return L.sort((a,b)=>{const x=V.get(a),y=V.get(b);if(x===''||y==='')return (x===''?1:0)-(y===''?1:0)||cmp(dt(a),dt(b));return cmp(x,y)*o.d||cmp(dt(a),dt(b))})}
const ORD_I='<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 4v16M3.5 16.5 7 20l3.5-3.5M17 20V4M13.5 7.5 17 4l3.5 3.5"/></svg>';
function ordBtn(k,tx){const o=ordSt(k),l=ordLab(ORD_K.find(x=>x[0]===o.k),o),op=U.ordO===k;
 return `<button type="button" class="${tx?'btn ghost sm':'ib sm'} ordb" data-a="ordOpen" data-k="${k}" aria-expanded="${op}" title="Ordenar" aria-label="Ordenar tarefas. Agora: ${l}">${ORD_I}${tx?' '+l:''}</button>`}
function ordBar(k){if(U.ordO!==k)return '';const o=ordSt(k);
 return `<div class="row ordbar" role="group" aria-label="Ordenar por">${ORD_K.map(x=>`<button type="button" class="chip chipb${x[0]===o.k?' on':''}" style="--c:var(--sky)" aria-pressed="${x[0]===o.k}" data-a="ordSet" data-k="${k}" data-o="${x[0]}">${ordLab(x,o)}</button>`).join('')}</div>`}
Object.assign(A,{
 ordOpen(d){U.ordO=U.ordO===d.k?'':d.k;render()},
 ordSet(d){const o=ordSt(d.k);devSet(d.k,{k:d.o,d:o.k===d.o?-o.d:1});render()},
 hAll(d){U.hall=U.hall===d.d?'':d.d;render()}});

/* ---------- 4.4 · concluir com um toque em Agenda › Tarefas ---------- */
const listBack=()=>{if(innerWidth<900&&U.tkY!=null)scrollTo(0,U.tkY)};
{const _o=A.taskOpen,_b=A.tback;
 A.taskOpen=function(){if(!U.tsel)U.tkY=scrollY;return _o.apply(this,arguments)};
 A.tback=function(){_b.apply(this,arguments);listBack()}}
A.taskDone1=d=>{const t=S.tasks.find(x=>x.id===d.id),el=$('#tdesc'),n=new Date();if(!t||t.done)return;
 if(el)Object.assign(t,tkDiff(t,{title:tkS(t).title,desc:el.value,msg:($('#tmsg')||{value:tkMsg(t)}).value}));
 U.tsel=null;U.rtDone=1;
 try{finishTask(t,{date:iso(n),time:z(n.getHours())+':'+z(n.getMinutes()),ini:'',fim:'',narr:''})}finally{U.rtDone=0}
 listBack()};
/* tarefa concluída: só leitura e "Editar", que abre o relato e a data */
function donePanel(t){
 return `<div class="card"><button class="btn ghost sm back" data-a="tback" style="margin-bottom:8px">${ic('chev')} Voltar</button><h3 style="margin:0 0 2px;overflow-wrap:anywhere">${esc(tkTitle(t))}</h3><div style="margin-bottom:8px">${nmLink(t.contactId)}</div>
 <div class="kv"><div><small>Feito em</small>${fd(t.doneDate||t.date)} ${esc(t.doneTime||'')}</div><div><small>Frente</small>${esc(frOf(t).name)}</div><div><small>Responsável</small>${esc(t.resp||'—')}</div><div><small>Canal</small>${esc(t.type||'—')}</div></div>${tkBody(t)}
 <div class="row" style="margin-top:10px"><span class="grow"></span><button class="btn" data-a="editTask" data-id="${t.id}">${ic('edit')} Editar</button></div></div>`}
const DONE_TT='Editar tarefa concluída';ANX_T.push(DONE_TT);
function doneEdit(t,keep){
 const H=S.history.filter(h=>h.fromTask===t.id),h=H[0],nl=s=>String(s||'').replace(/\r\n?/g,'\n'),d0=t.doneDate||t.date,r0=(h&&h.desc)||'';
 U.tdCur=t.id;
 openForm({title:DONE_TT,saveLabel:'Salvar',vals:keep||{date:d0,time:t.doneTime||'',ini:t.realIni||'',fim:t.realFim||'',narr:r0,att:(h&&h.att)||t.att||[]},
  defs:[{k:'date',label:'Data em que foi feito (obrigatória)',type:'date'},{k:'time',label:'Hora',type:'time'},{k:'ini',label:'Início real (opcional)',type:'time'},{k:'fim',label:'Término real (opcional)',type:'time'},{k:'narr',label:'Relato (sem limite: cole aqui a conversa ou o texto do encontro)',type:'textarea',full:1,rows:10}],
  extra:`<div class="note" id="tdInfo" style="margin-top:8px"></div><div class="row" style="margin-top:8px"><button type="button" class="btn ghost sm" data-a="doneAll" data-id="${t.id}">Mudar título, canal e outros dados</button></div>`,
  save:v=>{if(!v.date){toast('A data é obrigatória.');setTimeout(()=>doneEdit(t,v),150);return}
   const c=cById(t.contactId),a=t.sa&&c&&(c.assuntos||[]).find(x=>x.id===t.sa);if(a&&a.last===t.doneDate)a.last=v.date;
   const tm=v.time||v.fim||'',ch=nl(v.narr)!==nl(r0),at=v.att||[],on=new Set(at.map(x=>x.id)),had=new Set(((h&&h.att)||t.att||[]).map(x=>x.id));
   t.doneDate=v.date;t.doneTime=tm;if(v.ini)t.realIni=v.ini;else delete t.realIni;if(v.fim)t.realFim=v.fim;else delete t.realFim;
   if(t.att)t.att=t.att.filter(x=>!had.has(x.id)||on.has(x.id));
   H.forEach(x=>{x.date=v.date;x.time=tm;x.realIni=v.ini||'';x.realFim=v.fim||''});
   if(h){if(ch)h.desc=v.narr;if(at.length)h.att=at;else delete h.att}
   else if(v.narr.trim()||at.length){const m=modoByType(t.type),n={id:uid(),title:tkTitle(t),frente:t.frente||'',contactId:t.contactId||'',date:v.date,time:tm,type:t.type,purpose:t.purpose||'',by:t.resp||me(),desc:v.narr.trim()?v.narr:tkHist(t),result:'Concluído',fromTask:t.id,modo:m,presencial:m==='presencial',realIni:v.ini||'',realFim:v.fim||''};if(at.length)n.att=at;S.history.push(n)}
   commit();toast('Salvo')},
  del:()=>{}});
 setTimeout(tdRefresh,0)}
A.doneAll=d=>{closeM();taskForm(d.id,{__all:1})};
{const _tf=window.taskForm;window.taskForm=function(id,preset){
 const p=preset||{},t=id&&S.tasks.find(x=>x.id===id),r=t&&t.done&&!p.__all&&!p.__v?doneEdit(t):_tf(id,p),b=t&&$('#fdel');
 if(b)b.onclick=()=>askDelTask(t,()=>{if(U.tsel===t.id)U.tsel=null;closeM();render()});
 return r}}

/* ---------- 4.4 · excluir qualquer atividade que se repete ----------
   Contato regular: c.freq.skip guarda as datas excluídas (valem enquanto o intervalo e o início forem os mesmos, c.freq.skK).
   Aniversário: c.bdx[lembrete]={v:data do aniversário,d:'*' (nunca mais) ou até que dia não criar}. Mudar a data do aniversário na ficha religa. */
const DEL_T=[['this','Só esta'],['next','Esta e as seguintes'],['all','Todas']],DEL_E=[['this','Só este'],['next','Este e os seguintes'],['all','Todos']];
const dGap=(a,b)=>Math.abs((new Date(a+'T12:00')-new Date(b+'T12:00'))/864e5);
const fqStep=f=>{const n=Math.max(1,+f.n||1);return f.unit==='dias'?n:f.unit==='semanas'?7*n:Math.round(30.4*n)};
const fqSig=f=>[+f.n||1,f.unit||'',f.start||''].join('|');
const fqSkips=f=>f&&Array.isArray(f.skip)&&f.skK===fqSig(f)?f.skip:[];
/* cada data excluída tira do novo plano o contato mais próximo dela, mesmo que o Balancear mude o dia */
{const _p=window.planDates;window.planDates=function(c){
 const ds=_p.apply(this,arguments),sk=fqSkips(c.freq);if(!sk.length)return ds;const lim=.75*fqStep(c.freq);
 sk.slice().sort().forEach(s=>{let b=-1;ds.forEach((d,i)=>{const g=dGap(d,s);if(g<=lim&&(b<0||g<dGap(ds[b],s)))b=i});if(b>=0)ds.splice(b,1)});
 return ds}}
const bdDay=(v,au,y)=>addDI(y+'-'+v.slice(5),+(au&&au.off)||0);
const bdOff=(c,key,v)=>{const x=c.bdx&&c.bdx[key];return x&&x.v===v?x.d:''};
const bdKind=t=>String(t.auto||'').startsWith('bday:')?t.auto.slice(5):'';
/* de qual lembrete de aniversário a tarefa veio */
function bdKeys(t){const k=bdKind(t),m=/:\d{4}-\d{2}-\d{2}(:.+)?$/.exec(t.id);if(m&&t.id.startsWith('bd:'))return[k+(m[1]||'')];
 const L=autosOf(k),f=L.filter(a=>(a.type||'Ligar')===t.type&&(a.purpose||'Parabenizar')===t.purpose);return L.length?(f.length?f:L).map(a=>k+auSuf(a)):[k]}
const fqAll=id=>S.tasks.filter(x=>x.contactId===id&&x.auto==='freq'&&!x.done);
function repKind(t){if(!t)return '';if(serOf(t))return 'ser';const c=cById(t.contactId);
 if(t.auto==='freq')return (c&&c.freq&&c.freq.mode)||fqAll(t.contactId).some(x=>x!==t)?'freq':'';
 const k=bdKind(t);if(k&&c&&c[k])return 'bday';
 return t.rec?'rec':''}
function freqDel(t,c,sc){
 const f=c&&c.freq,keep=x=>x.id!==t.id&&!(x.contactId===t.contactId&&x.auto==='freq'&&!x.done&&(sc==='all'||(sc==='next'&&x.date>=t.date)));
 S.tasks=S.tasks.filter(keep);if(!f)return;
 if(sc==='this'){if(t.done)return;const sk=fqSkips(f);f.skip=sk.includes(t.date)?sk:sk.concat([t.date]);f.skK=fqSig(f);if(!(S.sync&&S.sync.on&&!S.sync.primary))extendFreq(c);return}
 const left=sc==='next'?fqAll(t.contactId).map(x=>x.date).sort():[];
 if(left.length){f.ends='on';f.endDate=left.pop()}else delete c.freq}
function bdDel(t,c,sc){
 const k=bdKind(t),v=c[k],K=bdKeys(t),mine=x=>x.contactId===t.contactId&&x.auto===t.auto&&!x.done&&bdKeys(x).some(y=>K.includes(y)),B=Object.assign({},c.bdx);
 if(sc!=='this'){S.tasks=S.tasks.filter(x=>x.id!==t.id&&!(mine(x)&&(sc==='all'||x.date>=t.date)));K.forEach(y=>{B[y]={v,d:'*'}});c.bdx=B;return}
 S.tasks=S.tasks.filter(x=>x.id!==t.id);if(t.done)return;
 const au=(S.autos||[]).find(a=>k+auSuf(a)===K[0]&&a.trig===k);let y=+t.date.slice(0,4),d=bdDay(v,au,y);while(d<=t.date||dGap(d,t.date)<180)d=bdDay(v,au,++y);
 K.forEach(q=>{B[q]={v,d:addDI(d,-1)}});c.bdx=B;
 if(!S.tasks.some(x=>mine(x)&&x.date>t.date)){const n=PJ(t);delete n.u;addAuto(Object.assign(n,{id:'bd:'+c.id+':'+k+':'+d+K[0].slice(k.length),date:d}))}}
function recDel(t,sc){
 const sib=x=>x.rec===t.rec&&!x.done&&!x.ser&&x.contactId===t.contactId&&tkTitle(x)===tkTitle(t);
 S.tasks=S.tasks.filter(x=>x.id!==t.id&&!(sc!=='this'&&sib(x)&&(sc==='all'||x.date>=t.date)));if(sc!=='this'||t.done)return;
 const n=PJ(t),d=new Date(t.date+'T12:00');t.rec==='Semanal'?d.setDate(d.getDate()+7):t.rec==='Mensal'?d.setMonth(d.getMonth()+1):d.setFullYear(d.getFullYear()+1);
 delete n.u;S.tasks.push(Object.assign(n,{id:uid(),date:iso(d)}))}
window.askDelTask=function(t,after){
 const kd=repKind(t);
 if(kd==='ser'){delSeries17('t',t,serOf(t),after);return}
 if(!kd){ask('Apagar esta tarefa?',()=>{rmTask(t.id);commit();after&&after()});return}
 askScope({freq:'Apagar contato regular',bday:'Apagar lembrete de aniversário',rec:'Apagar tarefa que se repete'}[kd],DEL_T,sc=>{
  const c=cById(t.contactId);undoPoint();if(c)U.undoS.c={id:c.id,freq:c.freq?PJ(c.freq):null,bdx:c.bdx?PJ(c.bdx):null};
  kd==='freq'?freqDel(t,c,sc):kd==='bday'?bdDel(t,c,sc):recDel(t,sc);
  commit();toastUndo(kd==='freq'&&c&&!c.freq?'Contato regular encerrado':'Apagado');after&&after()})};
A.delTask=d=>{const t=S.tasks.find(x=>x.id===d.id);if(!t)return;askDelTask(t,()=>{const s=U.tsel===t.id;if(s)U.tsel=null;closeM();render();if(s)listBack()})};
{const _u=A.doUndo;A.doUndo=function(){const x=U.undoS&&U.undoS.c,c=x&&cById(x.id);if(c)['freq','bdx'].forEach(k=>{if(x[k])c[k]=x[k];else delete c[k]});return _u.apply(this,arguments)}}
{const st=document.createElement('style');st.textContent=`
.ordh{justify-content:space-between;flex-wrap:nowrap;margin-bottom:6px}.ordh h3{margin:0}.ordb{flex:none}.ordb .ic{width:17px;height:17px}
.ordbar{gap:6px;margin:2px 0 8px}.hday .ordbar{justify-content:center}.ordbar .chip{min-height:34px;padding:6px 12px}
`;document.head.appendChild(st)}

/* ================= ATUALIZAÇÃO 4.5 ================= */
/* ---------- 4.5 · duas pessoas de mesmo nome num cadastro só: separar ----------
   Nada é separado sozinho. O cadastro atual guarda tudo; o novo recebe só a ligação com esta família. */
/* pais agrupados por casal */
function parGroups(k){const P=parentsOf(k),G=[];P.forEach(p=>{const s=spOf(p),g=s&&G.find(x=>x.includes(s));g?g.push(p):G.push([p])});return G}
const mixKey=k=>parentsOf(k).map(p=>p.id).sort().join('|');
function kinMixBox(c){let L=[];try{L=[c,...kidsOf(c)].filter(k=>parentsOf(k).length>2&&parGroups(k).length>1&&k.kmp!==mixKey(k))}catch(e){}
 return L.map(k=>{const G=parGroups(k),nm=g=>joinE(g.map(nmS));return `<div class="note kbad" style="margin-top:12px">${ic('users')} <b>${esc(nmS(k))}</b> aparece em mais de uma família: ${esc(G.map(nm).join('; '))}. São duas pessoas com o mesmo nome?<div class="row" style="margin-top:8px;flex-wrap:wrap">${G.map(g=>btn('famSplit','Separar a de '+esc(nm(g)),`data-id="${esc(g[0].id)}" data-k="${esc(k.id)}"`,'soft sm')).join('')}${btn('famMixOk','É a mesma pessoa',`data-k="${esc(k.id)}"`,'ghost sm')}</div></div>`}).join('')}
A.famMixOk=d=>{const k=pById(d.k);if(!k)return;k.kmp=mixKey(k);commit();toast('Certo. Não pergunto de novo.')};
/* parentesco de k para o, lido dos dois lados; vazio = não há ligação */
function tieOf(o,k){const m=(o.fam||[]).find(x=>x.pid===k.id);if(m)return m.rel||'Outro';const x=(k.fam||[]).find(y=>y.pid===o.id);return x?(isPar(x)?'Filho(a)':REL_INV[x.rel]||'Outro'):''}
/* quem desta família está ligado a k: a pessoa, o cônjuge, os outros filhos e os avós */
function splitSide(c,k){const s=spOf(c);return [...new Set([c,s,...kidsOf(c),...parentsOf(c),...(s?parentsOf(s):[])])].filter(o=>o&&o!==k&&(o===c||spOf(k)!==o)&&tieOf(o,k))}
function splitDo(c,k,v){return wIn(c.id,()=>{
 const L=splitSide(c,k).map(o=>({o,rel:tieOf(o,k)})),nome=String(v.nome||'').trim()||k.nome,an=v.an==='velho'?'':k.aniv||'',n=kinNew(c,nome,an);n.fam=[];
 L.forEach(({o,rel})=>{o.fam=Array.isArray(o.fam)?o.fam:[];const i=o.fam.findIndex(m=>m.pid===k.id),ec=i>=0&&o.fam[i].ec!=='Casado(a)'&&o.fam[i].ec||'',m={id:uid(),nome,rel,aniv:an,ec,sp:'',cas:'',pid:n.id};
  o.fam=i>=0?o.fam.map((x,j)=>j===i?m:x).filter(x=>x.pid!==k.id):o.fam.concat([m]);if(Array.isArray(k.fam))k.fam=k.fam.filter(x=>x.pid!==o.id);
  n.fam.push({id:uid(),nome:o.nome,rel:relInv(m,o),aniv:'',pid:o.id})});
 if(v.ft&&v.ft!=='velho'&&(k.fotos||[]).length){n.fotos=[k.fotos[0]];if((k.fotoOr||[])[0])n.fotoOr=[k.fotoOr[0]];if(v.ft==='novo'){k.fotos=k.fotos.slice(1);if(k.fotoOr)k.fotoOr=k.fotoOr.slice(1)}}
 if(v.an==='novo'&&k.aniv){k.aniv='';W.contacts.forEach(x=>(x.fam||[]).forEach(m=>{if(m.pid===k.id)m.aniv=''}));const s=spOf(k);if(s)s.anivConjuge=''}
 KIN=null;[k,n].forEach(x=>{try{syncDates(x)}catch(e){console.error(e)}});return n})}
A.famSplit=d=>{const c=pById(d.id),k=pById(d.k);if(!c||!k)return;const L=splitSide(c,k);if(!L.length)return;
 const pai=L.filter(o=>o===c||o===spOf(c)),fam=joinE(pai.map(nmS)),out=parentsOf(k).filter(p=>!L.includes(p)),s=spOf(k),K=kidsOf(k),fica=['tarefas, histórico, ofertas, notas e fotos'].concat(s?['o cônjuge ('+nmS(s)+')']:[],K.length?['os filhos ('+joinE(K.map(nmS))+')']:[],out.length?['os pais '+joinE(out.map(nmS))]:[]),
  se=(n,l,o)=>`<div class="fld full" style="margin-top:10px"><label for="sp_${n}">${l}</label><select id="sp_${n}">${o.map(x=>`<option value="${x[0]}">${esc(x[1])}</option>`).join('')}</select></div>`,D=$('#dlg');
 D.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>Separar ${esc(nmS(k))} em dois cadastros</b></div>
 <p class="sml">Crio um cadastro novo, ligado à família de <b>${esc(fam)}</b>. O cadastro atual continua existindo e fica com ${esc(joinE(fica))}.</p>
 <div class="fld full"><label for="sp_nome">Nome no cadastro novo</label><input type="text" id="sp_nome" autocomplete="off" value="${esc(k.nome)}"></div>
 ${k.aniv?se('an','De quem é o aniversário '+esc(noYear(k.aniv)?fdm(k.aniv):fd(k.aniv))+'?',[['dois','Não sei: deixar nos dois e conferir depois'],['novo','Do cadastro novo (família de '+fam+')'],['velho','Do cadastro atual']]):''}
 ${(k.fotos||[]).length?se('ft','De quem é a foto principal?',[['velho','Do cadastro atual'],['novo','Do cadastro novo'],['dois','Deixar nos dois']]):''}
 <div class="sh-f"><span class="sp"></span><button type="button" class="btn ghost" data-a="closeD">Cancelar</button><button type="button" class="btn" id="sp_ok">Separar</button></div></div>`;D.classList.add('on');
 $('#sp_ok').onclick=()=>{const g=n=>{const e=$('#sp_'+n);return e?e.value:''},n=splitDo(c,k,{nome:g('nome'),an:g('an'),ft:g('ft')});closeD();commit();toast('Separado. '+n.nome+' agora tem cadastro próprio na família de '+fam+'.')}};
{const st=document.createElement('style');st.textContent='.fspl{display:block;font-size:12px;margin-top:3px;padding:2px 0}.fst b{font-weight:800}';document.head.appendChild(st)}
