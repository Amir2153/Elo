
/* ============ utilidades ============ */
const $=(s,r=document)=>r.querySelector(s);
const z=n=>String(n).padStart(2,'0');
const iso=d=>d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate());
const addD=n=>{const d=new Date();d.setDate(d.getDate()+n);return iso(d)};
const TODAY=iso(new Date());
const uid=()=>Math.random().toString(36).slice(2,9);
const R$=v=>(+v||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const fd=s=>{if(!s)return'';const[y,m,d]=s.split('-');return d+'/'+m+(y==='1604'?'':'/'+y)};
const fdm=s=>s?s.slice(8,10)+'/'+s.slice(5,7):'';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const MES=['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const MESL=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const PAL=['#F5C2CC','#F9D2B4','#F7E7A9','#CDEBDD','#B9D8F0','#D9CCF0','#A8D5BA','#C6E3B5','#F2D4E8','#CFE3EE'];
const pc=i=>PAL[i%PAL.length];
const WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
const addDI=(ds,n)=>{const d=new Date(ds+'T12:00');d.setDate(d.getDate()+n);return iso(d)};
const addMI=(ds,n)=>{const d=new Date(ds+'T12:00');d.setMonth(d.getMonth()+n);return iso(d)};
const wdOf=ds=>new Date(ds+'T12:00').getDay();
const ICO={
users:'<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
plus:'<path d="M12 5v14M5 12h14"/>',
flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
chart:'<path d="M18 20V10M12 20V4M6 20v-6"/>',
home:'<path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
sliders:'<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
lock:'<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
trash:'<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>',
phone:'<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/>',
mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M22 7l-10 6L2 7"/>',
check:'<path d="M20 6L9 17l-5-5"/>',
map:'<path d="M21 10c0 7-9 13-9 13S3 17 3 10a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
church:'<path d="M12 2v5M10 4.5h4M6 21V11l6-4 6 4v10M3 21h18M10 21v-5h4v5"/>',
chev:'<path d="M9 18l6-6-6-6"/>',
x:'<path d="M18 6L6 18M6 6l12 12"/>',
search:'<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
up:'<path d="M18 15l-6-6-6 6"/>',down:'<path d="M6 9l6 6 6-6"/>',
camera:'<path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/>',
msg:'<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>',
eye:'<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z"/><circle cx="12" cy="12" r="3"/>',
upload:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
route:'<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
heart:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
coin:'<circle cx="12" cy="12" r="9"/><path d="M14.5 9a3 3 0 0 0-2.5-1.2c-1.5 0-2.7.8-2.7 2s1.2 1.7 2.7 2 2.7.8 2.7 2-1.2 2-2.7 2A3 3 0 0 1 9.5 15M12 6.5v1.3M12 16.2v1.3"/>',
task:'<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h5"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'};
const ic=n=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICO[n]||''}</svg>`;

/* ============ dados ============ */
function demo(){
 const m=(back,day)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-back);d.setDate(day);return iso(d)};
 const phases=[['Nunca contatado',0],['Pedir em breve',0],['Ligar para marcar encontro',0],['Encontro marcado',0],['Ligar para saber decisão',0],['Financeiro',1],['Oração',1],['Mobilizador',1]].map((p,i)=>({id:'f'+i,name:p[0],partner:!!p[1]}));
 const P=i=>'f'+i;
 const churches=[
 {id:'c1',name:'IP Bom Pastor',city:'Uberlândia',state:'MG',pastor:'Rev. Carlos Almeida',phone:'(34) 3000-0001',address:'Av. Exemplo, 100, Centro',lat:-18.92,lng:-48.28,notes:'Primeira igreja a apoiar. Missões no 2º domingo do mês.',societies:[{id:'s1',name:'SAF',leaders:['p3']},{id:'s2',name:'UMP',leaders:['p4']},{id:'s3',name:'Diaconia',leaders:[]}]},
 {id:'c2',name:'IP Esperança',city:'São Paulo',state:'SP',pastor:'Rev. Edson Carvalho',phone:'(11) 3000-0002',address:'Rua Modelo, 250, Pinheiros',lat:-23.55,lng:-46.64,notes:'',societies:[{id:'s4',name:'Junta de Missões',leaders:['p5']}]},
 {id:'c3',name:'IP Semente',city:'Barra Mansa',state:'RJ',pastor:'Rev. Luís Moreira',phone:'(24) 3000-0003',address:'Rua Fictícia, 45',lat:-22.54,lng:-44.17,notes:'',societies:[]},
 {id:'c4',name:'IP Aliança',city:'Brasília',state:'DF',pastor:'Rev. Paulo Santana',phone:'(61) 3000-0004',address:'SQS 000, Asa Sul',lat:-15.79,lng:-47.88,notes:'',societies:[{id:'s5',name:'UPA',leaders:[]}]}];
 const C=(id,nome,conj,ig,fase,o={})=>Object.assign({id,nome,conjuge:conj,igrejaId:ig,fase:P(fase),userStatus:'Ativo',telefone:'(00) 90000-00'+id.slice(1).padStart(2,'0'),whatsapp:'',email:nome.split(' ')[0].toLowerCase().replace(/[^a-z]/g,'')+'@exemplo.com',cidade:'',estado:'',pais:'Brasil',promessaValor:'',promessaFreq:'Mensal',fotos:[],groups:[],notas:'',filhos:'',interesses:''},o);
 const contacts=[
 C('p1','Marcos Ferreira','Lúcia','c1',5,{promessaValor:300,interesses:'Pesca, café, futebol',filhos:'Pedro, Ana',aniv:'1975-03-12',anivConjuge:'1977-07-30',anivCasamento:'2001-11-24',rua:'Rua das Flores, 12',cidade:'Uberlândia',estado:'MG',cep:'38400-000',lado:'Dele',nivel:'Amigo próximo',groups:['g1']}),
 C('p2','Helena Duarte','','c1',6,{notas:'Intercede toda segunda. Prefere WhatsApp.',cidade:'Uberlândia',estado:'MG',groups:['g1']}),
 C('p3','Sônia Ribeiro','Antônio','c1',7,{promessaValor:150,notas:'Líder da SAF. Pode abrir portas em outras igrejas.',cidade:'Uberlândia',estado:'MG',groups:['g2']}),
 C('p4','Tiago Menezes','','c1',3,{promessaFreq:'',cidade:'Uberlândia',estado:'MG',groups:['g2']}),
 C('p5','Roberto Lima','Ana Paula','c2',5,{promessaValor:500,cidade:'São Paulo',estado:'SP',rua:'Rua Modelo, 80',cep:'05400-000',groups:['g1']}),
 C('p6','Edson Carvalho','','c2',2,{promessaFreq:'',cidade:'São Paulo',estado:'SP'}),
 C('p7','Júnia Castro','','c3',4,{promessaFreq:'',cidade:'Barra Mansa',estado:'RJ'}),
 C('p8','Davi Nogueira','','c3',0,{promessaFreq:'',cidade:'Barra Mansa',estado:'RJ'}),
 C('p9','Cláudia Borges','Renato','c4',5,{promessaValor:200,cidade:'Brasília',estado:'DF',groups:['g1']}),
 C('p10','Paulo Santana','','c4',1,{promessaFreq:'',cidade:'Brasília',estado:'DF'})];
 const gifts=[];
 const mk=(cid,val,months,camp)=>{for(let i=months-1;i>=0;i--)gifts.push({id:uid(),contactId:cid,date:m(i,10),amount:val,campaignId:'',desc:'Oferta mensal',method:'Pix'})};
 mk('p1',300,6);mk('p5',500,5);mk('p3',150,6);mk('p9',200,4);
 gifts.push({id:uid(),contactId:'p2',date:m(1,20),amount:100,campaignId:'k2',desc:'Oferta de Natal',method:'Transferência'});
 const tasks=[
 {id:uid(),contactId:'p4',date:TODAY,time:'10:00',type:'Ligar',purpose:'Desafio',desc:'Confirmar encontro e levar o folheto.',done:false,rec:''},
 {id:uid(),contactId:'p6',date:addD(1),time:'',type:'Carta/Email',purpose:'Desafio',desc:'Enviar carta de apresentação.',done:false,rec:''},
 {id:uid(),contactId:'p7',date:addD(-1),time:'',type:'WhatsApp',purpose:'Desafio',desc:'Perguntar se já decidiram.',done:false,rec:''},
 {id:uid(),contactId:'p1',date:addD(3),time:'',type:'Agradecer',purpose:'Agradecer',desc:'Cartão de agradecimento pelos 6 meses.',done:false,rec:''},
 {id:uid(),contactId:'',date:addD(7),time:'',type:'Carta de Oração',purpose:'Envio em massa',desc:'Carta de oração de dezembro.',done:false,rec:'Mensal'},
 {id:uid(),contactId:'p10',date:addD(4),time:'',type:'Ligar',purpose:'Desafio',desc:'Apresentar o projeto.',done:false,rec:''}];
 const history=[
 {id:uid(),contactId:'p1',date:addD(-20),type:'Encontro',result:'Concluído',purpose:'Desafio',campaignId:'',desc:'Café após o culto. Contei a história do chamado para o campo. Marcos se emocionou e disse que quer participar com a família.'},
 {id:uid(),contactId:'p1',date:addD(-14),type:'Ligar',result:'Atendeu',purpose:'Agradecer',campaignId:'',desc:'Ligou para confirmar o valor de R$ 300 por mês.'},
 {id:uid(),contactId:'p5',date:addD(-9),type:'E-mail',result:'Respondido',purpose:'Agradecer',campaignId:'k2',desc:'Agradeci a primeira oferta e enviei a carta de Natal.'},
 {id:uid(),contactId:'p7',date:addD(-5),type:'Encontro',result:'Concluído',purpose:'Desafio',campaignId:'',desc:'Apresentei o projeto. Pediu uma semana para orar e conversar com a esposa.'},
 {id:uid(),contactId:'p3',date:addD(-3),type:'WhatsApp',result:'Respondido',purpose:'Desafio',campaignId:'',desc:'Sônia vai apresentar o projeto na reunião da SAF.'},
 {id:uid(),contactId:'p9',date:addD(-2),type:'Carta de Oração',result:'Enviado',purpose:'Envio em massa',campaignId:'k2',desc:'Carta de oração de novembro.'}];
 const events=[
 {id:uid(),date:addD(2),time:'19:30',title:'Zoom com a IP Bom Pastor',kind:'Zoom',contactId:'',churchId:'c1',place:'Link do Zoom',notes:'Apresentar o relatório do trimestre.'},
 {id:uid(),date:addD(5),time:'09:00',title:'Café com Tiago Menezes',kind:'Visita',contactId:'p4',churchId:'c1',place:'Padaria da praça',notes:''}];
 const campaigns=[
 {id:'k1',name:'Campanha anual 2027',year:2027,desc:'Visitar e atualizar todas as igrejas ao longo de 2027.',actions:[
  {id:uid(),level:'Anual',when:'2027',title:'Apresentar a visão do campo a todas as igrejas',done:false},
  {id:uid(),level:'Anual',when:'2027',title:'Meta: chegar a R$ 3.000 de sustento mensal',done:false},
  {id:uid(),level:'Mensal',when:'Janeiro',title:'Carta de oração + vídeo curto',done:false},
  {id:uid(),level:'Mensal',when:'Fevereiro',title:'Relatório de prestação de contas',done:false},
  {id:uid(),level:'Semanal',when:'Semana 1',title:'Ligar para 3 igrejas',done:false},
  {id:uid(),level:'Semanal',when:'Semana 2',title:'Enviar WhatsApp de oração aos parceiros',done:false}],sent:{}},
 {id:'k2',name:'Carta de Natal 2026',year:2026,desc:'Carta de Natal com agradecimento e pedido de oração.',actions:[
  {id:uid(),level:'Mensal',when:'Dezembro',title:'Enviar a carta de Natal',done:false}],sent:{c1:addD(-4),c2:addD(-4)}}];
 const requests=[
 {id:uid(),churchId:'c2',type:'Vídeo',text:'Pediram um vídeo de 3 minutos para o culto de missões.',due:addD(10),done:false},
 {id:uid(),churchId:'c1',type:'Contato pessoal',text:'A SAF quer uma conversa por Zoom com a família.',due:addD(2),done:false},
 {id:uid(),churchId:'c4',type:'Informação',text:'Querem o relatório financeiro do último ano.',due:addD(15),done:false}];
 return {v:1,goal:3000,accounts:[{id:'a1',name:'Nubank'},{id:'a2',name:'Bradesco'},{id:'a3',name:'Itaú'},{id:'a4',name:'APMT'}],phases,userStatuses:['Ativo','Em oração','Pausado','Encerrado'],taskTypes:['Encontro','Ligar','E-mail','Carta/Email','WhatsApp','Mensagem Facebook','Carta de Oração','Agradecer','Presente','A Fazer'],purposes:['Desafio','Agradecer','Envio em massa','Manter contato','Parabenizar'],contactDays:[1,2,3,4,5],requestTypes:['Vídeo','Informação','Contato pessoal','Outro'],
 groupsCustom:[{id:'g1',name:'Mobilizadores'},{id:'g2',name:'Líderes de igreja'}],
 fields:defFields().contato,fieldsIgr:defFields().igreja,
 churches,contacts,gifts,tasks,history,events,campaigns,requests};
}
const fld=(k,label,type,o={})=>Object.assign({k,label,type,vis:true,builtin:true},o);
function defFields(){
 const f=fld;
 const parc=()=>[f('tipos','Tipos de parceria','multi',{src:'partnerPhases'}),f('parceiroDesde','Parceiro desde','date'),f('proxPedidoValor','Próximo pedido (valor)','number',{money:1,prospect:1}),f('promessaValor','Promessa mensal (valor)','number',{money:1}),f('promessaFreq','Frequência','select',{opts:['Mensal','Trimestral','Semestral','Anual','Única']}),f('informe','Recebe o Informe mensal (PDF) por','select',{opts:['E-mail','WhatsApp','Impresso','Não recebe']}),f('referencia','Indicado por','text'),f('recebimento','Recebimento (conta)','select',{src:'accounts'}),f('falecido','Falecido','check')];
 return {
 contato:{
  basico:[f('nome','Nome','text'),f('igrejaId','Igreja','select',{src:'churches'}),f('userStatus','Status do usuário','select',{src:'userStatuses'}),f('fase','Fase da parceria','select',{src:'phases'}),f('tels','Telefone / WhatsApp','tels'),f('email','E-mail','email')],
  endereco:[f('rua','Rua e número','text'),f('bairro','Bairro','text'),f('cidade','Cidade','text'),f('estado','Estado','text'),f('cep','CEP','text'),f('pais','País','text'),f('comercial','Telefone comercial','tel'),f('site','Site ou rede social','text')],
  parceria:(()=>{const a=parc();a.splice(1,0,f('via','Forma de parceria financeira','select',{opts:['Parceria direta','Parceria via igreja']}),f('viaIgrejaId','Igreja (parceria via igreja)','select',{src:'churches'}));return a})(),
  familia:[f('conjuge','Cônjuge','conj'),f('anivConjuge','Aniversário do cônjuge','date'),f('anivCasamento','Aniversário de casamento','date'),f('aniv','Aniversário (data de nascimento)','date'),f('filhos','Filhos','filhos'),f('parentes','Outros parentes','parentes'),f('interesses','Interesses','text')]},
 igreja:{
  basico:[f('name','Nome da igreja','text'),f('pastor','Pastor','text'),f('tels','Telefone / WhatsApp','tels'),f('email','E-mail','email'),f('userStatus','Status','select',{src:'userStatuses'}),f('fase','Fase da parceria','select',{src:'phases'}),f('notes','Notas','textarea')],
  endereco:[f('address','Endereço','text'),f('city','Cidade','text'),f('state','Estado','text'),f('cep','CEP','text'),f('pais','País','text'),f('site','Site ou rede social','text'),f('lat','Latitude','number'),f('lng','Longitude','number')],
  parceria:parc().filter(x=>x.k!=='falecido')}}}
function defaults(){
 const d=demo();
 Object.assign(d,{goal:0,churches:[],contacts:[],gifts:[],tasks:[],history:[],events:[],campaigns:[],requests:[],groupsCustom:[]});
 d.meta={created:TODAY,lastBackup:''};d.settings={lockMin:5};d.security={};d.users=['Julio','Raquel'];d.sync=newSync();return d}
let S=null;
let saveT=null;
function save(){if(!S||!Vault.isOpen())return;clearTimeout(saveT);saveT=setTimeout(flush,250)}
function flush(){clearTimeout(saveT);if(U.test||!S||!Vault.isOpen())return Promise.resolve();if(S.sync&&S.sync.on&&stamp())queueSync();return Vault.save(S)}
function commit(){save();render()}

/* ============ estado de interface ============ */
const U={auth:false,pw:'',mode:'boot',fails:0,until:0,mapView:null,view:'inicio',sub:{config:'geral',contatos:'pessoas',agenda:'tarefas',campanhas:'campanhas',painel:'visao'},cid:null,tab:'endereco',chid:null,kid:null,q:'',pf:'',tf:'hoje',tt:'',tp:'',hq:'',ht:'',hp:'31',of:'12m',cal:new Date(),calDay:TODAY,gexp:{},mapSel:null,route:null,csv:null,
 an:{m:'media',by:'estado',ch:'col',top:6},pg:{show:'apoio',per:6},cfgTab:'basico',cfgEnt:'contato',ctab:'resumo',gr:{},hr:{},mv:'mapa',rf:{mode:'todas',val:''},tb:{ent:'igrejas',cols:null,sort:'',dir:1,q:''},reqf:'pend'};

/* ============ acessores ============ */
const pById=id=>S.contacts.find(c=>c.id===id)||(S.campo||[]).find(c=>c.id===id);
/* contatos do Campo ficam em listas próprias (S.campo e S.campoIg); o id diz de qual lado é */
const isF=id=>/^f[pi]_/.test(id||'');
const allP=()=>S.contacts.concat(S.campo||[]),allC=()=>S.churches.concat(S.campoIg||[]),allX=()=>allP().concat(allC());
const inFd=()=>U.view==='contatos'&&U.sub.contatos==='campo';
let WX=null;const inW=()=>WX===null?inFd():WX;
const wIn=(id,f)=>{const o=WX;WX=isF(id);try{return f()}finally{WX=o}};
/* W = a lista do lado em que se está trabalhando */
const W={get contacts(){return inW()?(S.campo||(S.campo=[])):S.contacts},set contacts(v){inW()?S.campo=v:S.contacts=v},get churches(){return inW()?(S.campoIg||(S.campoIg=[])):S.churches},set churches(v){inW()?S.campoIg=v:S.churches=v}};
const nmS=c=>c?(isF(c.id)&&String(c.apelido||'').trim()||c.nome||c.name||''):'';
const cById=id=>pById(id)||chById(id);
const chById=id=>S.churches.find(c=>c.id===id)||(S.campoIg||[]).find(c=>c.id===id);
const phOf=c=>S.phases.find(p=>p.id===c.fase);
const tiposOf=c=>Array.isArray(c.tipos)?c.tipos.filter(id=>S.phases.some(p=>p.id===id&&p.partner)):(phOf(c)?.partner?[c.fase]:[]);
const phIdx=c=>{const id=tiposOf(c)[0]||c.fase;return Math.max(0,S.phases.findIndex(p=>p.id===id))};
const isPartner=c=>tiposOf(c).length>0;
const inPhase=(c,p)=>p.partner?tiposOf(c).includes(p.id):(c.fase===p.id&&!isPartner(c));
const allEnts=()=>S.contacts.concat(S.churches);
const entById=id=>cById(id);
const initials=n=>(n||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const pm=c=>{const v=+c.promessaValor||0;return ({'Mensal':v,'Trimestral':v/3,'Semestral':v/6,'Anual':v/12,'Única':0}[c.promessaFreq||'Mensal']??v)};
const totalPledge=()=>allEnts().filter(c=>isPartner(c)||pm(c)>0).reduce((a,c)=>a+pm(c),0);
const ymOf=s=>s.slice(0,7);
const monthKey=(back)=>{const d=new Date();d.setDate(1);d.setMonth(d.getMonth()-back);return d.getFullYear()+'-'+z(d.getMonth()+1)};
const recvMonth=ym=>S.gifts.filter(g=>ymOf(g.date)===ym).reduce((a,g)=>a+(+g.amount||0),0);
const nameOf=id=>id?(nmS(cById(id))||'—'):'Envio em massa';
const campName=id=>S.campaigns.find(k=>k.id===id)?.name||'';
function avatar(c,cls=''){const p=c.fotos&&c.fotos[0],isC=!!chById(c.id),z=(cls.includes('lg')&&p)?` data-a="zoomPh" data-id="${c.id}" title="Ampliar a foto" style="cursor:zoom-in;--c:${pc(phIdx(c))}"`:` style="--c:${pc(phIdx(c))}"`;return `<div class="av ${cls}"${z}>${p?`<img src="${p}" alt="">`:(isC?ic('church'):esc(initials(nmS(c))))}</div>`}
const chip=(t,c)=>`<span class="chip" style="--c:${c||'var(--mint)'}">${esc(t)}</span>`;
const phChip=c=>{const t=tiposOf(c);if(t.length){const i0=S.phases.findIndex(p=>p.id===t[0]);return chip('Parceiro',pc(i0))+t.map(id=>{const i=S.phases.findIndex(p=>p.id===id);return i<0?'':chip(S.phases[i].name,pc(i))}).join('')}const p=phOf(c);return p?chip(p.name,pc(S.phases.indexOf(p))):''};
const btn=(a,label,d='',cls='')=>`<button class="btn ${cls}" data-a="${a}" ${d}>${label}</button>`;
const ibtn=(a,icn,d='',t='')=>`<button class="ib sm" title="${esc(t)}" aria-label="${esc(t)}" data-a="${a}" ${d}>${ic(icn)}</button>`;
const empty=t=>`<div class="empty">${t}</div>`;
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2400)}

/* ============ gráficos ============ */
function bars(items,{h=150,fmt=v=>v}={}){
 if(!items.length)return empty('Sem dados.');
 const w=Math.max(items.length*58,260),max=Math.max(1,...items.map(i=>i.v));
 return `<svg viewBox="0 0 ${w} ${h+34}" class="chart" role="img">`+items.map((it,i)=>{const x=i*58+14,bh=Math.max(3,Math.round(it.v/max*(h-20)));
  return `<rect x="${x}" y="${h-bh}" width="32" height="${bh}" rx="10" fill="${it.c||'#A8D5BA'}"/><text x="${x+16}" y="${h-bh-5}" text-anchor="middle" class="tv">${esc(fmt(it.v))}</text><text x="${x+16}" y="${h+16}" text-anchor="middle" class="tl">${esc(String(it.l).slice(0,9))}</text>`}).join('')+'</svg>'}
function donut(items,{size=150,center=''}={}){
 const tot=items.reduce((a,i)=>a+i.v,0)||1;let off=0;const C=2*Math.PI*40;
 const segs=items.filter(i=>i.v>0).map(i=>{const len=i.v/tot*C;const s=`<circle r="40" cx="60" cy="60" fill="none" stroke="${i.c}" stroke-width="18" stroke-dasharray="${len} ${C-len}" stroke-dashoffset="${-off}" transform="rotate(-90 60 60)"/>`;off+=len;return s}).join('');
 return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img"><circle r="40" cx="60" cy="60" fill="none" stroke="#F1ECE3" stroke-width="18"/>${segs}<text x="60" y="65" text-anchor="middle" class="dc">${esc(center)}</text></svg>`}
