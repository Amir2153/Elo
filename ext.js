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
 const fase1=(S.phases.filter(p=>!p.partner).pop()||{}).id;
 S.contacts.concat(S.churches).forEach(c=>{
  if(!Array.isArray(c.tipos)){const t=tiposOf(c);c.tipos=t;if(t.length&&fase1)c.fase=fase1}
  if(!c.parceiroDesde&&c.proxPedidoData)c.parceiroDesde=c.proxPedidoData;
  if(c.informe===undefined&&c.newsletter)c.informe='E-mail'})}

/* ---------- utilidades ---------- */
function viaCh(c){return c&&c.via==='Parceria via igreja'&&c.viaIgrejaId?chById(c.viaIgrejaId):null}
const isFinPh=id=>/financ/i.test((S.phases.find(p=>p.id===id)||{}).name||'');
const MONEYK=['promessaValor','promessaFreq','recebimento','debito'];
const ctxChurch=()=>U.view==='contatos'&&U.sub.contatos==='igrejas'&&U.chid&&chById(U.chid);
const ctxEnt=()=>ctxChurch()||S.contacts.find(c=>c.id===U.cid);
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
 if(d.type==='multi')return tipoNames(c).join(', ');
 if(d.type==='check')return v?'Sim':'Não';
 if(v===''||v==null)return '';
 if(d.type==='date')return fd(v);
 if(d.money)return R$(v);
 if(d.type==='select'){const o=optList(d).find(x=>x.v==v);return o?o.l:(d.src?'':String(v))}
 return String(v)}
function fval(d,c){
 if(d.type==='multi'){const t=tiposOf(c);return t.length?t.map(id=>{const i=S.phases.findIndex(p=>p.id===id);return chip(S.phases[i].name,pc(i))}).join(' '):'<span class="mut">—</span>'}
 const v=c[d.k];
 if(d.type==='check')return v?'Sim':'Não';
 if(v===''||v==null)return '<span class="mut">—</span>';
 return esc(ftxt(d,c))}
function fieldsView(tab,c){
 const ch=isCh(c),fs=(ch?S.fieldsIgr:S.fields)[tab]||[],partner=isPartner(c);
 const vc=viaCh(c);const list=fs.filter(f=>f.vis!==false&&f.k!=='tipos'&&!(f.prospect&&partner)&&!(vc&&!['via','viaIgrejaId','informe'].includes(f.k))&&!(f.k==='viaIgrejaId'&&!vc));
 return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="mut sml">Os campos desta aba podem ser mudados em Configurações.</span>${btn('editTab',ic('edit')+' Editar','data-t="'+tab+'"','soft sm')}</div>${blkHtml(tab,list,d=>`<div><small>${esc(d.label)}</small>${fval(d,c)}</div>`)}${tab==='familia'?famExtra(c):''}`}

/* ---------- parceria: fases exclusivas + vários tipos ---------- */
function tParceria(c){
 const fases=S.phases.filter(p=>!p.partner),tipos=S.phases.filter(p=>p.partner),t=tiposOf(c);
 return `<h3 style="margin-bottom:6px">Situação do contato</h3><div class="sml mut" style="margin-bottom:6px">Só uma por vez. Escolher uma delas desmarca os tipos de parceria.</div>
 <div class="steps">${fases.map(p=>{const i=S.phases.indexOf(p);return `<button class="step ${!t.length&&c.fase===p.id?'on':''}" style="--c:${pc(i)}" data-a="setPhase" data-id="${p.id}">${esc(p.name)}</button>`}).join('')}</div>
 <h3 style="margin:14px 0 6px">Tipos de parceria</h3><div class="sml mut" style="margin-bottom:6px">Marque todos os que valem para ${isCh(c)?'esta igreja':'este parceiro'}.</div>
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
function giftPanel(c){
 const st=U.gr[c.id]||(U.gr[c.id]={r:'6',from:addD(-90),to:TODAY});
 const ids=new Set([c.id].concat(isCh(c)?S.contacts.filter(p=>viaCh(p)&&p.viaIgrejaId===c.id).map(p=>p.id):[]));
 const gs=S.gifts.filter(g=>ids.has(g.contactId)).sort((a,b)=>b.date.localeCompare(a.date));
 const cur=TODAY.slice(0,7);let chart='',per=[],title='';
 if(['3','6','12'].includes(st.r)){
  const n=+st.r,ms=Array.from({length:n},(_,i)=>ymAdd(cur,i-n+1));
  chart=bars(ms.map(m=>({l:ymLab(m),v:sumG(gs.filter(g=>ymOf(g.date)===m)),c:'#A8D5BA'})),{h:120,fmt:v=>v?Math.round(v):''});
  per=gs.filter(g=>ymOf(g.date)>=ms[0]);title='nos últimos '+n+' meses'}
 else if(st.r==='all'){
  if(!gs.length)chart=empty('Nenhuma oferta registrada.');
  else{const first=gs[gs.length-1].date.slice(0,7),ms=[];for(let m=first;m<=cur;m=ymAdd(m,1))ms.push(m);
   const step=Math.ceil(ms.length/8);
   chart=lines(ms.map((m,i)=>i%step===0||i===ms.length-1?ymLab(m):''),[{vals:ms.map(m=>sumG(gs.filter(g=>ymOf(g.date)===m))),c:'#6FAE8A',area:1}],{h:170,fmt:v=>v})}
  per=gs;title='no período completo'}
 else{
  let a=st.from||addD(-90),b=st.to||TODAY;if(a>b)[a,b]=[b,a];
  per=gs.filter(g=>g.date>=a&&g.date<=b);title='de '+fd(a)+' a '+fd(b);
  const days=Math.round((new Date(b+'T12:00')-new Date(a+'T12:00'))/864e5)+1;
  if(days<=31){const ds=Array.from({length:days},(_,i)=>addDI(a,i)).filter(d=>per.some(g=>g.date===d));chart=ds.length?bars(ds.map(d=>({l:fdm(d),v:sumG(per.filter(g=>g.date===d)),c:'#A8D5BA'})),{h:110,fmt:v=>Math.round(v)}):''}
  else{const ms=[];for(let m=a.slice(0,7);m<=b.slice(0,7);m=ymAdd(m,1))ms.push(m);chart=ms.length<=14?bars(ms.map(m=>({l:ymLab(m),v:sumG(per.filter(g=>ymOf(g.date)===m)),c:'#A8D5BA'})),{h:110,fmt:v=>v?Math.round(v):''}):lines(ms.map((m,i)=>i%Math.ceil(ms.length/8)===0?ymLab(m):''),[{vals:ms.map(m=>sumG(per.filter(g=>ymOf(g.date)===m))),c:'#6FAE8A',area:1}],{h:150})}}
 const opts=[['3','3 meses'],['6','6 meses'],['12','12 meses'],['all','Período completo'],['custom','Personalizado']];
 return `<h3 style="margin:18px 0 6px">${ic('coin')} Ofertas ${isCh(c)?'desta igreja':'deste parceiro'} ${btn('newGift','+ Oferta','data-cid="'+c.id+'"','soft sm')}</h3>
 <div class="row" style="margin-bottom:8px">${opts.map(o=>`<button class="chip chipb ${st.r===o[0]?'on':''}" style="--c:var(--sky)" data-a="grange" data-id="${c.id}" data-r="${o[0]}">${o[1]}</button>`).join('')}</div>
 ${st.r==='custom'?`<div class="fgrid" style="margin-bottom:8px"><div class="fld"><label>De</label><input type="date" data-c="grfrom" data-id="${c.id}" value="${st.from||''}"></div><div class="fld"><label>Até</label><input type="date" data-c="grto" data-id="${c.id}" value="${st.to||''}"></div></div>`:''}
 <div class="note blue" style="margin-bottom:8px">${per.length?`${per.length} oferta(s) ${title}: <b>${R$(sumG(per))}</b>`:`Nenhuma oferta ${title}.`}</div>
 ${chart?`<div style="margin-bottom:8px">${chart}</div>`:''}
 ${advStrip(ids)}<div style="max-height:260px;overflow:auto">${per.slice(0,60).map(g=>giftRow(g,ids.size>1)).join('')}</div>`}

/* ---------- cabeçalho do contato ---------- */
/* (banner "Parceiro desde" já vem de app.js) */

/* ---------- igreja: abas, parceria, histórico em painel ---------- */
const CTABS=[['resumo','Resumo'],['dados','Dados'],['parceria','Parceria'],['tarefas','Tarefas'],['historico','Histórico']];
function churchDetail(ch){
 const people=S.contacts.filter(p=>p.igrejaId===ch.id),reqs=S.requests.filter(r=>r.churchId===ch.id);
 if(!CTABS.some(t=>t[0]===U.ctab))U.ctab='resumo';
 const resumo=()=>`<div class="stack">
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Sociedades internas</h3>${btn('newSociety','+ Sociedade','data-id="'+ch.id+'"','soft sm')}</div>
 <div class="stack">${(ch.societies||[]).map(s=>`<div class="soc"><div class="row" style="justify-content:space-between"><b>${esc(s.name)}</b><span>${ibtn('editSociety','edit','data-id="'+ch.id+'" data-s="'+s.id+'"','Editar sociedade')}</span></div>${s.leaders.some(l=>cById(l))?`<table class="tbl" style="margin:6px 0"><thead><tr><th>Nome</th><th>Cargo</th></tr></thead><tbody>${s.leaders.filter(l=>cById(l)).map(l=>`<tr><td><span class="clk" data-a="selP" data-id="${l}" style="font-weight:800;text-decoration:underline;cursor:pointer">${esc(cById(l).nome)}</span></td><td>${esc((s.roles||{})[l]||'')}</td></tr>`).join('')}</tbody></table>`:'<div class="mut sml" style="margin:8px 0">Sem responsável.</div>'}${btn('newLeader','+ Novo responsável','data-id="'+ch.id+'" data-s="'+s.id+'"','ghost sm')}</div>`).join('')||empty('Nenhuma sociedade cadastrada. Ex.: SAF, UMP, Conselho.')}</div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${ic('flag')} Pedidos desta igreja</h3>${btn('newReq','+ Pedido','data-id="'+ch.id+'"','soft sm')}</div>${reqs.map(r=>reqRow(r,false)).join('')||empty('Nenhum pedido.')}</div>
 <div class="card"><h3>Campanhas</h3>${S.campaigns.map(k=>`<div class="li"><div class="grow"><b>${esc(k.name)}</b><span class="mut sml">${k.sent[ch.id]?'Enviada em '+fd(k.sent[ch.id]):'Ainda não enviada'}</span></div>${btn('toggleSent',k.sent[ch.id]?'Desmarcar':'Marcar enviada','data-k="'+k.id+'" data-id="'+ch.id+'"','soft sm')}</div>`).join('')}</div>
 <div class="card"><h3>${ic('users')} Contatos desta igreja</h3>${people.map(p=>`<div class="li clk" data-a="selP" data-id="${p.id}">${avatar(p)}<div class="grow"><b>${esc(p.nome)}</b></div>${phChip(p)}</div>`).join('')||empty('Nenhum contato ligado a esta igreja.')}<div style="margin-top:8px">${btn('newContact','+ Novo contato nesta igreja','data-ch="'+ch.id+'"','soft sm')}</div></div></div>`;
 const body={resumo,dados:()=>`<div class="card">${fieldsView('basico',ch)}<div style="margin-top:12px">${fieldsView('endereco',ch)}</div></div>`,parceria:()=>`<div class="card">${tParceria(ch)}</div>`,tarefas:()=>`<div class="card">${tTarefas(ch)}</div>`,historico:()=>churchHist(ch)}[U.ctab]();
 return `<div class="stack"><div class="card"><button class="btn ghost sm back" data-a="back" style="margin-bottom:10px">${ic('chev')} Voltar</button>
 <div class="row" style="gap:14px"><div class="av lg" style="--c:var(--lav)">${ic('church')}</div><div style="flex:1"><div class="h2">${esc(ch.name)}</div><div class="mut">${esc([ch.city,ch.state].filter(Boolean).join('/'))}${ch.pastor?' · Pastor '+esc(ch.pastor):''}</div><div class="row" style="margin-top:4px">${phChip(ch)}</div></div>${btn('editChurch',ic('edit')+' Editar','data-id="'+ch.id+'"','soft')}</div>
 ${(ch.parceiroDesde)?`<div class="note" style="margin-top:12px">Parceira desde: ${fd(ch.parceiroDesde)}</div>`:''}
 <div class="tabs" role="tablist">${CTABS.map(t=>`<button class="${U.ctab===t[0]?'on':''}" data-a="ctab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div></div>${body}</div>`}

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
  defs:[{k:'contactId',label:'Parceiro ou igreja',type:'select',src:'contacts'},{k:'by',label:'Quem conversou',type:'select',opts:S.users},{k:'date',label:'Data',type:'date'},{k:'type',label:'Tipo',type:'select',src:'taskTypes'},{k:'qtd',label:'Nº de pessoas contactadas (opcional)',type:'number'},{k:'result',label:'Resultado',type:'select',opts:['Concluído','Atendeu','Não atendeu','Respondido','Enviado','Pendente']},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'O que aconteceu: o que falei, como falei, histórias',type:'textarea',rows:6}],
  save:v=>{if(h)Object.assign(h,v);else S.history.push(Object.assign({id:uid()},v));commit()},
  del:h?()=>{S.history=S.history.filter(x=>x.id!==id);commit()}:null})}

