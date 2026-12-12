/* AA School Check — moteur commun des quiz (ne contient aucune question) */
(function(){
'use strict';
const T=Object.assign({
 examId:'examen',examTab:'Examen',sub:'',unit:'points',play:'Jouer',strip:'dots',reward:'star',
 ranks:['Apprenti','Curieux','Explorateur','Stratège','Expert','Champion','Légende'],
 lvlText:(xp,n,r)=>`<b>Niveau ${n+1} · ${r}</b>`,lvlSmall:xp=>`${xp.toLocaleString('fr-FR')} points au total · encore ${1500-xp%1500} pour le niveau suivant`,
 good:['Bravo !','Excellent !','Bien vu !','Parfait !','Yes, c\'est ça !','Trop fort !'],bad:['Pas tout à fait…','Raté, mais on apprend !','Presque !','Oups !'],
 streak:'Série',
 exam:{intro:'',allTitle:'Examen blanc',allSub:'Toutes les matières mélangées',perSubj:5,subjN:20,subjSub:'Examen sur toute l\'année',start:'Commencer',pill:'Examen',finish:'Terminer',again:'Recommencer',back:'Retour',mentions:null},
 endMsg:(sc,tot,on10)=>sc===tot?['Sans faute !','Score parfait. Bonus de 300 points !']:on10>=8?['Très bien !','Encore un petit effort sur les erreurs ci-dessous et c\'est le sans-faute.']:on10>=6?['Bien joué !','Les bases sont là. Relis les méthodes de tes erreurs puis relance une partie.']:on10>=4?['Ça progresse !','Chaque erreur corrigée, c\'est un point de gagné. Rejoue tes erreurs !']:['On s\'accroche !','Pas grave : lis bien les explications, puis rejoue tes erreurs.']
},window.AASC_THEME||{});
if(!T.exam.mentions)T.exam.mentions=n=>n>=18?['Excellent !','Presque parfait. Bonus de 500 points !']:n>=14?['Très bien !','Solide. Cible les chapitres en orange ou en rouge.']:n>=10?['C\'est la moyenne !','Continue avec les onglets trimestre.']:['On continue !','Révise les chapitres en rouge, puis retente.'];

const app=document.getElementById('app');
let L,ORDER,ALL,PRE,tab='t1',st=null,timer=null;
const SUF={1:'',2:'_t2',3:'_t3'};
const get=(k,d)=>{try{const v=localStorage.getItem(PRE+k);return v?JSON.parse(v):d}catch(e){return d}};
const put=(k,v)=>{try{localStorage.setItem(PRE+k,JSON.stringify(v))}catch(e){}};
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const pick=a=>a[Math.floor(Math.random()*a.length)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return dstr(d)};
const frDate=()=>new Date().toLocaleDateString('fr-FR');
const fmt=s=>Math.floor(s/60)+' min '+pad(s%60);
const errKey=(k,tri)=>'err_'+k+SUF[tri];
const S=k=>L.matieres[k];
const col=k=>k==='all'?'#ff5a4e':S(k).c;
const triName=t=>['','1er trimestre','2e trimestre','3e trimestre'][t];

/* ---------- récompenses / icônes ---------- */
const GEM=['..XXXX..','.XLXXXX.','XLLXXXXD','XLXXXXXD','.XXXXXD.','..XXXD..','...XD...'];
const gem=(c,on=true)=>{let r='';GEM.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='.')return;const f=!on?'rgba(255,255,255,.12)':ch==='L'?'#fff':ch==='D'?'rgba(0,0,0,.35)':c;r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${f}"/>`;if(on&&ch==='D')r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${c}" opacity=".55"/>`}));return `<svg viewBox="0 0 8 7" shape-rendering="crispEdges">${r}</svg>`};
const rubble=`<svg viewBox="0 0 8 7" shape-rendering="crispEdges"><rect x="1" y="4" width="2" height="2" fill="#6b655e"/><rect x="3" y="5" width="3" height="1" fill="#55504a"/><rect x="5" y="3" width="2" height="2" fill="#77716a"/><rect x="2" y="2" width="1" height="1" fill="#5d5852"/></svg>`;
const starSvg=on=>`<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill="${on?'#ffc531':'none'}" stroke="${on?'#e0a400':'currentColor'}" stroke-width="1.5" opacity="${on?1:.35}"/></svg>`;
const star=on=>T.reward==='gem'?gem('#c98bff',on):starSvg(on);
const nStars=s=>s>=9?3:s>=7?2:s>=5?1:0;
const stars=n=>`<span class="stars">${star(n>0)+star(n>1)+star(n>2)}</span>`;
const okIcon=k=>T.reward==='gem'?gem(col(k)):'<svg viewBox="0 0 20 20"><path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const koIcon=()=>T.reward==='gem'?rubble:'<svg viewBox="0 0 20 20"><path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
const strip=(qs,res,cur,exam,extra='')=>`<div class="strip ${T.strip}" style="--n:${qs.length}${extra}">${qs.map((q,n)=>{const r=res[n];return `<div class="cell ${n===cur?'cur':''} ${r?(exam?'dug':r.ok?'ok':'ko'):''}" id="b${n}">${r&&!exam?(r.ok?okIcon(q.k):koIcon()):''}</div>`}).join('')}</div>`;

/* ---------- niveau / progression ---------- */
function lvl(){
 const xp=get('xp',0),n=Math.floor(xp/1500),r=T.ranks[Math.min(n,T.ranks.length-1)];
 document.getElementById('lvl').innerHTML=`${T.lvlText(xp,n,r)}<div class="bar"><i style="width:${(xp%1500)/15}%"></i></div><small style="opacity:.8">${T.lvlSmall(xp)}</small>`;
}
const stats=()=>Object.assign({games:0,correct:0,played:{},revueOk:0,bestStreak:0},get('stats',{}));

/* ---------- répétition espacée ---------- */
const STEPS=[1,3,7];
function srsUpdate(x,ok){
 const s=get('srs',{}),e=s[x.id];
 if(!ok)s[x.id]={s:0,d:addDays(1),k:x.k};
 else if(e&&e.d<=today()){const n=e.s+1;if(n>=STEPS.length)delete s[x.id];else s[x.id]={s:n,d:addDays(STEPS[n]),k:x.k}}
 put('srs',s);
}
const dueIds=()=>{const s=get('srs',{}),t=today();return Object.keys(s).filter(id=>s[id].d<=t&&ALL.some(q=>q.id===id)).sort((a,b)=>s[a].d<s[b].d?-1:1)};
function migrate(){
 if(get('srs',null))return;
 const s={};for(const k of ORDER)for(const t of [1,2,3])for(const id of get(errKey(k,t),[]))s[id]={s:0,d:today(),k};
 put('srs',s);
}

/* ---------- défi du jour ---------- */
const defiDays=()=>{const d=get('defi',{day:null,n:0});if(d.day===today()||d.day===addDays(-1))return d.n;return 0};
const defiDone=()=>get('defi',{}).day===today();

/* ---------- badges ---------- */
const BADGES=[
 ['premier','Premier pas','Terminer une première partie',s=>s.games>=1],
 ['sansfaute','Sans-faute','Faire 10/10 à une partie',s=>s.perfect],
 ['serie5','En feu','5 bonnes réponses d\'affilée',s=>s.bestStreak>=5],
 ['serie10','Inarrêtable','10 bonnes réponses d\'affilée',s=>s.bestStreak>=10],
 ['defi3','Régulier','Défi du jour 3 jours de suite',()=>get('defi',{n:0}).n>=3],
 ['defi7','Assidu','Défi du jour 7 jours de suite',()=>get('defi',{n:0}).n>=7],
 ['toutes','Touche-à-tout','Jouer dans toutes les matières',s=>ORDER.every(k=>s.played[k])],
 ['revue10','Mémoire d\'éléphant','Réussir 10 questions à revoir',s=>s.revueOk>=10],
 ['cent','Centurion','100 bonnes réponses au total',s=>s.correct>=100],
 ['mille','Encyclopédie','1 000 bonnes réponses au total',s=>s.correct>=1000],
 ['examen','Prêt pour le jour J','Au moins 14/20 à un examen',s=>s.exam14],
 ['complet','Tour complet','Un record d\'au moins 7/10 dans chaque matière d\'un trimestre',()=>[1,2,3].some(t=>ORDER.every(k=>get('best_'+k+SUF[t],0)>=7))]
];
function checkBadges(){
 const s=stats(),have=get('badges',{}),fresh=[];
 for(const [id,name,,test] of BADGES)if(!have[id]&&test(s)){have[id]=today();fresh.push(name)}
 put('badges',have);return fresh;
}
const medal=(on)=>`<svg viewBox="0 0 24 24"><path d="M7 2h4l1 5-3 1zM17 2h-4l-1 5 3 1z" fill="${on?'#3b5bdb':'currentColor'}" opacity="${on?1:.3}"/><circle cx="12" cy="15" r="7" fill="${on?'#ffc531':'none'}" stroke="${on?'#e0a400':'currentColor'}" stroke-width="1.6" opacity="${on?1:.35}"/><path d="M12 11.5l1.1 2.3 2.4.3-1.8 1.6.5 2.4-2.2-1.2-2.2 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="${on?'#fff':'none'}"/></svg>`;

/* ---------- accueil ---------- */
const TABS=()=>[['t1','1er trimestre'],['t2','2e trimestre'],['t3','3e trimestre'],[T.examId,T.examTab]];
function tabs(){
 document.getElementById('tabs').innerHTML=TABS().map(([id,l])=>`<a class="tab ${id===tab?'on':''}" href="#${id}">${l}</a>`).join('');
 document.getElementById('sub').textContent=T.sub+(tab===T.examId?T.examTab:TABS().find(t=>t[0]===tab)[1]);
}
function tiles(){
 const due=dueIds().length,dd=defiDays(),nb=Object.keys(get('badges',{})).length;
 return `<div class="tiles">
 <button class="tile t-defi" data-a="defi"><b>Défi du jour</b><span>${defiDone()?'Fait aujourd\'hui ✓':'5 questions surprises'}</span><small>${dd?dd+' jour'+(dd>1?'s':'')+' d\'affilée':'Lance ta série !'}</small></button>
 <button class="tile t-revue" data-a="revue" ${due?'':'disabled'}><b>À revoir aujourd'hui</b><span>${due?due+' question'+(due>1?'s':''):'Rien pour l\'instant'}</span><small>Tes erreurs reviennent après 1, 3 puis 7 jours</small></button>
 <button class="tile t-badge" data-a="badges"><b>Badges</b><span>${nb} / ${BADGES.length}</span><small>Voir ma collection</small></button></div>`;
}
function home(){
 clearInterval(timer);st=null;lvl();tabs();rz.hidden=false;
 if(tab===T.examId){examHome();return}
 const tri=+tab[1],suf=SUF[tri];
 app.innerHTML=tiles()+`<div class="grid">${ORDER.map(k=>{const s=S(k),qs=ALL.filter(x=>x.k===k&&x.tri===tri),b=get('best_'+k+suf,null),er=get(errKey(k,tri),[]).length,chaps=[...new Set(qs.map(x=>x.chap))],nf=chaps.filter(c=>L.fiches[k+'|'+c]).length;
 return `<div class="sub" style="--c:${s.c}"><div class="hd"><div class="ic">${esc(s.ic)}</div><div><h2>${esc(s.n)}</h2><small>${qs.length} questions dans la banque</small></div></div>
 <div class="bd"><div class="chips">${chaps.map(c=>`<span class="chip">${esc(c)}</span>`).join('')}</div>
 <div class="rec"><span>${b==null?'Pas encore joué':'Record : '+b+'/10'}</span>${stars(b==null?0:nStars(b))}</div>
 <div class="acts"><button class="play" data-k="${k}">${T.play}</button><button class="errb" data-e="${k}" ${er?'':'disabled'}>Mes erreurs (${er})</button></div>
 ${nf?`<button class="fichb" data-f="${k}">Fiches de cours (${nf})</button>`:''}</div></div>`}).join('')}</div>
 <p class="note">À chaque partie, 10 questions sont tirées au hasard en priorité parmi celles pas encore vues, en couvrant tous les chapitres. Les questions ratées vont dans « Mes erreurs » et reviennent dans « À revoir aujourd'hui » le lendemain, puis 3 et 7 jours plus tard. Progression enregistrée sur cet appareil.</p>`;
 window.scrollTo(0,0);
}
function examHome(){
 const E=T.exam;
 const card=(k,n,c,ic,title,sub,count)=>{const b=get('bestx_'+k,null);
  return `<div class="sub" style="--c:${c}"><div class="hd"><div class="ic">${esc(ic)}</div><div><h2>${esc(title)}</h2><small>${sub}</small></div></div>
  <div class="bd"><div class="chips"><span class="chip">${n} questions</span><span class="chip">3 trimestres</span><span class="chip">${count} questions dans la banque</span></div>
  <div class="rec"><span>${b==null?'Pas encore fait':'Meilleure note : '+String(b).replace('.',',')+'/20'}</span>${stars(b==null?0:nStars(b/2))}</div>
  <div class="acts"><button class="play" data-x="${k}">${E.start}</button></div></div></div>`};
 app.innerHTML=tiles()+`<div class="exintro">${E.intro}</div>
 <div class="grid">${card('all',E.perSubj*ORDER.length,'#ff5a4e','★',E.allTitle,E.allSub,ALL.length)}${ORDER.map(k=>card(k,E.subjN,S(k).c,S(k).ic,S(k).n,E.subjSub,ALL.filter(x=>x.k===k).length)).join('')}</div>`;
 window.scrollTo(0,0);
}

/* ---------- tirage ---------- */
function bal(pool,n){
 const g={};for(const x of shuf(pool))(g[x.tri+x.chap]=g[x.tri+x.chap]||[]).push(x);
 const out=[];let keys=shuf(Object.keys(g));
 while(out.length<n&&keys.length){keys=keys.filter(c=>g[c].length);for(const c of keys){if(out.length<n&&g[c].length)out.push(g[c].shift())}}
 return out;
}
function build(k,tri,mode){
 const N=10,pool=ALL.filter(x=>x.k===k&&x.tri===tri);
 if(mode==='err'){const ids=get(errKey(k,tri),[]);return shuf(pool.filter(x=>ids.includes(x.id))).slice(0,N)}
 const sk='seen_'+k+SUF[tri],seen=get(sk,[]);
 const fresh=pool.filter(x=>!seen.includes(x.id)),old=shuf(pool.filter(x=>seen.includes(x.id)));
 const out=bal(fresh,N);for(const x of old){if(out.length>=N)break;out.push(x)}
 let ns=seen.filter(id=>!out.some(x=>x.id===id)).concat(out.map(x=>x.id));
 ns=ns.slice(-Math.max(0,pool.length-N));put(sk,ns);
 return shuf(out);
}
const buildExam=k=>k==='all'?shuf(ORDER.flatMap(s=>bal(ALL.filter(x=>x.k===s),T.exam.perSubj))):shuf(bal(ALL.filter(x=>x.k===k),T.exam.subjN));
const buildDefi=()=>{const ks=shuf(ORDER).slice(0,5);while(ks.length<5)ks.push(pick(ORDER));return ks.map(k=>pick(ALL.filter(x=>x.k===k)))};
const buildRevue=()=>dueIds().slice(0,10).map(id=>ALL.find(q=>q.id===id));

function start(k,mode){
 const exam=mode==='exam',tri=(exam||mode==='defi'||mode==='revue')?0:+tab[1];
 const qs=exam?buildExam(k):mode==='defi'?buildDefi():mode==='revue'?buildRevue():build(k,tri,mode);
 if(!qs.length){home();return}
 st={k,tri,mode,qs,i:0,score:0,streak:0,best:0,pts:0,res:[],t0:Date.now()};
 clearInterval(timer);
 if(exam)timer=setInterval(()=>{const t=document.getElementById('tm');if(t)t.textContent=fmt(Math.floor((Date.now()-st.t0)/1000))},1000);
 quiz();
}

/* ---------- affichage d'une question ---------- */
const KEYS='ABCD';
const answerText=x=>x.type==='saisie'?x.rep[0]:x.type==='ordre'?x.ordre.join(' → '):x.type==='associer'?x.paires.map(p=>p[0]+' → '+p[1]).join(' ; '):x.ch[0];
const typeHint={saisie:'Écris ta réponse',ordre:'Touche les éléments dans le bon ordre',associer:'Touche un élément à gauche, puis son partenaire à droite'};
function speak(t){try{const u=new SpeechSynthesisUtterance(t);u.lang='en-GB';u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}
const canSpeak=()=>{try{return 'speechSynthesis' in window}catch(e){return false}};

function quiz(){
 const x=st.qs[st.i];
 if(!x){end();return}
 rz.hidden=true;
 const exam=st.mode==='exam',c=['all','defi','revue'].includes(st.k)?'#ff5a4e':S(st.k).c,s=S(x.k);
 st.done=false;st.sel=-1;st.x=x;
 const lab={exam:T.exam.pill,defi:'Défi du jour',revue:'À revoir'}[st.mode];
 let body='';
 if(x.type==='saisie')body=`<form class="saisie" id="sf" autocomplete="off"><input id="si" inputmode="text" enterkeyhint="done" placeholder="Ta réponse" aria-label="Ta réponse"></form>`;
 else if(x.type==='ordre'){st.order=[];st.pool=shuf(x.ordre.map((t,i)=>({t,i})));body=`<div class="ord"><div class="slots" id="slots"></div><div class="pool" id="pool"></div></div>`}
 else if(x.type==='associer'){st.L=shuf(x.paires.map((p,i)=>({t:p[0],i})));st.R=shuf(x.paires.map((p,i)=>({t:p[1],i})));st.link={};st.lsel=null;body=`<div class="assoc" id="assoc"></div>`}
 else{st.cur=shuf(x.ch.map((t,j)=>({t,ok:j===0})));body=`<div class="ch">${st.cur.map((o,j)=>`<button class="opt" data-j="${j}"><span class="k">${KEYS[j]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>`}
 const needVal=exam||x.type&&x.type!=='qcm';
 app.innerHTML=`<div class="qz" style="--c:${c}">
 <div class="qtop"><button class="back" id="quit">← Retour</button><div class="prog"><i style="width:${st.i/st.qs.length*100}%"></i></div>
 ${exam?`<span class="pill">${T.exam.pill}</span><span class="pill" id="tm">${fmt(Math.floor((Date.now()-st.t0)/1000))}</span>`:`<span class="pill">${st.pts} ${T.unit}</span><span class="pill ${st.streak>=2?'fire':''}" id="stk">${T.streakHtml?T.streakHtml(st.streak):T.streak+' ×'+st.streak}</span>`}</div>
 ${strip(st.qs,st.res,st.i,exam)}
 <div class="qcard" id="qc"><div class="qmeta"><span>${lab?lab+' · ':''}${esc(s.n)} · ${esc(x.chap)}${exam||st.mode==='defi'||st.mode==='revue'?' · T'+x.tri:''}</span><span>${st.i+1} / ${st.qs.length}</span></div>
 <h2>${esc(x.q)}</h2>${x.fig&&L.figures[x.fig]?`<div class="fig">${L.figures[x.fig]}</div>`:''}
 ${x.ecouter&&canSpeak()?`<button class="listen" id="ls">Écouter</button>`:''}
 ${typeHint[x.type]?`<p class="hint">${typeHint[x.type]}</p>`:''}
 ${body}
 <div id="fb">${needVal?`<button class="next" id="val" disabled>Choisis une réponse</button>`:''}</div></div>
 <p class="kb">${x.type==='saisie'?'Valide avec Entrée.':x.type&&x.type!=='qcm'?'':'Astuce clavier : touches A B C D (ou 1 2 3 4), puis Entrée pour continuer.'}</p></div>`;
 if(x.type==='ordre')drawOrdre();
 if(x.type==='associer')drawAssoc();
 if(x.type==='saisie'){const i=document.getElementById('si');i.addEventListener('input',()=>ready(i.value.trim().length>0));document.getElementById('sf').addEventListener('submit',e=>{e.preventDefault();if(i.value.trim())validate()});setTimeout(()=>i.focus({preventScroll:true}),50)}
 if(x.ecouter&&canSpeak())setTimeout(()=>speak(x.ecouter),300);
 window.scrollTo(0,0);
}
function ready(on){const v=document.getElementById('val');if(!v)return;v.disabled=!on;v.textContent=!on?(st.x.type==='saisie'?'Écris ta réponse':'Termine ta réponse'):st.mode==='exam'?(st.i===st.qs.length-1?T.exam.finish:'Valider et continuer →'):'Valider'}
function drawOrdre(){
 document.getElementById('slots').innerHTML=st.order.length?st.order.map((o,n)=>`<button class="ochip on" data-o="${n}"><b>${n+1}</b>${esc(o.t)}</button>`).join(''):'<span class="empty">Ton ordre apparaîtra ici</span>';
 document.getElementById('pool').innerHTML=st.pool.map((o,n)=>`<button class="ochip" data-p="${n}">${esc(o.t)}</button>`).join('');
 ready(st.pool.length===0);
}
const PC=['#3b5bdb','#e8590c','#2f9e44','#c2255c','#7048e8','#0c8599'];
function drawAssoc(){
 const ix={};Object.entries(st.link).forEach(([l,r],n)=>{ix['l'+l]=n;ix['r'+r]=n});
 const b=(side,o)=>{const n=ix[side+o.i];const sel=side==='l'&&st.lsel===o.i;return `<button class="achip ${n!=null?'on':''} ${sel?'sel':''}" data-${side}="${o.i}" ${n!=null?`style="--p:${PC[n%PC.length]}"`:''}>${esc(o.t)}</button>`};
 document.getElementById('assoc').innerHTML=`<div class="acol">${st.L.map(o=>b('l',o)).join('')}</div><div class="acol">${st.R.map(o=>b('r',o)).join('')}</div>`;
 ready(Object.keys(st.link).length===st.L.length);
}
function norm(a){return String(a).toLowerCase().replace(/[’`]/g,"'").replace(/\s+/g,' ').trim().replace(/[.!]$/,'').trim()}
function num(a){const t=String(a).replace(/\s/g,'').replace(',','.');const m=t.match(/^-?\d+(\.\d+)?/);return m?parseFloat(m[0]):null}
function evaluate(){
 const x=st.x;
 if(x.type==='saisie'){const v=document.getElementById('si').value;const ok=x.rep.some(r=>norm(v)===norm(r)||(num(r)!==null&&num(v)!==null&&num(v)===num(r)&&!/[a-z]/i.test(String(r))));return {ok,your:v.trim()}}
 if(x.type==='ordre'){const ok=st.order.every((o,n)=>o.i===n);return {ok,your:st.order.map(o=>o.t).join(' → ')}}
 if(x.type==='associer'){const ok=Object.entries(st.link).every(([l,r])=>+l===+r);return {ok,your:Object.entries(st.link).map(([l,r])=>x.paires[l][0]+' → '+x.paires[r][1]).join(' ; ')}}
 const o=st.cur[st.sel];return {ok:o.ok,your:o.t};
}
function lockInputs(){document.querySelectorAll('#qc .opt,#qc .ochip,#qc .achip,#si').forEach(b=>b.disabled=true)}

function record(x,ok,your){
 const ek=errKey(x.k,x.tri);let err=get(ek,[]);
 if(ok)err=err.filter(i=>i!==x.id);else if(!err.includes(x.id))err.push(x.id);
 put(ek,err);
 const due=(get('srs',{})[x.id]||{}).d;
 if(ok&&st.mode==='revue'&&due&&due<=today()){const s=stats();s.revueOk++;put('stats',s)}
 srsUpdate(x,ok);
 st.res.push({x,ok,your});
}
function choose(j){
 if(st.mode==='exam'){st.sel=j;document.querySelectorAll('.opt').forEach((b,n)=>b.classList.toggle('sel',n===j));ready(true);return}
 st.sel=j;answer();
}
function validate(){
 if(st.done)return;
 const x=st.x;
 if((!x.type||x.type==='qcm')&&st.sel<0)return;
 if(st.mode==='exam'){const r=evaluate();if(r.ok){st.score++;st.pts+=100}record(x,r.ok,r.your);st.i++;quiz();return}
 answer();
}
function answer(){
 if(st.done)return;st.done=true;
 const x=st.x,r=evaluate(),ok=r.ok;
 if(!x.type||x.type==='qcm')document.querySelectorAll('.opt').forEach((b,n)=>{b.disabled=true;const cc=st.cur[n];if(cc.ok)b.classList.add('good');else if(n===st.sel)b.classList.add('bad');else b.classList.add('dim')});
 else{lockInputs();const qc=document.getElementById('qc');qc.classList.add(ok?'q-ok':'q-ko')}
 if(ok){st.streak++;st.best=Math.max(st.best,st.streak);st.score++;const g=100+25*Math.min(st.streak-1,4);st.pts+=g;
  const p=document.createElement('span');p.className='plus';p.textContent='+'+g;document.getElementById('qc').appendChild(p)}
 else st.streak=0;
 record(x,ok,r.your);
 const bk=document.getElementById('b'+st.i);if(bk){bk.className='cell '+(ok?'ok':'ko');bk.innerHTML=ok?okIcon(x.k):koIcon()}
 const sk=document.getElementById('stk');if(sk){sk.innerHTML=T.streakHtml?T.streakHtml(st.streak):T.streak+' ×'+st.streak;sk.classList.toggle('fire',st.streak>=2)}
 const last=st.i===st.qs.length-1,fi=L.fiches[x.k+'|'+x.chap];
 document.getElementById('fb').innerHTML=`<div class="fb ${ok?'ok':'ko'}"><h3>${ok?pick(T.good)+(st.streak>=3?' Série de '+st.streak+' !':''):pick(T.bad)}</h3>
 ${ok?'':`<p><b>La bonne réponse :</b> ${esc(answerText(x))}</p>`}<p>${esc(x.e)}</p>${x.t?`<div class="tip"><b>Méthode :</b> ${esc(x.t)}</div>`:''}
 ${fi&&!ok?`<button class="fiche-link" data-fc="${esc(x.k+'|'+x.chap)}">Revoir la fiche « ${esc(x.chap)} »</button>`:''}</div>
 <button class="next" id="next">${last?'Voir mon résultat':'Question suivante →'}</button>`;
 document.getElementById('next').focus({preventScroll:true});
}

/* ---------- fin de partie ---------- */
function rows(res,keyf){
 const ch={};for(const r of res){const k=keyf(r),c=ch[k]=ch[k]||[0,0];c[1]++;if(r.ok)c[0]++}
 return Object.entries(ch).map(([c,[a,b]])=>{const p=a/b;return `<div class="row"><span>${esc(c)}</span><div class="tr"><i style="width:${p*100}%;background:${p>=.99?'var(--ok)':p>=.5?'#f2a900':'var(--ko)'}"></i></div><span>${a}/${b}</span></div>`}).join('');
}
function weak(res){const ch={};for(const r of res){const c=ch[r.x.chap]=ch[r.x.chap]||[0,0];c[1]++;if(r.ok)c[0]++}return Object.entries(ch).filter(([,v])=>v[0]<v[1]).map(([c,v])=>`${c} (${v[0]}/${v[1]})`)}
function bilanText(head,res){
 const w=weak(res),dd=get('defi',{n:0}).n;
 return [`AA School Check · ${L.id} · ${frDate()}`,head,w.length?'À revoir : '+w.join(', '):'Aucune erreur, bravo !',`Défi du jour : ${dd} jour${dd>1?'s':''} d'affilée · Badges : ${Object.keys(get('badges',{})).length}/${BADGES.length}`].join('\n');
}
function bilanBox(text){
 return `<div class="box bilan"><h3>Envoyer mon bilan</h3><pre id="bt">${esc(text)}</pre>
 <div class="bbtns"><button class="b1" id="copy">Copier le bilan</button><a class="b2 wa" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Envoyer sur WhatsApp</a></div><p class="small" id="cpm">Tu peux aussi le coller dans Discord ou un SMS.</p></div>`;
}
function end(){
 clearInterval(timer);
 const exam=st.mode==='exam',tot=st.qs.length,sc=st.score,errs=st.res.filter(r=>!r.ok),s=stats();
 s.games++;s.correct+=sc;s.bestStreak=Math.max(s.bestStreak,st.best);
 if(st.mode==='normal'){s.played[st.k]=1;if(sc===tot)s.perfect=true}
 const c=['all','defi','revue'].includes(st.k)?'#ff5a4e':S(st.k).c;
 let html='',head='';
 if(exam){
  const note=Math.round(sc/tot*40)/2,dur=Math.floor((Date.now()-st.t0)/1000),b=get('bestx_'+st.k,null),rec=b==null||note>b;
  if(rec)put('bestx_'+st.k,note);if(note>=14)s.exam14=true;
  st.pts+=note>=18?500:0;
  const m=T.exam.mentions(note);
  head=`${st.k==='all'?T.exam.allTitle:'Examen de '+S(st.k).n} : ${String(note).replace('.',',')}/20 (${sc}/${tot} bonnes réponses, ${fmt(dur)})`;
  html=`<div class="hero"><div class="big">${String(note).replace('.',',')}<small>/20</small></div><div><h2>${m[0]}</h2><p>${m[1]}</p>${stars(nStars(note/2))}</div></div>
  <div class="stats"><div class="st"><b>${sc}/${tot}</b><span>bonnes réponses</span></div><div class="st"><b>${fmt(dur)}</b><span>durée</span></div><div class="st"><b>${rec?'Record !':String(b).replace('.',',')+'/20'}</b><span>${rec?'meilleure note':'ta meilleure note'}</span></div></div>
  ${st.k==='all'?`<div class="box"><h3>Par matière</h3>${rows(st.res,r=>S(r.x.k).n)}</div>`:''}
  <div class="box"><h3>Par trimestre</h3>${rows(st.res,r=>triName(r.x.tri))}</div>
  ${st.k!=='all'?`<div class="box"><h3>Par chapitre</h3>${rows(st.res,r=>r.x.chap)}</div>`:''}`;
 }else{
  const on10=Math.round(sc/tot*10),suf=SUF[st.tri];
  if(st.mode==='normal'){const b=get('best_'+st.k+suf,null);st.rec=b==null||on10>b;if(st.rec)put('best_'+st.k+suf,on10)}
  if(sc===tot)st.pts+=300;
  if(st.mode==='defi'&&!defiDone()){const d=get('defi',{day:null,n:0});d.n=d.day===addDays(-1)?d.n+1:1;d.day=today();put('defi',d)}
  const m=T.endMsg(sc,tot,on10);
  const nErr=st.mode==='normal'||st.mode==='err'?get(errKey(st.k,st.tri),[]).length:dueIds().length;
  const title=st.mode==='defi'?'Défi du jour':st.mode==='revue'?'Révision':S(st.k).n+' · '+triName(st.tri);
  head=`${title} : ${sc}/${tot}`;
  const third=st.mode==='defi'?[get('defi',{n:0}).n+' j','jours d\'affilée']:st.mode==='revue'?[nErr,'encore à revoir aujourd\'hui']:st.mode==='err'?[nErr,'erreurs restantes']:[st.rec?'Record !':get('best_'+st.k+suf,0)+'/10',st.rec?'nouveau record':'ton record'];
  html=`<div class="hero"><div class="big">${sc}<small>/${tot}</small></div><div><h2>${st.mode==='defi'?'Défi relevé ! ':''}${m[0]}</h2><p>${m[1]}</p>${stars(nStars(on10))}</div></div>
  ${strip(st.qs,st.res,-1,false,';margin-top:14px')}
  <div class="stats"><div class="st"><b>${st.pts}</b><span>${T.unitWon||T.unit+' gagnés'}</span></div><div class="st"><b>×${st.best}</b><span>${T.bestLabel||'meilleure série'}</span></div><div class="st"><b>${third[0]}</b><span>${third[1]}</span></div></div>
  <div class="box"><h3>Par chapitre</h3>${rows(st.res,r=>st.mode==='normal'||st.mode==='err'?r.x.chap:S(r.x.k).n+' · '+r.x.chap)}</div>`;
 }
 put('stats',s);put('xp',get('xp',0)+st.pts);lvl();
 const fresh=checkBadges();
 const errHtml=errs.length?`<div class="box"><h3>${exam?'Correction de tes erreurs':'Tes erreurs à retenir'} (${errs.length})</h3>${errs.map(r=>`<div class="er"><div class="q">${esc(r.x.q)}</div><div class="y">${esc(r.your||'—')}</div><div class="a">✓ ${esc(answerText(r.x))}</div><div class="t">${esc(exam?r.x.e:(r.x.t||r.x.e))}</div>${exam&&r.x.t?`<div class="t"><b>Méthode :</b> ${esc(r.x.t)}</div>`:''}</div>`).join('')}</div>`:'';
 const nErr=st.mode==='normal'||st.mode==='err'?get(errKey(st.k,st.tri),[]).length:0;
 const btns=exam?`<button class="b1" id="againx">${T.exam.again}</button><button class="b3" id="quit">${T.exam.back}</button>`
  :st.mode==='defi'||st.mode==='revue'?`${dueIds().length?`<button class="b2" data-a="revue">Continuer à revoir (${dueIds().length})</button>`:''}<button class="b3" id="quit">Retour à l'accueil</button>`
  :`<button class="b1" id="again">Rejouer (nouvelles questions)</button>${nErr?`<button class="b2" id="errs">Rejouer mes erreurs (${nErr})</button>`:''}<button class="b3" id="quit">Changer de matière</button>`;
 app.innerHTML=`<div class="end" style="--c:${c}">${fresh.length?`<div class="newbadge">${medal(true)}<div><b>Nouveau badge${fresh.length>1?'s':''} !</b><span>${fresh.map(esc).join(' · ')}</span></div></div>`:''}${html}${errHtml}${bilanBox(bilanText(head,st.res))}<div class="btns">${btns}</div></div>`;
 window.scrollTo(0,0);
 if((exam&&Math.round(sc/tot*40)/2>=18)||(!exam&&sc===tot))confetti();
}

/* ---------- fenêtres : fiches et badges ---------- */
const modal=document.createElement('div');modal.className='modal';modal.hidden=true;document.body.appendChild(modal);
function openModal(title,html){modal.innerHTML=`<div class="mbox" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="mhd"><h2>${esc(title)}</h2><button class="mx" id="mx" aria-label="Fermer">Fermer</button></div><div class="mbd">${html}</div></div>`;modal.hidden=false;document.getElementById('mx').focus()}
function closeModal(){modal.hidden=true;modal.innerHTML=''}
modal.addEventListener('click',e=>{if(e.target===modal||e.target.id==='mx')closeModal()});
const ficheHtml=(k,c)=>`<div class="fiche" style="--c:${S(k).c}"><h3>${esc(c)}</h3><p>${esc(L.fiches[k+'|'+c]).replace(/\n/g,'<br>')}</p></div>`;
function fichesFor(k){const tri=+tab[1]||1;const chaps=[...new Set(ALL.filter(x=>x.k===k&&x.tri===tri).map(x=>x.chap))].filter(c=>L.fiches[k+'|'+c]);openModal('Fiches · '+S(k).n+' · '+triName(tri),chaps.map(c=>ficheHtml(k,c)).join(''))}
function badgesPanel(){const have=get('badges',{});openModal('Mes badges',`<div class="bgrid">${BADGES.map(([id,n,d])=>`<div class="bdg ${have[id]?'on':''}">${medal(!!have[id])}<b>${esc(n)}</b><span>${esc(d)}</span>${have[id]?`<small>Obtenu le ${have[id].split('-').reverse().join('/')}</small>`:''}</div>`).join('')}</div>`)}

function confetti(){
 const cv=document.getElementById('conf');if(!cv)return;const c=cv.getContext('2d');
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 cv.width=innerWidth;cv.height=innerHeight;
 const cols=['#ff5a4e','#ffc531','#3b5bdb','#2f9e44','#7048e8','#0c8599'];
 const ps=Array.from({length:140},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.5,vx:(Math.random()-.5)*3,vy:2+Math.random()*4,r:Math.random()*6,s:4+Math.random()*6,c:pick(cols)}));
 let f=0;const tick=()=>{c.clearRect(0,0,cv.width,cv.height);for(const p of ps){p.x+=p.vx;p.y+=p.vy;p.r+=.1;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillStyle=p.c;c.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);c.restore()}if(++f<200)requestAnimationFrame(tick);else c.clearRect(0,0,cv.width,cv.height)};tick();
}