const legend=items=>`<div class="leg">${items.map(i=>`<div><i style="background:${i.c}"></i>${esc(i.l)} <b>${esc(i.t??i.v)}</b></div>`).join('')}</div>`;
function ring(p,{size=120,color='#6FAE8A',label=''}={}){
 const C=2*Math.PI*46,v=Math.max(0,Math.min(100,p))/100*C;
 return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" role="img"><circle r="46" cx="60" cy="60" fill="none" stroke="#EFE9DD" stroke-width="13"/><circle r="46" cx="60" cy="60" fill="none" stroke="${color}" stroke-width="13" stroke-linecap="round" stroke-dasharray="${v} ${C}" transform="rotate(-90 60 60)"/><text x="60" y="62" text-anchor="middle" font-size="24" font-weight="800" fill="#2E3B38">${Math.round(p)}%</text><text x="60" y="80" text-anchor="middle" class="tl">${esc(label)}</text></svg>`}
function lines(labels,series,{h=180,goal=null,fmt=v=>v}={}){
 const w=440,pl=42,pr=12,pt=10,pb=26,n=labels.length;
 const all=series.flatMap(s=>s.vals).concat(goal!=null?[goal]:[]);const max=Math.max(1,...all)*1.12;
 const X=i=>pl+(n<2?0:i*(w-pl-pr)/(n-1)),Y=v=>pt+(h-pt-pb)*(1-v/max);
 let o=`<svg viewBox="0 0 ${w} ${h}" class="chart" role="img">`;
 for(let k=0;k<=4;k++){const v=max*k/4,y=Y(v);o+=`<line x1="${pl}" x2="${w-pr}" y1="${y}" y2="${y}" stroke="#EFE9DD"/><text x="${pl-6}" y="${y+3}" text-anchor="end" class="tl">${esc(fmt(Math.round(v)))}</text>`}
 labels.forEach((l,i)=>o+=`<text x="${X(i)}" y="${h-8}" text-anchor="middle" class="tl">${esc(l)}</text>`);
 if(goal!=null)o+=`<line x1="${pl}" x2="${w-pr}" y1="${Y(goal)}" y2="${Y(goal)}" stroke="#E7A07C" stroke-width="2" stroke-dasharray="6 5"/><text x="${w-pr}" y="${Y(goal)-5}" text-anchor="end" class="tv" fill="#C27A54">meta</text>`;
 series.forEach(s=>{const pts=s.vals.map((v,i)=>[X(i),Y(v)]);
  if(s.area)o+=`<path d="M${pts[0][0]},${Y(0)} ${pts.map(p=>'L'+p[0]+','+p[1]).join(' ')} L${pts[pts.length-1][0]},${Y(0)}Z" fill="${s.c}" opacity=".25"/>`;
  o+=`<polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="${s.c}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`+pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="#fff" stroke="${s.c}" stroke-width="2.5"/>`).join('')});
 return o+'</svg>'}
function hbars(items){const max=Math.max(1,...items.map(i=>i.v));return items.map(i=>`<div class="hb" ${i.a||''}><span class="nm">${esc(i.l)}</span><span class="bar" style="--c:${i.c};width:${Math.max(4,i.v/max*100)*0.55}%"></span><span class="n">${esc(i.t??i.v)}</span></div>`).join('')}

/* ============ modal / formulário ============ */
function optList(d){
 if(d.src==='churches')return W.churches.slice().sort(byNm).map(c=>({v:c.id,l:c.name+' · '+c.city}));
 if(d.src==='phases')return S.phases.filter(p=>!p.partner).map(p=>({v:p.id,l:p.name})).concat([{v:'__parc',l:'Parceiro'}]);
 if(d.src==='partnerPhases')return S.phases.filter(p=>p.partner).map(p=>({v:p.id,l:p.name}));
 if(d.src==='contacts')return pplAZ(S.contacts).map(c=>({v:c.id,l:c.nome})).concat(S.churches.slice().sort(byNm).map(c=>({v:c.id,l:'Igreja: '+c.name})),d.np?[]:fOpts());
 if(d.src==='accounts')return S.accounts.map(c=>({v:c.id,l:c.name}));
 if(d.src==='campaigns')return S.campaigns.map(c=>({v:c.id,l:c.name}));
 const a=d.src?S[d.src]:d.opts||[];return a.map(x=>typeof x==='string'?{v:x,l:x}:x)}
const byNm=(a,b)=>String(a.name||'').localeCompare(String(b.name||''),'pt',{sensitivity:'base'});
const nrmG=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function lev(a,b){const n=a.length,m=b.length;if(!n)return m;if(!m)return n;let p2=null,p=[],c=[];for(let j=0;j<=m;j++)p[j]=j;for(let i=1;i<=n;i++){c=[i];for(let j=1;j<=m;j++){const k=a[i-1]===b[j-1]?0:1;c[j]=Math.min(p[j]+1,c[j-1]+1,p[j-1]+k);if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])c[j]=Math.min(c[j],p2[j-2]+1)}p2=p;p=c}return p[m]}
function fzScore(q,t){q=nrmG(q);t=nrmG(t);if(!q)return 1;if(!t)return 0;const ws=t.split(/[^a-z0-9]+/).filter(Boolean),qs=q.split(/\s+/).filter(Boolean);let tot=0;
 for(const w of qs){let b=0;if(t.startsWith(w))b=100;else if(ws.some(x=>x.startsWith(w)))b=90;else if(t.includes(w))b=70;
  else if(w.length>=4){const tol=w.length>=8?2:1;for(const x of ws){const d=Math.min(lev(w,x.slice(0,w.length)),lev(w,x));if(d<=tol)b=Math.max(b,60-d*10)}}
  if(!b)return 0;tot+=b}return tot/qs.length}
function grpOf(d){if(!S||!S.grupos||!S.grupos.length||!d.label||!['text','select',undefined,''].includes(d.type))return null;const n=nrmG(d.label);return S.grupos.find(g=>g.name&&nrmG(g.name)===n)||null}
function famRow(m){m=m||{};const os=(S.relacoes||[]).slice();if(m.rel&&!os.includes(m.rel))os.push(m.rel);return `<div class="famr"><input type="text" name="fam_n" placeholder="Nome" value="${esc(m.nome||'')}"><select name="fam_r"><option value="">Relacionamento</option>${os.map(o=>`<option value="${esc(o)}"${o===m.rel?' selected':''}>${esc(o)}</option>`).join('')}</select><input type="date" name="fam_a" title="Aniversário" value="${esc(m.aniv||'')}"><button type="button" class="ib sm" data-a="famDel" aria-label="Remover">${ic('x')}</button></div>`}
const FT={},FRD={};
function F(d,val){
 if(FT[d.type])return FT[d.type](d,val);
 if(d.type==='section')return `<h4 class="fsec">${esc(d.label)}</h4>`;
 const gp=grpOf(d);if(gp){const os=gp.opts.slice();if(val&&!os.includes(val))os.push(val);d=Object.assign({},d,{type:'select',src:undefined,opts:os})}
 if(d.type==='fam'){const a=Array.isArray(val)&&val.length?val:[{}];return `<div class="fld full"><label>${esc(d.label)}</label><div class="famF">${a.map(famRow).join('')}</div><button type="button" class="btn soft sm" data-a="famAdd">+ Adicionar pessoa</button></div>`}
 if(d.type==='modo'){const pr=val==='presencial';return `<div class="fld full"><label>${esc(d.label)}</label><div class="row" style="gap:22px"><label class="chk"><input type="checkbox" name="f_mOnline"${pr?'':' checked'}> Online</label><label class="chk"><input type="checkbox" name="f_mPres"${pr?' checked':''}> Presencial</label></div></div>`}
 const n='f_'+d.k,v=val??'';let i;
 if(d.type==='select'&&d.k==='igrejaId'&&d.src==='churches')return churchCbx(d,val);
 if(d.type==='textarea')i=`<textarea name="${n}" rows="${d.rows||3}" data-rte="1">${esc(v)}</textarea>`;
 else if(d.type==='select')i=`<select name="${n}"><option value=""></option>${(L=>v&&typeof v==='string'&&(d.opts||d.src==='taskTypes'||d.src==='purposes')&&d.k!=='socId'&&!L.some(o=>o.v==v)?L.concat([{v,l:v}]):L)(optList(d)).map(o=>`<option value="${esc(o.v)}"${o.v==v?' selected':''}>${esc(o.l)}</option>`).join('')}</select>`;
 else if(d.type==='check')i=`<label class="chk"><input type="checkbox" name="${n}"${v?' checked':''}> Sim</label>`;
 else if(d.type==='multi'){const sel=Array.isArray(val)?val:[];const os=optList(d);i=os.length?`<div class="multi">${os.map(o=>`<label class="chk"><input type="checkbox" name="${n}" value="${esc(o.v)}"${sel.includes(o.v)?' checked':''}> ${esc(o.l)}</label>`).join('')}</div>`:'<span class="mut sml">Nenhum tipo cadastrado em Configurações.</span>'}
 else i=`<input type="${d.type||'text'}" name="${n}" value="${esc(v)}"${d.type==='number'?' step="any"':''}>`;
 return `<div class="fld${d.full||d.type==='textarea'||d.type==='multi'?' full':''}"><label>${esc(d.label)}${gp?` <span class="grpb">usa o grupo ${esc(gp.name)}</span>`:''}</label>${i}</div>`}
function readForm(frm,defs){const o={};defs.forEach(d=>{if(d.type==='section')return;if(d.type==='select'&&d.k==='igrejaId'&&d.src==='churches'){o[d.k]=churchCbxRead(frm);return}if(FRD[d.type]){const r=FRD[d.type](frm,d);if(r&&r.__m){delete r.__m;Object.assign(o,r)}else o[d.k]=r;return}if(d.type==='fam'){o[d.k]=[...frm.querySelectorAll('.famr')].map(r=>({id:uid(),nome:r.querySelector('[name=fam_n]').value.trim(),rel:r.querySelector('[name=fam_r]').value,aniv:r.querySelector('[name=fam_a]').value})).filter(m=>m.nome);return}if(d.type==='multi'){o[d.k]=[...frm.querySelectorAll('input[name="f_'+d.k+'"]:checked')].map(x=>x.value);return}const el=frm.elements['f_'+d.k];if(!el)return;o[d.k]=d.type==='check'?el.checked:(d.type==='number'?(el.value===''?'':+el.value):el.value)});return o}
function openForm({title,defs,vals={},save:sv,del,extra='',saveLabel='Salvar'}){
 const m=$('#modal');
 m.innerHTML=`<div class="ov" data-a="closeM"></div><form class="sheet" id="frm"><div class="sh-h"><b>${esc(title)}</b><button type="button" class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div><div class="fgrid">${defs.map(d=>F(d,vals[d.k])).join('')}</div>${extra}<div class="sh-f">${del?`<button type="button" class="btn danger" id="fdel">${ic('trash')} Excluir</button>`:''}<span class="sp"></span><button type="button" class="btn ghost" data-a="closeM">Cancelar</button><button class="btn">${saveLabel}</button></div></form>`;
 m.classList.add('on');
 if(typeof formHook==='function')formHook();
 $('#frm').onsubmit=e=>{e.preventDefault();sv(readForm(e.target,defs),e.target);closeM()};
 if(del)$('#fdel').onclick=()=>ask('Excluir este item? Isso não pode ser desfeito.',()=>{del();closeM()})}
function closeM(){const m=$('#modal');m.classList.remove('on');m.innerHTML=''}
function ask(msg,yes){const d=$('#dlg');d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>Confirmar</b></div><p>${esc(msg)}</p><div class="sh-f"><span class="sp"></span><button class="btn ghost" data-a="closeD">Cancelar</button><button class="btn danger" id="yes">Confirmar</button></div></div>`;d.classList.add('on');$('#yes').onclick=()=>{closeD();yes()}}
function closeD(){const d=$('#dlg');d.classList.remove('on');d.innerHTML=''}

/* ---- formulários de cada entidade ---- */
const contactOpts=[{k:'contactId',label:'Parceiro',type:'select',src:'contacts'}];
function sectionDefs(tabs,fs){fs=fs||S.fields;const T={basico:'Dados básicos',endereco:'Endereço',parceria:'Parceria',familia:'Família'};return tabs.flatMap(t=>[{type:'section',label:T[t]}].concat((fs[t]||[]).filter(f=>f.vis!==false)))}
function contactForm(id,preset={},onSaved){
 const c=id?cById(id):null;
 openForm({title:c?'Editar contato':'Novo contato',defs:sectionDefs(['basico','endereco','parceria','familia']),vals:c||Object.assign({fase:(S.phases.find(p=>!p.partner)||{}).id,userStatus:S.userStatuses[0],pais:'Brasil'},preset),
  save:v=>{let tg=c;if(c)Object.assign(c,v);else{const n=Object.assign({id:'p'+uid(),fotos:[],groups:[],notas:''},v);S.contacts.push(n);tg=n;U.cid=n.id;U.view='contatos';U.sub.contatos='pessoas';onSaved&&onSaved(n.id)}syncDates(tg);commit()},
  del:c?()=>{S.contacts=S.contacts.filter(x=>x.id!==id);S.tasks=S.tasks.filter(t=>t.contactId!==id);S.history=S.history.filter(h=>h.contactId!==id);S.gifts=S.gifts.filter(g=>g.contactId!==id);S.churches.forEach(ch=>ch.societies.forEach(s=>s.leaders=s.leaders.filter(l=>l!==id)));U.cid=null;commit()}:null})}
function tabForm(tab,c){const ch=!!chById(c.id);openForm({title:'Editar '+({basico:'dados básicos',endereco:'endereço',parceria:'parceria',familia:'família'}[tab]),defs:((ch?S.fieldsIgr:S.fields)[tab]||[]).filter(f=>f.vis!==false),vals:c,save:v=>{Object.assign(c,v);if(!ch)syncDates(c);commit()}})}
function taskForm(id,preset={}){
 const t=id?S.tasks.find(x=>x.id===id):null;
 openForm({title:t?'Editar tarefa':'Nova tarefa',vals:t||Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],rec:''},preset),
  defs:[{k:'contactId',label:'Parceiro (vazio = envio em massa)',type:'select',src:'contacts'},{k:'type',label:'Canal',type:'select',src:'taskTypes'},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'date',label:'Data',type:'date'},{k:'time',label:'Hora',type:'time'},{k:'rec',label:'Repetir',type:'select',opts:['Semanal','Mensal','Anual']},{k:'desc',label:'Descrição',type:'textarea'}],
  save:v=>{if(t)Object.assign(t,v);else S.tasks.push(Object.assign({id:uid(),done:false},v));commit()},
  del:t?()=>{S.tasks=S.tasks.filter(x=>x.id!==id);commit()}:null})}
function histForm(id,preset={}){
 const h=id?S.history.find(x=>x.id===id):null;
 openForm({title:h?'Editar registro':'Registrar histórico',vals:h||Object.assign({date:TODAY,type:S.taskTypes[0],purpose:S.purposes[0],by:me()},preset),
  defs:[{k:'contactId',label:'Parceiro',type:'select',src:'contacts'},{k:'by',label:'Quem conversou',type:'select',opts:S.users},{k:'date',label:'Data',type:'date'},{k:'type',label:'Canal',type:'select',src:'taskTypes'},{k:'result',label:'Resultado',type:'select',opts:['Concluído','Atendeu','Não atendeu','Respondido','Enviado','Pendente']},{k:'purpose',label:'Propósito',type:'select',src:'purposes'},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'O que aconteceu: o que falei, como falei, histórias',type:'textarea',rows:6}],
  save:v=>{if(h)Object.assign(h,v);else S.history.push(Object.assign({id:uid()},v));commit()},
  del:h?()=>{S.history=S.history.filter(x=>x.id!==id);commit()}:null})}
function giftForm(id,preset={}){
 const g=id?S.gifts.find(x=>x.id===id):null;
 openForm({title:g?'Editar oferta':'Nova oferta',vals:g||Object.assign({date:TODAY,method:'Pix'},preset),
  defs:[{k:'contactId',label:'Quem deu',type:'select',src:'contacts'},{k:'date',label:'Data',type:'date'},{k:'amount',label:'Valor (R$)',type:'number'},{k:'method',label:'Forma',type:'select',opts:['Pix','Transferência','Boleto','Dinheiro','Cartão']},{k:'campaignId',label:'Campanha',type:'select',src:'campaigns'},{k:'desc',label:'Descrição',type:'text'}],
  save:v=>{if(g)Object.assign(g,v);else{const n=Object.assign({id:uid()},v);S.gifts.push(n);if(n.contactId){if(giftTask(n)!==false)toast('Tarefa “Agradecer” criada.');else toast('Status Desconhecido: não criei tarefa de agradecimento.')}}commit()},
  del:g?()=>{S.gifts=S.gifts.filter(x=>x.id!==id);S.tasks=S.tasks.filter(t=>!(t.auto==='gift:'+id&&!t.done));commit()}:null})}
function eventForm(id,preset={}){
 const e=id?S.events.find(x=>x.id===id):null;
 openForm({title:e?'Editar evento':'Novo evento',vals:e||Object.assign({date:U.calDay||TODAY,kind:'Zoom'},preset),
  defs:[{k:'title',label:'Título',type:'text',full:1},{k:'date',label:'Data',type:'date'},{k:'time',label:'Hora',type:'time'},{k:'kind',label:'Tipo',type:'select',opts:['Zoom','Visita','Reunião','Culto','Outro']},{k:'contactId',label:'Parceiro',type:'select',src:'contacts'},{k:'churchId',label:'Igreja',type:'select',src:'churches'},{k:'place',label:'Local ou link',type:'text'},{k:'notes',label:'Notas',type:'textarea'}],
  save:v=>{if(e)Object.assign(e,v);else S.events.push(Object.assign({id:uid()},v));commit()},
  del:e?()=>{S.events=S.events.filter(x=>x.id!==id);commit()}:null})}
function churchForm(id){
 const c=id?chById(id):null;
 openForm({title:c?'Editar igreja':'Nova igreja',vals:c||{},
  defs:[{k:'name',label:'Nome da igreja',type:'text',full:1},{k:'city',label:'Cidade',type:'text'},{k:'state',label:'Estado',type:'text'},{k:'pastor',label:'Pastor',type:'text'},{k:'phone',label:'Telefone',type:'tel'},{k:'address',label:'Endereço',type:'text',full:1},{k:'lat',label:'Latitude',type:'number'},{k:'lng',label:'Longitude',type:'number'},{k:'notes',label:'Notas',type:'textarea'}],
  extra:`<div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="geoChurch">${ic('map')} Localizar pelo endereço</button><span class="sml mut">Usa o OpenStreetMap (precisa de internet). Você também pode digitar latitude e longitude.</span></div>`,
  save:v=>{if(c)Object.assign(c,v);else{const n=Object.assign({id:'c'+uid(),societies:[]},v);S.churches.push(n);U.chid=n.id;U.view='contatos';U.sub.contatos='igrejas'}commit()},
  del:c?()=>{S.churches=S.churches.filter(x=>x.id!==id);S.contacts.forEach(p=>{if(p.igrejaId===id)p.igrejaId=''});U.chid=null;commit()}:null})}
function societyForm(chId,sid){
 const ch=chById(chId),s=sid?ch.societies.find(x=>x.id===sid):null;
 const sel=new Set(s?s.leaders:[]);
 const extra=`<div class="fld" style="margin-top:10px"><label>Responsáveis (marque um ou mais)</label><div style="max-height:190px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:6px 10px">${pplAZ().map(c=>`<label class="chk" style="padding:4px 0"><input type="checkbox" name="ld" value="${c.id}"${sel.has(c.id)?' checked':''}> ${esc(c.nome)}${c.igrejaId===chId?'':' <span class="mut sml">('+esc(chById(c.igrejaId)?.name||'sem igreja')+')</span>'}</label>`).join('')}</div><div class="sml mut" style="margin-top:6px">Quem ainda não tem cadastro: salve e use “+ Novo responsável”.</div></div>`;
 openForm({title:s?'Editar sociedade interna':'Nova sociedade interna',vals:s||{},defs:[{k:'name',label:'Nome (ex.: SAF, UMP, Conselho, Diaconia, Escola Dominical)',type:'text',full:1}],extra,
  save:(v,frm)=>{const leaders=[...frm.querySelectorAll('input[name=ld]:checked')].map(i=>i.value);if(s){s.name=v.name;s.leaders=leaders}else ch.societies.push({id:'s'+uid(),name:v.name,leaders});commit()},
  del:s?()=>{ch.societies=ch.societies.filter(x=>x.id!==sid);commit()}:null})}
function campaignForm(id){
 const k=id?S.campaigns.find(x=>x.id===id):null;
 openForm({title:k?'Editar campanha':'Nova campanha',vals:k||{year:new Date().getFullYear()},defs:[{k:'name',label:'Nome da campanha',type:'text',full:1},{k:'year',label:'Ano',type:'number'},{k:'desc',label:'Descrição',type:'textarea'}],
  save:v=>{if(k)Object.assign(k,v);else{const n=Object.assign({id:'k'+uid(),actions:[],sent:{}},v);S.campaigns.push(n);U.kid=n.id;U.view='campanhas';U.sub.campanhas='campanhas'}commit()},
  del:k?()=>{S.campaigns=S.campaigns.filter(x=>x.id!==id);U.kid=null;commit()}:null})}