function churchHist(ch){
 const st=U.hr[ch.id]||(U.hr[ch.id]={r:'6'});
 const people=S.contacts.filter(p=>p.igrejaId===ch.id),ids=new Set([ch.id].concat(people.map(p=>p.id)));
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
 <div class="grid2" style="align-items:start"><div class="card"><h3>Interações por mês</h3>${chart}</div><div class="card"><h3>Por tipo de contato</h3>${byType.length?`<div class="row" style="gap:16px">${donut(byType,{center:hs.length+' contatos'})}${legend(byType)}</div>`:empty('Sem registros no período.')}</div>
 <div class="card"><h3>Quem conversou</h3>${byWho.length?hbars(byWho):empty('Sem registros.')}</div><div class="card"><h3>Com quem da igreja</h3>${byP.length?hbars(byP):empty('Sem registros.')}</div></div>
 <div class="card"><h3>Visitas presenciais</h3>${pres.map(h=>histRow(h,true)).join('')}${evs.map(e=>`<div class="li"><div class="av" style="--c:var(--mint);border-radius:14px;font-size:11px;line-height:1.1;text-align:center">${fdm(e.date)}</div><div class="grow"><b>${esc(e.title)}</b><span class="mut sml">${esc(e.kind)} · agenda</span></div></div>`).join('')||''}${!pres.length&&!evs.length?empty('Nenhuma visita presencial no período.'):''}</div>
 <div class="card"><h3>Histórico dos contatos oficiais</h3>${hs.map(h=>histRow(h,true)).join('')||empty('Nada registrado no período.')}</div></div>`}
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
 <div class="card">${sel?`<h3>${ic('church')} ${esc(sel.name)}</h3><div class="mut sml">${esc(sel.address||'')} · ${esc(sel.city)}/${esc(sel.state)}</div><div class="row" style="margin:10px 0">${btn('openChurch','Ver igreja','data-id="'+sel.id+'"','soft sm')}</div>${S.contacts.filter(p=>p.igrejaId===sel.id).map(p=>`<div class="li clk" data-a="selP" data-id="${p.id}">${avatar(p)}<div class="grow"><b>${esc(p.nome)}</b></div>${phChip(p)}</div>`).join('')}`:`<div class="empty">Toque num ponto do mapa para ver os parceiros daquela igreja.</div>`}</div>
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
 <div class="fgrid"><div class="fld"><label>Data da visita</label><input type="date" id="rdate" value="${U.rdate||R?.date||addD(7)}"></div><div class="fld"><label>Ponto de partida</label><select id="rstart">${pts.map(c=>`<option value="${c.id}"${(U.rstart||R?.startId)===c.id?' selected':''}>${esc(c.city)} · ${esc(c.name)}</option>`).join('')}</select></div></div>
 <div style="margin-top:8px">${rfSel(pts)}</div>
 <div class="fld" style="margin-top:8px"><label>Igrejas a visitar (${list.length})</label><div style="max-height:170px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:6px 10px">${list.map(c=>`<label class="chk" style="padding:3px 0"><input type="checkbox" name="rv" value="${c.id}"${(R?.ids||[]).includes(c.id)?' checked':''}> ${esc(c.name)} <span class="mut sml">${esc(c.city)} · ${esc(regionOf(c))}</span></label>`).join('')||'<span class="mut sml">Nenhuma igreja com localização neste filtro.</span>'}</div></div>
 <div class="row" style="margin-top:10px">${btn('rvAll','Marcar todas da lista','','ghost sm')}${btn('rvNone','Limpar','','ghost sm')}${btn('makeRoute',ic('route')+' Montar roteiro')}</div>${body}</div>`}

/* ---------- tabela (igrejas ou pessoas, colunas à escolha, ordenável) ---------- */
function tbCols(ent){
 const fs=(ent==='igrejas'?S.fieldsIgr:S.fields),seen=new Set(),out=[];
 Object.values(fs).forEach(a=>a.forEach(f=>{if(!seen.has(f.k)){seen.add(f.k);out.push(f)}}));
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
 <div class="fld" id="vcw" style="${isIg?'':'display:none'}"><label>Qual igreja?</label><select id="vch">${S.churches.map(c=>`<option value="${c.id}"${c.id===def?' selected':''}>${esc(c.name)} · ${esc(c.city)}</option>`).join('')}</select></div></div>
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
function shrink(file,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,320/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=im.width*k;cv.height=im.height*k;cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);cb(cv.toDataURL('image/jpeg',.72))};im.src=r.result};r.readAsDataURL(file)}

function contactForm(id,preset={},onSaved){
 const c=id?cById(id):null;U.pendFoto=null;
 const extra=`<div id="depBox"></div><div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="geoChurch">${ic('map')} Localizar pelo endereço (para o mapa)</button></div><div class="row" style="margin-top:12px"><label class="btn soft sm" style="cursor:pointer">${ic('camera')} ${c?'Adicionar foto':'Foto do contato'}<input type="file" accept="image/*" hidden id="nfoto"></label><img id="nfprev" alt="" style="display:none;width:56px;height:56px;border-radius:14px;object-fit:cover"></div>`;
 openForm({title:c?'Editar contato':'Novo contato',defs:sectionDefs(['basico','endereco','parceria','familia']),extra,vals:c||Object.assign({fase:(S.phases.find(p=>!p.partner)||{}).id,userStatus:S.userStatuses[0],pais:'Brasil'},preset),
  save:(v,frm)=>{let tg=c;if(c)Object.assign(c,v);else{const n=Object.assign({id:'p'+uid(),fotos:[],groups:[],notas:''},v);S.contacts.push(n);tg=n;U.cid=n.id;U.view='contatos';U.sub.contatos='pessoas';onSaved&&onSaved(n.id)}
   if(!tiposOf(tg).some(isFinPh)){tg.via='';tg.viaIgrejaId=''}else if(tg.via!=='Parceria via igreja')tg.viaIgrejaId='';
   if(tiposOf(tg).length&&!tg.parceiroDesde)tg.parceiroDesde=TODAY;
   if(U.pendFoto){(tg.fotos=tg.fotos||[]).push(U.pendFoto);U.pendFoto=null}
   applyDeps(frm,tg.id);syncDates(tg);commit()},
  del:c?()=>{S.contacts=S.contacts.filter(x=>x.id!==id);S.tasks=S.tasks.filter(t=>t.contactId!==id);S.history=S.history.filter(h=>h.contactId!==id);S.gifts=S.gifts.filter(g=>g.contactId!==id);S.churches.forEach(ch=>ch.societies.forEach(s=>{s.leaders=s.leaders.filter(l=>l!==id);if(s.roles)delete s.roles[id]}));U.cid=null;commit()}:null});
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
 const ch=chById(chId),s=sid?ch.societies.find(x=>x.id===sid):null;
 const rows=(s?s.leaders:[]).map(l=>S.contacts.find(x=>x.id===l)).filter(Boolean);
 const extra=`<div class="fld" style="margin-top:10px"><label>Responsáveis e cargos (arraste ⠿ para ordenar)</label><datalist id="dlCargos">${(S.cargos||[]).map(c=>`<option value="${esc(c)}">`).join('')}</datalist><div id="sfRows">${rows.map(p=>socRow(p,(s.roles||{})[p.id])).join('')}</div>
 <div class="row" style="margin-top:8px"><select id="sfPick" style="flex:1"></select>${btn('sfAdd','+ Adicionar','','soft sm')}</div>
 <div class="row" style="margin-top:6px">${btn('sfNew','Cadastrar pessoa nova agora','','ghost sm')}</div></div>`;
 const fillPick=()=>{const used=new Set([...document.querySelectorAll('#sfRows .drow')].map(r=>r.dataset.id));const a=S.contacts.filter(c=>!used.has(c.id));const mine=a.filter(c=>c.igrejaId===chId),oth=a.filter(c=>c.igrejaId!==chId);
  $('#sfPick').innerHTML='<option value="">— escolher pessoa —</option>'+(mine.length?`<optgroup label="Desta igreja">${mine.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</optgroup>`:'')+(oth.length?`<optgroup label="Outras">${oth.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</optgroup>`:'')};
 U.sfFill=fillPick;U.sfCtx={chId,sid};
 openForm({title:s?'Editar sociedade interna':'Nova sociedade interna',vals:s||{},defs:[{k:'name',label:'Nome (ex.: SAF, UMP, Conselho, Diaconia, Escola Dominical)',type:'text',full:1}],extra,
  save:(v,frm)=>{const st=readSoc(frm);if(s){s.name=v.name;s.leaders=st.leaders;s.roles=st.roles}else ch.societies.push({id:'s'+uid(),name:v.name,leaders:st.leaders,roles:st.roles});commit()},
  del:s?()=>{ch.societies=ch.societies.filter(x=>x.id!==sid);commit()}:null});
 fillPick()}