/* ---------- événements ---------- */
app.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.k)start(b.dataset.k,'normal');
 else if(b.dataset.e)start(b.dataset.e,'err');
 else if(b.dataset.x)start(b.dataset.x,'exam');
 else if(b.dataset.f)fichesFor(b.dataset.f);
 else if(b.dataset.fc){const [k,c]=b.dataset.fc.split('|');openModal('Fiche de cours',ficheHtml(k,c))}
 else if(b.dataset.a==='defi')start('defi','defi');
 else if(b.dataset.a==='revue')start('revue','revue');
 else if(b.dataset.a==='badges')badgesPanel();
 else if(b.classList.contains('opt'))choose(+b.dataset.j);
 else if(b.dataset.p!=null){st.order.push(st.pool.splice(+b.dataset.p,1)[0]);drawOrdre()}
 else if(b.dataset.o!=null){st.pool.push(st.order.splice(+b.dataset.o,1)[0]);drawOrdre()}
 else if(b.dataset.l!=null){const i=+b.dataset.l;if(st.link[i]!=null){delete st.link[i];st.lsel=null}else st.lsel=st.lsel===i?null:i;drawAssoc()}
 else if(b.dataset.r!=null){const r=+b.dataset.r;const owner=Object.keys(st.link).find(l=>st.link[l]===r);if(owner!=null&&st.lsel==null){delete st.link[owner]}else if(st.lsel!=null){if(owner!=null)delete st.link[owner];st.link[st.lsel]=r;st.lsel=null}drawAssoc()}
 else if(b.id==='ls')speak(st.x.ecouter);
 else if(b.id==='val')validate();
 else if(b.id==='next'){st.i++;quiz()}
 else if(b.id==='quit')home();
 else if(b.id==='again')start(st.k,'normal');
 else if(b.id==='errs')start(st.k,'err');
 else if(b.id==='againx')start(st.k,'exam');
 else if(b.id==='copy'){const t=document.getElementById('bt').textContent,m=document.getElementById('cpm');try{navigator.clipboard.writeText(t).then(()=>{m.textContent='Bilan copié ! Colle-le dans WhatsApp, Discord ou un SMS.'},()=>{m.textContent='Copie impossible ici : sélectionne le texte ci-dessus et copie-le.'})}catch(err){m.textContent='Copie impossible ici : sélectionne le texte ci-dessus et copie-le.'}}
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!modal.hidden){closeModal();return}
 if(!st||e.ctrlKey||e.metaKey||e.altKey||!modal.hidden)return;
 if(e.target&&e.target.id==='si')return;
 const x=st.x;
 if(x&&(!x.type||x.type==='qcm')&&!st.done&&document.querySelector('.opt')){const k=e.key.toUpperCase();let j='ABCD'.indexOf(k);if(j<0)j='1234'.indexOf(k);if(j>=0&&j<st.cur.length){choose(j);return}}
 if(e.key!=='Enter')return;
 const v=document.getElementById('val');
 if(v&&!v.disabled&&!st.done){e.preventDefault();validate()}
 else if(st.done&&document.getElementById('next')){e.preventDefault();st.i++;quiz()}
});