function actionForm(kid,aid){
 const k=S.campaigns.find(x=>x.id===kid),a=aid?k.actions.find(x=>x.id===aid):null;
 openForm({title:a?'Editar ação':'Nova ação da campanha',vals:a||{level:'Mensal'},defs:[{k:'level',label:'Nível',type:'select',opts:['Anual','Mensal','Semanal']},{k:'when',label:'Quando (ex.: Janeiro, Semana 2)',type:'text'},{k:'title',label:'O que fazer',type:'text',full:1}],
  save:v=>{if(a)Object.assign(a,v);else k.actions.push(Object.assign({id:uid(),done:false},v));commit()},
  del:a?()=>{k.actions=k.actions.filter(x=>x.id!==aid);commit()}:null})}
function requestForm(id,preset={}){
 const r=id?S.requests.find(x=>x.id===id):null;
 openForm({title:r?'Editar pedido da igreja':'Novo pedido de igreja',vals:r||Object.assign({type:S.requestTypes[0],due:addD(7)},preset),defs:[{k:'churchId',label:'Igreja',type:'select',src:'churches'},{k:'type',label:'Tipo de pedido',type:'select',src:'requestTypes'},{k:'due',label:'Prazo',type:'date'},{k:'text',label:'O que pediram',type:'textarea'}],
  save:v=>{if(r)Object.assign(r,v);else S.requests.push(Object.assign({id:uid(),done:false},v));commit()},
  del:r?()=>{S.requests=S.requests.filter(x=>x.id!==id);commit()}:null})}
function groupForm(id){
 const g=id?S.groupsCustom.find(x=>x.id===id):null;
 openForm({title:g?'Editar grupo':'Novo grupo',vals:g||{},defs:[{k:'name',label:'Nome do grupo',type:'text',full:1}],
  save:v=>{if(g)g.name=v.name;else S.groupsCustom.push(Object.assign({id:'g'+uid(),name:v.name},inW()?{fld:1}:{}));commit()},
  del:g?()=>{S.groupsCustom=S.groupsCustom.filter(x=>x.id!==id);allP().forEach(c=>{if((c.groups||[]).includes(id))c.groups=c.groups.filter(x=>x!==id)});commit()}:null})}


/* ============ contato regular, balanceamento e tarefas automáticas ============ */
const okDay=ds=>S.contactDays.includes(wdOf(ds))&&!isHol(ds);
function nextOk(ds){let d=ds,i=0;while(!okDay(d)&&i<8){d=addDI(d,1);i++}return d}
const addAuto=t=>{if(!S.tasks.some(x=>x.id===t.id))S.tasks.push(t)};
function loadMap(){const m={};S.tasks.forEach(t=>{if(!t.done&&t.contactId)m[t.date]=(m[t.date]||0)+1});return m}
function planDates(c,balanced,L,opt={}){
 const f=c.freq;if(f&&f.start)balanced=false;/* data definida em Personalizar: nunca é movida pelo Balancear */
 const n=Math.max(1,+f.n||1),stepD=f.unit==='dias'?n:f.unit==='semanas'?7*n:Math.round(30.4*n);
 if(!S.contactDays.length)return[];
 const tomorrow=addD(1),limit=addD(180),out=[],base=opt.base||0;
 const diff=(a,b)=>Math.abs((new Date(a+'T12:00')-new Date(b+'T12:00'))/864e5);
 const pick=(from,to,ideal)=>{let best=null;for(let d=from;d<=to;d=addDI(d,1)){if(d<tomorrow||!okDay(d))continue;const sc=(L[d]||0)*100+diff(d,ideal);if(!best||sc<best.sc)best={d,sc}}return best&&best.d};
 const w=Math.min(7,Math.max(1,Math.round(stepD/4)));
 let first;
 if(opt.after){
  const ideal=f.unit==='meses'?addMI(opt.after,n):addDI(opt.after,stepD);
  first=balanced?pick(addDI(ideal,-w),addDI(ideal,w),ideal):null;
  if(!first)first=nextOk(ideal<tomorrow?tomorrow:ideal);
 }else{
  const from0=f.start&&f.start>=tomorrow?f.start:tomorrow;
  first=balanced?pick(from0,addDI(from0,Math.min(stepD,14)-1),from0):null;
  if(!first)first=nextOk(from0);
 }
 let k=0,d=first;const anchor=first;
 while(out.length<60){
  if(d>limit)break;
  if(f.ends==='on'&&f.endDate&&d>f.endDate)break;
  if(f.ends==='after'&&+f.endCount&&base+out.length>=+f.endCount)break;
  out.push(d);L[d]=(L[d]||0)+1;k++;
  const ideal=f.unit==='meses'?addMI(anchor,n*k):addDI(anchor,stepD*k);
  let nd=balanced?pick(addDI(ideal,-w),addDI(ideal,w),ideal):null;
  if(!nd)nd=nextOk(ideal);
  if(nd<=d)nd=nextOk(addDI(d,1));
  d=nd}
 return out}
function schedule(c,balanced){
 S.tasks=S.tasks.filter(t=>!(t.contactId===c.id&&t.auto==='freq'&&!t.done));
 const ds=planDates(c,balanced,loadMap(),{base:S.tasks.filter(t=>t.contactId===c.id&&t.auto==='freq'&&t.done).length});
 ds.forEach(d=>addAuto({id:'fq:'+c.id+':'+d,contactId:c.id,date:d,time:'',type:c.freq.type||'WhatsApp',purpose:'Manter contato',desc:c.freq.desc||'Oi, como você está?',done:false,rec:'',auto:'freq'}));
 c.freq.mode=balanced?'balanced':'exact';return ds}
function rebalAll(){
 /* contato regular que já terminou fica como está */
 const cs=allX().filter(c=>c.freq&&c.freq.mode&&!(c.freq.ends==='on'&&c.freq.endDate&&c.freq.endDate<=TODAY));
 S.tasks=S.tasks.filter(t=>!(t.auto==='freq'&&!t.done&&cs.some(c=>c.id===t.contactId)));
 cs.filter(c=>c.freq.mode==='exact').concat(cs.filter(c=>c.freq.mode==='balanced')).forEach(c=>schedule(c,c.freq.mode==='balanced'));return cs.length}
function syncDates(c){
 S.tasks=S.tasks.filter(t=>!(t.contactId===c.id&&String(t.auto||'').startsWith('bday')&&!t.done));
 const nm=(c.nome||'').split(' ')[0];
 [['aniv','aniversário de '+nm],['anivConjuge','aniversário de '+(c.conjuge||'cônjuge')],['anivCasamento','aniversário de casamento ('+nm+(c.conjuge?' e '+c.conjuge:'')+')']].forEach(([k,label])=>{
  const v=c[k];if(!v)return;const md=v.slice(5),y=new Date().getFullYear();let d=y+'-'+md;if(d<TODAY)d=(y+1)+'-'+md;
  addAuto({id:'bd:'+c.id+':'+k+':'+d,contactId:c.id,date:d,time:'',type:'Ligar',purpose:'Parabenizar',desc:'Ligar para dar parabéns: '+label+'.',done:false,rec:'Anual',auto:'bday:'+k})})}
const isUnk=id=>{const c=allX().find(x=>x.id===id);return !!c&&nrmG(c.userStatus)==='desconhecido'};
function giftTask(g){if(!g.contactId)return false;if(isUnk(g.contactId))return false;addAuto({id:'gf:'+g.id,contactId:g.contactId,date:nextOk(TODAY),time:'',type:'Agradecer',purpose:'Agradecer',desc:'Agradecer a oferta de '+R$(g.amount)+'.',done:false,rec:'',auto:'gift:'+g.id})}
function migrate(){
 if(!S.contactDays)S.contactDays=[1,2,3,4,5];
 if(!S.meta)S.meta={created:TODAY,lastBackup:''};
 if(!S.settings)S.settings={lockMin:5};
 if(!S.security)S.security={};
 if(!S.users)S.users=['Julio','Raquel'];
 if(!S.sync)S.sync=newSync();
 ['Manter contato','Parabenizar'].forEach(p=>{if(!S.purposes.includes(p))S.purposes.push(p)});
 migrateModel();renew();save()}
/* mantém sempre ~90 dias de contatos regulares à frente, sem mudar o ritmo de cada parceiro */
function extendFreq(c){
 const f=c.freq;if(!f||!f.mode)return 0;
 const all=S.tasks.filter(t=>t.contactId===c.id&&t.auto==='freq');
 const last=all.map(t=>t.date).sort().pop();
 if(last&&last>=addD(90))return 0;
 if(f.ends==='on'&&f.endDate&&last&&last>=f.endDate)return 0;
 if(f.ends==='after'&&+f.endCount&&all.length>=+f.endCount)return 0;
 const bal=f.mode==='balanced';
 const ds=last?planDates(c,bal,loadMap(),{after:last,base:all.length}):planDates(c,bal,loadMap(),{base:0});
 ds.forEach(d=>addAuto({id:'fq:'+c.id+':'+d,contactId:c.id,date:d,time:'',type:f.type||'WhatsApp',purpose:'Manter contato',desc:f.desc||'Oi, como você está?',done:false,rec:'',auto:'freq'}));
 return ds.length}
function renew(){if(S.sync&&S.sync.on&&!S.sync.primary)return;allX().filter(c=>c.freq&&c.freq.mode).forEach(extendFreq)}
function freqLabel(f){const u=f.unit,n=+f.n;return 'A cada '+(n===1?(u==='meses'?'mês':u==='semanas'?'semana':'dia'):n+' '+u)}
function freqCard(c){
 const f=c.freq,L=loadMap();
 const up=S.tasks.filter(t=>t.contactId===c.id&&t.auto==='freq'&&!t.done).sort((a,b)=>a.date.localeCompare(b.date));
 const P=[['Semanal',1,'semanas'],['2 semanas',2,'semanas'],['3 semanas',3,'semanas'],['Mensal',1,'meses'],['2 meses',2,'meses'],['3 meses',3,'meses']];
 const isP=f&&P.some(x=>x[1]==f.n&&x[2]===f.unit);
 return `<div class="card" style="margin-top:16px;background:#FBFAF5"><h3>${ic('msg')} Contato regular</h3>
 <div class="sml mut" style="margin-bottom:8px">De quanto em quanto tempo você quer falar com este parceiro (um “oi, como você está?”, por exemplo). Cai só nos dias de contato definidos em Configurações.</div>
 <div class="row">${P.map(x=>`<button class="chip chipb ${f&&x[1]==f.n&&x[2]===f.unit?'on':''}" style="--c:var(--mint)" data-a="freqPreset" data-n="${x[1]}" data-u="${x[2]}">${x[0]}</button>`).join('')}<button class="chip chipb ${f&&!isP?'on':''}" style="--c:var(--lav)" data-a="freqCustom">Personalizar…</button>${btn('freqBal',ic('chart')+' Balancear','',f&&f.mode==='balanced'?'':'soft')}</div>
 ${f?`<div class="row" style="margin-top:10px"><b>${esc(freqLabel(f))}</b><span class="mut">· ${esc(f.type||'')} · “${esc(f.desc||'')}” · termina: ${f.ends==='on'?fd(f.endDate):f.ends==='after'?'após '+f.endCount+' contatos':'nunca'}</span>${f.mode?chip(f.mode==='balanced'?'Balanceado':'Datas exatas',f.mode==='balanced'?'var(--sun)':'var(--sky)'):''}</div>
 <div class="row" style="margin-top:8px">${btn('freqExact','Agendar nas datas exatas','','ghost sm')}${btn('freqStop','Parar contato regular','','danger sm')}</div>
 <div class="sml mut" style="margin:10px 0 4px">${up.length?'Datas já agendadas (e quantos contatos existem em cada dia). Em Tarefas aparece só a próxima; ao concluir, entra a seguinte.':'Toque em Balancear ou em Agendar para marcar as datas.'}</div>
 <div class="row">${up.slice(0,8).map(t=>`<span class="chip" style="--c:var(--sky)">${WD[wdOf(t.date)]} ${fdm(t.date)} <small style="font-weight:600">· ${L[t.date]||0} no dia</small></span>`).join('')}</div>`:'<div class="sml mut" style="margin-top:8px">Escolha o intervalo acima.</div>'}</div>`}
function loadCard(){
 const L=loadMap(),t=new Date();t.setDate(t.getDate()-((t.getDay()+6)%7));const start=iso(t);
 const days=Array.from({length:28},(_,i)=>addDI(start,i));
 const col=n=>n===0?'#F4F0E7':n<=2?'#CDEBDD':n<=4?'#F7E7A9':'#F5C2CC';
 return `<div class="card"><h3>${ic('chart')} Carga de contatos por dia</h3><div class="cal">${['S','T','Q','Q','S','S','D'].map(x=>`<div class="dh">${x}</div>`).join('')}${days.map(d=>{const ok=okDay(d),n=L[d]||0;return `<button class="d ${d===TODAY?'t':''}" style="background:${ok?col(n):'repeating-linear-gradient(45deg,#F1EEE8,#F1EEE8 4px,#E9E5DC 4px,#E9E5DC 8px)'};min-height:44px;text-align:center;padding:4px 2px" data-a="goCal" data-d="${d}" aria-label="${fd(d)}: ${n} contatos">${+d.slice(8)}<div style="font-size:12px;opacity:.85">${ok?n:''}</div></button>`}).join('')}</div>
 <div class="row sml" style="margin:10px 0"><span class="chip" style="--c:#F4F0E7">0</span><span class="chip" style="--c:#CDEBDD">1–2</span><span class="chip" style="--c:#F7E7A9">3–4</span><span class="chip" style="--c:#F5C2CC">5 ou mais</span><span class="mut">Dias listrados não recebem contato.</span></div>
 ${btn('rebalAll',ic('chart')+' Balancear todos os contatos regulares','','soft')}</div>`}

/* ============ login ============ */
const pwRules=p=>[[p.length>=20,'20 ou mais caracteres'],[/[A-Za-zÀ-ÿ]/.test(p),'letras'],[/\d/.test(p),'números'],[/[^A-Za-zÀ-ÿ\d\s]/.test(p),'símbolos (! @ # $ % …)']];
const pwOk=p=>pwRules(p).every(r=>r[0]);
function loginShell(inner){return `<div class="login"><div class="card"><div class="row" style="margin-bottom:14px"><div class="av" style="--c:var(--sage)">${ic('heart')}</div><div><div class="h2">Elo</div><div class="mut sml">Parceiros de sustento e oração</div></div></div>${inner}</div></div>`}
function renderLogin(){
 const m=U.mode;
 if(m==='boot'){$('#app').innerHTML=loginShell('<div class="mut">Abrindo…</div>');return}
 if(m==='err'||m==='gone'){
  $('#app').innerHTML=loginShell(m==='err'?`<h3 style="margin:0 0 6px">Não consegui ler seus dados agora</h3>
  <div class="sml mut" style="margin-bottom:10px">O navegador não deixou o Elo ler o cofre deste aparelho. <b>Nada foi apagado por esta tela.</b> Toque em “Tentar de novo”. Se continuar, feche as outras abas do Elo, feche e abra o navegador e tente outra vez.</div>
  <div class="row" style="margin-top:14px"><button class="btn" data-a="bootRetry" style="flex:1;justify-content:center">Tentar de novo</button></div>
  <div class="sml mut" style="margin-top:10px">Detalhe: ${esc(U.verr||'sem resposta')}</div>`
  :`<h3 style="margin:0 0 6px">Não encontrei o cofre deste aparelho</h3>
  <div class="sml mut" style="margin-bottom:10px">O Elo já foi usado neste navegador, mas o cofre não apareceu agora. Toque em “Tentar de novo” antes de qualquer outra coisa. Se continuar, restaure o seu backup.</div>
  <div class="row" style="margin-top:14px"><button class="btn" data-a="bootRetry" style="flex:1;justify-content:center">Tentar de novo</button></div>
  <div class="row" style="margin-top:10px"><button class="btn soft sm" data-a="toRestore">Restaurar backup (.elo)</button><button class="btn ghost sm" data-a="bootNew">Começar um cofre novo</button></div>`);return}
 if(m==='setup'){
  $('#app').innerHTML=loginShell(`<h3 style="margin:0 0 6px">Crie a senha do seu cofre</h3>
  <div class="sml mut" style="margin-bottom:10px">Seus dados ficam só neste aparelho, criptografados. Use uma senha longa (de preferência gerada no Bitwarden) e guarde lá. <b>Se você perder a senha, não existe recuperação</b>: só o arquivo de backup, que também usa esta senha.</div>
  <div class="fld"><label for="pw">Nova senha</label><input id="pw" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false"></div>
  <div class="pwmeter" aria-hidden="true">${Array.from({length:20},()=>'<i></i>').join('')}</div>
  <div id="rules" class="row" style="gap:4px 14px;margin-bottom:8px"></div>
  <div class="fld"><label for="pw2">Repita a senha</label><input id="pw2" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false"></div>
  <div class="row" style="margin-top:14px"><button class="btn" data-a="createVault" style="flex:1;justify-content:center">${ic('lock')} Criar cofre</button></div>
  <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="toRestore">Já tenho um backup (.elo)</button></div>`);
  const i=$('#pw'),j=$('#pw2');
  const upd=()=>{const p=i.value;document.querySelectorAll('.pwmeter i').forEach((e,k)=>e.classList.toggle('on',k<p.length));$('#rules').innerHTML=pwRules(p).map(r=>`<span class="rule ${r[0]?'ok':''}">${r[0]?'✓':'○'} ${r[1]}</span>`).join('')+`<span class="rule">${p.length}/20</span>`};
  i.oninput=upd;upd();i.focus();j.onkeydown=e=>{if(e.key==='Enter')A.createVault()};return}
 if(m==='restore'){
  $('#app').innerHTML=loginShell(`<h3 style="margin:0 0 6px">Restaurar de um backup</h3>
  <div class="sml mut" style="margin-bottom:10px">Escolha o arquivo .elo e digite a senha que ele tinha quando foi gerado. Esta senha passa a ser a do cofre deste aparelho.</div>
  <div class="fld"><label for="bf">Arquivo de backup</label><input id="bf" type="file" accept=".elo,application/json,text/plain,*/*"></div>
  <div class="fld"><label for="pw">Senha do backup</label><input id="pw" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false"></div>
  <div class="row" style="margin-top:14px"><button class="btn" data-a="doRestoreFresh" style="flex:1;justify-content:center">${ic('upload')} Restaurar</button></div>
  <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="toBack">Voltar</button></div>`);
  $('#pw').onkeydown=e=>{if(e.key==='Enter')A.doRestoreFresh()};return}
 if(m==='totp'){
  $('#app').innerHTML=loginShell(`<h3 style="margin:0 0 6px">Código do autenticador</h3><div class="sml mut" style="margin-bottom:10px">Abra o Google Authenticator e digite o código de 6 dígitos do Elo.</div><div class="fld"><label for="tc">Código</label><input id="tc" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" style="font-size:24px;letter-spacing:6px;text-align:center"></div><div class="row" style="margin-top:14px"><button class="btn" data-a="totpLogin" style="flex:1;justify-content:center">Confirmar</button></div><div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="lock">Cancelar</button><button class="btn ghost sm" data-a="showUnlock">Não consigo o código</button></div>`);
  const i=$('#tc');i.onkeydown=e=>{if(e.key==='Enter')A.totpLogin()};i.oninput=()=>{if(i.value.length===6)A.totpLogin()};i.focus();return}
 if(m==='recover'){
  const rm=U.rmode||(U.rec?'code':'admin'),hint=(typeof getHint==='function'?getHint():{}),hasMail=((hint.admins||[]).filter(a=>a.n!==hint.me).length>0);
  const tabs=`<div class="seg" role="tablist" style="margin-bottom:12px"><button class="${rm==='admin'?'on':''}" data-a="rmode" data-s="admin">Resgate</button><button class="${rm==='code'?'on':''}" data-a="rmode" data-s="code">Código</button></div>`;
  const body=rm==='code'?`<div class="sml mut" style="margin-bottom:10px">Digite o código de recuperação (25 caracteres) e escolha uma nova senha. Seus dados são mantidos.${U.rec?'':' <b>Este aparelho não tem código criado.</b>'}</div><div class="fld"><label for="rc">Código de recuperação</label><input id="rc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX-XXXXX"></div><div class="fld" style="margin-top:8px"><label for="pw">Nova senha</label><input id="pw" type="password" autocomplete="new-password"></div><div class="fld" style="margin-top:8px"><label for="pw2">Repita a nova senha</label><input id="pw2" type="password" autocomplete="new-password"></div><div class="row" style="margin-top:14px"><button class="btn" data-a="doRecover" style="flex:1;justify-content:center">Recuperar</button></div>`
  :`<div class="sml mut" style="margin-bottom:10px">Peça ao outro administrador (Julio ou Raquel) um <b>pacote de resgate</b> e o <b>código</b> (Configurações › Acessos › Resgate). Vale também o <b>kit de emergência</b> guardado no e-mail e no Bitwarden. <b>Este aparelho será apagado</b> e recriado com a senha nova; os dados voltam pela sincronia.</div><div class="fld"><label for="rzp">Pacote (começa com ELOR1.)</label><textarea id="rzp" rows="3" autocapitalize="off" spellcheck="false" placeholder="ELOR1.…"></textarea></div><div class="fld" style="margin-top:8px"><label for="rzc">Código</label><input id="rzc" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXXX-XXXXX-XXXXX-XXXXX"></div><div class="fld" style="margin-top:8px"><label for="rzpw">Nova senha</label><input id="rzpw" type="password" autocomplete="new-password"></div><div class="fld" style="margin-top:8px"><label for="rzpw2">Repita a nova senha</label><input id="rzpw2" type="password" autocomplete="new-password"></div><div class="row" style="margin-top:14px"><button class="btn" data-a="doRescue" style="flex:1;justify-content:center">Recriar o acesso</button></div>${hasMail?'<div class="row" style="margin-top:10px"><button class="btn soft sm" data-a="rescueMail">Pedir resgate por e-mail ao outro administrador</button></div>':''}`;
  $('#app').innerHTML=loginShell(`<h3 style="margin:0 0 6px">Recuperar acesso</h3>${tabs}${body}<div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="toBack">Voltar</button></div>`);return}
 /* mode lock */
 $('#app').innerHTML=loginShell(`<div class="fld"><label for="pw">Senha do cofre</label><input id="pw" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" placeholder="Digite sua senha"></div>
  <div class="row" style="margin-top:14px"><button class="btn" id="enter" data-a="login" style="flex:1;justify-content:center">${ic('lock')} Entrar</button></div>
  <div id="lmsg" class="sml mut" style="margin-top:10px"></div>
  ${U.bio?`<div class="row" style="margin-top:10px"><button class="btn soft" data-a="bioLogin" style="flex:1;justify-content:center">${ic('lock')} Entrar com biometria</button></div>`:''}
  <div class="row" style="margin-top:10px"><button class="btn ghost sm" data-a="toRecover">Esqueci a senha / conta travada</button><button class="btn ghost sm" data-a="toRestore">Restaurar backup</button></div>`);
 const i=$('#pw');i.onkeydown=e=>{if(e.key==='Enter')A.login()};i.focus();if(U.until>Date.now())tickWait()}