function readSoc(frm){const leaders=[],roles={};frm.querySelectorAll('#sfRows .drow').forEach(r=>{leaders.push(r.dataset.id);roles[r.dataset.id]=r.querySelector('.cg').value.trim()});return{leaders,roles}}

/* ---------- contas de recebimento + nova aba em Configurações ---------- */
function contasTab(){return `<div class="stack"><div class="note">Cadastre as contas onde as ofertas chegam. Elas aparecem no campo “Recebimento” da aba Parceria. Arraste ⠿ para mudar a ordem.</div>${listEd('Contas de recebimento','accounts','Ex.: Nubank, Bradesco, Itaú, APMT.')}</div>`}
function vConfig(){const cur=U.sub.config||'geral';return `<div class="stack">${seg([['geral','Geral'],['paginas','Páginas'],['contas','Contas'],['seguranca','Segurança'],['sincronia','Sincronia']],cur)}${cur==='paginas'?paginasTab():cur==='contas'?contasTab():cur==='seguranca'?securityTab():cur==='sincronia'?syncTab()+versionCard():vConfigGeral()}</div>`}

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
  save();U.chid=L.chId;U.view='contatos';U.sub.contatos='igrejas';societyForm(L.chId,L.sid);toast('Adicionado. Escreva o cargo e salve.')},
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
 if(el.id==='nfoto'&&el.files[0]){shrink(el.files[0],u=>{U.pendFoto=u;const im=$('#nfprev');if(im){im.src=u;im.style.display=''}});return}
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
 const hits=(ig?S.churches:S.contacts).filter(c=>noAcc(ig?c.name:(c.nome+' '+(c.conjuge||''))).includes(q)).slice(0,6);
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
 const A1=/^\s*\[?(\d{1,4}[\/.\-]\d{1,2}(?:[\/.\-]\d{1,4})?),?\s+(\d{1,2}[:.]\d{2}(?::\d{2})?(?:\s*[APap]\.?[Mm]\.?)?)\]?\s*(?:[-–—]\s*)?([^:\n]{1,60}?):\s?(.*)$/;
 const A2=/^\s*\[?(\d{1,2}[:.]\d{2}(?::\d{2})?(?:\s*[APap]\.?[Mm]\.?)?),?\s+(\d{1,4}[\/.\-]\d{1,2}(?:[\/.\-]\d{1,4})?)\]?\s*(?:[-–—]\s*)?([^:\n]{1,60}?):\s?(.*)$/;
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
  :`<span class="mut sml" style="white-space:pre-wrap">${esc(h.desc||'')}</span>${can?`<button class="btn ghost sm" style="margin-top:6px" data-a="verOrig" data-id="${h.id}">Ver como conversa</button>`:''}`;
 return `<div class="li" style="align-items:flex-start"><div class="av" style="--c:var(--sky);border-radius:14px;font-size:11px;text-align:center;line-height:1.1">${fdm(h.date)}</div><div class="grow"><b style="white-space:normal">${esc(h.type)}${showName?' · '+esc(nameOf(h.contactId)):''} ${h.result?chip(h.result,'var(--mint)'):''}${h.by?chip(h.by,h.by===(S.users||[])[0]?'var(--sky)':'var(--peach)'):''}</b>${body}<div class="row" style="margin-top:4px">${h.purpose?chip(h.purpose,'var(--lav)'):''}${h.campaignId?chip(campName(h.campaignId),'var(--sun)'):''}</div></div>${ibtn('editHist','edit','data-id="'+h.id+'"','Editar registro')}</div>`}

/* --- histórico: caixa Tarefa --- */
function histForm(id,preset={}){
 const h=id?S.history.find(x=>x.id===id):null;
 const base=h?Object.assign({},h):Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],by:me()},preset);const md=h?modoOf(base):(preset.modo||'online');base.modo=md;
 openForm({title:h?'Editar registro':'Registrar histórico',vals:base,
  defs:[{k:'modo',label:'Como foi o contato?',type:'modo'},{k:'contactId',label:'Parceiro ou igreja',type:'select',src:'contacts'},{k:'by',label:'Quem conversou',type:'select',opts:S.users},{k:'date',label:'Data',type:'date'},{k:'type',label:'Tipo',type:'select',src:'taskTypes'},{k:'qtd',label:'Nº de pessoas contactadas (opcional)',type:'number'},{k:'result',label:'Resultado',type:'select',opts:['Concluído','Atendeu','Não atendeu','Respondido','Enviado','Pendente']},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'O que aconteceu: o que falei, como falei, histórias (pode colar a conversa do WhatsApp)',type:'textarea',rows:6},{k:'mkTask',label:'Tarefa',type:'check'}],
  extra:'<div class="sml mut" style="margin-top:6px">Marque “Tarefa” para abrir a tela de Nova tarefa logo depois de salvar. Sem marcar, só fecha.</div>',
  save:v=>{const mk=v.mkTask;delete v.mkTask;const _f=$('#frm'),_p=!!(_f&&_f.elements['f_mPres']&&_f.elements['f_mPres'].checked);v.modo=_p?'presencial':'online';v.presencial=_p;if(h)Object.assign(h,v);else S.history.push(Object.assign({id:uid()},v));commit();
   if(mk)setTimeout(()=>taskForm(null,{contactId:v.contactId,type:v.type,purpose:v.purpose}),0)},
  del:h?()=>{S.history=S.history.filter(x=>x.id!==id);commit()}:null});
 const fr=$('#frm');if(fr)['mOnline','mPres'].forEach(k=>{const e=fr.elements['f_'+k];if(e)e.onchange=()=>{if(e.checked){const o=fr.elements['f_'+(k==='mOnline'?'mPres':'mOnline')];if(o)o.checked=false}}})}

/* --- tarefa com Responsável --- */
function taskForm(id,preset={}){
 const t=id?S.tasks.find(x=>x.id===id):null;
 openForm({title:t?'Editar tarefa':'Nova tarefa',vals:t||Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],rec:'',resp:me()},preset),
  defs:[{k:'contactId',label:'Parceiro (vazio = envio em massa)',type:'select',src:'contacts'},{k:'resp',label:'Responsável',type:'select',src:'responsaveis'},{k:'type',label:'Tipo',type:'select',src:'taskTypes'},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'date',label:'Data',type:'date'},{k:'time',label:'Hora',type:'time'},{k:'rec',label:'Repetir',type:'select',opts:['Semanal','Mensal','Anual']},{k:'desc',label:'Descrição',type:'textarea'}],
  save:v=>{if(t)Object.assign(t,v);else S.tasks.push(Object.assign({id:uid(),done:false},v));commit()},
  del:t?()=>{S.tasks=S.tasks.filter(x=>x.id!==id);commit()}:null})}
function taskRow(t,showName){
 const late=!t.done&&t.date<TODAY;
 return `<div class="li"><button class="chkbox ${t.done?'on':''}" data-a="toggleTask" data-id="${t.id}" aria-label="Concluir">${t.done?ic('check'):''}</button><div class="grow ${t.done?'done':''}"><b>${esc(t.type)}${showName||!t.contactId?' · '+esc(nameOf(t.contactId)):''}</b></div><div style="text-align:right"><div class="sml" style="color:${late?'#B24A62':'var(--mut)'};font-weight:700">${late?'Atrasada ':''}${fdm(t.date)} ${esc(t.time||'')}</div>${t.resp?chip(t.resp,'var(--sky)'):''}${t.purpose?chip(t.purpose,'var(--lav)'):''}${t.rec?chip('↻ '+t.rec,'var(--sun)'):''}</div>${ibtn('editTask','edit','data-id="'+t.id+'"','Editar tarefa')}</div>`}

