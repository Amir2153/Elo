/* Elo · extensão: campos configuráveis (pessoas e igrejas), tipos de parceria,
   ofertas com gráfico, mapa com filtro/tabela e painel de histórico da igreja.
   Carrega depois de app.js e antes de sync.js. */

/* ---------- migração de dados e campos (uma vez, sem perder nada) ---------- */
function migrateModel(){
 if(!S.meta)S.meta={};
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
 const fase1=(S.phases.filter(p=>!p.partner).pop()||{}).id;
 S.contacts.concat(S.churches).forEach(c=>{
  if(!Array.isArray(c.tipos)){const t=tiposOf(c);c.tipos=t;if(t.length&&fase1)c.fase=fase1}
  if(!c.parceiroDesde&&c.proxPedidoData)c.parceiroDesde=c.proxPedidoData;
  if(c.informe===undefined&&c.newsletter)c.informe='E-mail'})}

/* ---------- utilidades ---------- */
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
 ${FA().map((f,i)=>`<div class="li"><div class="grow"><b>${esc(f.label)}</b><span class="mut sml">${TYPE_PT[f.type]||f.type}${f.k===ess?' · obrigatório':''}</span></div>${ibtn('fmv','up','data-i="'+i+'" data-d="-1"','Subir')}${ibtn('fmv','down','data-i="'+i+'" data-d="1"','Descer')}${ibtn('fren','edit','data-i="'+i+'"','Renomear')}${f.k===ess?'':ibtn('fdel','trash','data-i="'+i+'"','Excluir')}</div>`).join('')||empty('Sem campos nesta aba.')}
 <div class="row" style="margin-top:8px">${btn('fadd','+ Novo campo nesta aba','','soft')}${btn('fres','Restaurar campos padrão excluídos','','ghost sm')}</div></div>`}

/* ---------- valores e telas de campos ---------- */
function ftxt(d,c){
 const v=c[d.k];
 if(d.type==='multi')return tipoNames(c).join(', ');
 if(d.type==='check')return v?'Sim':'Não';
 if(v===''||v==null)return '';
 if(d.type==='date')return fd(v);
 if(d.money)return R$(v);
 if(d.type==='select'){const o=optList(d).find(x=>x.v==v);return o?o.l:String(v)}
 return String(v)}
function fval(d,c){
 if(d.type==='multi'){const t=tiposOf(c);return t.length?t.map(id=>{const i=S.phases.findIndex(p=>p.id===id);return chip(S.phases[i].name,pc(i))}).join(' '):'<span class="mut">—</span>'}
 const v=c[d.k];
 if(d.type==='check')return v?'Sim':'Não';
 if(v===''||v==null)return '<span class="mut">—</span>';
 return esc(ftxt(d,c))}
function fieldsView(tab,c){
 const ch=isCh(c),fs=(ch?S.fieldsIgr:S.fields)[tab]||[],partner=isPartner(c);
 const list=fs.filter(f=>f.vis!==false&&f.k!=='tipos'&&!(f.prospect&&partner));
 return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="mut sml">Os campos desta aba podem ser mudados em Configurações.</span>${btn('editTab',ic('edit')+' Editar','data-t="'+tab+'"','soft sm')}</div><div class="kv">${list.map(d=>`<div><small>${esc(d.label)}</small>${fval(d,c)}</div>`).join('')}</div>${tab==='familia'?famExtra(c):''}`}

/* ---------- parceria: fases exclusivas + vários tipos ---------- */
function tParceria(c){
 const fases=S.phases.filter(p=>!p.partner),tipos=S.phases.filter(p=>p.partner),t=tiposOf(c);
 return `<h3 style="margin-bottom:6px">Situação do contato</h3><div class="sml mut" style="margin-bottom:6px">Só uma por vez. Escolher uma delas desmarca os tipos de parceria.</div>
 <div class="steps">${fases.map(p=>{const i=S.phases.indexOf(p);return `<button class="step ${!t.length&&c.fase===p.id?'on':''}" style="--c:${pc(i)}" data-a="setPhase" data-id="${p.id}">${esc(p.name)}</button>`}).join('')}</div>
 <h3 style="margin:14px 0 6px">Tipos de parceria</h3><div class="sml mut" style="margin-bottom:6px">Marque todos os que valem para ${isCh(c)?'esta igreja':'este parceiro'}.</div>
 <div class="row">${tipos.map(p=>{const i=S.phases.indexOf(p);return `<button class="chip chipb ${t.includes(p.id)?'on':''}" style="--c:${pc(i)};padding:9px 14px;font-size:14px" data-a="toggleTipo" data-id="${p.id}">${t.includes(p.id)?ic('check')+' ':''}${esc(p.name)}</button>`}).join('')||'<span class="mut sml">Cadastre tipos em Configurações › Fases e tipos de parceria.</span>'}</div>
 <div style="margin-top:14px">${fieldsView('parceria',c)}</div>
 ${freqCard(c)}
 ${giftPanel(c)}`}