function tickWait(){const b=$('#enter'),m=$('#lmsg');if(!b)return;const left=Math.ceil((U.until-Date.now())/1000);if(left>0){b.disabled=true;m.textContent='Aguarde '+left+' s para tentar de novo.';setTimeout(tickWait,500)}else{b.disabled=false;m.textContent=''}}

/* ============ casca ============ */
const NAV=[['contatos','Contatos','users'],['agenda','Agenda','calendar'],null,['campanhas','Campanhas','flag'],['painel','Painel','chart']];
const TITLES={inicio:'Início',contatos:'Contatos',agenda:'Agenda',campanhas:'Campanhas',painel:'Painel',config:'Configurações',oracao:'Oração'};
function render(){
 if(!U.auth||!S)return renderLogin();
 if(!S.frentes&&typeof migrateA13==='function'){if(!S.meta)S.meta={};if(!S.responsaveis)S.responsaveis=['Julio','Raquel'];migrateA13()}
 const keep=document.activeElement&&document.activeElement.id==='q'?document.activeElement.selectionStart:null;
 const lv=U.view+'|'+JSON.stringify(U.sub||{}),sy=(U._lv===lv)?window.scrollY:0;U._lv=lv;
 const V={inicio:vInicio,contatos:vContatos,agenda:vAgenda,campanhas:vCampanhas,painel:vPainel,config:vConfig,oracao:window.vOracao}[U.view]();
 $('#app').innerHTML=`<header class="top"><button class="logo" data-a="go" data-v="inicio" aria-label="Início"><i>${ic('heart')}</i><span>Elo</span></button><span class="ttl">${TITLES[U.view]}</span><span class="sp"></span><button class="ib" data-a="go" data-v="config" title="Configurações" aria-label="Configurações">${ic('sliders')}</button><button class="ib" data-a="lock" title="Bloquear" aria-label="Bloquear">${ic('lock')}</button></header>
 <main class="main">${V}</main>
 <nav class="nav"><div class="brand"><div class="av" style="--c:var(--sage);width:36px;height:36px">${ic('heart')}</div>Elo</div>${navList().map(n=>n?`<button class="nb ${U.view===n[0]?'on':''}" data-a="go" data-v="${n[0]}">${ic(n[2])}<span>${n[1]}</span></button>`:`<div class="fabw"><button class="fab" data-a="plus" aria-label="Adicionar">${ic('plus')}<b class="fl">Adicionar</b></button><span>Adicionar</span></div>`).join('')}<button class="nb nlock" data-a="lock">${ic('lock')}<span>Bloquear</span></button></nav>`;
 const q=$('#q');if(q){q.oninput=()=>{clearTimeout(U._qt);U._qt=setTimeout(()=>{U[q.dataset.k||'q']=q.value;render()},140)};if(keep!==null){q.focus();q.setSelectionRange(keep,keep)}}
 document.querySelectorAll('[data-c]').forEach(el=>el.onchange=()=>C[el.dataset.c](el));
 afterRender();if(sy)window.scrollTo(0,sy)}
const seg=(items,cur,act='sub')=>`<div class="seg" role="tablist">${(act==='sub'&&typeof pgItems==='function'?pgItems(items):items).map(i=>`<button class="${cur===i[0]?'on':''}" data-a="${act}" data-s="${i[0]}">${i[1]}</button>`).join('')}</div>`;

/* ============ autenticador (TOTP, RFC 6238) ============ */
const B32='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function b32enc(u){let bits=0,v=0,o='';for(const b of u){v=((v<<8)|b)&0xFFFFF;bits+=8;while(bits>=5){o+=B32[(v>>>(bits-5))&31];bits-=5}}if(bits>0)o+=B32[(v<<(5-bits))&31];return o}
function b32dec(t){let bits=0,v=0;const o=[];for(const ch of t.toUpperCase()){const i=B32.indexOf(ch);if(i<0)continue;v=((v<<5)|i)&0xFFFFF;bits+=5;if(bits>=8){o.push((v>>>(bits-8))&255);bits-=8}}return new Uint8Array(o)}
async function hotp(sec,n){const k=await crypto.subtle.importKey('raw',b32dec(sec),{name:'HMAC',hash:'SHA-1'},false,['sign']);const b=new DataView(new ArrayBuffer(8));b.setUint32(0,Math.floor(n/4294967296));b.setUint32(4,n>>>0);const h=new Uint8Array(await crypto.subtle.sign('HMAC',k,b.buffer)),o=h[19]&15;return String((((h[o]&127)<<24)|(h[o+1]<<16)|(h[o+2]<<8)|h[o+3])%1000000).padStart(6,'0')}
/* devolve o passo aceito (para impedir reuso do mesmo código) ou -1 */
async function totpCheck(sec,code,last){const st=Math.floor(Date.now()/30000);for(const d of[0,-1,1]){if(st+d<=last)continue;if(await hotp(sec,st+d)===code)return st+d}return -1}
const TRUST_KEY='elo-trust',TRUST_DAYS=30;
function trustOk(t){try{const id=localStorage.getItem(TRUST_KEY);return !!(id&&t.trust&&t.trust.id===id&&t.trust.exp>Date.now())}catch(e){return false}}
function askTrust(){
 openForm({title:'Confiar neste aparelho?',defs:[],saveLabel:'Confiar por 30 dias',extra:'<div class="note" style="margin-top:10px">Nos próximos 30 dias este aparelho pedirá só a senha (ou a biometria), sem o código do Authenticator. Use só em aparelho seu. Cada aparelho decide separadamente. Você pode cancelar em Configurações → Segurança.</div>',
  save:()=>{const t=S.security&&S.security.totp;if(!t)return;const id=b32enc(crypto.getRandomValues(new Uint8Array(16)));t.trust={id,exp:Date.now()+TRUST_DAYS*864e5};try{localStorage.setItem(TRUST_KEY,id)}catch(e){toast('Este navegador não permite guardar a confiança.');delete t.trust;return}save();toast('Aparelho confiável por 30 dias.');render()}})}
async function finishLogin(method){
 await refreshFlags();U.fails=0;
 const t=S.security&&S.security.totp;
 if(t&&t.trust&&t.trust.exp<=Date.now()){delete t.trust;try{localStorage.removeItem(TRUST_KEY)}catch(e){}save()}
 if(t&&(method==='pw'||t.withBio)&&!trustOk(t)){U.auth=false;U.mode='totp';render();setTimeout(()=>{if(U.mode==='totp')lockNow()},120000);return}
 U.auth=true;U.mode='lock';U.view='inicio';migrate();startIdle();render()}

/* ============ cofre: bloqueio, backup, início ============ */
function showRec(code){
 const em=S.meta.recoveryEmail,body=encodeURIComponent('Código de recuperação do Elo (guarde este e-mail e apague-o se não for mais usar):\n\n'+code+'\n\nServe só para criar uma nova senha no aparelho que tem os dados. Gerado em '+TODAY+'.');
 openForm({title:'Anote este código agora',defs:[],saveLabel:'Já guardei',extra:`<div class="card" style="margin-top:10px;text-align:center"><div style="font-size:20px;font-weight:800;letter-spacing:1px;word-break:break-all">${esc(code)}</div></div><div class="row" style="margin-top:10px"><button type="button" class="btn soft sm" data-a="copyRec" data-code="${esc(code)}">Copiar</button>${em?`<a class="btn ghost sm" href="mailto:${esc(em)}?subject=${encodeURIComponent('Código de recuperação do Elo')}&body=${body}">Enviar para ${esc(em)}</a>`:''}</div><div class="sml mut" style="margin-top:10px">Ele não será mostrado de novo. Para trocar por outro, gere um novo código (o anterior deixa de valer).</div>`,save:()=>{}})}
async function refreshFlags(){try{U.bio=await Vault.hasBio();U.bioW=await Vault.bioWeak();U.rec=await Vault.hasRec()}catch(e){U.bio=U.rec=false}}
const confirm_=m=>window.confirm(m);
let idleT=null,lastAct=Date.now(),sessT0=0;
/* o prazo conta da entrada (senha ou biometria) e continua valendo com o app fechado. Vencido, não corta quem está usando: espera até 5 min sem uso */
const lockM=()=>+(S&&S.settings&&S.settings.lockMin)||5;
const lockDue=()=>{const n=Date.now(),m=lockM();return n-sessT0>m*60000&&n-lastAct>Math.min(m,5)*60000};
function idleReset(){lastAct=Date.now()}
function startIdle(t0){sessT0=t0||Date.now();if(!t0)Vault.sessPut(lockM(),sessT0);vaultMark();askPersist();startSync();setTimeout(()=>{if(S&&U.auth&&!me())askMe()},500);idleReset();clearInterval(idleT);idleT=setInterval(()=>{if(U.auth&&lockDue())lockNow(true)},10000)}
async function lockNow(auto){
 Vault.sessDel();
 if(U.test)testExit(false,true);stopSync();clearInterval(idleT);U.tmpSecret=null;U.fails=0;await flush();Vault.lock();S=null;await refreshFlags();U.auth=false;U.mode='lock';U.cid=null;U.chid=null;U.kid=null;U.csv=null;U.route=null;U.mapSel=null;U.q='';
 closeM();closeD();render();if(auto)toast('O prazo terminou. Entre de novo.')}
window.__lt=0;['touchstart','touchmove','touchend'].forEach(ev=>document.addEventListener(ev,()=>{window.__lt=Date.now()},{passive:true,capture:true}));
['click','keydown','touchstart','scroll','input'].forEach(ev=>document.addEventListener(ev,idleReset,{passive:true,capture:true}));
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')flush();else if(U.auth&&S&&lockDue())lockNow(true)});
addEventListener('pagehide',()=>{flush()});
const isMob=()=>/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||(/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1);
const bkName=()=>'elo-backup-'+iso(new Date())+'.elo';
/* gera o arquivo já com a data de hoje como último backup; a data só vale se ok() for chamado */
async function bkMake(){
 const old=S.meta.lastBackup;await flush();S.meta.lastBackup=iso(new Date());
 let txt;try{txt=await Vault.backup(S)}finally{S.meta.lastBackup=old}
 return txt}
function bkOk(msg){S.meta.lastBackup=iso(new Date());save();render();toast(msg)}
/* o Chrome não deixa compartilhar ".elo"; nesse caso vai como ".elo.txt", que o Elo restaura igual */
function bkFile(txt){const n=bkName(),L=[new File([txt],n,{type:'application/octet-stream'}),new File([txt],n+'.txt',{type:'text/plain'})];
 try{return navigator.share&&navigator.canShare&&L.find(f=>navigator.canShare({files:[f]}))||null}catch(e){return null}}