/* --- grupos de opções --- */
function gruposCards(){
 const lab=new Set();[S.fields,S.fieldsIgr].forEach(F2=>Object.values(F2||{}).forEach(a=>a.forEach(f=>lab.add(nrmG(f.label)))));
 ['Parceiro','Tipo','Propósito','Resultado','Campanha','Forma','Repetir','Responsável','Quem conversou'].forEach(x=>lab.add(nrmG(x)));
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

const BLOCK_TEST=['changePw','backup','backupShare','restoreOpen','doRestoreFresh','syncCreate','syncJoin','syncOff','showPair','syncNow','togglePrimary','enableBio','disableBio','totpSetup','totpOff','trustOn','trustOff','makeRec','revokeRec','restoreRelay'];
const SYS_KEYS=['goal','phases','userStatuses','taskTypes','purposes','contactDays','requestTypes','fields','fieldsIgr','accounts','users','responsaveis','grupos','nos','feriados'];
const DATA_KEYS=['churches','contacts','gifts','tasks','history','events','campaigns','requests','groupsCustom'];
function testBars(on){
 ['tbT','tbB'].forEach(i=>{const e=document.getElementById(i);if(e)e.remove()});
 document.body.classList.toggle('test',on);if(!on)return;
 ['tbT','tbB'].forEach(i=>{const d=document.createElement('div');d.id=i;d.className='tbar '+(i==='tbT'?'t':'b');d.innerHTML='<span class="tsair" data-a="testExit">Sair</span><b>AMBIENTE TESTE</b><span class="tnote">dados de mentira · nada é salvo</span>';document.body.appendChild(d)})}
function enterTest(){
 if(U.test)return;
 const real=S,t=JSON.parse(JSON.stringify(S)),d=demo();
 DATA_KEYS.forEach(k=>t[k]=d[k]);t.sync=newSync();t.security={};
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
const HS=()=>U.hs||(U.hs={v:'out',q:'',r:'all',from:'',to:'',open:{}});
function hInRange(d,st){
 if(st.r==='all')return true;
 if(st.r==='custom')return (!st.from||d>=st.from)&&(!st.to||d<=st.to);
 const x=new Date(TODAY+'T12:00');x.setMonth(x.getMonth()-(+st.r));return d>=iso(x)}
function histBody(h){
 const raw=U.orig&&U.orig[h.id],ch=raw?null:chatHtml(h.desc),can=!!parseChat(h.desc);
 return ch?ch+`<button class="btn ghost sm" style="margin-top:6px" data-a="verOrig" data-id="${h.id}">Ver original</button>`
  :`<div class="mut sml" style="white-space:pre-wrap">${esc(h.desc||'')}</div>${can?`<button class="btn ghost sm" style="margin-top:6px" data-a="verOrig" data-id="${h.id}">Ver como conversa</button>`:''}`}
function snippet(h,q){const t=String(h.desc||'').replace(/\s+/g,' '),k=nrmG(t).indexOf(nrmG(q));if(k<0)return '';const a=Math.max(0,k-35);return `<div class="sml mut" style="margin:2px 0 0 52px">…${esc(t.slice(a,k+q.length+50))}…</div>`}
function histCompact(h,showName,st){
 const open=st.open[h.id];
 return `<div class="hc${open?' open':''}"><div class="hl" data-a="hOpen" data-id="${h.id}"><div class="av" style="--c:var(--sky);border-radius:12px;font-size:11px;text-align:center;line-height:1.1;flex:none">${fdm(h.date)}</div><b class="hlt">${esc(h.type)}${showName?' · '+esc(nameOf(h.contactId)):''}</b>${h.by?chip(h.by,h.by===(S.users||[])[0]?'var(--sky)':'var(--peach)'):''}${h.time?`<span class="sml mut">${esc(h.time)}</span>`:''}<span class="sp"></span>${ic(open?'down':'chev')}</div>${!open&&st.q?snippet(h,st.q):''}
 ${open?`<div class="hbody">${histBody(h)}<div class="row" style="margin-top:6px">${h.result?chip(h.result,'var(--mint)'):''}${h.purpose?chip(h.purpose,'var(--lav)'):''}${h.campaignId?chip(campName(h.campaignId),'var(--sun)'):''}<span class="sp"></span>${btn('editHist',ic('edit')+' Editar','data-id="'+h.id+'"','soft sm')}</div></div>`:''}</div>`}
function histFilter(hs,st){const q=nrmG(st.q);return hs.filter(h=>hInRange(h.date,st)&&(!q||nrmG((h.desc||'')+' '+(h.type||'')+' '+(h.purpose||'')+' '+(h.by||'')+' '+nameOf(h.contactId)).includes(q)))}
const modoByType=ty=>/online|virtual|v[ií]deo|zoom|meet|whats|lig/i.test(ty||'')?'online':(PRESENCIAL.test(ty||'')?'presencial':'online');
const modoOf=h=>h.modo||((h.presencial&&!/online|virtual/i.test(h.type||''))?'presencial':modoByType(h.type));
const isPres=h=>modoOf(h)==='presencial';
function tHistorico(c){
 const st=HS(),all=S.history.filter(h=>h.contactId===c.id).sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
 const f=histFilter(all,st),pres=f.filter(isPres),out=f.filter(h=>!isPres(h)),list=st.v==='pres'?pres:out;
 return `<div class="row" style="justify-content:space-between;margin-bottom:8px"><h3>Histórico com este parceiro</h3>${btn('newHist','Registrar','data-cid="'+c.id+'"','soft sm')}</div>
 <div class="seg" style="margin-bottom:8px"><button class="${st.v==='out'?'on':''}" data-a="hv" data-v="out">Online (${out.length})</button><button class="${st.v==='pres'?'on':''}" data-a="hv" data-v="pres">Presencial (${pres.length})</button></div>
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
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Meus grupos</h3>${btn('newGroup','+ Novo','','soft sm')}</div>${S.groupsCustom.map(g=>{const m=S.contacts.filter(c=>(c.groups||[]).includes(g.id));return `<div class="li"><div class="grow"><b>${esc(g.name)}</b><span class="mut sml">${m.map(x=>esc(x.nome.split(' ')[0])).join(', ')||'Sem membros'}</span></div>${chip(m.length+'', 'var(--lav)')}${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</div>`}).join('')}</div></div>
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
 :sel?`<h3>${ic('church')} ${esc(sel.name)}</h3><div class="mut sml">${esc(sel.address||'')} · ${esc(sel.city)}/${esc(sel.state)}</div><div class="row" style="margin:10px 0">${btn('openChurch','Ver igreja','data-id="'+sel.id+'"','soft sm')}</div>${S.contacts.filter(p=>p.igrejaId===sel.id).map(p=>`<div class="li clk" data-a="selP" data-id="${p.id}">${avatar(p)}<div class="grow"><b>${esc(p.nome)}</b></div>${phChip(p)}</div>`).join('')}`:`<div class="empty">Toque num ponto do mapa para ver os detalhes.</div>`}</div>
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
const APP_VER='Atualização 12',APP_DATE='17/12/2026';
function versionCard(){return `<div class="card" style="margin-top:12px"><h3>Versão do app</h3><div class="row"><b style="font-size:20px">${APP_VER}</b><span class="mut">${APP_DATE}</span></div><div class="sml mut" style="margin:6px 0">É o número da atualização que está rodando neste aparelho agora. Se o número for menor que o da última atualização que você subiu no GitHub, toque em “Atualizar agora”.</div>${btn('forceUpdate','Atualizar agora (baixar arquivos novos)','','soft')}</div>`}

/* --- Editar parceria: via igreja esconde o que não é da pessoa --- */
function tabForm(tab,c){
 const ch=!!chById(c.id);
 let defs=blkDefs(tab,((ch?S.fieldsIgr:S.fields)[tab]||[]).filter(f=>f.vis!==false));
 openForm({title:'Editar '+({basico:'dados básicos',endereco:'endereço',parceria:'parceria',familia:'família'}[tab]),defs,vals:c,save:v=>{Object.assign(c,v);if(!ch)syncDates(c);commit()}});
 if(!ch&&tab==='parceria')viaToggle($('#frm'))}
const MONEYALL=['parceiroDesde','proxPedidoValor','promessaValor','promessaFreq','recebimento','referencia','falecido'];

/* --- Mapa: sem tabela --- */

/* --- tabela estilo Excel (Grupos) --- */
const FUN='<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M3 4h18l-7 8.5V19l-4 2v-8.5z"/></svg>';
const XT=()=>U.xt||(U.xt={});
const xState=e=>XT()[e]||(XT()[e]={sorts:[],lock:null,f:{}});
const xAll=e=>tbCols(e);
const xDefault=e=>e==='igrejas'?['name','city','state','pastor','phone','whatsapp','_n','fase']:['nome','igrejaId','cidade','estado','telefone','whatsapp','tipos','fase'];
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
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Meus grupos</h3>${btn('newGroup','+ Novo','','soft sm')}</div>${S.groupsCustom.map(g=>{const m=S.contacts.filter(c=>(c.groups||[]).includes(g.id));return `<div class="li"><div class="grow"><b>${esc(g.name)}</b><span class="mut sml">${m.map(x=>esc(x.nome.split(' ')[0])).join(', ')||'Sem membros'}</span></div>${chip(m.length+'', 'var(--lav)')}${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</div>`}).join('')}</div></div>
 <div class="detail-pane">${det}</div></div>`}

/* --- Agenda › Tarefas --- */
function miniCal(){
 const d=U.cal,y=d.getFullYear(),m=d.getMonth(),start=new Date(y,m,1).getDay(),days=new Date(y,m+1,0).getDate(),cells=[];
 for(let i=0;i<start;i++)cells.push(null);for(let i=1;i<=days;i++)cells.push(y+'-'+z(m+1)+'-'+z(i));
 const dots=ds=>{const ts=S.tasks.filter(t=>t.date===ds&&!t.done),es=S.events.filter(x=>x.date===ds&&!x.done);const tp=[...new Set(ts.map(t=>t.type))].slice(0,4).map(t=>`<i style="background:${pc(Math.max(0,S.taskTypes.indexOf(t)))}"></i>`).join('');return `<div class="dots">${tp}${es.length?'<i style="background:var(--pri)"></i>':''}</div>`};
 const used=[...new Set(S.tasks.filter(t=>!t.done).map(t=>t.type))];
 return `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px">${ibtn('calPrev','chev','','Mês anterior').replace('<svg','<svg style="transform:rotate(180deg)"')}<b>${MESL[m]} ${y}</b>${ibtn('calNext','chev','','Próximo mês')}</div>
 <div class="mini">${['D','S','T','Q','Q','S','S'].map(x=>`<div class="dh">${x}</div>`).join('')}${cells.map(c=>c?`<button class="d ${c===TODAY?'t':''} ${c===U.tdate?'s':''} ${isHol(c)?'hol':''}" data-a="tday" data-d="${c}"${isHol(c)?' title="Feriado: '+esc(S.feriados.find(x=>x.date===c).name)+'"':''}>${+c.slice(8)}${dots(c)}</button>`:'<div></div>').join('')}</div>
 <div class="row sml" style="margin-top:6px;gap:6px">${used.map(t=>`<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${pc(Math.max(0,S.taskTypes.indexOf(t)))}"></i> ${esc(t)}</span>`).join('')}<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--pri)"></i> Evento</span></div>${btn('goCalFull','Ver calendário grande','','ghost sm')}</div>`}
function vTarefas(){
 const T=TODAY,w=addD(7);
 const F={atrasadas:t=>!t.done&&t.date<T,hoje:t=>!t.done&&t.date===T,prox7:t=>!t.done&&t.date>T&&t.date<=w,todas:t=>!t.done,feitas:t=>t.done};
 if(!F[U.tf])U.tf='hoje';
 const base=S.tasks.filter(F[U.tf]).filter(t=>(!U.tt||t.type===U.tt)&&(!U.tp||t.purpose===U.tp)&&(!U.tdate||t.date===U.tdate)).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 const cnt={atrasadas:S.tasks.filter(F.atrasadas).length,hoje:S.tasks.filter(F.hoje).length,prox7:S.tasks.filter(F.prox7).length,feitas:S.tasks.filter(F.feitas).length};
 const kp=(k,c,l)=>`<div class="kpi lnk ${U.tf===k?'on':''}" style="--c:var(--${c})" data-a="tf" data-s="${k}"><b>${cnt[k]}</b><span>${l}</span></div>`;
 const byType=S.taskTypes.map((t,i)=>({l:t,v:S.tasks.filter(x=>!x.done&&x.type===t).length,c:pc(i),a:`data-a="ttype" data-t="${esc(t)}"`})).filter(x=>x.v);
 return `<div class="kpis">${kp('atrasadas','rose','Atrasadas')}${kp('hoje','sun','Hoje')}${kp('prox7','sky','Próximos 7 dias')}${kp('feitas','mint','Concluídas')}</div>
 <div class="md wide" style="margin-top:12px"><div class="card list-pane tcl" style="max-height:none;position:static"><div class="row" style="margin-bottom:6px"><select data-c="tt" style="flex:1"><option value="">Todos os tipos</option>${S.taskTypes.map(t=>`<option${U.tt===t?' selected':''}>${esc(t)}</option>`).join('')}</select><select data-c="tp" style="flex:1"><option value="">Todos os propósitos</option>${S.purposes.map(t=>`<option${U.tp===t?' selected':''}>${esc(t)}</option>`).join('')}</select></div>
 <div class="row" style="margin-bottom:6px">${btn('newTask',ic('plus')+' Nova tarefa','','soft sm')}${btn('tf','Todas pendentes','data-s="todas"','ghost sm')}${U.tdate?`<span class="chip" style="--c:var(--sun)">Dia ${fdm(U.tdate)} ${btn('tday','✕','data-d="'+U.tdate+'"','ghost sm')}</span>`:''}</div>
 <div>${base.map(t=>`<div class="li clk" data-a="taskOpen" data-id="${t.id}"><div class="av" style="--c:${pc(Math.max(0,S.taskTypes.indexOf(t.type)))};border-radius:12px;font-size:11px;line-height:1.1;text-align:center;flex:none">${fdm(t.date)}</div><div class="grow"><b>${esc(t.type)} · ${esc(nameOf(t.contactId))}</b><span class="mut sml">${t.resp?esc(t.resp)+' · ':''}${esc(t.purpose||'')}${t.time?' · '+esc(t.time):''}</span></div>${t.done?chip('feita','var(--mint)'):(t.date<T?chip('atrasada','var(--rose)'):'')}</div>`).join('')||empty('Nenhuma tarefa neste filtro.')}</div></div>
 <div class="stack">${miniCal()}<div class="card"><h3>Pendentes por tipo</h3>${byType.length?`<div class="row" style="gap:20px;align-items:flex-start">${donut(byType,{center:byType.reduce((a,b)=>a+b.v,0)+' tarefas'})}<div style="flex:1;min-width:150px">${hbars(byType)}</div></div><div class="sml mut">Toque num tipo para ver as tarefas dele.</div>`:empty('Tudo em dia.')}</div>${loadCard()}</div></div>`}

/* --- Agenda › Histórico --- */
const CHD=[['tipo','Interações por tipo'],['mes','Interações por mês'],['quem','Quem conversou'],['sem60','Sem contato há mais de 60 dias'],['resultado','Resultado dos contatos'],['proposito','Interações por propósito'],['dow','Dia da semana'],['mais','Parceiros mais contatados'],['igreja','Contatos por igreja'],['pres','Visitas presenciais por mês'],['tarefas','Tarefas'],['campanha','Interações por campanha']];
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
 const L=S.history.filter(h=>(!lim||h.date>=lim)&&(!U.ht||h.type===U.ht)&&(!q||nrmG(nameOf(h.contactId)+' '+(h.desc||'')).includes(q))).sort((a,b)=>(b.date+(b.time||'')).localeCompare(a.date+(a.time||'')));
 const list=U.hfk?L.filter(h=>hMatch(h,U.hfk,U.hfv)):L;
 const chs=(S.settings.hcharts||['tipo','mes','quem']).filter(k=>CHD.some(c=>c[0]===k)).slice(0,3);
 const sel=U.hsel&&S.history.find(x=>x.id===U.hsel);
 const charts=chs.length?`<div class="grid3">${chs.map(k=>{const it=chartItems(k,L);return `<div class="card hchart"><b style="font-size:13px">${CHD.find(c=>c[0]===k)[1]}</b><div class="hcb">${it.length?hbars(it.slice(0,5)):empty('Sem dados.')}</div><button class="btn soft sm hview" data-a="hview" data-k="${k}">Visualizar</button></div>`}).join('')}</div>`:'<div class="mut sml">Nenhum gráfico escolhido. Toque em Editar gráficos.</div>';
 return `<div class="card" style="margin-bottom:12px"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Interações</h3>${btn('hcharts',ic('edit')+' Editar gráficos','','soft sm')}</div>${charts}<div class="sml mut" style="margin-top:6px">Toque numa barra para filtrar a lista abaixo.</div></div>
 <div class="md wide ${sel?'has-sel':''}"><div class="card list-pane" style="position:static;max-height:none"><div class="row" style="margin-bottom:8px"><div style="flex:1;min-width:140px"><input id="q" data-k="hq" placeholder="Buscar no histórico" value="${esc(U.hq)}"></div><select data-c="hp" style="width:auto"><option value="7"${U.hp==='7'?' selected':''}>7 dias</option><option value="31"${U.hp==='31'?' selected':''}>31 dias</option><option value="365"${U.hp==='365'?' selected':''}>12 meses</option><option value="tudo"${U.hp==='tudo'?' selected':''}>Tudo</option></select><select data-c="ht" style="width:auto"><option value="">Todos os tipos</option>${S.taskTypes.map(t=>`<option${U.ht===t?' selected':''}>${esc(t)}</option>`).join('')}</select></div>
 <div class="row">${btn('newHist',ic('plus')+' Registrar histórico','','soft sm')}${U.hfk?`<span class="chip" style="--c:var(--sun)">Filtro: ${esc(U.hfk)} ${btn('hfclear','✕','','ghost sm')}</span>`:''}</div><div class="sml mut" style="margin:6px 0">${list.length} registro(s)</div>
 ${list.map(h=>`<div class="li clk ${U.hsel===h.id?'sel':''}" data-a="hsel" data-id="${h.id}"><div class="av" style="--c:var(--sky);border-radius:12px;font-size:11px;line-height:1.1;text-align:center;flex:none">${fdm(h.date)}</div><div class="grow"><b>${esc(nameOf(h.contactId))}</b><span class="mut sml">${esc(h.type)}${h.by?' · '+esc(h.by):''}</span></div></div>`).join('')||empty('Nenhum registro neste filtro.')}</div>
 <div class="detail-pane">${sel?`<div class="card"><button class="btn ghost sm back" data-a="hback" style="margin-bottom:8px">${ic('chev')} Voltar</button><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${esc(nameOf(sel.contactId))}</h3>${btn('editHist',ic('edit')+' Editar','data-id="'+sel.id+'"','soft sm')}</div><div class="row" style="margin-bottom:8px">${chip(sel.type,'var(--sky)')}${sel.by?chip(sel.by,'var(--peach)'):''}<span class="sml mut">${fd(sel.date)} ${esc(sel.time||'')}</span>${sel.result?chip(sel.result,'var(--mint)'):''}${sel.purpose?chip(sel.purpose,'var(--lav)'):''}</div>${histBody(sel)}</div>`:`<div class="card empty">${ic('clock')}<br>Toque numa interação para abrir aqui.</div>`}</div></div>`}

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
  <div class="fld full" style="margin-top:10px"><label>Descrição e anotações</label><textarea name="d" rows="6">${esc(t.desc||'')}</textarea></div>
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
 <div class="mini">${['D','S','T','Q','Q','S','S'].map(x=>`<div class="dh">${x}</div>`).join('')}${cells.map(c=>c?`<button class="d ${c===TODAY?'t':''} ${c===U.tdate?'s':''} ${isHol(c)?'hol':''}" data-a="tday" data-d="${c}"${isHol(c)?' title="Feriado: '+esc(S.feriados.find(x=>x.date===c).name)+'"':''}>${+c.slice(8)}${dots(c)}</button>`:'<div></div>').join('')}</div></div>`}
function taskPanel(t){
 return `<div class="card"><button class="btn ghost sm back" data-a="tback" style="margin-bottom:8px">${ic('chev')} Voltar</button><h3 style="margin:0 0 8px">${esc(t.type)} · ${esc(nameOf(t.contactId))}</h3>
 <div class="kv"><div><small>Data</small>${fd(t.date)} ${esc(t.time||'')}</div><div><small>Responsável</small>${esc(t.resp||'—')}</div><div><small>Propósito</small>${esc(t.purpose||'—')}</div><div><small>Repete</small>${esc(t.rec||'—')}</div></div>
 <div class="fld full" style="margin-top:10px"><label>Descrição e anotações</label><textarea id="tdesc" rows="7">${esc(t.desc||'')}</textarea></div>
 <div class="row" style="margin-top:10px"><button class="btn danger" data-a="delTask" data-id="${t.id}" aria-label="Apagar">${ic('trash')}</button><span class="grow"></span><button class="btn soft" data-a="editTask" data-id="${t.id}">Editar tudo</button>${t.done?'':`<button class="btn soft" data-a="taskDone" data-id="${t.id}">Concluído</button>`}<button class="btn" data-a="taskSave" data-id="${t.id}">Salvar</button></div></div>`}
function vTarefas(){
 const T=TODAY,w=addD(7);
 const F={atrasadas:t=>!t.done&&t.date<T,hoje:t=>!t.done&&t.date===T,prox7:t=>!t.done&&t.date>T&&t.date<=w,todas:t=>!t.done,feitas:t=>t.done};
 if(!F[U.tf])U.tf='hoje';
 const base=S.tasks.filter(F[U.tf]).filter(t=>(!U.tt||t.type===U.tt)&&(!U.tp||t.purpose===U.tp)&&(!U.tdate||t.date===U.tdate)).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 const cnt={atrasadas:S.tasks.filter(F.atrasadas).length,hoje:S.tasks.filter(F.hoje).length,prox7:S.tasks.filter(F.prox7).length,feitas:S.tasks.filter(F.feitas).length};
 const kp=(k,c,l)=>`<div class="kpi lnk ${U.tf===k?'on':''}" style="--c:var(--${c})" data-a="tf" data-s="${k}"><b>${cnt[k]}</b><span>${l}</span></div>`;
 const byType=S.taskTypes.map((t,i)=>({l:t,v:S.tasks.filter(x=>!x.done&&x.type===t).length,c:pc(i),a:`data-a="ttype" data-t="${esc(t)}"`})).filter(x=>x.v);
 const sel=U.tsel&&S.tasks.find(x=>x.id===U.tsel);
 const filt=`<div class="card tfilt"><select data-c="tt" style="width:100%;margin-bottom:6px"><option value="">Todos os tipos</option>${S.taskTypes.map(t=>`<option${U.tt===t?' selected':''}>${esc(t)}</option>`).join('')}</select><select data-c="tp" style="width:100%;margin-bottom:6px"><option value="">Todos os propósitos</option>${S.purposes.map(t=>`<option${U.tp===t?' selected':''}>${esc(t)}</option>`).join('')}</select><div class="row" style="flex-wrap:nowrap">${btn('newTask',ic('plus')+' Nova tarefa','','soft sm')}${btn('tf','Todas pendentes','data-s="todas"','ghost sm')}</div>${U.tdate?`<div class="row" style="margin-top:6px"><span class="chip" style="--c:var(--sun)">Dia ${fdm(U.tdate)} ${btn('tday','✕','data-d="'+U.tdate+'"','ghost sm')}</span></div>`:''}</div>`;
 const chart=`<div class="card tbox"><b style="font-size:14px">Pendentes por tipo</b>${byType.length?`<div class="row" style="gap:10px;align-items:flex-start;flex-wrap:nowrap;margin-top:4px"><div style="flex:none;transform:scale(.7);transform-origin:top left;width:105px;height:105px">${donut(byType,{center:byType.reduce((a,b)=>a+b.v,0)+''})}</div><div style="flex:1;min-width:0">${hbars(byType)}</div></div>`:empty('Tudo em dia.')}</div>`;
 const list=`<div class="card list-pane tcl" style="max-height:none;position:static">${base.map(t=>`<div class="li clk ${U.tsel===t.id?'sel':''}" data-a="taskOpen" data-id="${t.id}"><div class="av" style="--c:${pc(Math.max(0,S.taskTypes.indexOf(t.type)))};border-radius:12px;font-size:11px;line-height:1.1;text-align:center;flex:none">${fdm(t.date)}</div><div class="grow"><b>${esc(t.type)} · ${esc(nameOf(t.contactId))}</b><span class="mut sml">${t.resp?esc(t.resp)+' · ':''}${esc(t.purpose||'')}${t.time?' · '+esc(t.time):''}</span></div>${t.done?chip('feita','var(--mint)'):(t.date<T?chip('atrasada','var(--rose)'):'')}</div>`).join('')||(U.tdate&&S.events.some(e=>e.date===U.tdate&&!e.done)?'':empty('Nenhuma tarefa neste filtro.'))}${U.tdate?S.events.filter(e=>e.date===U.tdate&&!e.done).map(e=>`<div class="li clk" data-a="homeOpen" data-k="e" data-id="${e.id}"><div class="av" style="--c:var(--pri);border-radius:12px;font-size:11px;line-height:1.1;text-align:center;flex:none">${fdm(e.date)}</div><div class="grow"><b>${esc(e.kind||'Compromisso')} · ${esc(e.title||'')}</b></div></div>`).join(''):''}</div>`;
 return `<div class="kpis">${kp('atrasadas','rose','Atrasadas')}${kp('hoje','sun','Hoje')}${kp('prox7','sky','Próximos 7 dias')}${kp('feitas','mint','Concluídas')}</div>
 <div class="trow">${filt}${chart}${miniCal2('a')}${loadCard2()}</div>
 <div class="md wide ${sel?'has-sel':''}" style="margin-top:12px">${list}<div class="detail-pane">${sel?taskPanel(sel):`<div class="card empty">${ic('check')}<br>Toque numa tarefa para abrir aqui.</div>`}</div></div>`}
Object.assign(A,{
 taskOpen(d){U.tsel=d.id;render();if(innerWidth<900)scrollTo(0,0)},
 tback(){U.tsel=null;render()},
 taskSave(d){const t=S.tasks.find(x=>x.id===d.id),el=$('#tdesc');if(t&&el){t.desc=el.value;commit();toast('Salvo')}},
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
  defs:[{k:'contactId',label:'Quem deu',type:'select',src:'contacts'},{k:'date',label:'Data',type:'date'},{k:'tipo',label:'Tipo da oferta',type:'select',opts:['Oferta normal','Adiantamento']},{k:'amount',label:'Valor (R$)',type:'number'},{k:'advN',label:'Parcelas adiantadas (opcional)',type:'number'},{k:'advStart',label:'Primeiro mês coberto',type:'select',opts:[''].concat(opts)},{k:'advBack',label:'Mês em que volta a cobrar',type:'select',opts:[''].concat(monthOpts(ymAdd(base,1),40))},{k:'method',label:'Forma',type:'select',opts:['Pix','Transferência','Boleto','Dinheiro','Cartão']},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'Descrição',type:'text'}],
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
const isHol=ds=>!!(S&&S.feriados&&S.feriados.some(h=>h.date===ds));
const COUNTRIES=[['BR','Brasil'],['MY','Malásia'],['IN','Índia'],['PT','Portugal'],['US','Estados Unidos'],['AR','Argentina'],['TH','Tailândia'],['SG','Singapura']];
function feriadosCard(){
 const fs=(S.feriados||[]).slice().sort((a,b)=>a.date.localeCompare(b.date)),next=fs.filter(h=>h.date>=TODAY).slice(0,3);
 return `<div class="card"><h3>${ic('calendar')} Feriados do ano</h3>${next.length?next.map(h=>`<div class="sml"><b>${fdm(h.date)}</b> · ${esc(h.name)}</div>`).join(''):'<div class="sml mut">Nenhum feriado cadastrado.</div>'}<div class="sml mut" style="margin:6px 0">${fs.length} feriado(s). Contatos e agradecimentos não caem nesses dias.</div><div class="row">${btn('holEdit','Editar','','soft sm')}${btn('holSearch','Pesquisar','','soft sm')}</div></div>`}
function holEditDlg(){
 const y=U.hy||+TODAY.slice(0,4),m=$('#modal'),fs=(S.feriados||[]).filter(h=>h.date.startsWith(y+'')||U.hy==='todos').sort((a,b)=>a.date.localeCompare(b.date));
 const yrs=[...new Set((S.feriados||[]).map(h=>h.date.slice(0,4)).concat([TODAY.slice(0,4),String(+TODAY.slice(0,4)+1)]))].sort();
 m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>Feriados</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>
 <div class="row" style="margin-bottom:8px"><select data-c="holyear" style="width:auto">${yrs.map(a=>`<option${String(y)===a?' selected':''}>${a}</option>`).join('')}<option value="todos"${U.hy==='todos'?' selected':''}>Todos</option></select>${btn('holSearch','Pesquisar na internet','','soft sm')}</div>
 <div style="max-height:46vh;overflow:auto">${fs.map(h=>`<div class="li" data-hid="${h.id}"><input type="date" data-c="holdate" data-id="${h.id}" value="${h.date}" style="width:150px;flex:none"><input data-c="holname" data-id="${h.id}" value="${esc(h.name)}" style="flex:1;min-width:0">${ibtn('holDel','trash','data-id="'+h.id+'"','Apagar feriado')}</div>`).join('')||empty('Nenhum feriado neste período.')}</div>
 <h4 class="fsec">Adicionar manualmente</h4><div class="row" style="flex-wrap:nowrap"><input type="date" id="hnd" style="width:150px;flex:none"><input id="hnn" placeholder="Nome (ex.: Emenda de sexta)" style="flex:1;min-width:0">${btn('holAdd','Adicionar','','soft sm')}</div>
 <div class="sh-f"><span class="sp"></span><button type="button" class="btn" data-a="closeM">Fechar</button></div></div>`;m.classList.add('on')}
function holSearchDlg(){
 const m=$('#modal'),H=U.hs||(U.hs={cc:'BR',year:+TODAY.slice(0,4),list:null,msg:''});
 const have=h=>(S.feriados||[]).some(x=>x.date===h.date&&nrmG(x.name)===nrmG(h.name));
 m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>Pesquisar feriados</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div>
 <div class="row" style="flex-wrap:nowrap"><select data-c="hscc" style="flex:1">${COUNTRIES.map(c=>`<option value="${c[0]}"${H.cc===c[0]?' selected':''}>${c[1]}</option>`).join('')}</select><select data-c="hsyear" style="width:auto">${[0,1,2].map(i=>+TODAY.slice(0,4)+i).map(a=>`<option${H.year===a?' selected':''}>${a}</option>`).join('')}</select>${btn('holGo','Pesquisar','','soft')}</div>
 <div class="sml mut" style="margin:6px 0">Só o país e o ano vão para a internet. Nenhum dado de parceiro sai do aparelho.</div>
 ${H.msg?`<div class="note">${esc(H.msg)}</div>`:''}
 ${H.list?`<label class="chk" style="display:block;padding:6px 0"><input type="checkbox" id="hsall" data-c="hsall" checked> <b>Marcar todos</b></label><div style="max-height:40vh;overflow:auto">${H.list.map((h,i)=>`<label class="chk" style="display:block;padding:4px 0"><input type="checkbox" class="hsx" value="${i}" ${have(h)?'disabled':'checked'}> ${fdm(h.date)} · ${esc(h.name)}${have(h)?' <span class="mut sml">(já está na lista)</span>':''}</label>`).join('')}</div><div class="sh-f"><span class="sp"></span><button type="button" class="btn" data-a="holApply">Aplicar marcados</button></div>`:''}</div>`;m.classList.add('on')}
Object.assign(A,{
 holEdit(){holEditDlg()},holSearch(){holSearchDlg()},
 holDel(d){S.feriados=S.feriados.filter(h=>h.id!==d.id);commit();holEditDlg()},
 holAdd(){const dt=$('#hnd').value,nm=$('#hnn').value.trim();if(!dt||!nm){toast('Informe a data e o nome.');return}S.feriados.push({id:uid(),date:dt,name:nm,cc:''});U.hy=+dt.slice(0,4);commit();holEditDlg()},
 async holGo(){const H=U.hs;H.msg='Pesquisando…';H.list=null;holSearchDlg();
  try{const r=await fetch('https://date.nager.at/api/v3/PublicHolidays/'+H.year+'/'+H.cc);if(!r.ok)throw 0;const j=await r.json();
   H.list=j.map(x=>({date:x.date,name:(x.localName&&x.localName!==x.name?x.localName+' ('+x.name+')':x.name)})).sort((a,b)=>a.date.localeCompare(b.date));H.msg=H.list.length?H.list.length+' feriado(s) encontrado(s).':'Nada encontrado.'}
  catch(e){H.msg='Não consegui pesquisar agora (sem internet ou serviço fora do ar). Use “Adicionar manualmente”.'}
  holSearchDlg()},
 holApply(){const H=U.hs,sel=[...document.querySelectorAll('.hsx:checked')].map(i=>H.list[+i.value]);let n=0;
  sel.forEach(h=>{if(!S.feriados.some(x=>x.date===h.date&&nrmG(x.name)===nrmG(h.name))){S.feriados.push({id:uid(),date:h.date,name:h.name,cc:H.cc});n++}});
  commit();closeM();toast(n+' feriado(s) adicionado(s).')},
 hview(d){const k=d.k;CHL=40;const lim=U.hp==='tudo'?'':U.hp==='7'?addD(-7):U.hp==='31'?addD(-31):addD(-365);
  const q=nrmG(U.hq),L=S.history.filter(h=>(!lim||h.date>=lim)&&(!U.ht||h.type===U.ht)&&(!q||nrmG(nameOf(h.contactId)+' '+(h.desc||'')).includes(q)));
  const it=chartItems(k,L);CHL=8;
  const m=$('#modal');m.innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet full"><div class="sh-h"><b>${CHD.find(c=>c[0]===k)[1]}</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div><div class="sml mut" style="margin-bottom:8px">Toque numa barra para filtrar o histórico.</div>${it.length?hbars(it):empty('Sem dados.')}</div>`;m.classList.add('on')}
});
const _hflt=A.hflt;A.hflt=function(d){closeM();_hflt(d)};
Object.assign(C,{
 holyear(el){U.hy=el.value==='todos'?'todos':+el.value;holEditDlg()},
 holdate(el){const h=S.feriados.find(x=>x.id===el.dataset.id);if(h&&el.value){h.date=el.value;commit()}},
 holname(el){const h=S.feriados.find(x=>x.id===el.dataset.id);if(h){h.name=el.value;commit()}},
 hscc(el){U.hs.cc=el.value},hsyear(el){U.hs.year=+el.value},
 hsall(el){document.querySelectorAll('.hsx:not(:disabled)').forEach(i=>i.checked=el.checked)}});


/* Calendário de carga (segunda a domingo, feriados listrados, balancear) – coluna "Concluídas" */
function loadCard2(){
 const d=calMonth('b'),y=d.getFullYear(),m=d.getMonth(),L=loadMap(),days=new Date(y,m+1,0).getDate(),lead=(new Date(y,m,1).getDay()+6)%7,cells=[];
 for(let i=0;i<lead;i++)cells.push(null);for(let i=1;i<=days;i++)cells.push(y+'-'+z(m+1)+'-'+z(i));
 const col=n=>n===0?'#F4F0E7':n<=2?'#CDEBDD':n<=4?'#F7E7A9':'#F5C2CC';
 return `<div class="card tbox"><div class="row" style="justify-content:space-between;margin-bottom:4px;flex-wrap:nowrap"><span class="row" style="gap:3px;flex-wrap:nowrap"><button class="ib sm" data-a="cnav" data-w="b" data-d="-1" aria-label="Mês anterior">${ic('chev').replace('<svg','<svg style="transform:rotate(180deg)"')}</button><button class="btn ghost sm hoje" data-a="chj">Hoje</button></span><b style="font-size:14px">Carga · ${MESL[m].toLowerCase()} ${y}</b><span class="row" style="gap:2px;flex-wrap:nowrap"><button class="ib sm ${U.calLink?'lnkon':''}" data-a="clink" title="${U.calLink?'Calendários sincronizados (toque para desligar)':'Calendários independentes (toque para sincronizar)'}" aria-label="Sincronizar calendários">${CHAIN}</button><button class="ib sm" data-a="cnav" data-w="b" data-d="1" aria-label="Próximo mês">${ic('chev')}</button></span></div>
 <div class="cal ldc">${['S','T','Q','Q','S','S','D'].map(x=>`<div class="dh">${x}</div>`).join('')}${cells.map(c=>{if(!c)return '<div></div>';const ok=okDay(c),n=L[c]||0,h=isHol(c);return `<button class="d ${c===TODAY?'t':''} ${c===U.tdate?'s':''}" style="background:${ok?col(n):'repeating-linear-gradient(45deg,#F1EEE8,#F1EEE8 4px,#E9E5DC 4px,#E9E5DC 8px)'}" data-a="tday" data-d="${c}" title="${h?'Feriado: '+esc(S.feriados.find(x=>x.date===c).name):''}" aria-label="${fd(c)}: ${n} contatos">${+c.slice(8)}<span>${ok?(n||'&nbsp;'):'&nbsp;'}</span></button>`}).join('')}</div>
 <div class="row sml ldf"><span class="chip" style="--c:#CDEBDD">1–2</span><span class="chip" style="--c:#F7E7A9">3–4</span><span class="chip" style="--c:#F5C2CC">5 ou mais</span><span class="sw" title="Listrado: sem contato (fim de semana ou feriado)"></span><span class="grow"></span>${btn('rebalAll',ic('chart')+' Balancear','','soft sm')}</div></div>`}

/* ================= PÁGINA INICIAL: dia a dia, ampliar, ordem ================= */
function homeDay(){
 const hd=U.hd||TODAY,isT=hd===TODAY;
 const tk=S.tasks.filter(t=>!t.done&&(isT?t.date<=TODAY:t.date===hd)).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 const ev=S.events.filter(e=>e.date===hd&&!e.done).sort((a,b)=>(a.time||'').localeCompare(b.time||''));
 const trow=t=>{const late=t.date<TODAY;return `<div class="li"><button class="chkbox ${t.done?'on':''}" data-a="toggleTask" data-id="${t.id}" aria-label="Concluir">${t.done?ic('check'):''}</button><div class="grow clk" data-a="homeOpen" data-k="t" data-id="${t.id}"><b>${esc(t.type)} · ${esc(nameOf(t.contactId))}</b></div><div class="clk" data-a="homeOpen" data-k="t" data-id="${t.id}" style="text-align:right;flex:none"><div class="sml" style="color:${late?'#B24A62':'var(--mut)'};font-weight:700">${late?'Atrasada ':''}${fdm(t.date)} ${esc(t.time||'')}</div>${t.purpose?chip(t.purpose,'var(--lav)'):''}</div>${ibtn('editTask','edit','data-id="'+t.id+'"','Editar tarefa')}</div>`};
 const erow=e=>`<div class="li"><div class="av" style="--c:var(--sun);border-radius:14px;font-size:12px;line-height:1.1;text-align:center;flex:none">${esc(e.time||'--')}</div><div class="grow clk" data-a="homeOpen" data-k="e" data-id="${e.id}"><b>${esc(e.title)}</b><span class="mut sml">${esc(e.kind||'')}${e.place?' · '+esc(e.place):''}</span></div>${ibtn('editEvent','edit','data-id="'+e.id+'"','Editar evento')}</div>`;
 const arrow=(d,l)=>`<button class="ib sm" data-a="hday" data-d="${d}" aria-label="${l}">${d<0?ic('chev').replace('<svg','<svg style="transform:rotate(180deg)"'):ic('chev')}</button>`;
 return `<div class="card hday"><div class="row" style="justify-content:space-between;flex-wrap:nowrap;margin-bottom:6px">${arrow(-1,'Dia anterior')}<h3 style="margin:0;text-align:center;flex:1">${ic('task')} ${isT?'Para fazer hoje':'Para fazer · '+fd(hd)}</h3>${arrow(1,'Próximo dia')}</div>${isT?'':`<div class="row" style="justify-content:center;margin-bottom:6px">${btn('hdayToday','Voltar para hoje','','soft sm')}</div>`}
 ${ev.map(erow).join('')}${tk.slice(0,isT?8:20).map(trow).join('')}${!tk.length&&!ev.length?empty(isT?'Nada pendente. Bom trabalho!':'Nada marcado para este dia.'):''}</div>`}
function vInicio(){
 const h=new Date().getHours(),sau=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
 const goal=S.goal,pl=totalPledge(),pct=goal?pl/goal*100:0,rec=recvMonth(monthKey(0)),partners=allEnts().filter(isPartner).length;
 const tk=S.tasks.filter(t=>!t.done&&t.date<=TODAY);
 const ev=S.events.filter(e=>e.date>=TODAY&&!e.done).sort((a,b)=>((a.date+a.time)||'').localeCompare((b.date+b.time)||'')).slice(0,4);
 const fun=S.phases.map((p,i)=>({l:p.name,v:S.contacts.filter(c=>inPhase(c,p)).length,c:pc(i),a:`data-a="goPhase" data-id="${p.id}"`}));
 const rq=S.requests.filter(r=>!r.done).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3),camp=S.campaigns[0];
 return `<div class="stack">${backupBanner()}<div class="card hero"><div class="h2">${sau}!</div><div class="mut">Hoje é ${fd(TODAY)}. Você tem ${tk.length} tarefa(s) para fazer.</div><div class="row hlrow" style="flex-wrap:nowrap;justify-content:space-between;align-items:center;margin-top:8px"><div class="hlbtns">${btn('newTask','Nova tarefa','','soft')}${btn('go','Ver contatos','data-v="contatos"','ghost')}</div>${ring(pct,{size:104,label:'da meta'})}</div></div>
 <div class="kpis"><div class="kpi" style="--c:var(--mint)"><b>${R$(pl)}</b><span>Promessas por mês</span></div><div class="kpi" style="--c:var(--sky)"><b>${R$(rec)}</b><span>Recebido neste mês</span></div><div class="kpi" style="--c:var(--peach)"><b>${partners}</b><span>Parceiros ativos</span></div><div class="kpi" style="--c:var(--lav)"><b>${R$(Math.max(0,goal-pl))}</b><span>Falta para a meta</span></div></div>
 <div class="hgrid">${homeDay()}
 <div class="card hf"><h3>${ic('users')} Funil de parceiros</h3>${hbars(fun)}<div class="sml mut">Toque numa fase para ver os contatos.</div></div>
 <div class="card"><h3>${ic('calendar')} Próximos compromissos</h3>${ev.length?ev.map(e=>`<div class="li clk" data-a="homeOpen" data-k="e" data-id="${e.id}"><div class="av" style="--c:var(--sun);border-radius:14px;font-size:12px;line-height:1.1;text-align:center;flex:none">${fdm(e.date)}</div><div class="grow"><b>${esc(e.title)}</b><span class="mut sml">${esc(e.time||'')} ${esc(e.kind)}</span></div></div>`).join(''):empty('Sem compromissos.')}</div>
 <div class="card"><h3>${ic('flag')} Pedidos das igrejas</h3>${rq.length?rq.map(r=>`<div class="li clk" data-a="goReq"><div class="grow"><b>${esc(chById(r.churchId)?.name||'')}</b><span class="mut sml">${esc(r.text)}</span></div>${chip(r.type,'var(--rose)')}</div>`).join(''):empty('Nenhum pedido pendente.')}
 ${camp?`<div style="margin-top:12px"><div class="sml mut">${esc(camp.name)}</div><div class="prog"><i style="width:${campPct(camp)}%"></i></div></div>`:''}</div></div></div>`}
function bigView(k,id){
 const m=$('#modal');let body='',acts='';
 if(k==='t'){const t=S.tasks.find(x=>x.id===id);if(!t)return;
  body=`<h2 style="margin:0 0 8px">${esc(t.type)} · ${esc(nameOf(t.contactId))}</h2><div class="kv"><div><small>Data</small>${fd(t.date)} ${esc(t.time||'')}</div><div><small>Responsável</small>${esc(t.resp||'—')}</div><div><small>Propósito</small>${esc(t.purpose||'—')}</div><div><small>Repete</small>${esc(t.rec||'—')}</div></div><h4 class="fsec">Descrição</h4><div style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(t.desc||'Sem descrição.')}</div>`;
  acts=`<button type="button" class="btn danger" data-a="bigDel" data-k="t" data-id="${id}" aria-label="Apagar">${ic('trash')}</button><span class="sp"></span>${t.done?'':`<button type="button" class="btn soft" data-a="bigDone" data-k="t" data-id="${id}">Concluído</button>`}<button type="button" class="btn" data-a="bigEdit" data-k="t" data-id="${id}">${ic('edit')} Editar</button>`}
 else{const e=S.events.find(x=>x.id===id);if(!e)return;
  body=`<h2 style="margin:0 0 8px">${esc(e.title)}</h2><div class="kv"><div><small>Data</small>${fd(e.date)} ${esc(e.time||'')}</div><div><small>Tipo</small>${esc(e.kind||'—')}</div><div><small>Parceiro</small>${esc(e.contactId?nameOf(e.contactId):'—')}</div><div><small>Local ou link</small>${esc(e.place||'—')}</div></div><h4 class="fsec">Notas</h4><div style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(e.notes||'Sem notas.')}</div>`;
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
const PGTABS={contatos:[['pessoas','Pessoas'],['igrejas','Igrejas'],['grupos','Grupos'],['mapa','Mapa']],agenda:[['tarefas','Tarefas'],['calendario','Calendário'],['historico','Histórico']],campanhas:[['campanhas','Campanhas'],['pedidos','Pedidos das igrejas']],painel:[['visao','Visão geral'],['ofertas','Ofertas'],['analise','Análise'],['progresso','Progresso']]};
const PGNAV=[['contatos','Contatos'],['agenda','Agenda'],['campanhas','Campanhas'],['painel','Painel']];
const PGCARDS={inicio:[['hero','Saudação e botões','.hero'],['kpis','Números do topo (promessas, recebido…)','.main .kpis'],['hday','Para fazer hoje','.hday'],['hf','Funil de parceiros','.hf'],['prox','Próximos compromissos','h:Próximos compromissos'],['ped','Pedidos das igrejas','h:Pedidos das igrejas']],
 'painel:visao':[['meta','Meta de sustento','h:Meta de sustento'],['rec6','Recebido nos últimos 6 meses','h:Recebido nos últimos 6 meses'],['fase','Contatos por fase','h:Contatos por fase'],['via','Promessa mensal via igreja','h:Promessa mensal via igreja'],['dir','Parceiros diretos por igreja de origem','h:Parceiros diretos por igreja de origem']]};
const PGTITLE={inicio:'Início','painel:visao':'Painel › Visão geral'};
function PG(){if(!S.settings)S.settings={};return S.settings.pages||(S.settings.pages={nav:{order:[],hide:[]},tabs:{},cards:{}})}
const pgOrd=(items,c)=>{const o=(c&&c.order)||[];return items.slice().sort((a,b)=>{const i=o.indexOf(a[0]),j=o.indexOf(b[0]);return (i<0?99:i)-(j<0?99:j)})};
function pgItems(items){
 const v=U.view,P=S&&S.settings&&S.settings.pages,c=P&&P.tabs&&P.tabs[v],K=PGTABS[v];
 if(!c||!K||!items.every(x=>K.some(k=>k[0]===x[0])))return items;
 const cur=U.sub[v],out=pgOrd(items,c),vis=out.filter(x=>!(c.hide||[]).includes(x[0])||x[0]===cur);return vis.length?vis:out}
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
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Meus grupos</h3>${btn('newGroup','+ Novo','','soft sm')}</div>${S.groupsCustom.map(g=>{const m=S.contacts.filter(c=>(c.groups||[]).includes(g.id));return `<div class="li"><div class="grow"><b>${esc(g.name)}</b><span class="mut sml">${m.map(x=>esc(x.nome.split(' ')[0])).join(', ')||'Sem membros'}</span></div>${chip(m.length+'', 'var(--lav)')}${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</div>`}).join('')}</div></div>
 <div class="detail-pane">${det}</div></div>`}
Object.assign(A,{
 gsel(d){let p=[];try{p=JSON.parse(d.p||'[]')}catch(e){}if(!d.p&&d.st)p=[d.st].concat(d.t==='c'&&d.ci?[d.ci]:[]);const pe=(U.gmode||'igrejas')==='pessoas';U.gsel={p,lv:gLevels(pe)};U.chid=null;U.cid=null;render();scrollTo(0,0)},
 gLevels(){const pe=(U.gmode||'igrejas')==='pessoas',cur=gLevels(pe),o=glvOpts(pe).map(k=>({v:k,l:GLV[k]}));
  openForm({title:'Agrupar '+(pe?'pessoas':'igrejas')+' por…',vals:{l1:cur[0]||'',l2:cur[1]||'',l3:cur[2]||''},saveLabel:'Aplicar',
   defs:[{k:'l1',label:'1º nível',type:'select',opts:o},{k:'l2',label:'2º nível (opcional)',type:'select',opts:o},{k:'l3',label:'3º nível (opcional)',type:'select',opts:o}],
   extra:'<div class="sml mut" style="margin-top:8px">Exemplo: Estado › Cidade › Status. Dentro do último nível aparecem as '+(pe?'pessoas':'igrejas')+'. Pessoas com mais de um tipo de parceria aparecem em cada tipo.</div>',
   save:v=>{const l=[v.l1,v.l2,v.l3].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i);if(!l.length){toast('Escolha ao menos o 1º nível.');return}if(!S.settings.gLevels)S.settings.gLevels={};S.settings.gLevels[pe?'pessoas':'igrejas']=l;U.gsel=null;U.gexp={};commit()}})}});