/* ---------- remise à zéro ---------- */
const rz=document.getElementById('rz');
const rzIdle=()=>{rz.innerHTML='<button id="rst">Réinitialiser ma progression</button>'};
rz.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='rst')rz.innerHTML='<span>Effacer les records, les erreurs, les badges, les points et le niveau sur cet appareil ?</span><button class="yes" id="rsty">Oui, tout effacer</button><button id="rstn">Annuler</button>';
 else if(b.id==='rstn')rzIdle();
 else if(b.id==='rsty'){try{Object.keys(localStorage).filter(k=>k.startsWith(PRE)).forEach(k=>localStorage.removeItem(k))}catch(err){}
  rz.innerHTML='<span>Progression remise à zéro sur cet appareil.</span>';setTimeout(rzIdle,3000);put('srs',{});home()}
});

/* ---------- démarrage ---------- */
window.AASC={niveau(data){
 L=data;PRE=data.stockage;ORDER=Object.keys(data.matieres);L.fiches=data.fiches||{};L.figures=data.figures||{};
 for(const k of ORDER){const m=data.matieres[k];m.n=m.nom;m.c=m.couleur;m.ic=m.icone}
 ALL=data.questions.filter(q=>q&&q.id&&data.matieres[q.matiere]).map(q=>({id:q.id,k:q.matiere,tri:+q.trimestre||1,chap:q.chapitre||'Divers',q:q.question,type:q.type||'qcm',ch:q.bonne!=null?[q.bonne,...(q.autres||[])]:null,rep:q.reponses||[],ordre:q.ordre,paires:q.paires,e:q.explication||'',t:q.methode||'',fig:q.figure,ecouter:q.ecouter}))
  .filter(q=>q.type==='saisie'?q.rep.length:q.type==='ordre'?q.ordre&&q.ordre.length>1:q.type==='associer'?q.paires&&q.paires.length>1:q.ch&&q.ch.length>1);
 migrate();
 const route=()=>{const h=location.hash.slice(1);tab=TABS().some(t=>t[0]===h)?h:'t1';closeModal();home()};
 addEventListener('hashchange',route);route();
 if(document.querySelector('link[rel=manifest]')&&'serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:'){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
}};
})();