function bkDown(txt){const name=bkName(),a=document.createElement('a');a.href=URL.createObjectURL(new File([txt],name,{type:'application/octet-stream'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return name}
async function bkShare(file){
 U.bkF=null;
 try{await navigator.share({files:[file],title:'Backup do Elo'});if(S)bkOk('Arquivo entregue ao aplicativo que você escolheu. Confira lá se o envio terminou.')}
 catch(e){if(e.name==='AbortError'){toast('Backup não enviado.');return}
  if(e.name==='NotAllowedError'){/* demorou para criptografar e o navegador pede outro toque */
   U.bkF=file;const d=$('#dlg');d.innerHTML=`<div class="ov" data-a="closeD"></div><div class="sheet"><div class="sh-h"><b>Backup pronto</b></div><p>Toque em Enviar e escolha o Drive.</p><div class="sh-f"><span class="sp"></span><button class="btn ghost" data-a="closeD">Cancelar</button><button class="btn" data-a="driveSend">Enviar</button></div></div>`;d.classList.add('on');return}
  toast('Não consegui enviar: '+(e.message||'erro')+'. Use “Baixar backup”.')}}
async function doBackup(share){
 const txt=await bkMake(),f=share&&bkFile(txt);
 if(f)return bkShare(f);
 bkOk('Backup baixado: '+bkDown(txt))}
/* Google Drive sem cadastro no Google: no celular, o aplicativo Drive recebe o arquivo e pergunta a pasta;
   no computador, a janela de salvar abre a pasta do Google Drive para computador */
async function driveBackup(){
 if(isMob()){const f=bkFile(await bkMake());if(f)return bkShare(f)}
 if(window.showSaveFilePicker){
  let h;try{h=await showSaveFilePicker({id:'elo-backup',suggestedName:bkName(),types:[{description:'Backup do Elo',accept:{'application/octet-stream':['.elo']}}]})}
  catch(e){if(e.name==='AbortError'){toast('Backup não salvo.');return}toast('Não consegui abrir a janela de salvar. Use “Baixar backup”.');return}
  try{const txt=await bkMake(),w=await h.createWritable();await w.write(txt);await w.close();
   if(await (await h.getFile()).text()!==txt)throw new Error('o arquivo gravado não confere');
   bkOk('Backup salvo e conferido: '+h.name)}
  catch(e){toast('O backup não ficou salvo ('+(e.message||'erro')+'). Use “Baixar backup”.')}
  return}
 bkOk('Backup baixado: '+bkDown(await bkMake())+'. Agora envie o arquivo para o Google Drive.')}
function backupBanner(){
 if(!(S.contacts.length+S.churches.length))return '';
 const lb=S.meta.lastBackup,days=lb?Math.round((new Date(TODAY+'T12:00')-new Date(lb+'T12:00'))/864e5):999;
 if(days<=7)return '';
 return `<div class="ban">${ic('lock')} ${lb?'Seu último backup foi há '+days+' dias.':'Você ainda não fez backup.'} ${btn('backup','Fazer backup agora','','soft sm')}${btn('backupDrive','Salvar no Google Drive','','soft sm')}</div>`}

/* ============ início ============ */
function vInicio(){
 const h=new Date().getHours(),sau=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
 const goal=S.goal,pl=totalPledge(),pct=goal?pl/goal*100:0;
 const rec=recvMonth(monthKey(0));
 const partners=allEnts().filter(isPartner).length;
 const tk=S.tasks.filter(t=>!t.done&&t.date<=TODAY).sort((a,b)=>a.date.localeCompare(b.date));
 const ev=S.events.filter(e=>e.date>=TODAY).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,4);
 const fun=S.phases.map((p,i)=>({l:p.name,v:S.contacts.filter(c=>inPhase(c,p)).length,c:pc(i),a:`data-a="goPhase" data-id="${p.id}"`}));
 const rq=S.requests.filter(r=>!r.done).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,3);
 const camp=S.campaigns[0];
 return `<div class="stack">${backupBanner()}<div class="card hl"><div class="row" style="gap:18px;justify-content:space-between"><div><div class="h2">${sau}!</div><div class="mut">Hoje é ${fd(TODAY)}. Você tem ${tk.length} tarefa(s) para fazer.</div><div class="row" style="margin-top:12px">${btn('newTask','Nova tarefa','','soft')}${btn('go','Ver contatos','data-v="contatos"','ghost')}</div></div>${ring(pct,{size:124,label:'da meta'})}</div></div>
 <div class="kpis"><div class="kpi" style="--c:var(--mint)"><b>${R$(pl)}</b><span>Promessas por mês</span></div><div class="kpi" style="--c:var(--sky)"><b>${R$(rec)}</b><span>Recebido neste mês</span></div><div class="kpi" style="--c:var(--peach)"><b>${partners}</b><span>Parceiros ativos</span></div><div class="kpi" style="--c:var(--lav)"><b>${R$(Math.max(0,goal-pl))}</b><span>Falta para a meta</span></div></div>
 <div class="grid2"><div class="card"><h3>${ic('task')} Para fazer hoje</h3>${tk.length?tk.slice(0,6).map(t=>taskRow(t,true)).join(''):empty('Nada pendente. Bom trabalho!')}</div>
 <div class="card"><h3>${ic('users')} Funil de parceiros</h3>${hbars(fun)}<div class="sml mut">Toque numa fase para ver os contatos.</div></div></div>
 <div class="grid2"><div class="card"><h3>${ic('calendar')} Próximos compromissos</h3>${ev.length?ev.map(e=>`<div class="li clk" data-a="goCal" data-d="${e.date}"><div class="av" style="--c:var(--sun);border-radius:14px;font-size:12px;line-height:1.1;text-align:center">${fdm(e.date)}</div><div class="grow"><b>${esc(e.title)}</b><span class="mut sml">${esc(e.time||'')} ${esc(e.kind)}</span></div></div>`).join(''):empty('Sem compromissos.')}</div>
 <div class="card"><h3>${ic('flag')} Pedidos das igrejas</h3>${rq.length?rq.map(r=>`<div class="li clk" data-a="goReq"><div class="grow"><b>${esc(chById(r.churchId)?.name||'')}</b><span class="mut sml">${esc(r.text)}</span></div>${chip(r.type,'var(--rose)')}</div>`).join(''):empty('Nenhum pedido pendente.')}
 ${camp?`<div style="margin-top:12px"><div class="sml mut">${esc(camp.name)}</div><div class="prog"><i style="width:${campPct(camp)}%"></i></div></div>`:''}</div></div></div>`}

/* ============ contatos ============ */
function vContatos(){
 const s=U.sub.contatos;
 return seg([['pessoas','Pessoas'],['igrejas','Igrejas'],['campo','Campo'],['mapa','Mapa']],s==='grupos'?'mapa':s)+(s==='grupos'||s==='mapa'?`<div class="seg segi">${[['mapa','Mapa'],['grupos','Grupos']].map(i=>`<button class="${s===i[0]?'on':''}" data-a="sub" data-s="${i[0]}">${i[1]}</button>`).join('')}</div>`:'')+({pessoas:vPessoas,igrejas:vIgrejas,campo:vCampo,grupos:vGrupos,mapa:vMapa}[s])()}
function vPessoas(){
 const q=U.q.toLowerCase();
 const _sc=new Map();let list=S.contacts.filter(c=>{if(typeof pfOk==='function'?!pfOk(c):(U.pf&&!inPhase(c,S.phases.find(p=>p.id===U.pf)||{})))return false;if(!q)return true;const v=fzScore(q,c.nome+' '+(c.conjuge||'')+' '+(chById(c.igrejaId)?.name||'')+' '+(c.cidade||''));_sc.set(c.id,v);return v>0}).sort((a,b)=>q?((_sc.get(b.id)-_sc.get(a.id))||a.nome.localeCompare(b.nome)):a.nome.localeCompare(b.nome));
 const sel=U.cid&&S.contacts.find(c=>c.id===U.cid);
 return `<div class="md ${sel?'has-sel':''}"><div class="card list-pane"><div class="lph"><div class="row" style="margin-bottom:8px"><div style="flex:1;position:relative"><input id="q" placeholder="Buscar nome, igreja, cidade" value="${esc(U.q)}"></div>${btn('newContact',ic('plus')+' Novo')}</div>
 ${typeof pfSelect==='function'?pfSelect():''}
 <div class="sml mut" style="margin:6px 2px 0">${list.length} contato(s)${dupTag()}</div></div>
 ${list.map(c=>`<div class="li clk ${U.cid===c.id?'sel':''}" data-a="selP" data-id="${c.id}">${avatar(c)}<div class="grow"><b>${esc(c.nome)}${c.conjuge?' & '+esc(c.conjuge):''}</b><span class="mut sml">${esc(chById(c.igrejaId)?.name||'Sem igreja')}</span>${kinLine(c,'up')}</div><div style="text-align:right">${phChipS(c)}${pm(c)?`<div class="sml mut">${R$(pm(c))}/mês</div>`:''}</div></div>`).join('')||empty('Nenhum contato encontrado.')}</div>
 <div class="detail-pane">${sel?contactDetail(sel):`<div class="card empty">${ic('users')}<br>Escolha um contato na lista ou toque em “Novo”.</div>`}</div></div>`}
const TABS=[['endereco','Endereço'],['parceria','Parceria'],['tarefas','Tarefas'],['historico','Histórico'],['grupos','Grupos'],['familia','Família'],['notas','Notas'],['fotos','Fotos']];
function contactDetail(c){
 const ch=chById(c.igrejaId);
 return `<div class="card"><button class="btn ghost sm back" data-a="back" style="margin-bottom:10px">${ic('chev')} Voltar</button>
 <div class="row" style="gap:14px">${avatar(c,'lg')}<div style="flex:1;min-width:180px"><div class="h2 hk">${headKin(c)}</div><div class="row" style="margin-top:10px">${phChip(c)}${c.userStatus?chip(c.userStatus,'var(--sky)'):''}${ch?`<span class="tag" data-a="openChurch" data-id="${ch.id}">${ic('church')} ${esc(ch.name)}</span>`:''}</div></div>
 <div class="row">${c.telefone?`<a class="ib" href="tel:${esc(c.telefone)}" title="Ligar" aria-label="Ligar">${ic('phone')}</a>`:''}${c.email?`<a class="ib" href="mailto:${esc(c.email)}" title="E-mail" aria-label="E-mail">${ic('mail')}</a>`:''}${btn('editContact',ic('edit')+' Editar','data-id="'+c.id+'"','soft')}</div></div>
 ${(c.parceiroDesde||c.proxPedidoData)?`<div class="note" style="margin-top:12px">Parceiro desde: ${fd(c.parceiroDesde||c.proxPedidoData)}</div>`:''}
 ${kinBadBox(c)}<div class="tabs" role="tablist">${TABS.map(t=>`<button class="${U.tab===t[0]?'on':''}" data-a="tab" data-t="${t[0]}">${t[1]}</button>`).join('')}</div>
 ${({endereco:()=>fieldsView('endereco',c),parceria:()=>tParceria(c),tarefas:()=>tTarefas(c),historico:()=>tHistorico(c),grupos:()=>tGrupos(c),familia:()=>fieldsView('familia',c),notas:()=>tNotas(c),fotos:()=>tFotos(c),oracao:()=>tOracao(c)})[U.tab]()}</div>`}
function fval(d,c){const v=c[d.k];if(d.type==='check')return v?'Sim':'Não';if(v===''||v==null)return '<span class="mut">—</span>';if(d.type==='date')return fd(v);if(d.money)return R$(v);if(d.type==='select'){const o=optList(d).find(x=>x.v==v);return esc(o?o.l:v)}return esc(v)}
function fieldsView(tab,c){return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="mut sml">Os campos desta aba podem ser mudados em Configurações.</span>${btn('editTab',ic('edit')+' Editar','data-t="'+tab+'"','soft sm')}</div><div class="kv">${S.fields[tab].filter(f=>f.vis).map(d=>`<div><small>${esc(d.label)}</small>${fval(d,c)}</div>`).join('')}</div>${tab==='familia'?famExtra(c):''}`}
function famExtra(c){const ds=[['Aniversário',c.aniv],['Cônjuge',c.anivConjuge],['Casamento',c.anivCasamento]].filter(x=>x[1]);return ds.length?`<div class="row" style="margin-top:14px">${ds.map(d=>`<span class="chip" style="--c:var(--rose)">${ic('heart')} ${d[0]} ${fdm(d[1])}</span>`).join('')}</div>`:''}
function tParceria(c){
 const gs=S.gifts.filter(g=>g.contactId===c.id).sort((a,b)=>b.date.localeCompare(a.date));
 const series=Array.from({length:6},(_,i)=>{const ym=monthKey(5-i);return{l:MES[+ym.slice(5)-1],v:gs.filter(g=>ymOf(g.date)===ym).reduce((a,g)=>a+(+g.amount||0),0),c:'#A8D5BA'}});
 return `<h3 style="margin-bottom:8px">Fase da parceria</h3><div class="steps">${S.phases.map((p,i)=>`<button class="step ${c.fase===p.id?'on':''}" style="--c:${pc(i)}" data-a="setPhase" data-id="${p.id}">${esc(p.name)}<i>${p.partner?'Parceiro':'Em andamento'}</i></button>`).join('')}</div>
 <div style="margin-top:14px">${fieldsView('parceria',c)}</div>
 ${freqCard(c)}
 <h3 style="margin:18px 0 6px">${ic('coin')} Ofertas deste parceiro ${btn('newGift','+ Oferta','data-cid="'+c.id+'"','soft sm')}</h3>
 <div class="grid2"><div>${bars(series,{h:110,fmt:v=>v?Math.round(v):''})}</div><div>${gs.length?gs.slice(0,6).map(g=>giftRow(g,false)).join(''):empty('Nenhuma oferta registrada.')}</div></div>`}
function giftRow(g,showName){return `<div class="li"><div class="av" style="--c:var(--mint);border-radius:14px;font-size:11px;text-align:center;line-height:1.1">${fdm(g.date)}</div><div class="grow"><b>${R$(g.amount)}${showName?' · '+esc(nameOf(g.contactId)):''}</b><span class="mut sml">${esc(g.desc||'')} ${g.method?'· '+esc(g.method):''} ${g.campaignId?'· '+esc(campName(g.campaignId)):''}</span>${advTag(g)}</div>${ibtn('editGift','edit','data-id="'+g.id+'"','Editar oferta')}</div>`}
function taskRow(t,showName){
 const late=!t.done&&t.date<TODAY;
 return `<div class="li"><button class="chkbox ${t.done?'on':''}" data-a="toggleTask" data-id="${t.id}" aria-label="Concluir">${t.done?ic('check'):''}</button><div class="grow ${t.done?'done':''}"><b>${esc(t.type)}${showName||!t.contactId?' · '+esc(nameOf(t.contactId)):''}</b></div><div style="text-align:right"><div class="sml" style="color:${late?'#B24A62':'var(--mut)'};font-weight:700">${late?'Atrasada ':''}${fdm(t.date)} ${esc(t.time||'')}</div>${t.purpose?chip(t.purpose,'var(--lav)'):''}${t.rec?chip('↻ '+t.rec,'var(--sun)'):''}</div>${ibtn('editTask','edit','data-id="'+t.id+'"','Editar tarefa')}</div>`}
function tTarefas(c){const ts=S.tasks.filter(t=>t.contactId===c.id).sort((a,b)=>a.date.localeCompare(b.date));return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><h3>Tarefas deste parceiro</h3>${btn('newTask','Agendar tarefa','data-cid="'+c.id+'"','soft sm')}</div>${ts.map(t=>taskRow(t,false)).join('')||empty('Nenhuma tarefa agendada.')}`}
function histRow(h,showName){return `<div class="li" style="align-items:flex-start"><div class="av" style="--c:var(--sky);border-radius:14px;font-size:11px;text-align:center;line-height:1.1">${fdm(h.date)}</div><div class="grow"><b style="white-space:normal">${esc(h.type)}${showName?' · '+esc(nameOf(h.contactId)):''} ${h.result?chip(h.result,'var(--mint)'):''}${h.by?chip(h.by,h.by===(S.users||[])[0]?'var(--sky)':'var(--peach)'):''}</b><span class="mut sml" style="white-space:pre-wrap">${esc(h.desc||'')}</span><div class="row" style="margin-top:4px">${h.purpose?chip(h.purpose,'var(--lav)'):''}${h.campaignId?chip(campName(h.campaignId),'var(--sun)'):''}</div></div>${ibtn('editHist','edit','data-id="'+h.id+'"','Editar registro')}</div>`}
function tHistorico(c){const hs=S.history.filter(h=>h.contactId===c.id).sort((a,b)=>b.date.localeCompare(a.date));return `<div class="row" style="justify-content:space-between;margin-bottom:6px"><h3>Histórico com este parceiro</h3>${btn('newHist','Registrar','data-cid="'+c.id+'"','soft sm')}</div>${hs.map(h=>histRow(h,false)).join('')||empty('Nada registrado ainda. Registre encontros, ligações e o que foi conversado.')}`}
function tGrupos(c){
 const ch=chById(c.igrejaId);
 return `<div class="note blue" style="margin-bottom:12px">Grupos automáticos: ${esc(c.estado||ch?.state||'—')} › ${esc(c.cidade||ch?.city||'—')} › ${esc(ch?.name||'sem igreja')}</div>
 <div class="row" style="justify-content:space-between"><h3>Meus grupos</h3>${btn('newGroup','+ Novo grupo','','soft sm')}</div>
 ${S.groupsCustom.filter(g=>!!g.fld===isF(c.id)).map(g=>`<label class="li"><input type="checkbox" data-c="grp" data-id="${g.id}" ${ (c.groups||[]).includes(g.id)?'checked':''}><div class="grow"><b>${esc(g.name)}</b></div>${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</label>`).join('')||empty('Nenhum grupo ainda.')}`}
function tNotas(c){return `<h3 style="margin-bottom:6px">Notas</h3><textarea id="notas" rows="9" data-rte="1" data-rk="notas:${c.id}" placeholder="Escreva livremente: preferências, cuidados, assuntos que importam a esse parceiro.">${esc(c.notas||'')}</textarea><div class="row" style="margin-top:8px"><span class="sp"></span>${btn('saveNotes','Salvar nota','data-id="'+c.id+'"')}</div>`}
function tFotos(c){return `<div class="row" style="justify-content:space-between;margin-bottom:8px"><h3>Fotos</h3><label class="btn soft sm" style="cursor:pointer">${ic('camera')} Tirar ou escolher foto<input type="file" accept="image/*" capture="environment" hidden data-c="photo" data-id="${c.id}"></label></div>
 <div class="sml mut" style="margin-bottom:10px">A primeira foto vira o retrato do contato. No celular, o botão abre a câmera ou a galeria.</div>
 <div class="grid3" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${(c.fotos||[]).map((p,i)=>`<div style="position:relative"><img src="${p}" alt="Foto ${i+1}" style="width:100%;aspect-ratio:1;object-fit:cover;border-radius:16px">${i?`<button class="btn sm soft" style="position:absolute;left:6px;bottom:6px" data-a="mainPhoto" data-id="${c.id}" data-i="${i}">Principal</button>`:'<span class="chip" style="position:absolute;left:6px;bottom:8px;--c:var(--sun)">Principal</span>'}<button class="ib sm" style="position:absolute;right:6px;top:6px" data-a="delPhoto" data-id="${c.id}" data-i="${i}" aria-label="Remover">${ic('x')}</button></div>`).join('')||empty('Sem fotos.')}</div>`}

/* ---- igrejas ---- */
function vIgrejas(){
 const q=U.q.toLowerCase();const _sc=new Map();const list=S.churches.filter(c=>{if(!q)return true;const v=fzScore(q,c.name+' '+(c.city||'')+' '+(c.pastor||''));_sc.set(c.id,v);return v>0}).sort((a,b)=>q?((_sc.get(b.id)-_sc.get(a.id))||a.name.localeCompare(b.name)):a.name.localeCompare(b.name));
 const sel=U.chid&&chById(U.chid);
 return `<div class="md ${sel?'has-sel':''}"><div class="card list-pane"><div class="lph"><div class="row" style="margin-bottom:8px"><div style="flex:1"><input id="q" placeholder="Buscar igreja ou cidade" value="${esc(U.q)}"></div>${btn('newChurch',ic('plus')+' Nova')}</div></div>
 ${list.map(c=>`<div class="li clk ${U.chid===c.id?'sel':''}" data-a="selC" data-id="${c.id}">${avatar(c)}<div class="grow"><b>${esc(c.name)}</b><span class="mut sml">${esc(c.city)}/${esc(c.state)} · ${S.contacts.filter(p=>p.igrejaId===c.id).length} contato(s)</span></div>${ic('chev')}</div>`).join('')||empty('Nenhuma igreja.')}</div>
 <div class="detail-pane">${sel?churchDetail(sel):`<div class="card empty">${ic('church')}<br>Escolha uma igreja.</div>`}</div></div>`}
function churchDetail(ch){
 const people=S.contacts.filter(p=>p.igrejaId===ch.id);
 const reqs=S.requests.filter(r=>r.churchId===ch.id);
 return `<div class="stack"><div class="card"><button class="btn ghost sm back" data-a="back" style="margin-bottom:10px">${ic('chev')} Voltar</button>
 <div class="row" style="gap:14px"><div class="av lg" style="--c:var(--lav)">${ic('church')}</div><div style="flex:1"><div class="h2">${esc(ch.name)}</div><div class="mut">${esc(ch.city)}/${esc(ch.state)}</div></div>${btn('editChurch',ic('edit')+' Editar','data-id="'+ch.id+'"','soft')}</div>
 <div class="kv" style="margin-top:12px"><div><small>Pastor</small>${esc(ch.pastor||'—')}</div><div><small>Telefone</small>${esc(ch.phone||'—')}</div><div><small>Endereço</small>${esc(ch.address||'—')}</div><div><small>Notas</small>${esc(ch.notes||'—')}</div></div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">Sociedades internas</h3>${btn('newSociety','+ Sociedade','data-id="'+ch.id+'"','soft sm')}</div>
 <div class="grid2">${ch.societies.map(s=>`<div class="soc"><div class="row" style="justify-content:space-between"><b>${esc(s.name)}</b><span>${ibtn('editSociety','edit','data-id="'+ch.id+'" data-s="'+s.id+'"','Editar sociedade')}</span></div><div class="row" style="margin:8px 0">${s.leaders.map(l=>cById(l)?`<span class="tag" data-a="selP" data-id="${l}">${esc(cById(l).nome)}</span>`:'').join('')||'<span class="mut sml">Sem responsável.</span>'}</div>${btn('newLeader','+ Novo responsável','data-id="'+ch.id+'" data-s="'+s.id+'"','ghost sm')}</div>`).join('')||empty('Nenhuma sociedade cadastrada. Ex.: SAF, UMP, Conselho.')}</div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">${ic('flag')} Pedidos desta igreja</h3>${btn('newReq','+ Pedido','data-id="'+ch.id+'"','soft sm')}</div>${reqs.map(r=>reqRow(r,false)).join('')||empty('Nenhum pedido.')}</div>
 <div class="card"><h3>Campanhas</h3>${S.campaigns.map(k=>`<div class="li"><div class="grow"><b>${esc(k.name)}</b><span class="mut sml">${k.sent[ch.id]?'Enviada em '+fd(k.sent[ch.id]):'Ainda não enviada'}</span></div>${btn('toggleSent',k.sent[ch.id]?'Desmarcar':'Marcar enviada','data-k="'+k.id+'" data-id="'+ch.id+'"','soft sm')}</div>`).join('')}</div>
 <div class="card"><h3>${ic('users')} Contatos desta igreja</h3>${people.map(p=>`<div class="li clk" data-a="selP" data-id="${p.id}">${avatar(p)}<div class="grow"><b>${esc(p.nome)}</b></div>${phChipS(p)}</div>`).join('')||empty('Nenhum contato ligado a esta igreja.')}<div style="margin-top:8px">${btn('newContact','+ Novo contato nesta igreja','data-ch="'+ch.id+'"','soft sm')}</div></div></div>`}
function reqRow(r,showCh){return `<div class="li"><button class="chkbox ${r.done?'on':''}" data-a="toggleReq" data-id="${r.id}" aria-label="Concluir">${r.done?ic('check'):''}</button><div class="grow ${r.done?'done':''}"><b style="white-space:normal">${showCh?esc(chById(r.churchId)?.name||'')+' · ':''}${esc(r.type)}</b><span class="mut sml">${esc(r.text)}</span></div><span class="sml mut">até ${fdm(r.due)}</span>${ibtn('editReq','edit','data-id="'+r.id+'"','Editar pedido')}</div>`}

/* ---- grupos ---- */
function vGrupos(){
 const states=[...new Set(S.churches.map(c=>c.state))].sort();
 const sel=U.chid&&chById(U.chid);
 const tree=states.map(st=>{const cities=[...new Set(S.churches.filter(c=>c.state===st).map(c=>c.city))].sort();const ks='s:'+st;const open=U.gexp[ks]!==false;
  return `<li><div class="tn" data-a="gx" data-k="${ks}">${ic(open?'down':'chev')} ${esc(st)} <span class="mut sml">${S.churches.filter(c=>c.state===st).length}</span></div>${open?'<ul>'+cities.map(ci=>{const kc='c:'+st+ci;const o2=U.gexp[kc]!==false;return `<li><div class="tn" data-a="gx" data-k="${kc}">${ic(o2?'down':'chev')} ${esc(ci)}</div>${o2?'<ul>'+S.churches.filter(c=>c.state===st&&c.city===ci).map(c=>`<li><div class="tn ${U.chid===c.id?'sel':''}" data-a="selC2" data-id="${c.id}">${ic('church')} ${esc(c.name)} <span class="mut sml">${S.contacts.filter(p=>p.igrejaId===c.id).length}</span></div></li>`).join('')+'</ul>':''}</li>`}).join('')+'</ul>':''}</li>`}).join('');
 return `<div class="md ${sel?'has-sel':''}"><div class="list-pane stack"><div class="card"><h3>Por estado, cidade e igreja</h3><div class="tree"><ul>${tree}</ul></div><div class="sml mut" style="margin-top:6px">Toque numa igreja para ver os detalhes ao lado.</div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Meus grupos</h3>${btn('newGroup','+ Novo','','soft sm')}</div>${S.groupsCustom.map(g=>{const m=S.contacts.filter(c=>(c.groups||[]).includes(g.id));return `<div class="li"><div class="grow"><b>${esc(g.name)}</b><span class="mut sml">${m.map(x=>esc(x.nome.split(' ')[0])).join(', ')||'Sem membros'}</span></div>${chip(m.length+'', 'var(--lav)')}${ibtn('editGroup','edit','data-id="'+g.id+'"','Editar grupo')}</div>`}).join('')}</div></div>
 <div class="detail-pane">${sel?churchDetail(sel):`<div class="card empty">${ic('church')}<br>Escolha uma igreja na árvore.</div>`}</div></div>`}

/* ---- mapa (OpenStreetMap via Leaflet) e roteiro ---- */
function hav(a,b){const R=6371,r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lng-a.lng)*r;const x=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2;return 2*R*Math.asin(Math.sqrt(x))*1.3}
const hasGeo=c=>c.lat!==''&&c.lat!=null&&c.lng!==''&&c.lng!=null&&isFinite(+c.lat)&&isFinite(+c.lng);
const geoChurches=()=>S.churches.filter(hasGeo).map(c=>({...c,lat:+c.lat,lng:+c.lng}));
let LM=null;
function vMapa(){
 const pts=geoChurches(),all=S.churches.length;
 const sel=U.mapSel&&chById(U.mapSel);
 return `<div class="stack">${pts.length<all?`<div class="note">${all-pts.length} igreja(s) sem localização. Abra a igreja, toque em Editar e use “Localizar pelo endereço”.</div>`:''}
 <div class="grid2" style="align-items:start"><div class="card"><div id="lmap" role="application" aria-label="Mapa dos parceiros"></div><div class="sml mut" style="margin-top:6px">© colaboradores do OpenStreetMap. Os pedaços de mapa já vistos ficam guardados no aparelho para gastar menos dados.</div></div><div class="stack">
 <div class="card">${sel?`<h3>${ic('church')} ${esc(sel.name)}</h3><div class="mut sml">${esc(sel.address||'')} · ${esc(sel.city)}/${esc(sel.state)}</div><div class="row" style="margin:10px 0">${btn('openChurch','Ver igreja','data-id="'+sel.id+'"','soft sm')}</div>${S.contacts.filter(p=>p.igrejaId===sel.id).map(p=>`<div class="li clk" data-a="selP" data-id="${p.id}">${avatar(p)}<div class="grow"><b>${esc(p.nome)}</b></div>${phChipS(p)}</div>`).join('')}`:`<div class="empty">Toque num ponto do mapa para ver os parceiros daquela igreja.</div>`}</div>
 ${routeCard(pts)}</div></div></div>`}
function initMap(){
 if(LM){LM.remove();LM=null}
 const el=$('#lmap');if(!el||typeof L==='undefined')return;
 const pts=geoChurches();
 LM=L.map(el,{worldCopyJump:true});
 L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,crossOrigin:true,attribution:'© OpenStreetMap'}).addTo(LM);
 pts.forEach(c=>{const n=S.contacts.filter(p=>p.igrejaId===c.id).length,on=U.mapSel===c.id;
  L.marker([c.lat,c.lng],{title:c.name,icon:L.divIcon({className:'',html:`<div class="pinb${on?' on':''}"><b>${n}</b></div><div class="pinl">${esc(c.city)}</div>`,iconSize:[34,34],iconAnchor:[17,17]})}).addTo(LM).on('click',()=>{U.mapSel=c.id;render()})});
 const R=U.route;
 if(R&&R.stops.length){const ll=[R.start,...R.stops].filter(hasGeo).map(s=>[+s.lat,+s.lng]);L.polyline(ll,{color:'#E7A07C',weight:4,dashArray:'9 7'}).addTo(LM)}
 if(U.mapView){LM.setView(U.mapView.c,U.mapView.z)}
 else if(pts.length>1){LM.fitBounds(pts.map(p=>[p.lat,p.lng]),{padding:[40,40],maxZoom:10})}
 else if(pts.length===1){LM.setView([pts[0].lat,pts[0].lng],9)}
 else LM.setView([-15.8,-47.9],4);
 LM.on('moveend',()=>{const c=LM.getCenter();U.mapView={c:[c.lat,c.lng],z:LM.getZoom()}})}
function afterRender(){if(U.view==='contatos'&&U.sub.contatos==='mapa')initMap();else if(LM){LM.remove();LM=null}}
const hm=t=>z(Math.floor(t/60)%24)+':'+z(t%60);
function routeCard(pts){
 const R=U.route;
 let body='';
 if(R&&R.stops.length){
  let lastDay=0;
  body=`<div style="margin-top:12px">${R.legs.map((l,i)=>{const st=R.stops[i];const head=l.day!==lastDay?`<div class="sml" style="font-weight:800;margin:10px 0 4px">Dia ${l.day} · ${WD[wdOf(l.date)]} ${fd(l.date)}</div>`:'';lastDay=l.day;
   const nav=hasGeo(st)?`<a class="btn ghost sm" href="geo:${st.lat},${st.lng}?q=${st.lat},${st.lng}(${encodeURIComponent(st.name)})">Navegar</a>`:'';
   return head+`<div class="li"><div class="av" style="--c:var(--peach)">${i+1}</div><div class="grow"><b>${esc(st.name)}</b><span class="mut sml">${esc(st.city)} · ${Math.round(l.km)} km · chegada ${l.t}</span></div>${nav}</div>`}).join('')}
   <div class="sml mut" style="margin:8px 0">Total estimado: ${Math.round(R.total)} km em ${R.days} dia(s). Ordem pelo vizinho mais próximo, 70 km/h de média e 90 min por visita, dias de 9h às 19h. Distância em linha reta ×1,3: confira no app de mapas antes de sair.</div>${btn('saveRoute','Salvar no calendário','','soft')}</div>`}
 return `<div class="card"><h3>${ic('route')} Bolar visita</h3>
 <div class="fgrid"><div class="fld"><label>Data da visita</label><input type="date" id="rdate" value="${R?.date||addD(7)}"></div><div class="fld"><label>Ponto de partida</label><select id="rstart">${pts.map(c=>`<option value="${c.id}"${R?.startId===c.id?' selected':''}>${esc(c.city)} · ${esc(c.name)}</option>`).join('')}</select></div></div>
 <div class="fld" style="margin-top:8px"><label>Igrejas a visitar</label><div style="max-height:150px;overflow:auto;border:1px solid var(--line);border-radius:12px;padding:6px 10px">${pts.map(c=>`<label class="chk" style="padding:3px 0"><input type="checkbox" name="rv" value="${c.id}"${(R?.ids||[]).includes(c.id)?' checked':''}> ${esc(c.name)} <span class="mut sml">${esc(c.city)}</span></label>`).join('')||'<span class="mut sml">Nenhuma igreja com localização ainda.</span>'}</div></div>
 <div class="row" style="margin-top:10px">${btn('makeRoute',ic('route')+' Montar roteiro')}</div>${body}</div>`}