/* ---------- ofertas: gráfico 3 / 6 / 12 / completo / personalizado ---------- */
function giftPanel(c){
 const st=U.gr[c.id]||(U.gr[c.id]={r:'6',from:addD(-90),to:TODAY});
 const gs=S.gifts.filter(g=>g.contactId===c.id).sort((a,b)=>b.date.localeCompare(a.date));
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
 <div style="max-height:260px;overflow:auto">${per.slice(0,60).map(g=>giftRow(g,false)).join('')}</div>`}

/* ---------- cabeçalho do contato ---------- */
/* (banner "Parceiro desde" já vem de app.js) */

/* ---------- igreja: abas, parceria, histórico em painel ---------- */
const CTABS=[['resumo','Resumo'],['dados','Dados'],['parceria','Parceria'],['tarefas','Tarefas'],['historico','Histórico']];
function churchDetail(ch){
 const people=S.contacts.filter(p=>p.igrejaId===ch.id),reqs=S.requests.filter(r=>r.churchId===ch.id);
 if(!CTABS.some(t=>t[0]===U.ctab))U.ctab='resumo';
 const resumo=()=>`<div class="stack">
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Sociedades internas</h3>${btn('newSociety','+ Sociedade','data-id="'+ch.id+'"','soft sm')}</div>
 <div class="grid2">${(ch.societies||[]).map(s=>`<div class="soc"><div class="row" style="justify-content:space-between"><b>${esc(s.name)}</b><span>${ibtn('editSociety','edit','data-id="'+ch.id+'" data-s="'+s.id+'"','Editar sociedade')}</span></div><div class="row" style="margin:8px 0">${s.leaders.map(l=>S.contacts.find(x=>x.id===l)?`<span class="tag" data-a="selP" data-id="${l}">${esc(cById(l).nome)}</span>`:'').join('')||'<span class="mut sml">Sem responsável.</span>'}</div>${btn('newLeader','+ Novo responsável','data-id="'+ch.id+'" data-s="'+s.id+'"','ghost sm')}</div>`).join('')||empty('Nenhuma sociedade cadastrada. Ex.: SAF, UMP, Conselho.')}</div></div>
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
  defs:[{k:'contactId',label:'Parceiro ou igreja',type:'select',src:'contacts'},{k:'by',label:'Quem conversou',type:'select',opts:S.users},{k:'date',label:'Data',type:'date'},{k:'type',label:'Tipo',type:'select',src:'taskTypes'},{k:'presencial',label:'Visita presencial',type:'check'},{k:'qtd',label:'Nº de pessoas contactadas (opcional)',type:'number'},{k:'result',label:'Resultado',type:'select',opts:['Concluído','Atendeu','Não atendeu','Respondido','Enviado','Pendente']},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'O que aconteceu: o que falei, como falei, histórias',type:'textarea',rows:6}],
  save:v=>{if(h)Object.assign(h,v);else S.history.push(Object.assign({id:uid()},v));commit()},
  del:h?()=>{S.history=S.history.filter(x=>x.id!==id);commit()}:null})}

function churchHist(ch){
 const st=U.hr[ch.id]||(U.hr[ch.id]={r:'6'});
 const people=S.contacts.filter(p=>p.igrejaId===ch.id),ids=new Set([ch.id].concat(people.map(p=>p.id)));
 const cur=TODAY.slice(0,7),n=st.r==='all'?0:+st.r;
 let from='';if(n)from=ymAdd(cur,1-n)+'-01';
 const inP=d=>!from||d>=from;
 const hs=S.history.filter(h=>ids.has(h.contactId)&&inP(h.date)).sort((a,b)=>b.date.localeCompare(a.date));
 const evs=S.events.filter(e=>e.churchId===ch.id&&e.date<=TODAY&&inP(e.date)&&/visita|culto|reuni/i.test(e.kind||''));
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
 cfgEnt(d){U.cfgEnt=d.s;U.cfgTab='basico';render()},
 fmv(d){const a=FA(),i=+d.i,j=i+ +d.d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];commit()},
 fren(d){const f=FA()[+d.i];openForm({title:'Renomear campo',defs:[{k:'n',label:'Novo nome',type:'text',full:1}],vals:{n:f.label},save:v=>{if(v.n.trim()){f.label=v.n.trim();commit()}}})},
 fdel(d){const f=FA()[+d.i];if(!f||f.k===ESSENCIAL[U.cfgEnt])return;ask('Excluir o campo “'+f.label+'”? Os valores já preenchidos ficam guardados, mas o campo deixa de aparecer.',()=>{FA().splice(+d.i,1);commit()})},
 fadd(){openForm({title:'Novo campo',defs:[{k:'label',label:'Nome do campo',type:'text',full:1},{k:'type',label:'Tipo',type:'select',opts:[{v:'text',l:'Texto'},{v:'number',l:'Número'},{v:'date',l:'Data'},{v:'check',l:'Caixa sim/não'},{v:'select',l:'Lista de opções'},{v:'textarea',l:'Texto longo'}]},{k:'opts',label:'Opções da lista (separe por vírgula)',type:'text',full:1}],vals:{type:'text'},
  save:v=>{if(!v.label.trim())return;const f={k:'x_'+uid(),label:v.label.trim(),type:v.type||'text',vis:true,builtin:false};if(f.type==='select')f.opts=(v.opts||'').split(',').map(s=>s.trim()).filter(Boolean);FA().push(f);commit()}})},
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