/* ============ agenda ============ */
function vAgenda(){const s=U.sub.agenda;return seg([['tarefas','Tarefas'],['calendario','Calendário'],['historico','Histórico']],s)+({tarefas:vTarefas,calendario:vCal,historico:vHist})[s]()}
function vTarefas(){
 const T=TODAY,tm=addD(1),w=addD(7);
 const flt={atrasadas:t=>!t.done&&t.date<T,hoje:t=>!t.done&&t.date<=T,amanha:t=>!t.done&&t.date===tm,semana:t=>!t.done&&t.date<=w,todas:t=>!t.done,feitas:t=>t.done}[U.tf]||(()=>true);
 let list=S.tasks.filter(flt).filter(t=>(!U.tt||t.type===U.tt)&&(!U.tp||t.purpose===U.tp)).sort((a,b)=>a.date.localeCompare(b.date));
 const cnt={late:S.tasks.filter(t=>!t.done&&t.date<T).length,today:S.tasks.filter(t=>!t.done&&t.date===T).length,week:S.tasks.filter(t=>!t.done&&t.date>T&&t.date<=w).length,done:S.tasks.filter(t=>t.done).length};
 const byType=S.taskTypes.map((t,i)=>({l:t,v:S.tasks.filter(x=>!x.done&&x.type===t).length,c:pc(i)})).filter(x=>x.v);
 return `<div class="kpis"><div class="kpi" style="--c:var(--rose)"><b>${cnt.late}</b><span>Atrasadas</span></div><div class="kpi" style="--c:var(--sun)"><b>${cnt.today}</b><span>Hoje</span></div><div class="kpi" style="--c:var(--sky)"><b>${cnt.week}</b><span>Próximos 7 dias</span></div><div class="kpi" style="--c:var(--mint)"><b>${cnt.done}</b><span>Concluídas</span></div></div>
 <div class="md wide" style="margin-top:12px"><div class="card list-pane" style="max-height:none;position:static"><div class="row" style="margin-bottom:8px">${[['hoje','Hoje e atrasadas'],['atrasadas','Atrasadas'],['amanha','Amanhã'],['semana','7 dias'],['todas','Todas'],['feitas','Concluídas']].map(f=>`<button class="chip chipb ${U.tf===f[0]?'on':''}" data-a="tf" data-s="${f[0]}">${f[1]}</button>`).join('')}</div>
 <div class="row" style="margin-bottom:6px"><select data-c="tt" style="flex:1"><option value="">Todos os canais</option>${S.taskTypes.map(t=>`<option${U.tt===t?' selected':''}>${esc(t)}</option>`).join('')}</select><select data-c="tp" style="flex:1"><option value="">Todos os propósitos</option>${S.purposes.map(t=>`<option${U.tp===t?' selected':''}>${esc(t)}</option>`).join('')}</select></div>
 ${btn('newTask',ic('plus')+' Nova tarefa','','soft sm')}
 <div style="margin-top:6px">${list.map(t=>taskRow(t,true)).join('')||empty('Nenhuma tarefa neste filtro.')}</div></div>
 <div class="stack">${loadCard()}<div class="card"><h3>Pendentes por canal</h3>${byType.length?`<div class="row" style="gap:20px">${donut(byType,{center:byType.reduce((a,b)=>a+b.v,0)+' tarefas'})}${legend(byType)}</div>`:empty('Tudo em dia.')}</div></div></div>`}
function vCal(){
 const d=U.cal,y=d.getFullYear(),m=d.getMonth(),first=new Date(y,m,1),start=first.getDay(),days=new Date(y,m+1,0).getDate();
 const cells=[];for(let i=0;i<start;i++)cells.push(null);for(let i=1;i<=days;i++)cells.push(y+'-'+z(m+1)+'-'+z(i));
 const dot=ds=>{const e=S.events.filter(x=>x.date===ds).length,t=S.tasks.filter(x=>x.date===ds&&!x.done).length;return `<div class="dots">${'<i></i>'.repeat(Math.min(e,4))}${'<i class="k"></i>'.repeat(Math.min(t,4))}</div>`};
 const dayE=S.events.filter(e=>e.date===U.calDay).sort((a,b)=>a.time.localeCompare(b.time)),dayT=S.tasks.filter(t=>t.date===U.calDay);
 return `<div class="md wide"><div class="card list-pane" style="position:static;max-height:none"><div class="row" style="justify-content:space-between;margin-bottom:10px">${ibtn('calPrev','chev','','Mês anterior').replace('<svg','<svg style="transform:rotate(180deg)"')}<b style="font-size:18px">${MESL[m]} ${y}</b>${ibtn('calNext','chev','','Próximo mês')}</div>
 <div class="cal">${['D','S','T','Q','Q','S','S'].map(x=>`<div class="dh">${x}</div>`).join('')}${cells.map(c=>c?`<button class="d ${c===TODAY?'t':''} ${c===U.calDay?'s':''}" data-a="calDay" data-d="${c}">${+c.slice(8)}${dot(c)}</button>`:'<div></div>').join('')}</div>
 <div class="row sml mut" style="margin-top:8px"><span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--pri)"></i> Eventos</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--peach)"></i> Tarefas</span></div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><h3 style="margin:0">${fd(U.calDay)}</h3>${btn('newEvent','+ Evento','','soft sm')}</div>
 ${dayE.map(e=>`<div class="li"><div class="av" style="--c:var(--sky);border-radius:14px;font-size:12px">${esc(e.time||'--')}</div><div class="grow"><b>${esc(e.title)}</b><span class="mut sml">${esc(e.kind)} ${e.place?'· '+esc(e.place):''}</span></div>${e.done?chip('feito '+fdm(e.date),'var(--mint)'):btn('evDone','Concluído','data-id="'+e.id+'"','soft sm')}${ibtn('editEvent','edit','data-id="'+e.id+'"','Editar evento')}${ibtn('delEvent','trash','data-id="'+e.id+'"','Apagar evento')}</div>`).join('')}
 ${dayT.map(t=>taskRow(t,true)).join('')}${!dayE.length&&!dayT.length?empty('Nada neste dia.'):''}</div></div>`}
function vHist(){
 const lim=U.hp==='tudo'?'':U.hp==='7'?addD(-7):U.hp==='31'?addD(-31):addD(-365);
 const q=U.hq.toLowerCase();
 const list=S.history.filter(h=>(!lim||h.date>=lim)&&(!U.ht||h.type===U.ht)&&(!q||(nameOf(h.contactId)+' '+h.desc).toLowerCase().includes(q))).sort((a,b)=>b.date.localeCompare(a.date));
 const byType=S.taskTypes.map((t,i)=>({l:t,v:list.filter(h=>h.type===t).length,c:pc(i)})).filter(x=>x.v);
 return `<div class="md wide"><div class="card list-pane" style="position:static;max-height:none"><div class="row" style="margin-bottom:8px"><div style="flex:1;min-width:140px"><input id="q" data-k="hq" placeholder="Buscar no histórico" value="${esc(U.hq)}"></div><select data-c="hp" style="width:auto"><option value="7"${U.hp==='7'?' selected':''}>7 dias</option><option value="31"${U.hp==='31'?' selected':''}>31 dias</option><option value="365"${U.hp==='365'?' selected':''}>12 meses</option><option value="tudo"${U.hp==='tudo'?' selected':''}>Tudo</option></select><select data-c="ht" style="width:auto"><option value="">Todos os canais</option>${S.taskTypes.map(t=>`<option${U.ht===t?' selected':''}>${esc(t)}</option>`).join('')}</select></div>${btn('newHist',ic('plus')+' Registrar histórico','','soft sm')}<div style="margin-top:6px">${list.map(h=>histRow(h,true)).join('')||empty('Nenhum registro neste período.')}</div></div>
 <div class="card"><h3>Interações por canal</h3>${byType.length?`<div class="row" style="gap:20px">${donut(byType,{center:list.length+' registros'})}${legend(byType)}</div>`:empty('Sem dados.')}</div></div>`}

/* ============ campanhas ============ */
function campPct(k){return S.churches.length?Object.values(k.sent).filter(Boolean).length/S.churches.length*100:0}
function vCampanhas(){const s=U.sub.campanhas;return seg([['campanhas','Campanhas'],['pedidos','Pedidos das igrejas']],s)+(s==='campanhas'?vCamps():vPedidos())}
function vCamps(){
 const sel=U.kid&&S.campaigns.find(k=>k.id===U.kid);
 return `<div class="md ${sel?'has-sel':''}"><div class="card list-pane"><div class="row" style="margin-bottom:8px;justify-content:space-between"><h3 style="margin:0">Campanhas</h3>${btn('newCamp',ic('plus')+' Nova')}</div>
 ${S.campaigns.map(k=>`<div class="li clk ${U.kid===k.id?'sel':''}" data-a="selK" data-id="${k.id}">${ring(campPct(k),{size:58})}<div class="grow"><b>${esc(k.name)}</b><span class="mut sml">${k.year} · ${k.actions.length} ações</span></div></div>`).join('')||empty('Crie a primeira campanha.')}</div>
 <div class="detail-pane">${sel?campDetail(sel):`<div class="card empty">${ic('flag')}<br>Escolha uma campanha para planejar e acompanhar.</div>`}</div></div>`}
function campDetail(k){
 const done=Object.values(k.sent).filter(Boolean).length;
 return `<div class="stack"><div class="card"><button class="btn ghost sm back" data-a="back" style="margin-bottom:10px">${ic('chev')} Voltar</button><div class="row" style="gap:16px">${ring(campPct(k),{size:96,label:'igrejas'})}<div style="flex:1;min-width:180px"><div class="h2">${esc(k.name)}</div><div class="mut">${esc(k.desc||'')}</div><div class="sml" style="margin-top:4px">${done} de ${S.churches.length} igrejas já receberam</div></div>${btn('editCamp',ic('edit')+' Editar','data-id="'+k.id+'"','soft')}</div></div>
 <div class="card"><div class="row" style="justify-content:space-between;margin-bottom:6px"><h3 style="margin:0">Planejamento</h3>${btn('newAction','+ Ação','data-id="'+k.id+'"','soft sm')}</div>
 <div class="grid3" style="grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">${[['Anual','var(--lav)'],['Mensal','var(--sky)'],['Semanal','var(--peach)']].map(([lv,col])=>`<div class="soc" style="background:${col}33"><b>${lv}</b>${k.actions.filter(a=>a.level===lv).map(a=>`<div class="li" style="padding:6px 0"><button class="chkbox ${a.done?'on':''}" data-a="toggleAct" data-k="${k.id}" data-id="${a.id}" aria-label="Concluir">${a.done?ic('check'):''}</button><div class="grow ${a.done?'done':''}"><b style="white-space:normal;font-size:13.5px">${esc(a.title)}</b><span class="mut sml">${esc(a.when||'')}</span></div>${ibtn('editAct','edit','data-k="'+k.id+'" data-id="'+a.id+'"','Editar ação')}</div>`).join('')||'<div class="mut sml" style="padding:6px 0">Nenhuma ação.</div>'}</div>`).join('')}</div></div>
 <div class="card"><h3>Igrejas desta campanha</h3><div class="prog" style="margin-bottom:8px"><i style="width:${campPct(k)}%"></i></div>${S.churches.map(c=>`<div class="li"><button class="chkbox ${k.sent[c.id]?'on':''}" data-a="toggleSent" data-k="${k.id}" data-id="${c.id}" aria-label="Marcar enviada">${k.sent[c.id]?ic('check'):''}</button><div class="grow"><b>${esc(c.name)}</b><span class="mut sml">${esc(c.city)}/${esc(c.state)}</span></div>${k.sent[c.id]?chip('Enviada em '+fdm(k.sent[c.id]),'var(--mint)'):chip('Pendente','var(--sun)')}</div>`).join('')}</div></div>`}
function vPedidos(){
 const list=S.requests.filter(r=>U.reqf==='todos'||(U.reqf==='pend'?!r.done:r.done)).sort((a,b)=>a.due.localeCompare(b.due));
 return `<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div class="row">${[['pend','Pendentes'],['feitos','Atendidos'],['todos','Todos']].map(f=>`<button class="chip chipb ${U.reqf===f[0]?'on':''}" data-a="reqf" data-s="${f[0]}">${f[1]}</button>`).join('')}</div>${btn('newReq',ic('plus')+' Novo pedido')}</div>
 <div class="sml mut" style="margin-bottom:6px">Pedidos específicos de uma igreja: vídeo, informação, contato pessoal. Os tipos podem ser mudados em Configurações.</div>
 ${list.map(r=>reqRow(r,true)).join('')||empty('Nenhum pedido neste filtro.')}</div>`}

/* ============ painel ============ */
function vPainel(){const s=U.sub.painel;return seg([['visao','Visão geral'],['ofertas','Ofertas'],['analise','Análise'],['progresso','Progresso']],s)+({visao:pVisao,ofertas:pOfertas,analise:pAnalise,progresso:pProgresso})[s]()}
function monthsSeries(n){return Array.from({length:n},(_,i)=>{const ym=monthKey(n-1-i);return{ym,l:MES[+ym.slice(5)-1],v:recvMonth(ym)}})}
function pVisao(){
 const pl=totalPledge(),ser=monthsSeries(6),partners=allEnts().filter(isPartner);
 const ph=S.phases.map((p,i)=>({l:p.name,v:S.contacts.filter(c=>inPhase(c,p)).length,c:pc(i)}));
 const ch=S.churches.map((c,i)=>{const v=S.contacts.filter(p=>p.igrejaId===c.id).reduce((a,p)=>a+pm(p),0)+pm(c);return{l:c.name,v,c:pc(i+2),t:R$(v)}});
 return `<div class="grid2"><div class="card mcard"><h3>Meta de sustento</h3><div class="row" style="gap:20px">${ring(S.goal?pl/S.goal*100:0,{size:140,label:'prometido'})}<div><div class="h2">${R$(pl)}</div><div class="mut">de ${R$(S.goal)} por mês</div><div class="sml" style="margin-top:6px">${partners.length} parceiros ativos</div></div></div></div>
 <div class="card"><h3>Recebido nos últimos 6 meses</h3>${bars(ser.map(s=>({l:s.l,v:s.v,c:'#A8D5BA'})),{fmt:v=>v?Math.round(v):''})}</div>
 <div class="card"><h3>Contatos por fase</h3><div class="row" style="gap:18px">${donut(ph,{center:S.contacts.length+' contatos'})}${legend(ph)}</div></div>
 <div class="card"><h3>Promessa mensal por igreja</h3>${donut(ch,{center:R$(pl)})}${legend(ch)}</div></div>`}
function ofRange(){const t=new Date();return {'31d':addD(-31),'12m':addD(-365),'ano':t.getFullYear()+'-01-01','tudo':''}[U.of]}
function pOfertas(){
 const lim=ofRange();const list=S.gifts.filter(g=>!lim||g.date>=lim).sort((a,b)=>b.date.localeCompare(a.date));
 const tot=list.reduce((a,g)=>a+(+g.amount||0),0);
 return `<div class="grid2" style="align-items:start"><div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><select data-c="of" style="width:auto"><option value="31d"${U.of==='31d'?' selected':''}>Últimos 31 dias</option><option value="12m"${U.of==='12m'?' selected':''}>Últimos 12 meses</option><option value="ano"${U.of==='ano'?' selected':''}>Este ano</option><option value="tudo"${U.of==='tudo'?' selected':''}>Tudo</option></select>${btn('newGift',ic('plus')+' Oferta')}</div>
 <div class="kpi" style="--c:var(--mint);margin-bottom:8px"><b>${R$(tot)}</b><span>${list.length} oferta(s) no período</span></div>
 <div class="sml mut" style="margin-bottom:4px">As ofertas aparecem aqui quando você as registra na ficha do parceiro, e o contrário também vale.</div>${list.map(g=>giftRow(g,true)).join('')||empty('Nenhuma oferta no período.')}</div>
 <div class="card"><h3>Por mês</h3>${bars(monthsSeries(12).map(s=>({l:s.l,v:s.v,c:'#B9D8F0'})),{fmt:v=>v?Math.round(v):''})}</div></div>`}
const METR=[['media','Média de ofertas mensais'],['promessas','Promessas mensais'],['socios','Número de parceiros financeiros'],['contatos','Número de contatos'],['ano','Ofertas do ano atual'],['12m','Ofertas dos últimos 12 meses'],['anoant','Ofertas do ano anterior'],['vida','Ofertas de toda a vida'],['maior','Maior oferta']];
const BYS=[['estado','Estado'],['cidade','Cidade'],['igreja','Igreja'],['fase','Fase da parceria'],['freq','Frequência da promessa'],['status','Status do usuário']];
function anaData(){
 const {m,by}=U.an,y=new Date().getFullYear(),k12=addD(-365);
 const keyOf=c=>{const isC=!!chById(c.id),ch=isC?c:chById(c.igrejaId);return {estado:c.estado||ch?.state,cidade:c.cidade||ch?.city,igreja:ch?.name,fase:tiposOf(c).map(id=>S.phases.find(p=>p.id===id).name).join(' + ')||phOf(c)?.name,freq:c.promessaValor?c.promessaFreq:'Sem promessa',status:c.userStatus}[by]||'—'};
 const map={};
 allEnts().forEach(c=>{const k=keyOf(c);const gs=S.gifts.filter(g=>g.contactId===c.id);const sum=f=>gs.filter(f).reduce((a,g)=>a+(+g.amount||0),0);
  let v=0;
  if(m==='media')v=sum(g=>g.date>=k12)/12;else if(m==='promessas')v=pm(c);else if(m==='socios')v=pm(c)>0?1:0;else if(m==='contatos')v=1;
  else if(m==='ano')v=sum(g=>g.date.startsWith(String(y)));else if(m==='12m')v=sum(g=>g.date>=k12);else if(m==='anoant')v=sum(g=>g.date.startsWith(String(y-1)));else if(m==='vida')v=sum(()=>true);
  else if(m==='maior')v=Math.max(0,...gs.map(g=>+g.amount||0));
  map[k]=m==='maior'?Math.max(map[k]||0,v):(map[k]||0)+v});
 let arr=Object.entries(map).map(([l,v],i)=>({l,v})).sort((a,b)=>b.v-a.v);
 const top=+U.an.top||6;if(arr.length>top){const rest=arr.slice(top).reduce((a,b)=>a+b.v,0);arr=arr.slice(0,top);if(rest>0&&m!=='maior')arr.push({l:'Outros',v:rest})}
 return arr.map((x,i)=>({...x,c:pc(i+2)}))}
function pAnalise(){
 const {m,by,ch,top}=U.an,money=!['socios','contatos'].includes(m),fmt=v=>money?R$(v):String(v);
 const d=anaData(),tot=d.reduce((a,b)=>a+b.v,0);
 const body=ch==='col'?bars(d.map(x=>({...x,v:x.v})),{fmt:v=>money?(v>=1000?(v/1000).toFixed(1)+'k':Math.round(v)):v}):ch==='pizza'?`<div class="row" style="gap:20px;justify-content:center">${donut(d,{size:190,center:fmt(tot)})}${legend(d.map(x=>({...x,t:tot?Math.round(x.v/tot*100)+'%':'0%'})))}</div>`:`<table class="tbl"><tr><th>${BYS.find(b=>b[0]===by)[1]}</th><th>Valor</th></tr>${d.map(x=>`<tr><td>${esc(x.l)}</td><td>${fmt(x.v)}</td></tr>`).join('')}<tr><th>Total</th><th>${fmt(tot)}</th></tr></table>`;
 return `<div class="grid2" style="align-items:start"><div class="card"><h3>Analisar</h3><div class="stack"><div class="fld"><label>O que analisar</label><select data-c="anm">${METR.map(o=>`<option value="${o[0]}"${m===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></div><div class="fld"><label>Analisar por</label><select data-c="anb">${BYS.map(o=>`<option value="${o[0]}"${by===o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></div><div class="fld"><label>Tipo de gráfico</label><select data-c="anc"><option value="col"${ch==='col'?' selected':''}>Colunas</option><option value="pizza"${ch==='pizza'?' selected':''}>Pizza (porcentagem)</option><option value="tab"${ch==='tab'?' selected':''}>Tabela de dados</option></select></div><div class="fld"><label>Mostrar os maiores</label><select data-c="ant">${[3,5,6,8,10].map(n=>`<option${+top===n?' selected':''}>${n}</option>`).join('')}</select></div></div></div>
 <div class="card"><h3>${esc(METR.find(o=>o[0]===m)[1])} por ${esc(BYS.find(o=>o[0]===by)[1].toLowerCase())}</h3>${body}</div></div>
 <div class="card" style="margin-top:12px"><h3>${ic('upload')} Importar ofertas de um CSV do extrato do banco</h3>${csvCard()}</div>`}
function parseCsv(txt){
 const lines=txt.split(/\r?\n/).filter(l=>l.trim());if(lines.length<2)return[];
 const sep=lines[0].includes(';')?';':',';const hd=lines[0].toLowerCase().split(sep).map(s=>s.trim());
 const ix=n=>hd.findIndex(h=>h.includes(n));const di=ix('data'),vi=ix('valor'),ni=ix('desc')>=0?ix('desc'):ix('nome');
 return lines.slice(1).map(l=>{const c=l.split(sep);let v=(c[vi]||'').replace(/[R$\s]/g,'');v=v.includes(',')?v.replace(/\./g,'').replace(',','.'):v;let d=(c[di]||'').trim();if(/^\d\d\/\d\d\/\d{4}$/.test(d))d=d.split('/').reverse().join('-');
  const desc=(c[ni]||'').trim();const norm=s=>s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');const hit=S.contacts.find(p=>norm(desc).includes(norm(p.nome)));
  return{date:d,desc,amount:+v,contactId:hit?hit.id:''}}).filter(r=>r.amount>0&&r.date)}
function csvCard(){
 const rows=U.csv;
 return `<div class="note blue" style="margin-bottom:10px">Envie o arquivo do extrato (colunas data, descrição e valor). O app reconhece o parceiro pelo nome e ignora saídas. Você confere tudo antes de importar. Dados bancários continuam só no seu aparelho.</div>
 <div class="row"><label class="btn soft sm" style="cursor:pointer">${ic('upload')} Escolher arquivo CSV<input type="file" accept=".csv,text/csv,text/plain" hidden data-c="csvfile"></label></div>
 ${rows?`<div class="scroll-x" style="margin-top:10px"><table class="tbl"><tr><th>Data</th><th>Descrição</th><th>Valor</th><th>Parceiro</th></tr>${rows.map((r,i)=>`<tr><td>${fd(r.date)}</td><td>${esc(r.desc)}</td><td>${R$(r.amount)}</td><td><select data-c="csvc" data-i="${i}"><option value="">— ignorar —</option>${pplAZ().map(p=>`<option value="${p.id}"${r.contactId===p.id?' selected':''}>${esc(p.nome)}</option>`).join('')}</select></td></tr>`).join('')}</table></div><div class="row" style="margin-top:10px">${btn('csvImport','Importar '+rows.filter(r=>r.contactId).length+' oferta(s)')}${btn('csvClear','Limpar','','ghost')}</div>`:''}`}
function pProgresso(){
 const {show,per}=U.pg,goal=S.goal,pl=totalPledge();
 const ser=monthsSeries(+per);const labels=ser.map(s=>s.l);
 const first=+per;const prom=ser.map((s,i)=>Math.round(pl*(0.55+0.45*i/Math.max(1,ser.length-1))));
 let chart='';
 if(show==='apoio')chart=lines(labels,[{name:'Prometido',vals:prom,c:'#B9A3E3',area:true},{name:'Recebido',vals:ser.map(s=>s.v),c:'#6FAE8A'}],{goal,fmt:v=>R$(v).replace(',00','')});
 else if(show==='pct')chart=lines(labels,[{name:'% da meta',vals:ser.map(s=>goal?Math.round(s.v/goal*100):0),c:'#6FAE8A',area:true}],{goal:100,fmt:v=>v+'%'});
 else chart=bars(ser.map(s=>({l:s.l,v:s.v,c:'#F9D2B4'})),{fmt:v=>v?Math.round(v):''});
 const best=ser.reduce((a,b)=>b.v>a.v?b:a,ser[0]);const avg=ser.reduce((a,b)=>a+b.v,0)/ser.length;
 return `<div class="kpis"><div class="kpi" style="--c:var(--mint)"><b>${Math.round(goal?pl/goal*100:0)}%</b><span>Da meta prometida</span></div><div class="kpi" style="--c:var(--sky)"><b>${R$(avg)}</b><span>Média mensal recebida</span></div><div class="kpi" style="--c:var(--sun)"><b>${best.l}</b><span>Melhor mês (${R$(best.v)})</span></div><div class="kpi" style="--c:var(--peach)"><b>${R$(Math.max(0,goal-pl))}</b><span>Falta prometer</span></div></div>
 <div class="card" style="margin-top:12px"><div class="row" style="margin-bottom:10px"><select data-c="pgs" style="flex:1"><option value="apoio"${show==='apoio'?' selected':''}>Sustento contra a meta</option><option value="pct"${show==='pct'?' selected':''}>Porcentagem da meta</option><option value="media"${show==='media'?' selected':''}>Ofertas por mês</option></select><select data-c="pgp" style="flex:1"><option value="3"${per==3?' selected':''}>Últimos 3 meses</option><option value="6"${per==6?' selected':''}>Últimos 6 meses</option><option value="12"${per==12?' selected':''}>Últimos 12 meses</option></select></div>${chart}
 <div class="sml mut" style="margin-top:6px">Os dados vêm das ofertas registradas e do CSV importado na aba Análise.</div></div>`}

/* ============ configurações ============ */
function listEd(title,key,help){
 return `<div class="card"><h3>${title}</h3>${help?`<div class="sml mut" style="margin-bottom:6px">${help}</div>`:''}${S[key].map((it,i)=>{const nm=typeof it==='string'?it:it.name;return `<div class="li drow" data-i="${i}"><span class="dh" data-drag="list" data-k="${key}" title="Arraste para reordenar">⠿</span><div class="grow"><b>${esc(nm)}</b>${it.partner!==undefined?`<label class="chk sml" style="font-weight:600"><input type="checkbox" data-c="partnerf" data-i="${i}"${it.partner?' checked':''}> é tipo de parceria (pode ter vários)</label>`:''}</div>${ibtn('lmv','up','data-k="'+key+'" data-i="'+i+'" data-d="-1"','Subir')}${ibtn('lmv','down','data-k="'+key+'" data-i="'+i+'" data-d="1"','Descer')}${ibtn('lren','edit','data-k="'+key+'" data-i="'+i+'"','Renomear')}${ibtn('ldel','trash','data-k="'+key+'" data-i="'+i+'"','Excluir')}</div>`}).join('')}<div class="row" style="margin-top:8px"><input id="add_${key}" placeholder="Novo item" style="flex:1" data-enter="ladd" data-k="${key}">${btn('ladd','+ Adicionar','data-k="'+key+'"','soft')}</div></div>`}
function vConfig(){const cur=U.sub.config||'geral';return `<div class="stack">${seg([['geral','Geral'],['seguranca','Segurança'],['sincronia','Sincronia']],cur)}${cur==='seguranca'?securityTab():cur==='sincronia'?syncTab():vConfigGeral()}</div>`}
function vConfigGeral(){
 const T=[['basico','Dados básicos'],['endereco','Endereço'],['parceria','Parceria'],['familia','Família']];
 return `<div class="stack"><div class="note">Tudo que aparece no app pode ser mudado aqui: fases, tipos, propósitos e os campos de cada aba do contato.</div>
 <div class="row">${btn('grpNew','+ Lista de opções','','soft')}<span class="sml mut">Crie uma lista com nome e opções. Se um campo tiver exatamente o mesmo nome, ele passa a usar essas opções.</span></div>
 <div class="card"><h3>Meta de sustento mensal</h3><div class="row"><input type="number" id="goal" value="${S.goal}" style="max-width:200px">${btn('saveGoal','Salvar meta','','soft')}</div></div>
 <div class="grid2" style="align-items:stretch"><div class="card"><h3>${ic('calendar')} Dias para contato</h3><div class="row">${WD.map((n,i)=>`<label class="chip" style="--c:${S.contactDays.includes(i)?'var(--mint)':'#EFEAE0'};cursor:pointer"><input type="checkbox" data-c="cday" data-i="${i}" ${S.contactDays.includes(i)?'checked':''}> ${n}</label>`).join('')}</div><div class="sml mut" style="margin-top:8px">Contatos regulares e agradecimentos só caem nesses dias (padrão: segunda a sexta). Aniversários e eventos podem cair em qualquer dia. Depois de mudar, use “Balancear todos” em Agenda › Tarefas para reorganizar as datas.</div></div>${feriadosCard()}</div>
 <div class="grid2" style="align-items:start">${listEd('Fases e tipos de parceria','phases','Fases (ex.: Nunca contatado, Contato estabelecido): o parceiro está em só uma. Tipos de parceria (Financeiro, Oração…): marque “tipo de parceria” e o parceiro pode ter vários ao mesmo tempo. Vale para pessoas e igrejas.')}${listEd('Status do usuário','userStatuses')}${listEd('Canais (tarefas e histórico)','taskTypes')}${listEd('Propósitos','purposes')}${(S.relacoes||(S.relacoes=REL_PAD.slice()),'')}${listEd('Relacionamentos (aba Família)','relacoes')}${listEd('Tipos de pedido das igrejas','requestTypes')}${listEd('Responsáveis das tarefas','responsaveis','Quem pode ficar responsável por uma tarefa.')}${listEd('Cargos das sociedades','cargos','Usados ao colocar uma pessoa numa sociedade da igreja.')}${relCard()}${gruposCards()}</div>
 ${fieldsCard()}</div>`}
function securityTab(){
 const lb=S.meta.lastBackup,days=lb?Math.round((new Date(TODAY+'T12:00')-new Date(lb+'T12:00'))/864e5):null;
 const canShare=!!(navigator.canShare&&navigator.share);
 return `<div class="grid2" style="align-items:start"><div class="card"><h3>${ic('lock')} Segurança e backup</h3><div class="stack">
  <div class="note ${lb&&days<=7?'blue':''}">${lb?'Último backup: '+fd(lb)+(days>0?' (há '+days+' dia(s))':' (hoje)'):'Você ainda não fez nenhum backup.'} O arquivo .elo é criptografado com a senha do cofre. Guarde uma cópia fora do aparelho (Drive, computador).</div>
  <div class="row">${btn('backupDrive',ic('upload')+' Salvar no Google Drive','','')}${btn('backup','Baixar backup','','soft')}${canShare?btn('backupShare','Compartilhar backup','','ghost'):''}${btn('restoreOpen','Restaurar de um backup','','ghost')}</div>
  <div class="sml mut">${isMob()?'Google Drive: na lista que abrir, toque em <b>Drive</b>, escolha a conta e a pasta e toque em Salvar.':'Google Drive: na janela que abrir, escolha a pasta dentro do <b>Google Drive</b> (precisa do programa Google Drive para computador). Sem ele, toque em “Baixar backup” e arraste o arquivo para o <a href="https://drive.google.com/drive/my-drive" target="_blank" rel="noopener">site do Drive</a>.'}</div>
  <div class="row">${btn('changePw','Trocar senha','','ghost')}${btn('lock','Bloquear agora','','ghost')}</div>
  <div class="fld"><label>Pedir a senha de novo depois de</label><select data-c="lockMin">${[[1,'1 minuto'],[5,'5 minutos'],[15,'15 minutos'],[30,'30 minutos'],[60,'1 hora']].map(o=>`<option value="${o[0]}"${S.settings.lockMin==o[0]?' selected':''}>${o[1]}</option>`).join('')}</select></div>
  <div class="sml mut">O prazo conta de quando você entrou e continua valendo se você sair do app, trocar de aplicativo, voltar ou fechar tudo. Se vencer enquanto você usa o app, ele espera uma pausa. Dentro do prazo, quem pegar o aparelho destravado abre o Elo sem senha: use “Bloquear agora” antes de emprestar.</div>
  <div class="sml mut">Como funciona: senha → PBKDF2 (600 mil voltas) → chave AES-256-GCM. Nada sai deste aparelho, exceto a sincronia (criptografada) e os backups que você mesmo salva.</div></div></div>
 <div class="card"><h3>${ic('lock')} Acesso e autenticação</h3><div class="stack">
  <div class="row"><b>Biometria</b>${chip(U.bio?'ativada':'desativada',U.bio?'var(--mint)':'#EFEAE0')}${U.bio?btn('disableBio','Desativar','','ghost sm'):btn('enableBio','Ativar biometria','','soft sm')}</div>
  ${U.bio&&U.bioW?'<div class="sml mut">Este aparelho confirma a biometria, mas não gera uma chave a partir dela. A chave do cofre fica guardada no aparelho e o Elo só a usa depois da confirmação. É um pouco menos protegido do que pedir a senha.</div>':''}
  <div class="row"><b>Autenticador (Google Authenticator)</b>${chip(S.security.totp?'ativo':'desativado',S.security.totp?'var(--mint)':'#EFEAE0')}${S.security.totp?btn('totpOff','Desativar','','danger sm'):btn('totpSetup','Ativar com QR code','','soft sm')}</div>
  ${S.security.totp?`<div class="row"><b>Aparelho confiável</b>${trustOk(S.security.totp)?chip('até '+fd(new Date(S.security.totp.trust.exp).toISOString().slice(0,10)),'var(--mint)')+btn('trustOff','Esquecer confiança deste aparelho','','ghost sm'):chip('não','#EFEAE0')+btn('trustOn','Confiar por 30 dias','','soft sm')+(S.security.totp.trust?btn('trustOff','Esquecer confiança deste aparelho','','ghost sm'):'')}</div>`:''}
  ${S.security.totp?`<label class="chk"><input type="checkbox" data-c="totpBio" ${S.security.totp.withBio?'checked':''}> Pedir o código também depois da biometria</label>`:''}
  <div class="row"><b>Código de recuperação</b>${chip(U.rec?'ativo':'não criado',U.rec?'var(--mint)':'#EFEAE0')}${btn('makeRec',U.rec?'Gerar novo código':'Criar código','','soft sm')}${U.rec?btn('revokeRec','Revogar','','danger sm'):''}</div>
  <div class="sml mut">${S.meta.recoveryEmail?'E-mail cadastrado: '+esc(S.meta.recoveryEmail)+'. ':''}A biometria só abre o cofre neste aparelho. O autenticador é uma segunda barreira para entrar no app (ele não substitui a senha, que é o que criptografa os dados). Se trocar a senha, ative de novo a biometria e gere outro código.</div></div></div>
${dadosCard()}</div>`}
function dadosCard(){return dadosCard2()}


/* ============ ações ============ */
const A={
 freqPreset(d){const c=cById(U.cid);c.freq=Object.assign({type:S.taskTypes.includes('WhatsApp')?'WhatsApp':S.taskTypes[0],desc:'Oi, como você está?',ends:'nunca'},c.freq||{},{n:+d.n,unit:d.u});commit()},
 freqCustom(){const c=cById(U.cid);const f=c.freq||{n:1,unit:'semanas',type:S.taskTypes.includes('WhatsApp')?'WhatsApp':S.taskTypes[0],desc:'Oi, como você está?',ends:'nunca'};
  openForm({title:'Contato regular personalizado',vals:f,defs:[{k:'n',label:'Repetir a cada',type:'number'},{k:'unit',label:'Unidade',type:'select',opts:[{v:'dias',l:'dias'},{v:'semanas',l:'semanas'},{v:'meses',l:'meses'}]},{k:'type',label:'Canal',type:'select',src:'taskTypes'},{k:'desc',label:'O que fazer (a mensagem é sugerida em cada tarefa)',type:'text',full:1},{k:'start',label:'Primeiro contato (vazio = o app escolhe)',type:'date'},{k:'ends',label:'Termina',type:'select',opts:[{v:'nunca',l:'Nunca'},{v:'on',l:'Em uma data'},{v:'after',l:'Depois de N contatos'}]},{k:'endDate',label:'Data final',type:'date'},{k:'endCount',label:'Número de contatos',type:'number'}],
  save:v=>{c.freq=Object.assign({},c.freq||{},v,{n:Math.max(1,+v.n||1),unit:v.unit||'semanas',ends:v.ends||'nunca'});commit();toast('Intervalo salvo. Toque em Balancear.')}})},
 freqBal(){const c=cById(U.cid);if(!c.freq){toast('Escolha o intervalo primeiro.');return}if(c.freq.start){schedule(c,false);commit();toast('Este contato tem data definida em Personalizar: as datas foram mantidas.');return}const ds=schedule(c,true);const L=loadMap();commit();toast(ds.length?ds.length+' contatos balanceados, no máximo '+Math.max(...ds.map(d=>L[d]||0))+' por dia.':'Nenhum dia de contato disponível.')},
 freqExact(){const c=cById(U.cid);const ds=schedule(c,false);commit();toast(ds.length+' contatos agendados nas datas exatas.')},
 freqStop(){const c=cById(U.cid);S.tasks=S.tasks.filter(t=>!(t.contactId===c.id&&t.auto==='freq'&&!t.done));delete c.freq;commit();toast('Contato regular encerrado.')},
 rebalAll(){ask('Reorganizar as datas de todos os contatos regulares? Tarefas já feitas não mudam.',()=>{const n=rebalAll();commit();toast(n+' contatos reorganizados.')})},

 /* ---- cofre ---- */
 async createVault(){
  const p=$('#pw').value,p2=$('#pw2').value;
  if(!pwOk(p)){toast('A senha precisa de 20+ caracteres, com letras, números e símbolos.');return}
  if(p!==p2){toast('As duas senhas não são iguais.');return}
  let has;try{has=await vaultHas()}catch(e){vaultErr(e);return}
  if(has){toast('Este aparelho já tem um cofre. Entre com a sua senha.');await bootMode();return}
  toast('Criando o cofre…');
  S=defaults();lote3Defaults();await Vault.create(p,S);U.auth=true;U.mode='lock';U.view='inicio';startIdle();render();toast('Cofre criado. Faça um backup assim que cadastrar os primeiros dados.')},
 async login(){
  if(U.until>Date.now())return;
  const i=$('#pw'),p=i.value;if(!p){toast('Digite a senha.');return}
  $('#enter').disabled=true;$('#lmsg').textContent='Abrindo o cofre…';
  await new Promise(r=>setTimeout(r,30));
  try{S=await Vault.unlock(p);await finishLogin('pw')}
  catch(e){S=null;if(!e||e.name!=='OperationError'){Vault.lock();if(e&&e.message==='Sem cofre.')await bootMode();else vaultErr(e);return}U.fails++;U.until=Date.now()+Math.min(30,Math.pow(2,U.fails-1))*1000;i.value='';toast('Senha incorreta.');tickWait();$('#lmsg').textContent=''}},
 async lock(){await lockNow()},
 toRestore(){if(U.mode==='lock'&&!confirm_('Restaurar um backup apaga os dados que estão neste aparelho. Continuar?'))return;U.prevMode=U.mode;U.mode='restore';render()},
 toBack(){U.mode=U.prevMode||'setup';render()},
 async bootRetry(){U.mode='boot';render();await bootMode()},
 bootNew(){if(!confirm_('Começar um cofre novo, vazio? Faça isto só se você não tiver backup ou se quiser mesmo começar do zero neste aparelho.'))return;U.mode='setup';render()},
 async totpLogin(){
  const c=($('#tc').value||'').replace(/\D/g,'');if(c.length!==6){toast('Digite os 6 dígitos.');return}
  const t=S&&S.security&&S.security.totp;if(!t){await lockNow();return}
  const st=await totpCheck(t.secret,c,t.lastStep||0);
  if(st<0){U.fails++;$('#tc').value='';toast('Código incorreto ou já usado.');if(U.fails>=5){await lockNow();toast('Muitas tentativas. Entre de novo.')}return}
  t.lastStep=st;save();U.fails=0;U.auth=true;U.mode='lock';U.view='inicio';migrate();startIdle();render();if(!trustOk(t)){let n=0;const iv=setInterval(()=>{if(!U.auth||++n>60)return clearInterval(iv);if(!$('#modal').innerHTML){clearInterval(iv);askTrust()}},500)}},
 totpSetup(){
  U.tmpSecret=U.tmpSecret||b32enc(crypto.getRandomValues(new Uint8Array(20)));
  const sec=U.tmpSecret,uri='otpauth://totp/Elo:'+encodeURIComponent((S.settings&&S.settings.me)||'conta')+'?secret='+sec+'&issuer=Elo&algorithm=SHA1&digits=6&period=30';
  let svg='';try{const q=qrcode(0,'M');q.addData(uri);q.make();svg=q.createSvgTag({cellSize:5,margin:2,scalable:true})}catch(e){}
  openForm({title:'Ativar autenticador',defs:[],saveLabel:'Confirmar e ativar',extra:`<ol class="sml" style="margin:10px 0 10px 18px;line-height:1.5"><li>Em outro aparelho: no Google Authenticator toque em <b>+ → Scan a QR code</b> e leia o código. No mesmo celular: toque em “Abrir no Authenticator” ou digite a chave.</li><li>Digite aqui o número de 6 dígitos que aparecer para “Elo”.</li></ol><div style="background:#fff;padding:8px;border-radius:12px;max-width:230px;margin:0 auto">${svg}</div><div class="row" style="justify-content:center;margin-top:8px"><a class="btn soft sm" href="${uri}">Abrir no Authenticator (neste celular)</a></div><div class="sml mut" style="text-align:center;margin-top:6px">Sem câmera? Digite a chave: <b style="word-break:break-all">${sec.match(/.{1,4}/g).join(' ')}</b></div><div class="fld" style="margin-top:10px"><label for="tc">Código de 6 dígitos</label><input id="tc" inputmode="numeric" maxlength="6" autocomplete="off" placeholder="000000"></div>`,
  save:async()=>{const c=($('#tc').value||'').replace(/\D/g,'');const st=await totpCheck(sec,c,0);
   if(st<0){toast('Código incorreto. Confira a hora do celular e tente de novo.');setTimeout(()=>A.totpSetup(),150);return}
   S.security.totp={secret:sec,lastStep:st,withBio:false};U.tmpSecret=null;save();toast('Autenticador ativado.');render()}})},
 trustOn(){askTrust()},
 trustOff(){const t=S.security.totp;if(t){t.trust={id:b32enc(crypto.getRandomValues(new Uint8Array(16))),exp:0};}try{localStorage.removeItem(TRUST_KEY)}catch(e){}save();toast('Este aparelho volta a pedir o código.');render()},
 totpOff(){
  openForm({title:'Desativar autenticador',defs:[],saveLabel:'Desativar',extra:`<div class="fld" style="margin-top:10px"><label for="tc">Código atual de 6 dígitos</label><input id="tc" inputmode="numeric" maxlength="6" autocomplete="off"></div>`,
  save:async()=>{const t=S.security.totp,c=($('#tc').value||'').replace(/\D/g,'');const st=await totpCheck(t.secret,c,t.lastStep||0);
   if(st<0){toast('Código incorreto.');return}delete S.security.totp;try{localStorage.removeItem(TRUST_KEY)}catch(e){}save();toast('Autenticador desativado.');render()}})},
 toRecover(){U.prevMode='lock';U.mode='recover';render()},
 async bioLogin(){
  try{S=await Vault.unlockBio();await finishLogin('bio')}
  catch(e){S=null;toast(e&&e.name==='NotAllowedError'?'Biometria cancelada.':(e.message||'Não consegui usar a biometria.'))}},
 async doRecover(){
  const c=$('#rc').value,p=$('#pw').value,p2=$('#pw2').value;
  if(!pwOk(p)){toast('A nova senha precisa de 20+ caracteres, com letras, números e símbolos.');return}
  if(p!==p2){toast('As duas senhas não são iguais.');return}
  toast('Verificando o código…');
  try{S=await Vault.unlockRec(c);if(S.security)delete S.security.totp;await Vault.setPassword(p,S);U.auth=true;U.mode='lock';U.view='inicio';U.bio=false;U.rec=false;migrate();startIdle();render();toast('Senha trocada. Gere um novo código e reative a biometria em Configurações.')}
  catch(e){S=null;toast(e&&e.name==='OperationError'?'Código incorreto.':(e.message||'Não consegui recuperar.'))}},
 enableBio(){
  if(!Vault.bioSupported()){toast('Este navegador não suporta biometria.');return}
  openForm({title:'Ativar biometria',defs:[],saveLabel:'Ativar',extra:`<div class="sml mut" style="margin:10px 0">Confirme a senha e depois use a digital ou o rosto quando o celular pedir, <b>duas vezes</b>: uma para criar e outra para conferir. A senha continua valendo e é pedida de novo se você trocar de aparelho ou de senha.</div><div class="fld"><label for="bp">Senha do cofre</label><input id="bp" type="password" autocomplete="current-password"></div>`,
  save:async()=>{const p=$('#bp').value;if(!p){toast('Digite a senha.');return}
   try{await Vault.enableBio(p);await refreshFlags();toast('Biometria ativada.');render()}catch(e){toast(e&&e.name==='OperationError'?'Senha incorreta.':e&&e.name==='NotAllowedError'?'A biometria foi cancelada ou o celular não respondeu. Tente de novo.':(e.message||'Não consegui ativar.'))}}})},
 async disableBio(){await Vault.disableBio();U.bio=false;toast('Biometria desativada.');render()},
 makeRec(){
  openForm({title:'Código de recuperação',defs:[{k:'email',label:'Seu e-mail para guardar o código',type:'text'}],vals:{email:S.meta.recoveryEmail||''},saveLabel:'Gerar código',
  extra:`<div class="note" style="margin-top:10px">O Elo não tem servidor e não envia e-mails sozinho. O código é gerado aqui e você o guarda: o botão seguinte abre um rascunho no seu e-mail. Quem tiver o código <b>e</b> os dados deste aparelho consegue abrir o cofre, então use um e-mail com verificação em duas etapas, ou guarde no Bitwarden.</div><div class="fld" style="margin-top:10px"><label for="rp">Senha do cofre</label><input id="rp" type="password" autocomplete="current-password"></div>`,
  save:async v=>{const p=$('#rp').value;if(!p){toast('Digite a senha.');return}
   try{const code=await Vault.createRec(p);S.meta.recoveryEmail=(v.email||'').trim();U.rec=true;save();showRec(code)}catch(e){toast(e&&e.name==='OperationError'?'Senha incorreta.':(e.message||'Não consegui gerar.'))}}})},
 async revokeRec(){await Vault.disableRec();U.rec=false;toast('Código revogado.');render()},
 copyRec(d){navigator.clipboard&&navigator.clipboard.writeText(d.code).then(()=>toast('Código copiado.'))},
 async doRestoreFresh(){
  const f=$('#bf').files[0],p=$('#pw').value;if(!f||!p){toast('Escolha o arquivo e digite a senha do backup.');return}
  toast('Abrindo o backup…');
  try{const r=await Vault.readBackup(await f.text(),p);await Vault.wipe();S=r.data;if(S.sync&&S.sync.on)S.sync.primary=false;S.settings={lockMin:5};await Vault.adopt({...r,data:S});U.mode='lock';U.auth=true;U.view='inicio';migrate();startIdle();render();toast('Backup restaurado.')}
  catch(e){toast(e.name==='OperationError'?'Senha do backup incorreta (ou arquivo danificado).':(e.message||'Não consegui abrir o backup.'))}},
 async backup(){await doBackup(false)},
 async backupShare(){await doBackup(true)},
 async backupDrive(){await driveBackup()},
 async driveSend(){const f=U.bkF;closeD();if(f)await bkShare(f)},
 restoreOpen(){
  openForm({title:'Restaurar de um backup',defs:[],saveLabel:'Restaurar',extra:`<div class="note" style="margin-top:10px">Isto substitui todos os dados deste aparelho pelos do backup.</div><div class="fld" style="margin-top:10px"><label for="rbf">Arquivo de backup (.elo)</label><input id="rbf" type="file" accept=".elo,application/json,text/plain,*/*"></div><div class="fld" style="margin-top:8px"><label for="rbp">Senha do backup</label><input id="rbp" type="password" autocomplete="off"></div>`,
  save:async()=>{const f=$('#rbf').files[0],p=$('#rbp').value;if(!f||!p){toast('Escolha o arquivo e digite a senha do backup.');return}
   try{const r=await Vault.readBackup(await f.text(),p),d=r.data;
    const keep={settings:S.settings,sync:S.sync,security:S.security,meta:S.meta};
   ask((S.sync&&S.sync.on?'A sincronia está ligada: o backup será enviado também ao outro aparelho. ':'')+'Substituir os dados deste aparelho pelo backup de '+(r.created?fd(r.created.slice(0,10)):'data desconhecida')+' ('+d.contacts.length+' contatos, '+d.churches.length+' igrejas, '+d.gifts.length+' ofertas)?',async()=>{S=d;S.settings=keep.settings;S.sync=keep.sync;S.security=keep.security;S.meta=Object.assign({},d.meta,keep.meta);migrate();await flush();U.cid=null;U.chid=null;U.kid=null;render();toast('Backup restaurado.')})}
   catch(e){toast(e.name==='OperationError'?'Senha do backup incorreta (ou arquivo danificado).':(e.message||'Não consegui abrir o backup.'))}}})},
 changePw(){
  openForm({title:'Trocar a senha',defs:[],saveLabel:'Trocar',extra:`<div class="fld" style="margin-top:10px"><label for="op">Senha atual</label><input id="op" type="password" autocomplete="current-password"></div><div class="fld" style="margin-top:8px"><label for="np">Nova senha (20+ caracteres, com letras, números e símbolos)</label><input id="np" type="password" autocomplete="new-password"></div><div class="fld" style="margin-top:8px"><label for="np2">Repita a nova senha</label><input id="np2" type="password" autocomplete="new-password"></div><div class="sml mut" style="margin-top:8px">Backups antigos continuam abrindo com a senha que tinham quando foram feitos.</div>`,
  save:async()=>{const o=$('#op').value,n=$('#np').value,n2=$('#np2').value;
   if(!pwOk(n)){toast('A nova senha precisa de 20+ caracteres, com letras, números e símbolos.');return}
   if(n!==n2){toast('As duas senhas novas não são iguais.');return}
   toast('Trocando a senha…');
   try{await Vault.changePassword(o,n,S);sessT0=Date.now();Vault.sessPut(lockM(),sessT0);await refreshFlags();render();toast('Senha trocada. Faça um novo backup.')}catch(e){toast(e.name==='OperationError'?'Senha atual incorreta.':'Não consegui trocar a senha.')}}})},
 async geoChurch(){
  const g=n=>{const e=$('#frm [name=f_'+n+']');return e?e.value.trim():''};
  const st=g('state')||g('estado'),cy=g('city')||g('cidade'),cl=[[g('address')||g('rua'),cy,st,st.length===2?'Brasil':''],[cy,st,st.length===2?'Brasil':'']];
  toast('Procurando no OpenStreetMap…');
  try{for(const parts of cl){const q=parts.filter(Boolean).join(', ');if(!q)continue;
    const r=await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=pt-BR&q='+encodeURIComponent(q));const j=await r.json();
    if(j&&j[0]){$('#frm [name=f_lat]').value=(+j[0].lat).toFixed(5);$('#frm [name=f_lng]').value=(+j[0].lon).toFixed(5);toast(parts===cl[0]?'Localizado pelo endereço.':'Endereço exato não achado; usei a cidade.');return}}
   toast('Não encontrei. Digite latitude e longitude.')}
  catch(e){toast('Sem internet ou serviço indisponível. Tente de novo mais tarde.')}},
 go(d){U.view=d.v;U.cid=null;U.chid=null;U.kid=null;U.q='';render();scrollTo(0,0)},
 sub(d){U.sub[U.view]=d.s;U.cid=null;U.chid=null;U.kid=null;U.q='';render()},
 back(){U.cid=null;U.chid=null;U.kid=null;render();scrollTo(0,0)},
 plus(){$('#modal').innerHTML=`<div class="ov" data-a="closeM"></div><div class="sheet"><div class="sh-h"><b>O que você quer adicionar?</b><button class="ib sm" data-a="closeM" aria-label="Fechar">${ic('x')}</button></div><div class="plus">${[['newContact','Novo contato','users','var(--mint)'],['newGift','Oferta','coin','var(--sun)'],['newTask','Tarefa','task','var(--sky)'],['newHist','Histórico','clock','var(--lav)'],['newEvent','Evento','calendar','var(--peach)'],['newChurch','Igreja','church','var(--rose)'],['newReq','Pedido de igreja','flag','var(--sky)'],['newCamp','Campanha','flag','var(--mint)']].map(x=>`<button style="--c:${x[3]}" data-a="${x[0]}">${ic(x[2])}${x[1]}</button>`).join('')}</div></div>`;$('#modal').classList.add('on')},
 closeM,closeD,
 newContact(d){closeM();contactForm(null,d&&d.ch?{igrejaId:d.ch}:{})},
 editContact(d){contactForm(d.id)},
 editTab(d){tabForm(d.t,cById(U.cid))},
 selP(d){U.view='contatos';U.sub.contatos='pessoas';U.cid=d.id;U.tab='endereco';U.chid=null;U.q='';render();scrollTo(0,0)},
 tab(d){U.tab=d.t;render()},
 setPhase(d){cById(U.cid).fase=d.id;commit()},
 goPhase(d){U.view='contatos';U.sub.contatos='pessoas';U.pf=d.id;U.cid=null;render()},
 openChurch(d){closeM();U.view='contatos';U.sub.contatos='igrejas';U.chid=d.id;U.q='';render();scrollTo(0,0)},
 selC(d){U.chid=d.id;render();scrollTo(0,0)},selC2(d){U.chid=d.id;render()},
 gx(d){U.gexp[d.k]=U.gexp[d.k]===false;render()},
 newChurch(){closeM();churchForm()},editChurch(d){churchForm(d.id)},
 newSociety(d){societyForm(d.id)},editSociety(d){societyForm(d.id,d.s)},
 newLeader(d){const ch=chById(d.id),s=ch.societies.find(x=>x.id===d.s);contactForm(null,{igrejaId:d.id,cidade:ch.city,estado:ch.state},nid=>{s.leaders.push(nid);U.chid=d.id;goV('igrejas');U.cid=null})},
 newTask(d){closeM();taskForm(null,d&&d.cid?{contactId:d.cid}:{})},editTask(d){taskForm(d.id)},
 toggleTask(d){const t=S.tasks.find(x=>x.id===d.id);t.done=!t.done;if(t.done&&t.rec){const n=new Date(t.date+'T12:00');t.rec==='Semanal'?n.setDate(n.getDate()+7):t.rec==='Mensal'?n.setMonth(n.getMonth()+1):n.setFullYear(n.getFullYear()+1);S.tasks.push({...t,id:uid(),done:false,date:iso(n)});toast('Próxima repetição agendada.')}commit()},
 newHist(d){closeM();histForm(null,d&&d.cid?{contactId:d.cid}:{})},editHist(d){histForm(d.id)},
 newGift(d){closeM();giftForm(null,d&&d.cid?{contactId:d.cid}:{})},editGift(d){giftForm(d.id)},
 newEvent(){closeM();eventForm()},editEvent(d){eventForm(d.id)},
 newGroup(){groupForm()},editGroup(d){groupForm(d.id)},
 saveNotes(d){cById(d.id).notas=$('#notas').value;save();toast('Nota salva.')},
 mainPhoto(d){const c=cById(d.id),p=c.fotos.splice(+d.i,1)[0];c.fotos.unshift(p);commit()},
 delPhoto(d){const c=cById(d.id);c.fotos.splice(+d.i,1);commit()},
 calPrev(){U.cal=new Date(U.cal.getFullYear(),U.cal.getMonth()-1,1);render()},calNext(){U.cal=new Date(U.cal.getFullYear(),U.cal.getMonth()+1,1);render()},
 calDay(d){U.calDay=d.d;render()},goCal(d){U.view='agenda';U.sub.agenda='calendario';U.calDay=d.d;U.cal=new Date(d.d+'T12:00');render()},
 tf(d){U.tf=d.s;render()},
 newCamp(){closeM();campaignForm()},editCamp(d){campaignForm(d.id)},selK(d){U.kid=d.id;render();scrollTo(0,0)},
 newAction(d){actionForm(d.id)},editAct(d){actionForm(d.k,d.id)},
 toggleAct(d){const a=S.campaigns.find(k=>k.id===d.k).actions.find(x=>x.id===d.id);a.done=!a.done;commit()},
 toggleSent(d){const k=S.campaigns.find(x=>x.id===d.k);k.sent[d.id]=k.sent[d.id]?null:TODAY;commit()},
 newReq(d){closeM();requestForm(null,d&&d.id?{churchId:d.id}:{})},editReq(d){requestForm(d.id)},
 toggleReq(d){const r=S.requests.find(x=>x.id===d.id);r.done=!r.done;commit()},reqf(d){U.reqf=d.s;render()},goReq(){U.view='campanhas';U.sub.campanhas='pedidos';render()},
 
 makeRoute(){const ids=[...document.querySelectorAll('input[name=rv]:checked')].map(i=>i.value);const date=$('#rdate').value,startId=$('#rstart').value;
  if(!ids.length){toast('Marque ao menos uma igreja.');return}
  const st=chById(startId);if(!st||!hasGeo(st)){toast('Escolha um ponto de partida com localização.');return}
  let cur=st,left=ids.map(chById).filter(c=>c&&hasGeo(c)).map(c=>({...c,lat:+c.lat,lng:+c.lng})),stops=[],legs=[],total=0,t=9*60,day=1;
  const here={...st,lat:+st.lat,lng:+st.lng};cur=here;
  while(left.length){left.sort((a,b)=>hav(cur,a)-hav(cur,b));const n=left.shift();const km=hav(cur,n),drive=Math.round(km/70*60);
   if(drive<=600){if(stops.length&&t+drive+90>19*60){day++;t=9*60}t+=drive}
   else{let rem=drive;if(t>=19*60-30){day++;t=9*60}while(t+rem>19*60){rem-=19*60-t;day++;t=9*60}t+=rem}
   legs.push({km,day,date:addDI(date,day-1),t:hm(t)});total+=km;stops.push(n);t+=90;cur=n}
  U.route={date,startId,ids,start:here,stops,legs,total,days:day};render()},
 saveRoute(){const R=U.route;R.stops.forEach((s,i)=>S.events.push({id:uid(),date:R.legs[i].date,time:R.legs[i].t,title:'Visita: '+s.name,kind:'Visita',contactId:'',churchId:s.id,place:s.city,notes:'Roteiro automático'}));toast('Roteiro salvo no calendário.');commit()},
 cfgTab(d){U.cfgTab=d.s;render()},
 saveGoal(){S.goal=+$('#goal').value||0;commit();toast('Meta atualizada.')},
 ladd(d){const i=$('#add_'+d.k),v=i.value.trim();if(!v)return;S[d.k].push(d.k==='phases'?{id:'f'+uid(),name:v,partner:false}:d.k==='accounts'?{id:'a'+uid(),name:v}:v);commit()},
 lmv(d){const a=S[d.k],i=+d.i,j=i+ +d.d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];commit()},
 lren(d){const a=S[d.k],i=+d.i,old=typeof a[i]==='string'?a[i]:a[i].name;
  openForm({title:'Renomear',defs:[{k:'n',label:'Novo nome',type:'text',full:1}],vals:{n:old},save:v=>{const n=v.n.trim();if(!n)return;if(typeof a[i]==='string'){a[i]=n;const ren=(arr,f)=>arr.forEach(x=>{if(x[f]===old)x[f]=n});if(d.k==='taskTypes'){ren(S.tasks,'type');ren(S.history,'type')}if(d.k==='purposes'){ren(S.tasks,'purpose');ren(S.history,'purpose')}if(d.k==='userStatuses')ren(S.contacts,'userStatus');if(d.k==='requestTypes')ren(S.requests,'type');if(d.k==='responsaveis')ren(S.tasks,'resp')}else a[i].name=n;commit()}})},
 ldel(d){const a=S[d.k];ask('Remover este item da lista? Registros que já usam esse nome continuam como estão.',()=>{a.splice(+d.i,1);commit()})},
 fvis(d){const f=S.fields[U.cfgTab][+d.i];f.vis=!f.vis;commit()},
 fmv(d){const a=S.fields[U.cfgTab],i=+d.i,j=i+ +d.d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];commit()},
 fren(d){const f=S.fields[U.cfgTab][+d.i];openForm({title:'Renomear campo',defs:[{k:'n',label:'Novo nome',type:'text',full:1}],vals:{n:f.label},save:v=>{if(v.n.trim()){f.label=v.n.trim();commit()}}})},
 fdel(d){ask('Excluir este campo? Os valores já preenchidos ficam guardados, mas deixam de aparecer.',()=>{S.fields[U.cfgTab].splice(+d.i,1);commit()})},
 fadd(){openForm({title:'Novo campo em '+({basico:'Dados básicos',endereco:'Endereço',parceria:'Parceria',familia:'Família'})[U.cfgTab],defs:[{k:'label',label:'Nome do campo',type:'text',full:1},{k:'type',label:'Tipo',type:'select',opts:[{v:'text',l:'Texto'},{v:'number',l:'Número'},{v:'date',l:'Data'},{v:'check',l:'Caixa sim/não'},{v:'select',l:'Lista de opções'},{v:'textarea',l:'Texto longo'}]},{k:'opts',label:'Opções da lista (separe por vírgula)',type:'text',full:1}],vals:{type:'text'},
  save:v=>{if(!v.label.trim())return;const f={k:'x_'+uid(),label:v.label.trim(),type:v.type||'text',vis:true,builtin:false};if(f.type==='select')f.opts=(v.opts||'').split(',').map(s=>s.trim()).filter(Boolean);S.fields[U.cfgTab].push(f);commit()}})},
 demo(){if(S.contacts.length||S.churches.length){toast('O exemplo só carrega com o app vazio. Use Apagar tudo antes.');return}
  const d=demo();['churches','contacts','gifts','tasks','history','events','campaigns','requests','groupsCustom'].forEach(k=>S[k]=d[k]);S.goal=d.goal;migrateModel();S.contacts.forEach(syncDates);commit();toast('Exemplo carregado (nomes inventados).')},
 wipe(){ask('Apagar todos os contatos, igrejas, ofertas e registros? As configurações ficam.'+(S.sync&&S.sync.on?' A sincronia está ligada: isto apaga também no outro aparelho.':''),()=>{Object.assign(S,{churches:[],contacts:[],gifts:[],tasks:[],history:[],events:[],campaigns:[],requests:[],groupsCustom:[]});U.cid=null;U.chid=null;U.kid=null;commit();toast('App limpo.')})},
 csvClear(){U.csv=null;render()},
 csvImport(){const rows=U.csv.filter(r=>r.contactId);rows.forEach(r=>{const g={id:uid(),contactId:r.contactId,date:r.date,amount:r.amount,campaignId:'',desc:'Importado do extrato',method:'Pix'};S.gifts.push(g);giftTask(g)});U.csv=null;commit();toast(rows.length+' oferta(s) importada(s), com tarefa de agradecer.')}
};
const C={
 totpBio(el){S.security.totp.withBio=el.checked;save()},
 lockMin(el){S.settings.lockMin=+el.value;save();Vault.sessMin(lockM());idleReset();toast('Prazo atualizado.')},
 cday(el){const i=+el.dataset.i,a=S.contactDays,k=a.indexOf(i);if(el.checked&&k<0)a.push(i);if(!el.checked&&k>=0)a.splice(k,1);a.sort();commit();if(!a.length)toast('Nenhum dia marcado: contatos regulares ficam pausados.')},
 pf(el){U.pf=el.value;render()},tt(el){U.tt=el.value;render()},tp(el){U.tp=el.value;render()},hp(el){U.hp=el.value;render()},ht(el){U.ht=el.value;render()},of(el){U.of=el.value;render()},
 anm(el){U.an.m=el.value;render()},anb(el){U.an.by=el.value;render()},anc(el){U.an.ch=el.value;render()},ant(el){U.an.top=el.value;render()},
 pgs(el){U.pg.show=el.value;render()},pgp(el){U.pg.per=el.value;render()},
 grp(el){const c=cById(U.cid);c.groups=c.groups||[];const i=c.groups.indexOf(el.dataset.id);if(el.checked&&i<0)c.groups.push(el.dataset.id);if(!el.checked&&i>=0)c.groups.splice(i,1);save();toast('Grupo atualizado.')},
 partnerf(el){S.phases[+el.dataset.i].partner=el.checked;save()},
 csvc(el){U.csv[+el.dataset.i].contactId=el.value;render()},
 csvfile(el){const f=el.files[0];if(!f)return;f.arrayBuffer().then(b=>{let t;try{t=new TextDecoder('utf-8',{fatal:true}).decode(b)}catch(e){t=new TextDecoder('windows-1252').decode(b)}U.csv=parseCsv(t);if(!U.csv.length)toast('Não encontrei linhas de entrada no arquivo.');render()})},
 photo(el){const f=el.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const k=Math.min(1,800/Math.max(im.width,im.height)),cv=document.createElement('canvas');cv.width=im.width*k;cv.height=im.height*k;cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);cById(el.dataset.id).fotos.push(cv.toDataURL('image/jpeg',.72));commit()};im.src=r.result};r.readAsDataURL(f)}
};
document.addEventListener('click',e=>{const t=e.target.closest('[data-a]');if(!t)return;if(t.tagName==='A')return;const a=t.dataset.a;if(a==='plus'&&A.plus){A.plus();return}if(A[a]){e.preventDefault();A[a](t.dataset,e)}});
document.addEventListener('change',e=>{const el=e.target;if(el.dataset&&el.dataset.c&&C[el.dataset.c]&&!el.onchange)C[el.dataset.c](el)});
document.addEventListener('keydown',e=>{const el=e.target;if(e.key==='Enter'&&el.dataset&&el.dataset.enter&&A[el.dataset.enter]){e.preventDefault();A[el.dataset.enter](el.dataset)}});
/* a tela de criar cofre só aparece quando a leitura funcionou, não há cofre e este navegador nunca teve um */
const VMARK='elo.cofre',vaultMark=()=>{try{localStorage.setItem(VMARK,'1')}catch(e){}},vaultWas=()=>{try{return !!localStorage.getItem(VMARK)}catch(e){return false}};
const napMs=ms=>new Promise(r=>setTimeout(r,ms));
async function vaultHas(){
 for(let i=0;;i++){
  try{return await Promise.race([Vault.exists(),napMs(8000).then(()=>{throw Object.assign(new Error('o navegador não respondeu'),{slow:1})})])}
  catch(e){if(e&&e.slow||i>=2)throw e;await napMs(400)}}}
function vaultErr(e){U.verr=e?[e.name!=='Error'&&e.name,e.message].filter(Boolean).join(': '):'';U.mode='err';render()}
/* pede ao navegador para não apagar os dados do Elo quando faltar espaço */
function askPersist(){try{const s=navigator.storage;if(s&&s.persist&&s.persisted)s.persisted().then(p=>p||s.persist()).catch(()=>{})}catch(e){}}
async function bootMode(){
 let has;try{has=await vaultHas();if(!has&&vaultWas()){await napMs(600);has=await vaultHas()}}catch(e){vaultErr(e);return}
 if(has){vaultMark();askPersist();await refreshFlags();
  /* dentro do prazo: abre direto, sem senha */
  let r=null;try{r=await Vault.resume()}catch(e){console.error(e)}
  if(r){try{S=r.data;U.auth=true;U.mode='lock';U.view='inicio';migrate();startIdle(r.t0);render();return}
   catch(e){console.error(e);clearTimeout(saveT);clearInterval(idleT);S=null;U.auth=false;Vault.lock();Vault.sessDel()}}}
 U.mode=has?'lock':vaultWas()?'gone':'setup';render()}
async function boot(){
 render();
 /* ext.js e sync.js carregam depois deste arquivo: esperar, porque o cofre pode abrir sozinho */
 if(document.readyState==='loading')await new Promise(r=>document.addEventListener('DOMContentLoaded',r,{once:true}));
 await bootMode();
 if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{})}
boot();
