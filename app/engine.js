/* AA School Check — moteur commun des quiz (ne contient aucune question) */
(function(){
'use strict';
const T=Object.assign({
 examId:'examen',examTab:'Examen',sub:'',unit:'points',play:'Jouer',strip:'dots',reward:'star',
 ranks:['Apprenti','Curieux','Explorateur','Stratège','Expert','Champion','Légende'],
 lvlText:(xp,n,r)=>`<b>Niveau ${n+1} · ${r}</b>`,lvlSmall:xp=>`${xp.toLocaleString('fr-FR')} points au total · encore ${1500-xp%1500} pour le niveau suivant`,
 good:['Bravo !','Excellent !','Bien vu !','Parfait !','Yes, c\'est ça !','Trop fort !'],bad:['Pas tout à fait…','Raté, mais on apprend !','Presque !','Oups !'],
 streak:'Série',themeChoice:true,accentVar:'--band',colors:['#2433a8','#0b7285','#862e9c','#c92a2a','#2b8a3e','#e8590c'],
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
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const dstr=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>dstr(new Date());
const addDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return dstr(d)};
const frDate=()=>new Date().toLocaleDateString('fr-FR');
const fmt=s=>Math.floor(s/60)+' min '+pad(s%60);
const errKey=(k,tri)=>'err_'+k+SUF[tri];
const S=k=>L.matieres[k];
const col=k=>S(k)?S(k).c:'#ff5a4e';
const triName=t=>['','1er trimestre','2e trimestre','3e trimestre'][t];
const isQcm=x=>!x.type||x.type==='qcm';

/* ---------- réglages ---------- */
const cfg=()=>Object.assign({pseudo:'',color:'',theme:'auto',sons:true,facile:false,saison:true,av:null},get('cfg',{}));
function applyCfg(){
 const c=cfg(),r=document.documentElement;
 if(T.themeChoice){if(c.theme==='auto')r.removeAttribute('data-theme');else r.setAttribute('data-theme',c.theme)}
 if(c.color)r.style.setProperty(T.accentVar,c.color);else r.style.removeProperty(T.accentVar);
 document.body.classList.toggle('facile',!!c.facile);
}

/* ---------- sons ---------- */
let actx=null;
function tone(ok){
 if(!cfg().sons)return;
 try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const t=actx.currentTime;
  const notes=ok?[[660,0],[880,.09]]:[[300,0],[220,.12]];
  for(const [f,d] of notes){const o=actx.createOscillator(),g=actx.createGain();o.type=ok?'triangle':'sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(.18,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.18);o.connect(g).connect(actx.destination);o.start(t+d);o.stop(t+d+.2)}
 }catch(e){}
}

/* ---------- voix ---------- */
const canSpeak=()=>{try{return 'speechSynthesis' in window}catch(e){return false}};
function speak(t,lang='en-GB',rate=.85){try{const u=new SpeechSynthesisUtterance(t);u.lang=lang;u.rate=rate;const v=speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith(lang.slice(0,2)));if(v)u.voice=v;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){}}

/* ---------- récompenses / icônes ---------- */
const GEM=['..XXXX..','.XLXXXX.','XLLXXXXD','XLXXXXXD','.XXXXXD.','..XXXD..','...XD...'];
const gem=(c,on=true)=>{let r='';GEM.forEach((row,y)=>[...row].forEach((ch,x)=>{if(ch==='.')return;const f=!on?'rgba(255,255,255,.12)':ch==='L'?'#fff':ch==='D'?'rgba(0,0,0,.35)':c;r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${f}"/>`;if(on&&ch==='D')r+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${c}" opacity=".55"/>`}));return `<svg viewBox="0 0 8 7" shape-rendering="crispEdges">${r}</svg>`};
const rubble=`<svg viewBox="0 0 8 7" shape-rendering="crispEdges"><rect x="1" y="4" width="2" height="2" fill="#6b655e"/><rect x="3" y="5" width="3" height="1" fill="#55504a"/><rect x="5" y="3" width="2" height="2" fill="#77716a"/><rect x="2" y="2" width="1" height="1" fill="#5d5852"/></svg>`;
const starSvg=on=>`<svg viewBox="0 0 24 24"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.3 5.8 20.9l1.6-7L2 9.2l7.1-.6z" fill="${on?'#ffc531':'none'}" stroke="${on?'#e0a400':'currentColor'}" stroke-width="1.5" opacity="${on?1:.35}"/></svg>`;
const star=on=>T.reward==='gem'?gem('#c98bff',on):starSvg(on);
const FLAME='<svg class="flame" viewBox="0 0 16 20" aria-hidden="true"><path d="M8 1c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1 2 1 3 2 4 1-3 1-5 1-8z" fill="#ff922b"/><path d="M8 9c.5 2 3 3 3 5.5a3 3 0 0 1-6 0c0-1.5 1-2 1.5-3.5.5 1 .8 1.5 1 2 .5-1.5.5-2.5.5-4z" fill="#ffe066"/></svg>';
const streakH=n=>T.streakHtml?T.streakHtml(n):FLAME+(T.streak==='Série'?'':T.streak)+'×'+n;
const nStars=s=>s>=9?3:s>=7?2:s>=5?1:0;
const stars=n=>`<span class="stars">${star(n>0)+star(n>1)+star(n>2)}</span>`;
const okIcon=k=>T.reward==='gem'?gem(col(k)):'<svg viewBox="0 0 20 20"><path d="M5 10.5l3.2 3.2L15 7" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const koIcon=()=>T.reward==='gem'?rubble:'<svg viewBox="0 0 20 20"><path d="M6.5 6.5l7 7M13.5 6.5l-7 7" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/></svg>';
const strip=(qs,res,cur,exam,extra='')=>`<div class="strip ${T.strip}" style="--n:${qs.length}${extra}">${qs.map((q,n)=>{const r=res[n];return `<div class="cell ${n===cur?'cur':''} ${r?(exam?'dug':r.ok?'ok':'ko'):''}" id="b${n}">${r&&!exam?(r.ok?okIcon(q.k):koIcon()):''}</div>`}).join('')}</div>`;

/* ---------- niveau ---------- */
function lvl(){
 const xp=get('xp',0),n=Math.floor(xp/1500),r=T.ranks[Math.min(n,T.ranks.length-1)],p=cfg().pseudo;
 document.getElementById('lvl').innerHTML=`<button type="button" class="hello" data-cfg="1" title="Changer mon pseudo, mon avatar et mes réglages">${avatar()}<span>${p?`Salut ${esc(p)} ! ✎`:'✎ Choisis ton pseudo'}</span></button>${T.lvlText(xp,n,r)}<div class="bar"><i style="width:${(xp%1500)/15}%"></i></div><small style="opacity:.8">${T.lvlSmall(xp)}</small>`;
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
 ['complet','Tour complet','Un record d\'au moins 7/10 dans chaque matière d\'un trimestre',()=>[1,2,3].some(t=>ORDER.every(k=>get('best_'+k+SUF[t],0)>=7))],
 ['dictee','Plume d\'or','Réussir une dictée sans faute',s=>s.dictee0],
 ['sansindice','Sans filet','10 bonnes réponses d\'affilée sans indice',s=>s.bestNoHint>=10]
];
function checkBadges(){
 const s=stats(),have=get('badges',{}),fresh=[];
 for(const [id,,,test] of BADGES)if(!have[id]&&test(s)){have[id]=today();fresh.push(id)}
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
 const due=dueIds().length,dd=defiDays(),nb=Object.keys(get('badges',{})).length,h=get('hist',{}),nm=Object.values(h).filter(v=>v[0]).length;
 return `<div class="tiles">
 <button class="tile t-defi" data-a="defi"><b>Défi du jour</b><span>${defiDone()?'Fait aujourd\'hui ✓':'5 questions surprises'}</span><small>${dd?dd+' jour'+(dd>1?'s':'')+' d\'affilée':'Lance ta série !'}</small></button>
 <button class="tile t-revue" data-a="revue" ${due?'':'disabled'}><b>À revoir aujourd'hui</b><span>${due?due+' question'+(due>1?'s':''):'Rien pour l\'instant'}</span><small>Après 1, 3 puis 7 jours</small></button>
 <button class="tile t-prog" data-a="prog"><b>Ma progression</b><span>${nm} / ${ALL.length}</span><small>questions maîtrisées</small></button>
 <button class="tile t-badge" data-a="badges"><b>Trophées</b><span>${nb} / ${BADGES.length}</span><small>Voir ma vitrine</small></button></div>`+modesHtml();
}
function home(){
 clearInterval(timer);st=null;DAY=null;lvl();tabs();try{speechSynthesis.cancel()}catch(e){}seasonStart();
 drawNav();if(view!=='rev'){otherView();return}rz.hidden=true;
 if(tab===T.examId){examHome();return}
 const tri=+tab[1],suf=SUF[tri];
 app.innerHTML=planCard()+tilesRev()+`<div class="grid">${ORDER.map(k=>{const s=S(k),qs=ALL.filter(x=>x.k===k&&x.tri===tri),b=get('best_'+k+suf,null),er=get(errKey(k,tri),[]).length,chaps=[...new Set(qs.map(x=>x.chap))],nf=chaps.filter(c=>L.fiches[k+'|'+c]).length;
 return `<div class="sub" style="--c:${s.c}"><div class="hd"><div class="ic">${icon(k,s.ic)}</div><div><h2>${esc(s.n)}</h2><small>${qs.length} questions dans la banque</small></div></div>
 <div class="bd"><div class="chips">${chaps.map(c=>`<span class="chip ${hidSet().has(k+'|'+c)?'off':''}">${esc(c)}</span>`).join('')}</div>
 <div class="rec"><span>${b==null?'Pas encore joué':'Record : '+b+'/10'}</span>${stars(b==null?0:nStars(b))}</div>
 <div class="acts"><button class="play" data-k="${k}">${T.play}</button><button class="errb" data-e="${k}" ${er?'':'disabled'}>Mes erreurs (${er})</button></div>
 ${nf?`<button class="fichb" data-f="${k}">Fiches de cours (${nf})</button>`:''}</div></div>`}).join('')}</div>
 <p class="note">À chaque partie, 10 questions sont tirées au hasard en priorité parmi celles pas encore vues, en couvrant tous les chapitres. Les questions ratées vont dans « Mes erreurs » et reviennent dans « À revoir aujourd'hui » le lendemain, puis 3 et 7 jours plus tard. Progression enregistrée sur cet appareil.</p>`;
 window.scrollTo(0,0);
}
function examHome(){
 const E=T.exam;
 const card=(k,n,c,ic,title,sub,count)=>{ic=icon(k,ic);const b=get('bestx_'+k,null);
  return `<div class="sub" style="--c:${c}"><div class="hd"><div class="ic">${ic}</div><div><h2>${esc(title)}</h2><small>${sub}</small></div></div>
  <div class="bd"><div class="chips"><span class="chip">${n} questions</span><span class="chip">3 trimestres</span><span class="chip">${count} questions dans la banque</span></div>
  <div class="rec"><span>${b==null?'Pas encore fait':'Meilleure note : '+String(b).replace('.',',')+'/20'}</span>${stars(b==null?0:nStars(b/2))}</div>
  <div class="acts"><button class="play" data-x="${k}">${E.start}</button></div></div></div>`};
 app.innerHTML=planCard()+tilesRev()+`<div class="exintro">${E.intro}</div>
 <div class="grid">${card('all',E.perSubj*ORDER.length,'#ff5a4e','★',E.allTitle,E.allSub,ALL.length)}${ORDER.map(k=>card(k,E.subjN,S(k).c,S(k).ic,S(k).n,E.subjSub,ALL.filter(x=>x.k===k).length)).join('')}</div>`+bbCards()+brevetTools();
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
 let pool=ALL.filter(x=>x.k===k&&x.tri===tri&&visible(x));if(!pool.length)pool=ALL.filter(x=>x.k===k&&x.tri===tri);const N=10;
 if(mode==='err'){const ids=get(errKey(k,tri),[]);return shuf(pool.filter(x=>ids.includes(x.id))).slice(0,N)}
 const sk='seen_'+k+SUF[tri],seen=get(sk,[]);
 const fresh=pool.filter(x=>!seen.includes(x.id)),old=shuf(pool.filter(x=>seen.includes(x.id)));
 const out=bal(fresh,N);for(const x of old){if(out.length>=N)break;out.push(x)}
 let ns=seen.filter(id=>!out.some(x=>x.id===id)).concat(out.map(x=>x.id));
 ns=ns.slice(-Math.max(0,pool.length-N));put(sk,ns);
 return shuf(out);
}
const buildExam=k=>k==='all'?shuf(ORDER.flatMap(s=>bal(ALL.filter(x=>x.k===s&&x.type!=='dictee'),T.exam.perSubj))):shuf(bal(ALL.filter(x=>x.k===k&&x.type!=='dictee'),T.exam.subjN));
const buildDefi=()=>{const ks=shuf(ORDER).slice(0,5);while(ks.length<5)ks.push(pick(ORDER));return ks.map(k=>{const c=ALL.filter(x=>x.k===k&&x.type!=='etapes'&&visible(x));return pick(c.length?c:ALL.filter(x=>x.k===k&&x.type!=='etapes'))})};
const buildRevue=()=>dueIds().slice(0,10).map(id=>ALL.find(q=>q.id===id));

function start(k,mode){
 const exam=mode==='exam',tri=(exam||mode==='defi'||mode==='revue')?0:+tab[1];
 const qs=exam?buildExam(k):mode==='defi'?buildDefi():mode==='revue'?buildRevue():build(k,tri,mode);
 if(!qs.length){home();return}
 st={k,tri,mode,qs,i:0,score:0,streak:0,best:0,noHint:0,pts:0,res:[],t0:Date.now()};
 clearInterval(timer);
 if(exam)timer=setInterval(()=>{const t=document.getElementById('tm');if(t)t.textContent=fmt(Math.floor((Date.now()-st.t0)/1000))},1000);
 quiz();
}

/* ---------- affichage d'une question ---------- */
const KEYS='ABCD';
const answerText=x=>x.type==='saisie'?x.rep[0]:x.type==='ordre'?x.ordre.join(' → '):x.type==='associer'?x.paires.map(p=>p[0]+' → '+p[1]).join(' ; '):x.type==='dictee'?x.texte:x.type==='etapes'?x.etapes.map((s,i)=>(i+1)+'. '+(s.bonne!=null?s.bonne:s.reponses[0])).join(' ; '):x.ch[0];
const typeHint={saisie:'Écris ta réponse',ordre:'Touche les éléments dans le bon ordre',associer:'Touche un élément à gauche, puis son partenaire à droite',dictee:'Écoute la dictée, puis écris-la. Tu peux la réécouter autant que tu veux.',etapes:'Exercice en plusieurs étapes : lis bien le document, puis réponds dans l\'ordre.'};
function norm(a){return String(a).toLowerCase().replace(/[’`]/g,"'").replace(/\s+/g,' ').trim().replace(/[.!]$/,'').trim()}
function num(a){const t=String(a).replace(/\s/g,'').replace(',','.');const m=t.match(/^-?\d+(\.\d+)?/);return m?parseFloat(m[0]):null}
const matchRep=(v,reps)=>reps.some(r=>norm(v)===norm(r)||(num(r)!==null&&num(v)!==null&&num(v)===num(r)&&!/[a-z]/i.test(String(r))));

function quiz(){
 if(st.limit&&(st.over||Date.now()-st.t0>=st.limit*1000)){st.qs=st.qs.slice(0,st.i);if(!st.qs.length){home();return}end();return}
 const x=st.qs[st.i];
 if(!x){end();return}
 rz.hidden=true;hideNav();seasonStop();try{speechSynthesis.cancel()}catch(e){}
 const exam=st.mode==='exam',c=S(st.k)?S(st.k).c:'#ff5a4e',s=S(x.k),fac=cfg().facile;
 st.done=false;st.sel=-1;st.x=x;st.hint=false;st.scur=null;
 const lab={exam:T.exam.pill,defi:'Défi du jour',revue:'À revoir',duel:'Défi Papa',duel2:'Défi Papa',cinq:'5 minutes',diag:'Diagnostic',chap:'Révision ciblée'}[st.mode];
 let body='';
 if(x.type==='saisie')body=`<form class="saisie" id="sf" autocomplete="off"><input id="si" inputmode="text" enterkeyhint="done" placeholder="Ta réponse" aria-label="Ta réponse"></form>`;
 else if(x.type==='ordre'){st.order=[];st.pool=shuf(x.ordre.map((t,i)=>({t,i})));body=`<div class="ord"><div class="slots" id="slots"></div><div class="pool" id="pool"></div></div>`}
 else if(x.type==='associer'){st.L=shuf(x.paires.map((p,i)=>({t:p[0],i})));st.R=shuf(x.paires.map((p,i)=>({t:p[1],i})));st.link={};st.lsel=null;body=`<div class="assoc" id="assoc"></div>`}
 else if(x.type==='dictee')body=`<div class="dict"><div class="dbtns"><button class="listen" id="dl">Écouter la dictée</button><button class="listen alt" id="dls">Réécouter lentement</button></div>${canSpeak()?'':`<p class="hint">La lecture à voix haute n'est pas disponible sur cet appareil : demande à quelqu'un de te lire le texte, ou passe à la question suivante.</p>`}<textarea id="dt" rows="4" placeholder="Écris la dictée ici" aria-label="Ta dictée" spellcheck="false" autocapitalize="sentences"></textarea></div>`;
 else if(x.type==='etapes'){st.step=0;st.stepRes=[];body=`<div class="ctx">${x.contexte?`<p>${esc(x.contexte).replace(/\n/g,'<br>')}</p>`:''}</div><div id="steps"></div>`}
 else{st.cur=shuf(x.ch.map((t,j)=>({t,ok:j===0})));body=`<div class="ch">${st.cur.map((o,j)=>`<button class="opt" data-j="${j}"><span class="k">${KEYS[j]}</span><span>${esc(o.t)}</span></button>`).join('')}</div>`}
 const needVal=x.type==='etapes'?false:(exam||!isQcm(x));
 const canHint=!exam&&!/^(duel|diag)/.test(st.mode)&&x.type!=='dictee'&&!(isQcm(x)&&x.ch.length<3&&!x.t);
 app.innerHTML=`<div class="qz" style="--c:${c}">
 <div class="qtop"><button class="back" id="quit">← Retour</button><div class="prog"><i style="width:${st.limit?Math.min(100,(Date.now()-st.t0)/10/st.limit):st.i/st.qs.length*100}%"></i></div>
 ${exam?`<span class="pill">${T.exam.pill}</span><span class="pill" id="tm">${fmt(st.bb?Math.max(0,st.bb.limit-Math.floor((Date.now()-st.t0)/1000)):Math.floor((Date.now()-st.t0)/1000))}</span>`:`${st.limit?`<span class="pill" id="tm">${fmt(Math.max(0,st.limit-Math.floor((Date.now()-st.t0)/1000))).replace(' min ',':')}</span>`:''}<span class="pill">${st.pts} ${T.unit}</span><span class="pill ${st.streak>=2?'fire':''}" id="stk" style="--f:${Math.min(st.streak,10)}">${streakH(st.streak)}</span>`}</div>
 ${st.qs.length<=20?strip(st.qs,st.res,st.i,exam):''}
 <div class="qcard enter" id="qc"><div class="qmeta"><span>${lab?lab+' · ':''}${esc(s.n)} · ${esc(x.chap)}${exam||st.tri===0?' · T'+x.tri:''}</span><span>${st.i+1} / ${st.qs.length}</span></div>
 <h2>${esc(x.q)}</h2>${x.fig&&L.figures[x.fig]?`<div class="fig">${L.figures[x.fig]}</div>`:''}
 <div class="qtools">${x.ecouter&&canSpeak()?`<button class="listen" id="ls">Écouter</button>`:''}${fac&&canSpeak()&&x.type!=='dictee'?`<button class="tool" id="rq">Lire la question</button>`:''}${canHint?`<button class="tool" id="hint">Indice (points divisés par 2)</button>`:''}</div>
 <div id="hintbox"></div>
 ${typeHint[x.type]?`<p class="hint">${typeHint[x.type]}</p>`:''}
 ${body}
 <div id="fb">${needVal?`<button class="next" id="val" disabled>Choisis une réponse</button>`:''}</div></div>
 <p class="kb">${x.type==='saisie'?'Valide avec Entrée.':isQcm(x)?'Astuce clavier : touches A B C D (ou 1 2 3 4), puis Entrée pour continuer.':''}</p></div>`;
 if(x.type==='ordre')drawOrdre();
 if(x.type==='associer')drawAssoc();
 if(x.type==='etapes')drawStep();
 if(x.type==='saisie'){const i=document.getElementById('si');i.addEventListener('input',()=>ready(i.value.trim().length>0));document.getElementById('sf').addEventListener('submit',e=>{e.preventDefault();if(i.value.trim())validate()});setTimeout(()=>i.focus({preventScroll:true}),50)}
 if(x.type==='dictee'){const t=document.getElementById('dt');t.addEventListener('input',()=>ready(t.value.trim().length>0));if(canSpeak())setTimeout(()=>speak(x.texte,'fr-FR',.8),400)}
 if(x.ecouter&&canSpeak())setTimeout(()=>speak(x.ecouter),300);
 window.scrollTo(0,0);
}
function ready(on){const v=document.getElementById('val');if(!v)return;v.disabled=!on;v.textContent=!on?(st.x.type==='saisie'||st.x.type==='dictee'?'Écris ta réponse':'Termine ta réponse'):st.mode==='exam'?(st.i===st.qs.length-1?T.exam.finish:'Valider et continuer →'):'Valider'}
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

/* --- exercices en étapes --- */
function drawStep(){
 const x=st.x,box=document.getElementById('steps');
 box.innerHTML=x.etapes.map((s,i)=>{
  const r=st.stepRes[i],cur=i===st.step&&!r;
  if(i>st.step)return `<div class="step future"><b>Étape ${i+1}</b></div>`;
  let inner='';
  if(r)inner=`<p class="sres ${st.mode==='exam'?'':(r.ok?'ok':'ko')}">${st.mode==='exam'?'Réponse enregistrée : ':(r.ok?'✓ ':'✗ ')}${esc(r.your)}${!r.ok&&st.mode!=='exam'?` — bonne réponse : <b>${esc(s.bonne!=null?s.bonne:s.reponses[0])}</b>`:''}</p>${!r.ok&&st.mode!=='exam'&&s.explication?`<p class="small">${esc(s.explication)}</p>`:''}`;
  else if(cur){
   if(s.bonne!=null){st.scur=st.scur&&st.scur.i===i?st.scur:{i,o:shuf([s.bonne,...(s.autres||[])])};inner=`<div class="ch">${st.scur.o.map((t,j)=>`<button class="opt sopt" data-s="${j}"><span class="k">${KEYS[j]}</span><span>${esc(t)}</span></button>`).join('')}</div>`}
   else inner=`<form class="saisie sstep" id="ssf" autocomplete="off"><input id="ssi" placeholder="Ta réponse" aria-label="Réponse de l'étape ${i+1}"><button class="next" id="ssv">Valider l'étape</button></form>`;
  }
  return `<div class="step ${cur?'cur':''}"><b>Étape ${i+1}</b><p class="sq">${esc(s.q)}</p>${inner}</div>`;
 }).join('');
 const f=document.getElementById('ssf');
 if(f){const i=document.getElementById('ssi');f.addEventListener('submit',e=>{e.preventDefault();if(i.value.trim())stepAnswer(i.value.trim())});setTimeout(()=>i.focus({preventScroll:true}),50)}
}
function stepAnswer(val){
 const x=st.x,s=x.etapes[st.step];
 const ok=s.bonne!=null?val===s.bonne:matchRep(val,s.reponses);
 st.stepRes[st.step]={ok,your:val};
 if(st.mode!=='exam')tone(ok);
 st.step++;
 if(st.step>=x.etapes.length){drawStep();if(st.mode==='exam')validate();else answer();return}
 drawStep();
}

function evaluate(){
 const x=st.x;
 if(x.type==='saisie'){const v=document.getElementById('si').value;return {ok:matchRep(v,x.rep),your:v.trim()}}
 if(x.type==='ordre'){const ok=st.order.every((o,n)=>o.i===n);return {ok,your:st.order.map(o=>o.t).join(' → ')}}
 if(x.type==='associer'){const ok=Object.entries(st.link).every(([l,r])=>+l===+r);return {ok,your:Object.entries(st.link).map(([l,r])=>x.paires[l][0]+' → '+x.paires[r][1]).join(' ; ')}}
 if(x.type==='dictee'){const v=document.getElementById('dt').value;const d=diff(x.texte,v);st.dict=d;return {ok:d.err===0,your:v.trim(),err:d.err}}
 if(x.type==='etapes'){const n=st.stepRes.filter(r=>r.ok).length;return {ok:n===x.etapes.length,your:n+'/'+x.etapes.length+' étapes réussies',part:n/x.etapes.length}}
 const o=st.cur[st.sel];return {ok:o.ok,your:o.t};
}
/* --- correction de dictée : alignement mot à mot --- */
function diff(ref,ans){
 const key=w=>w.replace(/^[«»"(\[,.;:!?…]+|[«»"),.;:!?…\]]+$/g,'').toLowerCase();
 const tk=s=>String(s).replace(/[’`]/g,"'").replace(/\s+/g,' ').trim().split(' ').filter(Boolean);
 const A=tk(ref),B=tk(ans),ia=A.map((w,k)=>k).filter(k=>key(A[k])),ib=B.map((w,k)=>k).filter(k=>key(B[k]));
 const a=ia.map(k=>key(A[k])),b=ib.map(k=>key(B[k])),n=a.length,m=b.length;
 const D=Array.from({length:n+1},()=>new Array(m+1).fill(0));
 for(let i=n-1;i>=0;i--)for(let j=m-1;j>=0;j--)D[i][j]=a[i]===b[j]?D[i+1][j+1]+1:Math.max(D[i+1][j],D[i][j+1]);
 const okA=new Set(),okB=new Set();let i=0,j=0;
 while(i<n&&j<m){if(a[i]===b[j]){okA.add(ia[i]);okB.add(ib[j]);i++;j++}else if(D[i+1][j]>=D[i][j+1])i++;else j++}
 const err=Math.max(n,m)-D[0][0];
 const show=(T,ok,cls)=>T.map((w,k)=>!key(w)||ok.has(k)?esc(w):`<mark class="${cls}">${esc(w)}</mark>`).join(' ');
 return {err,ref:show(A,okA,'miss'),ans:B.length?show(B,okB,'bad'):'<i>(vide)</i>'};
}
function lockInputs(){document.querySelectorAll('#qc .opt,#qc .ochip,#qc .achip,#si,#dt,#hint').forEach(b=>b.disabled=true)}

/* --- indice --- */
function useHint(){
 const x=st.x,box=document.getElementById('hintbox');if(st.hint||st.done)return;st.hint=true;
 const hb=document.getElementById('hint');if(hb)hb.disabled=true;
 let msg='';
 if(x.type==='etapes'){const s=x.etapes[st.step];if(s&&s.bonne!=null){const wrong=document.querySelectorAll('.sopt');const bad=[...wrong].filter(b=>st.scur.o[+b.dataset.s]!==s.bonne);shuf(bad).slice(0,Math.max(0,bad.length-1)).forEach(b=>{b.disabled=true;b.classList.add('dim')});msg='Deux mauvaises réponses ont été retirées.'}else if(s)msg='La réponse commence par « '+String(s.reponses[0]).slice(0,1)+' ».'}
 else if(isQcm(x)){const bad=[...document.querySelectorAll('.opt')].filter(b=>!st.cur[+b.dataset.j].ok);if(bad.length>=2){shuf(bad).slice(0,bad.length-1).forEach(b=>{b.disabled=true;b.classList.add('dim')});msg=bad.length-1>1?'Deux mauvaises réponses ont été retirées.':'Une mauvaise réponse a été retirée.'}else msg=x.t}
 else if(x.type==='saisie'){const r=String(x.rep[0]);msg='La réponse commence par « '+r.slice(0,1)+' » et compte '+r.length+' caractère'+(r.length>1?'s':'')+'.'}
 else if(x.type==='ordre'){const k=st.pool.findIndex(o=>o.i===0);if(k>=0&&!st.order.length){st.order.push(st.pool.splice(k,1)[0]);drawOrdre()}msg='Le premier élément est placé : « '+x.ordre[0]+' ».'}
 else if(x.type==='associer'){st.link[0]=0;drawAssoc();msg='Une paire est déjà formée : « '+x.paires[0][0]+' → '+x.paires[0][1]+' ».'}
 box.innerHTML=`<div class="hintmsg">${esc(msg)}</div>`;
}

function record(x,ok,your){
 if(st.mode==='duel2'){st.res.push({x,ok,your});return}
 const ek=errKey(x.k,x.tri);let err=get(ek,[]);
 if(ok)err=err.filter(i=>i!==x.id);else if(!err.includes(x.id))err.push(x.id);
 put(ek,err);
 const due=(get('srs',{})[x.id]||{}).d;
 if(ok&&st.mode==='revue'&&due&&due<=today()){const s=stats();s.revueOk++;put('stats',s)}
 srsUpdate(x,ok);
 const h=get('hist',{}),e=h[x.id]||[0,0];h[x.id]=[ok?1:0,e[1]+1];put('hist',h);
 st.res.push({x,ok,your});
}
function choose(j){
 if(st.mode==='exam'){st.sel=j;document.querySelectorAll('.opt').forEach((b,n)=>b.classList.toggle('sel',n===j));ready(true);return}
 st.sel=j;answer();
}
function validate(){
 if(st.done)return;
 const x=st.x;
 if(isQcm(x)&&st.sel<0)return;
 if(st.mode==='exam'){const r=evaluate();if(r.ok){st.score++;st.pts+=100}if(st.bb)st.ew+=qWeight(x)*(r.ok?1:(r.part||0));record(x,r.ok,r.your);st.i++;quiz();return}
 answer();
}
function answer(){
 if(st.done)return;st.done=true;
 const x=st.x,r=evaluate(),ok=r.ok;
 if(isQcm(x))document.querySelectorAll('.opt').forEach((b,n)=>{b.disabled=true;const cc=st.cur[n];if(cc.ok)b.classList.add('good');else if(n===st.sel)b.classList.add('bad');else b.classList.add('dim')});
 else{lockInputs();document.getElementById('qc').classList.add(ok?'q-ok':'q-ko')}
 {const qc=document.getElementById('qc');qc.classList.remove('enter','pop','shake');void qc.offsetWidth;qc.classList.add(ok?'pop':'shake')}
 tone(ok);buzz(ok?18:[40,50,40]);
 let g=0;
 if(ok){st.streak++;st.best=Math.max(st.best,st.streak);st.score++;g=100+25*Math.min(st.streak-1,4);if(st.hint)g=Math.round(g/2)}
 else{st.streak=0;if(r.part)g=Math.round(100*r.part/2)}
 st.noHint=ok&&!st.hint?st.noHint+1:0;
 if(x.type==='dictee'&&ok&&st.mode!=='duel2'){const s=stats();s.dictee0=true;put('stats',s)}
 st.pts+=g;
 if(g){const p=document.createElement('span');p.className='plus';p.textContent='+'+g;document.getElementById('qc').appendChild(p)}
 if(st.mode!=='duel2'){const s=stats();s.bestNoHint=Math.max(s.bestNoHint||0,st.noHint);put('stats',s)}
 record(x,ok,r.your);
 const bk=document.getElementById('b'+st.i);if(bk){bk.className='cell '+(ok?'ok':'ko');bk.innerHTML=ok?okIcon(x.k):koIcon()}
 const sk=document.getElementById('stk');if(sk){sk.innerHTML=streakH(st.streak);sk.style.setProperty('--f',Math.min(st.streak,10));sk.classList.toggle('fire',st.streak>=2);if(ok&&st.streak>=2){sk.classList.remove('boost');void sk.offsetWidth;sk.classList.add('boost')}}
 const last=st.i===st.qs.length-1,fi=L.fiches[x.k+'|'+x.chap];
 let extra='';
 if(x.type==='dictee'){const d=st.dict;extra=`<div class="dres"><p><b>${d.err===0?'Aucune faute !':d.err+' faute'+(d.err>1?'s':'')+' ou oubli'+(d.err>1?'s':'')}</b></p><p class="small">Texte correct (en vert, les mots que tu as mal écrits ou oubliés) :</p><p class="dref">${d.ref}</p><p class="small">Ta dictée (en rouge, les mots à corriger) :</p><p class="dans">${d.ans}</p></div>`}
 document.getElementById('fb').innerHTML=`<div class="fb ${ok?'ok':'ko'}"><span class="fbm">${mascot(ok?'ok':'ko')}</span><h3>${ok?pick(T.good)+(st.streak>=3?' Série de '+st.streak+' !':''):(x.type==='etapes'&&r.part>0?'En partie réussi : '+r.your:pick(T.bad))}</h3>
 ${ok||x.type==='dictee'?'':`<p><b>${x.type==='etapes'?'Les bonnes réponses':'La bonne réponse'} :</b> ${esc(answerText(x))}</p>`}${extra}<p>${esc(x.e)}</p>${x.t?`<div class="tip"><b>Méthode :</b> ${esc(x.t)}</div>`:''}
 <div class="fbl">${!ok&&st.mode!=='duel2'?'<button class="fiche-link xpl" id="xpl">Explique-moi</button>':''}${fi&&!ok?`<button class="fiche-link" data-fc="${esc(x.k+'|'+x.chap)}">Revoir la fiche « ${esc(x.chap)} »</button>`:''}<button class="report" id="rep">Signaler un problème</button></div></div>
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
 const w=weak(res),dd=get('defi',{n:0}).n,p=cfg().pseudo;
 return [`AA School Check · ${L.id}${p?' · '+p:''} · ${frDate()}`,head,w.length?'À revoir : '+w.join(', '):'Aucune erreur, bravo !',`Défi du jour : ${dd} jour${dd>1?'s':''} d'affilée · Badges : ${Object.keys(get('badges',{})).length}/${BADGES.length}`].join('\n');
}
const shareBox=(title,text,note)=>`<div class="box bilan"><h3>${title}</h3><pre class="bt">${esc(text)}</pre>
 <div class="bbtns"><button class="b1 copy">Copier</button><a class="b2 wa" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">Envoyer sur WhatsApp</a></div><p class="small cpm">${note}</p></div>`;
function end(){
 if(/^duel/.test(st.mode))return endDuel();
 if(st.mode==='diag')return diagEnd();
 clearInterval(timer);
 const exam=st.mode==='exam',tot=st.qs.length,sc=st.score,errs=st.res.filter(r=>!r.ok),s=stats();
 s.games++;s.correct+=sc;s.bestStreak=Math.max(s.bestStreak,st.best);
 if(st.mode==='normal'){s.played[st.k]=1;if(sc===tot)s.perfect=true}
 const c=S(st.k)?S(st.k).c:'#ff5a4e';
 let html='',head='';
 if(exam){
  const note=st.bb?Math.round(st.ew/st.qs.reduce((a,q)=>a+qWeight(q),0)*40)/2:Math.round(sc/tot*40)/2,dur=Math.floor((Date.now()-st.t0)/1000),b=get('bestx_'+st.k,null),rec=b==null||note>b;
  if(rec)put('bestx_'+st.k,note);if(note>=14)s.exam14=true;
  st.pts+=note>=18?500:0;
  const m=T.exam.mentions(note);
  head=`${st.bb?'Brevet blanc · '+st.bb.n+(st.bb.short?' (version courte)':''):st.k==='all'?T.exam.allTitle:'Examen de '+S(st.k).n} : ${String(note).replace('.',',')}/20 (${sc}/${tot} bonnes réponses, ${fmt(dur)})`;
  html=`<div class="hero"><div class="big">${String(note).replace('.',',')}<small>/20</small></div><div><h2>${m[0]}</h2><p>${m[1]}</p>${stars(nStars(note/2))}</div></div>
  <div class="stats"><div class="st"><b>${sc}/${tot}</b><span>bonnes réponses</span></div><div class="st"><b>${fmt(dur)}</b><span>durée</span></div><div class="st"><b>${rec?'Record !':String(b).replace('.',',')+'/20'}</b><span>${rec?'meilleure note':'ta meilleure note'}</span></div></div>
  ${st.k==='all'||st.bb?`<div class="box"><h3>Par matière</h3>${rows(st.res,r=>S(r.x.k).n)}</div>`:''}
  <div class="box"><h3>Par trimestre</h3>${rows(st.res,r=>triName(r.x.tri))}</div>
  ${st.k!=='all'?`<div class="box"><h3>Par chapitre</h3>${rows(st.res,r=>r.x.chap)}</div>`:''}`;
 }else{
  const on10=Math.round(sc/tot*10),suf=SUF[st.tri];
  if(st.mode==='normal'){const b=get('best_'+st.k+suf,null);st.rec=b==null||on10>b;if(st.rec)put('best_'+st.k+suf,on10)}
  if(sc===tot)st.pts+=300;
  if(st.mode==='defi'&&!defiDone()){const d=get('defi',{day:null,n:0});d.n=d.day===addDays(-1)?d.n+1:1;d.day=today();put('defi',d)}
  const m=T.endMsg(sc,tot,on10);
  const nErr=st.mode==='normal'||st.mode==='err'?get(errKey(st.k,st.tri),[]).length:dueIds().length;
  const title=st.mode==='defi'?'Défi du jour':st.mode==='revue'?'Révision':st.mode==='cinq'?'Mode 5 minutes':st.mode==='chap'?'Révision · '+st.chap:S(st.k).n+' · '+triName(st.tri);
  head=`${title} : ${sc}/${tot}`;
  const third=st.mode==='chap'?[st.plan?'✓':S(st.k).n.split(/[ -]/)[0],st.plan?'jour du plan validé':'révision ciblée']:st.mode==='cinq'?[tot,'questions en 5 min']:st.mode==='defi'?[get('defi',{n:0}).n+' j','jours d\'affilée']:st.mode==='revue'?[nErr,'encore à revoir aujourd\'hui']:st.mode==='err'?[nErr,'erreurs restantes']:[st.rec?'Record !':get('best_'+st.k+suf,0)+'/10',st.rec?'nouveau record':'ton record'];
  html=`<div class="hero"><div class="big">${sc}<small>/${tot}</small></div><div><h2>${st.mode==='defi'?'Défi relevé ! ':''}${m[0]}</h2><p>${m[1]}</p>${stars(nStars(on10))}</div></div>
  ${st.qs.length<=20?strip(st.qs,st.res,-1,false,';margin-top:14px'):''}
  <div class="stats"><div class="st"><b>${st.pts}</b><span>${T.unitWon||T.unit+' gagnés'}</span></div><div class="st"><b>×${st.best}</b><span>${T.bestLabel||'meilleure série'}</span></div><div class="st"><b>${third[0]}</b><span>${third[1]}</span></div></div>
  <div class="box"><h3>Par chapitre</h3>${rows(st.res,r=>st.mode==='normal'||st.mode==='err'?r.x.chap:S(r.x.k).n+' · '+r.x.chap)}</div>`;
 }
 put('stats',s);put('xp',get('xp',0)+st.pts);
 if(st.mode==='chap'&&st.plan){const p=get('plan',null);if(p){const i=Math.min(planIdx(p),p.days.length-1);if(p.days[i].k===st.k&&p.days[i].c===st.chap){p.days[i].done=1;put('plan',p)}}}
 {const nb=Object.keys(get('badges',{})).length;st.card=exam?{big:String(st.bb?Math.round(st.ew/st.qs.reduce((a,q)=>a+qWeight(q),0)*40)/2:Math.round(sc/tot*40)/2).replace('.',',')+'/20',title:st.bb?'Brevet blanc · '+BB.find(b=>b.id===st.bb.id).n.split(' (')[0]:st.k==='all'?T.exam.allTitle:'Examen · '+S(st.k).n,stars:nStars((st.bb?st.ew/st.qs.reduce((a,q)=>a+qWeight(q),0):sc/tot)*10),boxes:[[sc+'/'+tot,'bonnes réponses'],[fmt(Math.floor((Date.now()-st.t0)/1000)).replace(' min ',':'),'durée'],[nb,'trophées']]}
  :{big:sc+'/'+tot,title:st.mode==='defi'?'Défi du jour':st.mode==='revue'?'Révision':st.mode==='cinq'?'Mode 5 minutes':st.mode==='chap'?'Révision · '+st.chap:S(st.k).n+' · '+triName(st.tri),stars:nStars(Math.round(sc/tot*10)),boxes:[[st.pts,T.unit],['×'+st.best,'meilleure série'],[nb,'trophées']]}}
 const lg=get('log',[]);lg.push({d:today(),m:st.mode,k:st.k,s:sc,n:tot,pts:st.pts,t:Math.round((Date.now()-st.t0)/1000),ch:chOf(st.res)});put('log',lg.slice(-300));
 lvl();
 const fresh=checkBadges();
 const errHtml=errs.length?`<div class="box"><h3>${exam?'Correction de tes erreurs':'Tes erreurs à retenir'} (${errs.length})</h3>${errs.map(r=>`<div class="er"><div class="q">${esc(r.x.q)}</div><div class="y">${esc(r.your||'—')}</div><div class="a">✓ ${esc(answerText(r.x))}</div><div class="t">${esc(exam?r.x.e:(r.x.t||r.x.e))}</div>${exam&&r.x.t?`<div class="t"><b>Méthode :</b> ${esc(r.x.t)}</div>`:''}</div>`).join('')}</div>`:'';
 const nErr=st.mode==='normal'||st.mode==='err'?get(errKey(st.k,st.tri),[]).length:0;
 const btns=exam?`<button class="b1" id="againx">${T.exam.again}</button><button class="b3" id="quit">${T.exam.back}</button>`
  :st.mode==='defi'||st.mode==='revue'||st.mode==='cinq'||st.mode==='chap'?`${st.mode==='cinq'?'<button class="b1" data-a="cinq">Encore 5 minutes</button>':''}${dueIds().length?`<button class="b2" data-a="revue">Continuer à revoir (${dueIds().length})</button>`:''}<button class="b3" id="quit">Retour à l'accueil</button>`
  :`<button class="b1" id="again">Rejouer (nouvelles questions)</button>${nErr?`<button class="b2" id="errs">Rejouer mes erreurs (${nErr})</button>`:''}<button class="b3" id="quit">Changer de matière</button>`;
 const ratio=sc/Math.max(1,tot);
 app.innerHTML=`<div class="end" style="--c:${c}">${fresh.length?newBadgeHtml(fresh):''}${html}${mascotSay(ratio>=.7?'ok':ratio<.4?'ko':'',ratio===1?'Parfait ! Tu peux être fier de toi.':ratio>=.7?'Très beau travail. Regarde quand même les explications ci-dessous.':ratio>=.4?'Pas mal ! Relis tes erreurs, puis rejoue : tu vas progresser vite.':'Pas de panique : lis bien les corrections, chaque erreur comprise est un point gagné.')}${errHtml}${shareBox('Envoyer mon bilan',bilanText(head,st.res),'Tu peux aussi le coller dans Discord ou un SMS.')}<div class="btns"><button class="b2" id="shot">Image de mon résultat</button>${btns}</div></div>`;
 window.scrollTo(0,0);
 if(fresh.length){celebrate('fireworks');buzz([30,40,30,40,60])}
 else if((exam&&Math.round(sc/tot*40)/2>=18)||(!exam&&sc===tot))celebrate('confetti',1);
 else if(exam?sc/tot>=.7:sc/tot>=.8)celebrate('confetti',.35);
 if(DAY&&st.bb)dayAfter();
}

/* ---------- fenêtres ---------- */
const modal=document.createElement('div');modal.className='modal';modal.hidden=true;document.body.appendChild(modal);
function openModal(title,html,wide){modal.innerHTML=`<div class="mbox ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="mhd"><h2>${esc(title)}</h2><button class="mx" id="mx" aria-label="Fermer">Fermer</button></div><div class="mbd">${html}</div></div>`;modal.hidden=false;document.getElementById('mx').focus()}
function closeModal(){modal.hidden=true;modal.innerHTML=''}
const ficheHtml=(k,c)=>`<div class="fiche" style="--c:${S(k).c}"><h3>${esc(c)}</h3><p>${esc(L.fiches[k+'|'+c]).replace(/\n/g,'<br>')}</p></div>`;
function fichesFor(k){const tri=+tab[1]||1;const chaps=[...new Set(ALL.filter(x=>x.k===k&&x.tri===tri).map(x=>x.chap))].filter(c=>L.fiches[k+'|'+c]);openModal('Fiches · '+S(k).n+' · '+triName(tri),`<button class="b3" data-print="fiche:${k}">Imprimer ces fiches</button>`+chaps.map(c=>ficheHtml(k,c)).join(''))}

/* --- ma progression --- */
function progPanel(){
 const h=get('hist',{}),lg=get('log',[]);
 const col3=p=>p>=.8?'var(--ok)':p>=.5?'#f2a900':'var(--ko)';
 let html='';
 const games=lg.filter(g=>g.n).slice(-30);
 if(games.length>=2){
  const W=360,H=150,P=26,pts=games.map((g,i)=>[P+i*(W-2*P)/(games.length-1),H-P-(g.s/g.n)*(H-2*P)]);
  html+=`<div class="box pchart"><h3>Mes dernières parties (% de bonnes réponses)</h3><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Évolution des scores">
  ${[0,.5,1].map(v=>`<line x1="${P}" x2="${W-P}" y1="${H-P-v*(H-2*P)}" y2="${H-P-v*(H-2*P)}" stroke="currentColor" opacity=".15"/><text x="2" y="${H-P-v*(H-2*P)+4}" font-size="11" fill="currentColor" opacity=".7">${v*100}%</text>`).join('')}
  <polyline points="${pts.map(p=>p.join(',')).join(' ')}" fill="none" stroke="var(--acc)" stroke-width="3" stroke-linejoin="round"/>
  ${pts.map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="4" fill="var(--acc)"/>`).join('')}</svg></div>`;
 }else html+=`<p class="small">Joue au moins deux parties pour voir la courbe de tes scores.</p>`;
 html+=`<p class="small">Pour chaque chapitre : nombre de questions dont ta dernière réponse était juste, sur le nombre de questions du chapitre. Vert = bien maîtrisé, orange = en cours, rouge = à revoir.</p>`;
 for(const k of ORDER){
  html+=`<div class="box pmat" style="--c:${S(k).c}"><h3>${esc(S(k).n)}</h3>`;
  for(const t of [1,2,3]){
   const chaps=[...new Set(ALL.filter(x=>x.k===k&&x.tri===t).map(x=>x.chap))];
   html+=`<p class="ptri">${triName(t)}</p>`+chaps.map(c=>{const qs=ALL.filter(x=>x.k===k&&x.tri===t&&x.chap===c),seen=qs.filter(q=>h[q.id]),okn=qs.filter(q=>h[q.id]&&h[q.id][0]).length,p=okn/qs.length;
    return `<div class="row"><span>${esc(c)}</span><div class="tr"><i style="width:${Math.max(p*100,seen.length?3:0)}%;background:${seen.length?col3(seen.length?okn/seen.length:0):'transparent'}"></i></div><span>${okn}/${qs.length}</span></div>`}).join('');
  }
  html+='</div>';
 }
 openModal('Ma progression','<div class="bbtns"><button class="b3" data-print="errs">Imprimer mes erreurs</button></div>'+html,true);
}

/* --- signaler --- */
function reportPanel(){
 const x=st.x,r=st.res[st.res.length-1];
 const text=`Signalement AA School Check · ${L.id}\nIdentifiant : ${x.id}\nMatière : ${S(x.k).n} · ${triName(x.tri)} · ${x.chap}\nQuestion : ${x.q}\nRéponse attendue : ${answerText(x)}\nMa réponse : ${r?r.your:''}\nRemarque : `;
 openModal('Signaler un problème',`<p>Copie ce message et envoie-le à tes parents, en ajoutant ce qui te semble faux après « Remarque ».</p>${shareBox('Message',text,'Le numéro d\'identifiant permet de retrouver la question en une seconde.')}`);
}

/* --- bienvenue (premier lancement) --- */
function welcome(){
 openModal('Bienvenue !',`<form id="wf" class="cfg"><p>Avant de commencer, choisis ton pseudo et crée ton avatar. De nouveaux accessoires se débloquent à chaque niveau ! Tu pourras tout changer en touchant ton avatar en haut de la page.</p>
 <label>Ton prénom ou pseudo<input id="w_ps" maxlength="20" placeholder="Ex. : Anatole" autocomplete="off"></label>
 <fieldset><legend>Ton avatar</legend>${avEditor(cfg().av)}</fieldset>
 <fieldset><legend>Ta couleur préférée</legend><div class="swatches">${['',...T.colors].map(v=>`<label class="sw" style="--s:${v||'transparent'}"><input type="radio" name="wcol" value="${v}" ${v===''?'checked':''}><span>${v?'':'Par défaut'}</span></label>`).join('')}</div></fieldset>
 <div class="bbtns"><button class="b1" type="submit">C'est parti !</button><button class="b3" type="button" id="wskip">Plus tard</button></div></form>`);
 const done=()=>{put('welcome',1);closeModal();home()};
 document.getElementById('wf').addEventListener('submit',e=>{e.preventDefault();
  const c=cfg();c.pseudo=document.getElementById('w_ps').value.trim();c.color=(document.querySelector('input[name=wcol]:checked')||{}).value||'';c.av=readAv();
  put('cfg',c);applyCfg();done()});
 document.getElementById('wskip').addEventListener('click',done);
 setTimeout(()=>{const i=document.getElementById('w_ps');if(i)i.focus()},50);
}
document.addEventListener('click',e=>{if(e.target.closest('[data-cfg]'))settingsPanel()});

/* --- réglages et sauvegarde --- */
function settingsPanel(){
 const c=cfg();
 openModal('Réglages',`<form id="cfgf" class="cfg">
 <label>Ton prénom ou pseudo<input id="c_ps" maxlength="20" value="${esc(c.pseudo)}" placeholder="Facultatif"></label>
 <fieldset><legend>Ton avatar</legend>${avEditor(c.av)}</fieldset>
 <fieldset><legend>Couleur</legend><div class="swatches">${['',...T.colors].map(v=>`<label class="sw" style="--s:${v||'transparent'}"><input type="radio" name="col" value="${v}" ${c.color===v?'checked':''}><span>${v?'':'Par défaut'}</span></label>`).join('')}</div></fieldset>
 ${T.themeChoice?`<fieldset><legend>Thème</legend><div class="seg">${[['auto','Automatique'],['light','Clair'],['dark','Sombre']].map(([v,l])=>`<label><input type="radio" name="th" value="${v}" ${c.theme===v?'checked':''}><span>${l}</span></label>`).join('')}</div></fieldset>`:''}
 <label class="chk"><input type="checkbox" id="c_so" ${c.sons?'checked':''}> Sons et vibrations pour les bonnes et mauvaises réponses</label>
 <label class="chk"><input type="checkbox" id="c_se" ${c.saison!==false?'checked':''}> Effets de saison sur l'accueil (neige, pétales, feuilles…)</label>
 <label class="chk"><input type="checkbox" id="c_fa" ${c.facile?'checked':''}> Lecture facile : texte plus grand, police plus lisible, bouton pour écouter la question</label>
 <button class="b1" type="submit">Enregistrer</button></form>
 <div class="box"><h3>Sauvegarde et transfert</h3><p class="small">Pour continuer sur un autre appareil : copie ton code ici, puis colle-le dans « Importer » sur l'autre appareil (même niveau, ${esc(L.id)}).</p>
 <div class="bbtns"><button class="b1" id="exp">Copier mon code de sauvegarde</button><button class="b3" id="expf">Télécharger le fichier</button></div>
 <textarea id="imp" rows="3" placeholder="Colle ici un code de sauvegarde"></textarea>
 <div class="bbtns"><button class="b2" id="impb">Importer ce code</button><label class="b3 filel">Ouvrir un fichier<input type="file" id="impf" accept=".txt,text/plain" hidden></label></div>
 <p class="small" id="xmsg"></p></div>`);
 document.getElementById('cfgf').addEventListener('submit',e=>{e.preventDefault();
  const n={pseudo:document.getElementById('c_ps').value.trim(),color:(document.querySelector('input[name=col]:checked')||{}).value||'',theme:(document.querySelector('input[name=th]:checked')||{value:'auto'}).value,sons:document.getElementById('c_so').checked,facile:document.getElementById('c_fa').checked,saison:document.getElementById('c_se').checked,av:readAv()};
  put('cfg',n);applyCfg();closeModal();home()});
}
async function packData(){
 const o={};try{for(const k of Object.keys(localStorage))if(k.startsWith(PRE))o[k.slice(PRE.length)]=localStorage.getItem(k)}catch(e){}
 const json=JSON.stringify({v:1,lvl:L.id,d:o});
 try{if(window.CompressionStream){const cs=new Blob([json]).stream().pipeThrough(new CompressionStream('gzip'));const buf=new Uint8Array(await new Response(cs).arrayBuffer());let bin='';for(let i=0;i<buf.length;i+=8192)bin+=String.fromCharCode.apply(null,buf.subarray(i,i+8192));return 'AASC1Z:'+btoa(bin)}}catch(e){}
 return 'AASC1:'+btoa(unescape(encodeURIComponent(json)));
}
async function unpackData(code){
 code=code.trim();let json;
 if(code.startsWith('AASC1Z:')){const bin=atob(code.slice(7));const buf=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)buf[i]=bin.charCodeAt(i);const ds=new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'));json=await new Response(ds).text()}
 else if(code.startsWith('AASC1:'))json=decodeURIComponent(escape(atob(code.slice(6))));
 else throw new Error('format');
 return JSON.parse(json);
}
async function doImport(code){
 const m=document.getElementById('xmsg');
 try{const o=await unpackData(code);if(o.lvl!==L.id){m.textContent=`Ce code vient du niveau ${o.lvl} : ouvre le quiz de ${o.lvl} pour l'importer.`;return}
  const ks=Object.keys(o.d);try{Object.keys(localStorage).filter(k=>k.startsWith(PRE)).forEach(k=>localStorage.removeItem(k));for(const k of ks)localStorage.setItem(PRE+k,o.d[k])}catch(e){}
  m.textContent='Progression importée !';applyCfg();setTimeout(()=>{closeModal();home()},900);
 }catch(e){m.textContent='Code illisible : vérifie qu\'il est complet (il commence par AASC1).'}
}

function copyFrom(btn){const box=btn.closest('.bilan');const t=box.querySelector('.bt').textContent,m=box.querySelector('.cpm');try{navigator.clipboard.writeText(t).then(()=>{m.textContent='Copié ! Colle-le dans WhatsApp, Discord ou un SMS.'},()=>{m.textContent='Copie impossible ici : sélectionne le texte ci-dessus et copie-le.'})}catch(err){m.textContent='Copie impossible ici : sélectionne le texte ci-dessus et copie-le.'}}

/* ---------- événements ---------- */
function onClick(e){
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.classList.contains('copy'))return copyFrom(b);
 if(st&&st.mode==='mj'&&(b.dataset.mjo!=null||b.dataset.mjc!=null))return;
 if(b.dataset.mj){mjStart(b.dataset.mj);return}
 if(b.dataset.print){const p=b.dataset.print;if(p==='errs')printErrs();else if(p==='fiches')printFiches();else if(p==='oral')printOral();else if(p.startsWith('fiche:'))printFiches(p.slice(6));return}
 if(b.id==='pgo'){try{window.print()}catch(err){}return}
 if(b.dataset.plan){if(b.dataset.plan==='go')planGo();else openModal('Mon plan de révision',planList(get('plan')));return}
 if(b.dataset.day){const d=b.dataset.day;if(d==='full'||d==='short')dayStart(d==='short');else if(d==='pause')dayPause();else if(d==='next'){clearInterval(timer);bbStart(DAYORDER[DAY.i],DAY.short)}else if(d==='res')dayResult();else if(d==='simu'){const n=DAY.notes;simuPanel({fr:n.fr,ma:n.maths,hg:n.hg,emc:n.hg,sci:n.sci})}else home();return}
 if(b.dataset.chapt){chapsPanel(+b.dataset.chapt);return}
 if(b.id==='xpl'){explain();return}
 if(b.id==='xadd'){explainAdd();return}
 if(b.dataset.fk){fcStart(b.dataset.fk);return}
 if(b.dataset.bb){bbStart(b.dataset.bb,false);return}
 if(b.dataset.bbs){bbStart(b.dataset.bbs,true);return}
 const A={cinq:cinqStart,mj:mjMenu,fc:fcMenu,ligue:liguePanel,bilan:bilanPanel,goals:goalsPanel,diag:diagStart,chaps:()=>chapsPanel(),simu:()=>simuPanel(),oral:oralPanel}[b.dataset.a];if(A){if(b.dataset.a==='cinq')closeModal();A();return}
 if(b.id==='fturn'){document.getElementById('flip').classList.add('on');return}
 if(b.id==='fyes'||b.id==='fno'){fcAnswer(b.id==='fyes');return}
 if(b.id==='ladd'){ligueAdd(document.getElementById('lcode').value);return}
 if(b.dataset.k)start(b.dataset.k,'normal');
 else if(b.dataset.e)start(b.dataset.e,'err');
 else if(b.dataset.x)start(b.dataset.x,'exam');
 else if(b.dataset.f)fichesFor(b.dataset.f);
 else if(b.dataset.fc){const [k,c]=b.dataset.fc.split('|');openModal('Fiche de cours',ficheHtml(k,c))}
 else if(b.dataset.a==='defi')start('defi','defi');
 else if(b.dataset.a==='revue'){closeModal();start('revue','revue')}
 else if(b.dataset.a==='badges')badgesPanel();
 else if(b.dataset.a==='prog')progPanel();
 else if(b.dataset.a==='duel')duelPanel();
 else if(b.id==='dgo')duelStart('duel',tab===T.examId?0:+tab[1],Math.floor(Math.random()*2e9));
 else if(b.id==='dacc')duelAccept(document.getElementById('dcode').value,document.getElementById('dname').value.trim());
 else if(b.id==='shot')resultImage();
 else if(b.classList.contains('sopt'))stepAnswer(st.scur.o[+b.dataset.s]);
 else if(b.classList.contains('opt'))choose(+b.dataset.j);
 else if(b.dataset.p!=null){st.order.push(st.pool.splice(+b.dataset.p,1)[0]);drawOrdre()}
 else if(b.dataset.o!=null){st.pool.push(st.order.splice(+b.dataset.o,1)[0]);drawOrdre()}
 else if(b.dataset.l!=null){const i=+b.dataset.l;if(st.link[i]!=null){delete st.link[i];st.lsel=null}else st.lsel=st.lsel===i?null:i;drawAssoc()}
 else if(b.dataset.r!=null){const r=+b.dataset.r;const owner=Object.keys(st.link).find(l=>st.link[l]===r);if(owner!=null&&st.lsel==null){delete st.link[owner]}else if(st.lsel!=null){if(owner!=null)delete st.link[owner];st.link[st.lsel]=r;st.lsel=null}drawAssoc()}
 else if(b.id==='ls')speak(st.x.ecouter);
 else if(b.id==='dl')speak(st.x.texte,'fr-FR',.8);
 else if(b.id==='dls')speak(st.x.texte,'fr-FR',.55);
 else if(b.id==='rq'){const x=st.x;speak(x.q+'. '+(isQcm(x)?st.cur.map((o,j)=>KEYS[j]+' : '+o.t).join('. '):''),'fr-FR',.9)}
 else if(b.id==='hint')useHint();
 else if(b.id==='rep')reportPanel();
 else if(b.id==='val')validate();
 else if(b.id==='next'){st.i++;quiz()}
 else if(b.id==='quit')home();
 else if(b.id==='again')start(st.k,'normal');
 else if(b.id==='errs')start(st.k,'err');
 else if(b.id==='againx'){if(st.bb)bbStart(st.bb.id,st.bb.short);else start(st.k,'exam')}
 else if(b.id==='mx')closeModal();
 else if(b.id==='exp'){const m=document.getElementById('xmsg');packData().then(code=>{try{navigator.clipboard.writeText(code).then(()=>{m.textContent='Code copié ('+Math.round(code.length/1024)+' Ko). Colle-le sur l\'autre appareil.'},()=>{document.getElementById('imp').value=code;m.textContent='Copie automatique impossible : le code est dans la zone ci-dessus, sélectionne-le et copie-le.'})}catch(err){document.getElementById('imp').value=code}})}
 else if(b.id==='expf'){const m=document.getElementById('xmsg');packData().then(code=>{try{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([code],{type:'text/plain'}));a.download='sauvegarde-aa-school-check-'+L.id+'-'+today()+'.txt';document.body.appendChild(a);a.click();a.remove();m.textContent='Fichier téléchargé (si rien ne se passe, utilise « Copier mon code »).'}catch(err){m.textContent='Téléchargement impossible ici : utilise « Copier mon code ».'}})}
 else if(b.id==='impb'){const v=document.getElementById('imp').value;if(v.trim())doImport(v)}
}
app.addEventListener('click',onClick);
modal.addEventListener('click',e=>{if(e.target===modal){closeModal();return}onClick(e)});
modal.addEventListener('change',e=>{if(e.target.id==='impf'&&e.target.files[0]){e.target.files[0].text().then(doImport)}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!modal.hidden){closeModal();return}
 if(!st||e.ctrlKey||e.metaKey||e.altKey||!modal.hidden)return;
 const tag=e.target&&e.target.tagName;if(tag==='INPUT'||tag==='TEXTAREA')return;
 const x=st.x;
 if(x&&isQcm(x)&&!st.done&&document.querySelector('.opt')){const k=e.key.toUpperCase();let j='ABCD'.indexOf(k);if(j<0)j='1234'.indexOf(k);if(j>=0&&j<st.cur.length&&!document.querySelector(`.opt[data-j="${j}"]`).disabled){choose(j);return}}
 if(e.key!=='Enter')return;
 const v=document.getElementById('val');
 if(v&&!v.disabled&&!st.done){e.preventDefault();validate()}
 else if(st.done&&document.getElementById('next')){e.preventDefault();st.i++;quiz()}
});

/* ---------- bas de page : réglages, remise à zéro ---------- */
const rz=document.getElementById('rz');
const rzIdle=()=>{rz.innerHTML='<button id="cfgb">Réglages et sauvegarde</button><button id="rst">Réinitialiser ma progression</button>'};
rz.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;
 if(b.id==='cfgb')settingsPanel();
 else if(b.id==='rst')rz.innerHTML='<span>Effacer les records, les erreurs, les badges, les points et le niveau sur cet appareil ?</span><button class="yes" id="rsty">Oui, tout effacer</button><button id="rstn">Annuler</button>';
 else if(b.id==='rstn')rzIdle();
 else if(b.id==='rsty'){const keep=get('cfg',null);try{Object.keys(localStorage).filter(k=>k.startsWith(PRE)).forEach(k=>localStorage.removeItem(k))}catch(err){}
  const kg=get('goals',null);if(keep)put('cfg',keep);if(kg)put('goals',kg);put('welcome',1);rz.innerHTML='<span>Progression remise à zéro sur cet appareil.</span>';setTimeout(rzIdle,3000);put('srs',{});home()}
});
rzIdle();

/* ---------- nouvelle version ---------- */
function updToast(reg){
 const t=document.createElement('div');t.className='toast';t.innerHTML='<span>Une nouvelle version est disponible.</span><button id="updb">Mettre à jour</button>';document.body.appendChild(t);
 t.querySelector('#updb').addEventListener('click',()=>{try{(reg.waiting||reg.installing).postMessage('skip')}catch(e){}location.reload()});
}

/* ---------- icônes de matières ---------- */
const PIX=T.reward==='gem';
const ICO={
 maths:'<path d="M4 4v16h16z"/><path d="M8 12v4h4z"/><path d="M14 4l6 6"/>',
 fr:'<path d="M3 5.5c3-1.2 6-1.2 9 .8v13.2c-3-1.8-6-1.8-9-.6z"/><path d="M21 5.5c-3-1.2-6-1.2-9 .8v13.2c3-1.8 6-1.8 9-.6z"/>',
 hg:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3.2 3.2 3.2 14.8 0 18M12 3c-3.2 3.2-3.2 14.8 0 18"/>',
 pc:'<circle cx="12" cy="12" r="1.6" fill="currentColor"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>',
 svt:'<path d="M5 19C5 9 11 4 20 4c0 9-5 15-15 15z"/><path d="M5 19l9-9"/>',
 tech:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
 sci:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3"/><path d="M7.5 15h9"/>',
 ang:'<path d="M4 4h16v12H10l-5 4v-4H4z"/><text x="12" y="12.6" font-size="7" font-weight="800" text-anchor="middle" fill="currentColor" stroke="none" font-family="system-ui,sans-serif">EN</text>',
 all:'<path d="M12 2.5l2.9 6.2 6.8.8-5 4.7 1.3 6.7L12 17.6l-6 3.3 1.3-6.7-5-4.7 6.8-.8z"/>'
};
const icon=(k,fb)=>ICO[k]?`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="${PIX?'square':'round'}" stroke-linejoin="${PIX?'miter':'round'}" aria-hidden="true">${ICO[k]}</svg>`:esc(fb);

/* ---------- avatar ---------- */
const AV=window.AASC_AV;
const lvN=()=>Math.min(Math.floor(get('xp',0)/1500),6);
const avBg=()=>cfg().color||(PIX?'#3a3530':'#3b5bdb');
const avatar=(a,bg)=>AV?AV.svg(a||cfg().av,PIX,bg||avBg()):'';
function avEditor(a){
 if(!AV)return '';a=AV.norm(a);const n=lvN(),bg=avBg();
 const opt=(name,v,on,inner,extra='')=>`<label class="avo ${extra}"><input type="radio" name="${name}" value="${v}" ${on?'checked':''} ${extra.includes('lock')?'disabled':''}>${inner}</label>`;
 return `<div class="aved" id="aved"><div class="avprev">${avatar(a,bg)}</div><div class="avopts">
 <p class="avl">Visage</p><div class="avrow">${AV.SKIN.map((c,i)=>opt('av_s',i,a.s===i,`<span class="avsw" style="background:${c}"></span>`)).join('')}</div>
 <p class="avl">Coiffure</p><div class="avrow">${AV.HAIRS.map((h,i)=>opt('av_h',i,a.h===i,avatar(Object.assign({},a,{h:i,a:''}),bg),'')).join('')}</div>
 <p class="avl">Couleur des cheveux</p><div class="avrow">${AV.HAIRC.map((c,i)=>opt('av_c',i,a.c===i,`<span class="avsw" style="background:${c}"></span>`)).join('')}</div>
 <p class="avl">Accessoire <small>(un nouveau à chaque niveau)</small></p><div class="avrow">${AV.ACC.map(x=>{const lock=x.lv>n;return opt('av_a',x.id,a.a===x.id,`${avatar(Object.assign({},a,{a:x.id}),bg)}<small>${lock?'Niveau '+(x.lv+1):esc(PIX?x.n6:x.n)}</small>`,lock?'lock':'')}).join('')}</div>
 </div></div>`;
}
function readAv(){const g=n=>{const r=document.querySelector(`input[name=${n}]:checked`);return r?r.value:null};const a=AV?AV.norm(cfg().av):{};
 if(g('av_s')!=null)a.s=+g('av_s');if(g('av_h')!=null)a.h=+g('av_h');if(g('av_c')!=null)a.c=+g('av_c');if(g('av_a')!=null)a.a=g('av_a');return a}
modal.addEventListener('change',e=>{if(/^av_/.test(e.target.name||'')){const a=readAv(),box=document.getElementById('aved');if(box)box.outerHTML=avEditor(a)}});

/* ---------- saisons ---------- */
let seasonRun=null;
function seasonKind(){const m=new Date().getMonth();return m===11||m<2?'neige':m<5?'petales':m<8?'soleil':'feuilles'}
function seasonStart(){
 seasonStop();
 if(cfg().saison===false||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 let cv=document.getElementById('season');
 if(!cv){cv=document.createElement('canvas');cv.id='season';cv.setAttribute('aria-hidden','true');document.body.appendChild(cv)}
 const c=cv.getContext('2d'),kind=seasonKind();
 const cols={neige:['#ffffff','#e7f1ff'],petales:['#ffc2d6','#ffd6e5','#fff0f5'],soleil:['#ffe066','#fff3bf','#ffd43b'],feuilles:['#e8590c','#f08c00','#c92a2a','#d9a441']}[kind];
 const fit=()=>{cv.width=innerWidth;cv.height=innerHeight};fit();addEventListener('resize',fit);
 const N=Math.min(46,Math.round(innerWidth/22));
 const mk=y=>({x:Math.random()*cv.width,y:y==null?Math.random()*cv.height:y,s:kind==='neige'?2+Math.random()*3:4+Math.random()*5,v:kind==='soleil'?-(.2+Math.random()*.4):.4+Math.random()*.9,w:Math.random()*6.28,r:Math.random()*6.28,c:pick(cols)});
 const ps=Array.from({length:N},()=>mk());
 let raf;const tick=()=>{if(!document.hidden){c.clearRect(0,0,cv.width,cv.height);
  for(const p of ps){p.w+=.02;p.y+=p.v;p.x+=Math.sin(p.w)*.5;p.r+=.01;
   if(p.y>cv.height+10)Object.assign(p,mk(-10));if(p.y<-10)Object.assign(p,mk(cv.height+10));
   c.globalAlpha=kind==='soleil'?.5:.8;c.fillStyle=p.c;
   if(PIX){const q=Math.round(p.s/2)*2;c.fillRect(Math.round(p.x/2)*2,Math.round(p.y/2)*2,q,q)}
   else if(kind==='neige'){c.beginPath();c.arc(p.x,p.y,p.s,0,6.29);c.fill()}
   else{c.save();c.translate(p.x,p.y);c.rotate(p.r);c.beginPath();c.ellipse(0,0,p.s,p.s*(kind==='feuilles'?.45:.6),0,0,6.29);c.fill();c.restore()}}
  c.globalAlpha=1}raf=requestAnimationFrame(tick)};tick();
 seasonRun={stop(){cancelAnimationFrame(raf);removeEventListener('resize',fit);c.clearRect(0,0,cv.width,cv.height)}};
}
function seasonStop(){if(seasonRun){seasonRun.stop();seasonRun=null}}

/* ---------- célébrations ---------- */
function celebrate(kind,amount=1){
 const cv=document.getElementById('conf');if(!cv)return;const c=cv.getContext('2d');
 if(matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 cv.width=innerWidth;cv.height=innerHeight;
 const cols=PIX?['#5ad1ff','#c98bff','#52c76e','#ffb02e','#ff6050','#ffe066','#8a5a35','#77716a']:['#ff5a4e','#ffc531','#3b5bdb','#2f9e44','#7048e8','#0c8599'];
 let ps=[];
 if(kind==='fireworks'){
  for(let b=0;b<5;b++){const bx=cv.width*(.2+Math.random()*.6),by=cv.height*(.15+Math.random()*.35),col=pick(cols),t0=b*22;
   for(let i=0;i<46;i++){const a=i/46*6.283,sp=2+Math.random()*3.5;ps.push({x:bx,y:by,vx:Math.cos(a)*sp,vy:Math.sin(a)*sp,g:.05,s:PIX?5:3,c:col,t0,life:70+Math.random()*30})}}
 }else{
  const n=Math.round(150*amount);
  for(let i=0;i<n;i++)ps.push({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.6,vx:(Math.random()-.5)*3,vy:2+Math.random()*4,g:0,r:Math.random()*6,s:PIX?6+Math.floor(Math.random()*3)*3:4+Math.random()*6,c:pick(cols),t0:0,life:999})
 }
 let f=0;const tick=()=>{c.clearRect(0,0,cv.width,cv.height);
  for(const p of ps){if(f<p.t0)continue;const age=f-p.t0;if(age>p.life)continue;
   p.x+=p.vx;p.y+=p.vy;p.vy+=p.g;if(kind==='fireworks'){p.vx*=.985;p.vy*=.985}
   c.globalAlpha=kind==='fireworks'?Math.max(0,1-age/p.life):1;c.fillStyle=p.c;
   if(PIX)c.fillRect(Math.round(p.x),Math.round(p.y),p.s,p.s);
   else if(kind==='fireworks'){c.beginPath();c.arc(p.x,p.y,p.s,0,6.29);c.fill()}
   else{p.r+=.1;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);c.restore()}}
  c.globalAlpha=1;if(++f<220)requestAnimationFrame(tick);else c.clearRect(0,0,cv.width,cv.height)};tick();
}
const confetti=()=>celebrate('confetti',1);
const buzz=p=>{if(cfg().sons)try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};

/* ---------- carte de progression : mine (6e) / route du Brevet (3e) ---------- */
function rng(seed){let a=seed>>>0;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mineSvg(){
 const xp=get('xp',0),n=lvN(),frac=n>=6?1:(xp%1500)/1500,W=jW(),LH=14,H=LH*7+4,R=rng(7);
 const L7=[['#6a9f45','#7fb555','#8a5a35'],['#8a5a35','#7a4f2e','#9a6840'],['#6f6a64','#5f5a55','#7b7670'],['#6e5a4d','#5f4c40','#e8590c'],['#3d3a5c','#34314f','#5ad1ff'],['#2c4a6b','#243e5a','#74c0fc'],['#3a1f1f','#2c1717','#ffc531']];
 let s='';
 L7.forEach((c,i)=>{const y=2+i*LH;s+=`<rect x="0" y="${y}" width="${W}" height="${LH}" fill="${c[0]}"/>`;
  for(let k=0;k<W/7;k++){const x=Math.floor(R()*W/7)*7,yy=y+Math.floor(R()*2)*7;s+=`<rect x="${x}" y="${yy}" width="7" height="7" fill="${R()<.18&&i>0?c[2]:c[1]}"/>`}
  if(i===0)s+=`<rect x="0" y="${y}" width="${W}" height="4" fill="#86c95a"/>`;
  if(i>n)s+=`<rect x="0" y="${y}" width="${W}" height="${LH}" fill="#000" opacity="${i===n+1?.45:.7}"/>`;
  s+=`<text x="6" y="${y+10.5}" font-size="10" font-weight="800" fill="#fff" style="paint-order:stroke" stroke="rgba(0,0,0,.6)" stroke-width="3">${i>n+1?'???':esc(T.ranks[i]||'')}</text>`;
 });
 const x0=Math.min(150,W*.4),ax=Math.round(x0+frac*(W-x0-24)),ay=2+n*LH-3;
 s+=`<rect x="${x0}" y="${2+n*LH+LH/2-1}" width="${ax-x0}" height="2" fill="#ffe066" opacity=".75"/>`;
 return `<svg viewBox="0 0 ${W} ${H}" class="minemap" shape-rendering="crispEdges" role="img" aria-label="Ta progression dans la mine : couche ${n+1} sur 7">${s}<svg x="${ax}" y="${ay}" width="18" height="18">${avatar()}</svg></svg>`;
}
const BREVET=new Date(2027,5,24),RENTREE=new Date(2026,8,1),FIN_T1=new Date(2026,10,30),FIN_T2=new Date(2027,2,12);
const jW=()=>{const el=document.querySelector('.journey')||app;return Math.round(Math.max(300,Math.min(1060,(el.clientWidth||360)-(el===app?28:28))))};
let jRT;addEventListener('resize',()=>{clearTimeout(jRT);jRT=setTimeout(()=>{const j=document.querySelector('.journey');if(j&&!st)j.outerHTML=journey()},200)});
function mastery(t){const qs=ALL.filter(x=>x.tri===t),h=get('hist',{});return qs.length?Math.round(qs.filter(q=>h[q.id]&&h[q.id][0]).length/qs.length*100):0}
function routeSvg(){
 const W=jW(),H=84,x0=16,x1=W-46,span=BREVET-RENTREE,px=d=>x0+Math.max(0,Math.min(1,(d-RENTREE)/span))*(x1-x0),py=x=>56+5*Math.sin((x-x0)/(W/9));
 const pts=[];for(let x=x0;x<=x1;x+=4)pts.push([x,py(x)]);
 const now=new Date(),nx=px(now),done=pts.filter(p=>p[0]<=nx);
 const line=(p,c,w,dash='')=>`<polyline points="${p.map(q=>q.map(v=>v.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${dash}/>`;
 const seg=[[RENTREE,FIN_T1,1],[FIN_T1,FIN_T2,2],[FIN_T2,BREVET,3]];
 let s=line(pts,'currentColor',7,'opacity=".14"')+line(pts,'currentColor',1.5,'stroke-dasharray="2 7" opacity=".5"');
 if(done.length>1)s+=line(done,'var(--acc)',7);
 for(const [a,b,t] of seg){const m=(px(a)+px(b))/2;s+=`<text x="${m}" y="14" text-anchor="middle" font-size="11" font-weight="800" fill="currentColor">${W<480?'T'+t:triName(t)}<tspan font-weight="600" opacity=".75"> · ${mastery(t)} %</tspan></text>`}
 for(const d of [FIN_T1,FIN_T2]){const x=px(d);s+=`<circle cx="${x}" cy="${py(x)}" r="4.5" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2.5"/>`}
 const fx=px(BREVET),fy=py(fx);
 s+=`<path d="M${fx} ${fy}V${fy-24}" stroke="currentColor" stroke-width="2"/><path d="M${fx} ${fy-24}h13l-3 4 3 4h-13z" fill="#e03131"/><text x="${fx+6}" y="${fy+20}" text-anchor="middle" font-size="10.5" font-weight="800" fill="currentColor">Brevet</text>`;
 s+=`<text x="${x0}" y="${py(x0)+20}" font-size="10.5" fill="currentColor" opacity=".75">Rentrée</text>`;
 return `<svg viewBox="0 0 ${W} ${H}" class="routemap" role="img" aria-label="Route vers le Brevet">${s}<svg x="${nx-11}" y="${py(nx)-25}" width="22" height="22">${avatar()}</svg></svg>`;
}
function journey(){
 if(PIX){const xp=get('xp',0),n=lvN();
  return `<div class="journey${PIX?' pix':''}"><div class="jhd"><b>Ta mine</b><span>${n>=6?'Tu as atteint le cœur de la montagne !':`Prochaine couche : <b>${esc(T.ranks[n+1])}</b> dans ${(1500-xp%1500).toLocaleString('fr-FR')} pépites`}</span></div>${mineSvg()}</div>`}
 if(L.id!=='3e')return '';
 const d=Math.ceil((new Date(BREVET.getFullYear(),BREVET.getMonth(),BREVET.getDate())-new Date(new Date().toDateString()))/864e5);
 return `<div class="journey${PIX?' pix':''}"><div class="jhd"><b>${d>0?`J-${d} avant le Brevet`:d===0?'C\'est le jour J, bonne chance !':'Brevet terminé, bravo !'}</b><span>Épreuves écrites les 24, 25 et 28 juin 2027</span></div>${routeSvg()}</div>`;
}

/* ---------- médailles ---------- */
const TIER={premier:0,sansfaute:1,serie5:0,serie10:1,defi3:0,defi7:2,toutes:0,revue10:1,cent:1,mille:2,examen:2,complet:2,dictee:1,sansindice:1};
const GLYPH={premier:'1',sansfaute:'10',serie5:'×5',serie10:'×10',defi3:'3 j',defi7:'7 j',toutes:'★',revue10:'↻',cent:'100',mille:'1000',examen:'20',complet:'T',dictee:'✎',sansindice:'!'};
const TC=[['#d08a4a','#9c5a26','Bronze'],['#dfe5ec','#98a3ae','Argent'],['#ffd23f','#d99a00','Or']];
function medal2(id,on){
 const t=TC[TIER[id]||0],g=GLYPH[id]||'★',rib=['#e03131','#3b5bdb'];
 if(!on)return `<svg viewBox="0 0 40 48" class="md off"><path d="M12 2h7l-2 14-6-2zM28 2h-7l2 14 6-2z" fill="currentColor" opacity=".18"/><circle cx="20" cy="31" r="14" fill="currentColor" opacity=".18"/><text x="20" y="36" text-anchor="middle" font-size="14" font-weight="800" fill="currentColor" opacity=".45">?</text></svg>`;
 return `<svg viewBox="0 0 40 48" class="md"><path d="M12 2h7l-2 14-6-2z" fill="${rib[0]}"/><path d="M28 2h-7l2 14 6-2z" fill="${rib[1]}"/><circle cx="20" cy="31" r="14" fill="${t[0]}" stroke="${t[1]}" stroke-width="2"/><circle cx="20" cy="31" r="10.5" fill="none" stroke="${t[1]}" stroke-width="1" opacity=".7"/><path d="M11 25a11 11 0 0 1 9-6" stroke="#fff" stroke-width="2" fill="none" opacity=".55" stroke-linecap="round"/><text x="20" y="${g.length>3?34.5:35.5}" text-anchor="middle" font-size="${g.length>3?8:g.length>2?9.5:12}" font-weight="900" fill="${t[1]==='#98a3ae'?'#4a545e':'#5a3a10'}" font-family="system-ui,sans-serif">${esc(g)}</text></svg>`;
}
function badgesPanel(){
 const have=get('badges',{});
 const cnt=[0,1,2].map(t=>[BADGES.filter(b=>TIER[b[0]]===t&&have[b[0]]).length,BADGES.filter(b=>TIER[b[0]]===t).length]);
 openModal('Ma vitrine à trophées',`<div class="tiers">${cnt.map(([a,b],t)=>`<span class="tier t${t}">${TC[t][2]} <b>${a}/${b}</b></span>`).join('')}</div>
 ${[2,1,0].map(t=>`<div class="shelf"><h3>${TC[t][2]}</h3><div class="bgrid">${BADGES.filter(b=>TIER[b[0]]===t).map(([id,n,d])=>`<div class="bdg ${have[id]?'on':''}">${medal2(id,!!have[id])}<b>${esc(n)}</b><span>${esc(d)}</span>${have[id]?`<small>Obtenu le ${have[id].split('-').reverse().join('/')}</small>`:''}</div>`).join('')}</div></div>`).join('')}`,true);
}

/* ---------- image de résultat ---------- */
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src})}
async function resultImage(){
 const R=st&&st.card;if(!R)return;
 try{await document.fonts.ready}catch(e){}
 const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');
 const ff=PIX?"'Pixelify Sans',Fredoka,system-ui,sans-serif":'Fredoka,Nunito,system-ui,sans-serif',acc=cfg().color||(PIX?'#ffb02e':'#ffc531');
 if(PIX){c.fillStyle='#2a2622';c.fillRect(0,0,W,H);const r=rng(3),pal=['#3a3530','#46413c','#4a4540','#55504a','#3f3a36'];for(let y=0;y<H;y+=54)for(let x=0;x<W;x+=54){c.fillStyle=r()<.05?pick(['#5ad1ff','#c98bff','#ffb02e','#52c76e']):pal[Math.floor(r()*pal.length)];c.fillRect(x,y,54,54)}c.fillStyle='rgba(20,16,12,.78)';c.fillRect(60,60,W-120,H-120)}
 else{const g=c.createLinearGradient(0,0,W,H);g.addColorStop(0,'#2340d6');g.addColorStop(1,'#0a1660');c.fillStyle=g;c.fillRect(0,0,W,H);c.fillStyle='rgba(255,255,255,.06)';for(let i=0;i<14;i++){c.beginPath();c.moveTo(W/2,-200);c.lineTo(i*90-80,H);c.lineTo(i*90-40,H);c.fill()}c.fillStyle='rgba(255,255,255,.1)';const rr=(x,y,w,h,r)=>{c.beginPath();c.roundRect?c.roundRect(x,y,w,h,r):c.rect(x,y,w,h);c.fill()};rr(60,60,W-120,H-120,48)}
 c.textAlign='center';c.fillStyle='#fff';
 c.font=`700 64px ${ff}`;c.fillText('AA School Check',W/2,165);
 c.font=`600 34px ${ff}`;c.globalAlpha=.85;c.fillText(PIX?'6e · Expédition dans la mine du savoir':L.id==='3e'?'3e · Préparation au Brevet 2027':L.id,W/2,215);c.globalAlpha=1;
 const av=await loadImg('data:image/svg+xml;charset=utf-8,'+encodeURIComponent(avatar()));
 if(av){c.imageSmoothingEnabled=!PIX;c.drawImage(av,W/2-120,250,240,240)}
 const p=cfg().pseudo;let y=540;
 if(p){c.font=`700 54px ${ff}`;c.fillText(p,W/2,y);y+=20}
 c.fillStyle=acc;c.font=`700 230px ${ff}`;c.fillText(R.big,W/2,y+215);
 c.fillStyle='#fff';c.font=`700 46px ${ff}`;c.fillText(R.title,W/2,y+290);
 const sx=W/2-130;for(let i=0;i<3;i++){const cx=sx+i*130,cy=y+370,on=i<R.stars;c.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,r=k%2?22:52;c.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}c.closePath();c.fillStyle=on?'#ffc531':'rgba(255,255,255,.18)';c.fill()}
 const boxes=R.boxes,bw=290,gap=25,bx0=W/2-(bw*3+gap*2)/2,by=y+460;
 boxes.forEach(([v,l],i)=>{const x=bx0+i*(bw+gap);c.fillStyle='rgba(255,255,255,.12)';c.fillRect(x,by,bw,150);c.fillStyle='#fff';c.font=`700 56px ${ff}`;c.fillText(String(v),x+bw/2,by+72);c.font=`600 28px ${ff}`;c.globalAlpha=.85;c.fillText(l,x+bw/2,by+118);c.globalAlpha=1});
 c.font=`600 28px ${ff}`;c.globalAlpha=.7;c.fillText(new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}),W/2,H-95);c.globalAlpha=1;
 const blob=await new Promise(r=>cv.toBlob(r,'image/png'));if(!blob)return;
 const url=URL.createObjectURL(blob),name=`resultat-${L.id}-${today()}.png`,file=(()=>{try{return new File([blob],name,{type:'image/png'})}catch(e){return null}})();
 const canShare=!!(file&&navigator.canShare&&navigator.canShare({files:[file]}));
 openModal('Mon résultat en image',`<img class="rimg" src="${url}" alt="Image de ton résultat"><div class="bbtns">${canShare?'<button class="b1" id="rshare">Partager (WhatsApp…)</button>':''}<a class="${canShare?'b3':'b1'}" href="${url}" download="${name}">Télécharger l'image</a></div><p class="small">${canShare?'« Partager » ouvre la liste de tes applis.':'Télécharge l\'image, puis envoie-la depuis WhatsApp.'}</p>`);
 const sb=document.getElementById('rshare');if(sb)sb.addEventListener('click',()=>{navigator.share({files:[file],title:'Mon résultat AA School Check'}).catch(()=>{})});
}

/* ---------- Défi Papa ---------- */
function duelPool(tri){return ALL.filter(x=>x.type!=='dictee'&&(!tri||x.tri===tri)).sort((a,b)=>a.id<b.id?-1:1)}
function duelQs(tri,seed){
 const r=rng(seed),pool=duelPool(tri),sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const g={};for(const k of ORDER)g[k]=sh(pool.filter(x=>x.k===k));
 const out=[];let ks=sh(ORDER);while(out.length<10&&ks.some(k=>g[k].length)){for(const k of ks){if(out.length<10&&g[k].length)out.push(g[k].shift())}}
 return {qs:sh(out),n:pool.length};
}
function parseDuel(t){const m=String(t).match(/AAD-[^\s]+/);if(!m)return null;const p=m[0].split('-');if(p.length<7)return null;
 let name='';try{name=decodeURIComponent(p.slice(6).join('-'))}catch(e){name=p.slice(6).join('-')}
 return {lvl:p[1],tri:+p[2],seed:parseInt(p[3],36),n:+p[4],score:+p[5],name}}
function duelPanel(pre){
 const tri=tab===T.examId?0:+tab[1];
 openModal('Défi Papa',`<div class="box"><h3>Lancer un défi</h3><p>10 questions mélangées ${tri?'du '+triName(tri):'de toute l\'année'}, toutes matières. Joue, puis envoie le défi à Papa (ou à un autre adulte) : il jouera exactement les mêmes questions. Pas d'indice pendant un défi !</p><button class="b1" id="dgo">Je lance le défi</button></div>
 <div class="box"><h3>Relever un défi</h3><p class="small">Colle ici le message ou le code reçu (il commence par AAD-). Ce défi n'est pas compté dans ta progression.</p>
 <textarea id="dcode" rows="3" placeholder="Colle le défi ici">${esc(pre||'')}</textarea>
 <label class="cfg dlab">Ton prénom<input id="dname" maxlength="20" placeholder="Ex. : Papa" value="Papa"></label>
 <button class="b2" id="dacc">Jouer ce défi</button><p class="small" id="dmsg"></p></div>`);
}
function duelStart(mode,tri,seed,info){
 const r=duelQs(tri,seed);if(!r.qs.length)return;
 closeModal();clearInterval(timer);
 st={k:'duel',tri:0,mode,qs:r.qs,i:0,score:0,streak:0,best:0,noHint:0,pts:0,res:[],t0:Date.now(),duel:Object.assign({tri,seed,n:r.n},info||{})};
 quiz();
}
function duelAccept(code,name){
 const m=document.getElementById('dmsg'),d=parseDuel(code);
 if(!d){if(m)m.textContent='Code introuvable : il doit commencer par AAD-.';return}
 if(d.lvl!==L.id){if(m)m.textContent=`Ce défi vient du quiz ${d.lvl} : ouvre le quiz ${d.lvl} pour le jouer.`;return}
 duelStart('duel2',d.tri,d.seed,{from:d.name,fromScore:d.score,me:name||'Papa',mismatch:d.n!==duelPool(d.tri).length});
}
function endDuel(){
 clearInterval(timer);const sc=st.score,tot=st.qs.length,D=st.duel,c='#ff5a4e';let html='';
 if(st.mode==='duel'){
  const s=stats();s.games++;s.correct+=sc;s.bestStreak=Math.max(s.bestStreak,st.best);put('stats',s);put('xp',get('xp',0)+st.pts);
  const lg=get('log',[]);lg.push({d:today(),m:'duel',k:'duel',s:sc,n:tot,pts:st.pts,t:Math.round((Date.now()-st.t0)/1000),ch:chOf(st.res)});put('log',lg.slice(-300));lvl();
  const fresh=checkBadges(),p=cfg().pseudo||'Ton enfant';
  const code=`AAD-${L.id}-${D.tri}-${D.seed.toString(36)}-${D.n}-${sc}-${encodeURIComponent(cfg().pseudo||'')}`;
  const link=location.protocol.startsWith('http')&&!/claude\.ai|claudeusercontent/.test(location.host)?location.href.split('#')[0]+'#'+code:'';
  const msg=`Défi AA School Check (${L.id}) ! ${p} a fait ${sc}/${tot} sur 10 questions ${D.tri?'du '+triName(D.tri):'de toute l\'année'}. À toi de jouer avec les mêmes questions : ouvre le quiz ${L.id}, touche « Défi Papa » puis « Relever un défi », et colle ce code :\n${code}${link?'\nOu touche ce lien : '+link:''}`;
  st.card={big:`${sc}/${tot}`,title:'Défi Papa lancé !',stars:nStars(Math.round(sc/tot*10)),boxes:[[st.pts,T.unit],['×'+st.best,'meilleure série'],[Object.keys(get('badges',{})).length,'trophées']]};
  html=`${fresh.length?newBadgeHtml(fresh):''}<div class="hero"><div class="big">${sc}<small>/${tot}</small></div><div><h2>Défi lancé !</h2><p>Envoie maintenant le défi : celui qui fait le meilleur score gagne. En cas d'égalité, c'est match nul !</p>${stars(nStars(Math.round(sc/tot*10)))}</div></div>
  ${shareBox('Envoyer le défi',msg,'Copie le message ou envoie-le directement sur WhatsApp.')}
  <div class="btns"><button class="b1" id="shot">Image de mon résultat</button><button class="b3" id="quit">Retour à l'accueil</button></div>`;
  app.innerHTML=`<div class="end" style="--c:${c}">${html}</div>`;window.scrollTo(0,0);
  if(fresh.length){celebrate('fireworks');tone(true)}else if(sc===tot)celebrate('confetti',1);
  return;
 }
 const a=sc,b=D.fromScore,from=D.from||'Ton adversaire',me=D.me||'Papa';
 const verdict=a>b?[`${me} gagne !`,'Bien joué, mais attention à la revanche…']:a<b?[`${from} gagne !`,'Il va falloir réviser pour la revanche !']:['Match nul !','Exactement le même score : revanche ?'];
 const msg=`Résultat du Défi AA School Check (${L.id}) : ${me} ${a}/${tot} – ${from} ${b}/${tot}. ${verdict[0]}`;
 html=`<div class="hero duelres"><div class="vs"><div><small>${esc(me)}</small><b>${a}</b></div><span>contre</span><div><small>${esc(from)}</small><b>${b}</b></div></div><div><h2>${esc(verdict[0])}</h2><p>${esc(verdict[1])}</p>${D.mismatch?'<p class="small">Attention : les deux quiz ne sont pas à la même version, quelques questions ont pu changer.</p>':''}</div></div>
 ${st.res.filter(r=>!r.ok).length?`<div class="box"><h3>Tes erreurs (${st.res.filter(r=>!r.ok).length})</h3>${st.res.filter(r=>!r.ok).map(r=>`<div class="er"><div class="q">${esc(r.x.q)}</div><div class="y">${esc(r.your||'—')}</div><div class="a">✓ ${esc(answerText(r.x))}</div></div>`).join('')}</div>`:''}
 ${shareBox('Envoyer le résultat',msg,'Envoie-le pour annoncer le vainqueur !')}<div class="btns"><button class="b3" id="quit">Retour à l'accueil</button></div>`;
 app.innerHTML=`<div class="end" style="--c:${c}">${html}</div>`;window.scrollTo(0,0);
 if(a>=b)celebrate('fireworks');
}
const newBadgeHtml=ids=>`<div class="newbadge">${medal2(ids[0],true)}<div><b>Nouveau badge${ids.length>1?'s':''} !</b><span>${ids.map(id=>esc((BADGES.find(b=>b[0]===id)||[,id])[1])).join(' · ')}</span></div></div>`;

/* ---------- données des mini-jeux ---------- */
const PRON=['je','tu','il','nous','vous','ils'];
const IMP=['ais','ais','ait','ions','iez','aient'],FUT=['ai','as','a','ons','ez','ont'];
const AUX_AV=['ai','as','a','avons','avez','ont'],AUX_ET=['suis','es','est','sommes','êtes','sont'];
/* [infinitif, présent, radical imparfait, radical futur, participe, aux (a/e), passé simple, subjonctif] */
const VERBS=[
 ['être','suis es est sommes êtes sont','ét','ser','été','a','fus fus fut fûmes fûtes furent','sois sois soit soyons soyez soient'],
 ['avoir','ai as a avons avez ont','av','aur','eu','a','eus eus eut eûmes eûtes eurent','aie aies ait ayons ayez aient'],
 ['aller','vais vas va allons allez vont','all','ir','allé','e','allai allas alla allâmes allâtes allèrent','aille ailles aille allions alliez aillent'],
 ['faire','fais fais fait faisons faites font','fais','fer','fait','a','fis fis fit fîmes fîtes firent','fasse fasses fasse fassions fassiez fassent'],
 ['finir','finis finis finit finissons finissez finissent','finiss','finir','fini','a','finis finis finit finîmes finîtes finirent','finisse finisses finisse finissions finissiez finissent'],
 ['prendre','prends prends prend prenons prenez prennent','pren','prendr','pris','a','pris pris prit prîmes prîtes prirent','prenne prennes prenne prenions preniez prennent'],
 ['venir','viens viens vient venons venez viennent','ven','viendr','venu','e','vins vins vint vînmes vîntes vinrent','vienne viennes vienne venions veniez viennent'],
 ['pouvoir','peux peux peut pouvons pouvez peuvent','pouv','pourr','pu','a','pus pus put pûmes pûtes purent','puisse puisses puisse puissions puissiez puissent'],
 ['vouloir','veux veux veut voulons voulez veulent','voul','voudr','voulu','a','voulus voulus voulut voulûmes voulûtes voulurent','veuille veuilles veuille voulions vouliez veuillent'],
 ['voir','vois vois voit voyons voyez voient','voy','verr','vu','a','vis vis vit vîmes vîtes virent','voie voies voie voyions voyiez voient'],
 ['dire','dis dis dit disons dites disent','dis','dir','dit','a','dis dis dit dîmes dîtes dirent','dise dises dise disions disiez disent'],
 ['chanter','chante chantes chante chantons chantez chantent','chant','chanter','chanté','a','chantai chantas chanta chantâmes chantâtes chantèrent','chante chantes chante chantions chantiez chantent'],
 ['manger','mange manges mange mangeons mangez mangent','mange','manger','mangé','a','mangeai mangeas mangea mangeâmes mangeâtes mangèrent','mange manges mange mangions mangiez mangent']
];
const TENSES6=['présent','imparfait','futur','passé composé'],TENSES3=['présent','imparfait','futur','passé composé','passé simple','conditionnel présent','subjonctif présent'];
function conj(v,t,p){
 const [inf,pres,ri,rf,pp,aux,ps,sub]=v;
 if(t==='présent')return pres.split(' ')[p];
 if(t==='imparfait'){if(inf==='manger')return (p===3||p===4?'mang':'mange')+IMP[p];return ri+IMP[p]}
 if(t==='futur')return rf+FUT[p];
 if(t==='conditionnel présent')return rf+IMP[p];
 if(t==='passé composé')return aux==='e'?AUX_ET[p]+' '+pp+(p>=3?'s':''):AUX_AV[p]+' '+pp;
 if(t==='passé simple')return ps.split(' ')[p];
 if(t==='subjonctif présent')return sub.split(' ')[p];
}
const withPron=(t,p,f)=>{const el=/^[aeiouéèêh]/i.test(f);let s=p===0&&el?"j'"+f:PRON[p]+' '+f;if(t==='subjonctif présent')s=(/^[aeiouéèêi]/i.test(s)?"qu'":'que ')+s;return s};

const FRISE6=[[-300000,'Apparition d\'Homo sapiens'],[-18000,'Peintures de la grotte de Lascaux'],[-10000,'Début du Néolithique au Proche-Orient'],[-3300,'Invention de l\'écriture en Mésopotamie'],[-2600,'Construction des grandes pyramides de Gizeh'],[-753,'Fondation légendaire de Rome'],[-508,'Débuts de la démocratie à Athènes'],[-52,'Bataille d\'Alésia'],[-27,'Auguste devient le premier empereur romain'],[79,'Éruption du Vésuve et destruction de Pompéi'],[212,'Édit de Caracalla : citoyenneté pour les hommes libres de l\'Empire'],[313,'Édit de Milan : liberté de culte pour les chrétiens'],[476,'Fin de l\'Empire romain d\'Occident']];
const FRISE3=[[1914,'Début de la Première Guerre mondiale'],[1917,'Révolution russe d\'octobre'],[1918,'Armistice du 11 novembre'],[1919,'Traité de Versailles'],[1929,'Krach de Wall Street'],[1933,'Hitler devient chancelier'],[1936,'Front populaire en France'],[1939,'Début de la Seconde Guerre mondiale'],[1940,'Appel du 18 juin du général de Gaulle'],[1944,'Débarquement en Normandie'],[1945,'Fin de la Seconde Guerre mondiale et création de l\'ONU'],[1947,'Début de la guerre froide (doctrine Truman)'],[1957,'Traité de Rome (CEE)'],[1958,'Naissance de la Ve République'],[1961,'Construction du mur de Berlin'],[1962,'Indépendance de l\'Algérie'],[1981,'Abolition de la peine de mort en France'],[1989,'Chute du mur de Berlin'],[1991,'Disparition de l\'URSS'],[1992,'Traité de Maastricht'],[2002,'Mise en circulation des pièces et billets en euros']];

/* carte de France (contour simplifié : longitude, latitude) */
const FR_OUT=[[2.37,51.05],[1.6,50.9],[1.55,50.2],[0.2,49.75],[0.1,49.45],[-0.2,49.32],[-1.25,49.65],[-1.95,49.7],[-1.6,48.7],[-2.5,48.6],[-3.5,48.85],[-4.75,48.4],[-4.4,47.9],[-3.4,47.7],[-2.2,47.27],[-1.9,46.7],[-1.2,46.15],[-1.25,45.6],[-1.1,44.6],[-1.45,43.6],[-1.78,43.37],[-0.5,42.85],[0.7,42.8],[1.7,42.5],[3.17,42.43],[3.05,43.1],[3.5,43.3],[4.0,43.55],[4.85,43.35],[5.37,43.3],[6.2,43.1],[6.9,43.45],[7.53,43.78],[7.0,44.25],[6.9,45.1],[7.0,45.9],[6.1,46.2],[6.9,47.4],[7.6,47.6],[7.6,48.4],[8.2,48.97],[6.4,49.2],[5.8,49.55],[4.85,50.15],[4.2,49.95],[2.6,50.8]];
const CITIES=[['Paris',2.35,48.86],['Lyon',4.84,45.76],['Marseille',5.37,43.30],['Toulouse',1.44,43.60],['Bordeaux',-0.58,44.84],['Nantes',-1.55,47.22],['Lille',3.06,50.63],['Strasbourg',7.75,48.58],['Rennes',-1.68,48.11],['Nice',7.26,43.70],['Montpellier',3.88,43.61],['Brest',-4.49,48.39],['Clermont-Ferrand',3.08,45.78],['Dijon',5.04,47.32],['Rouen',1.10,49.44],['Limoges',1.26,45.83],['Orléans',1.90,47.90],['Grenoble',5.72,45.19],['Metz',6.18,49.12],['Poitiers',0.34,46.58],['Reims',4.03,49.26],['Perpignan',2.90,42.70],['Caen',-0.37,49.18],['Besançon',6.02,47.24]];

/* conseils des mascottes */
const TIPS3=['Relis tes erreurs le jour même : c\'est là qu\'on retient le mieux.','10 minutes chaque jour valent mieux qu\'une heure le dimanche.','Au Brevet, lis toutes les questions avant de commencer.','Explique une leçon à voix haute comme si tu étais le prof.','Fais une pause de 5 minutes toutes les 25 minutes de travail.','En maths, écris toujours la propriété utilisée.','En histoire, associe chaque date à une image dans ta tête.','Dors bien la veille d\'une évaluation : le cerveau range tout la nuit.','Refais les exercices ratés sans regarder la correction.','Un brouillon propre, c\'est déjà la moitié de la réponse.'];
const TIPS6=['Un petit coup de pioche chaque jour, et la mine se creuse toute seule !','Relis tes erreurs : chaque caillou cache une pépite.','Apprends tes tables par petits paquets de 3.','Lis la consigne deux fois avant de creuser.','Explique ta leçon à quelqu\'un de ta famille.','Une pause toutes les 20 minutes, et on repart !','En anglais, répète les mots à voix haute.','Fais tes devoirs avant de jouer : la pépite a meilleur goût après.','Range ton cartable la veille, le matin est plus tranquille.','Pose des questions en classe : c\'est comme ça qu\'on trouve les filons.'];

/* ---------- semaine ---------- */
const weekStart=(d=new Date())=>{const x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()-((x.getDay()+6)%7));return dstr(x)};
const wlog=()=>{const w=weekStart();return get('log',[]).filter(g=>g.d>=w)};
const chOf=res=>{const o={};for(const r of res){const k=r.x.k+'|'+r.x.chap,c=o[k]=o[k]||[0,0];c[1]++;if(r.ok)c[0]++}return o};
const frD=s=>s.split('-').reverse().slice(0,2).join('/');

/* ---------- mascottes ---------- */
const MNAME=PIX?'Lumi':'Plume';
function mascot(mood){
 if(PIX){const P=(x,y,w,h,c)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;
  let s=P(4,0,4,1,'#8a8580')+P(3,1,1,2,'#8a8580')+P(8,1,1,2,'#8a8580')+P(2,3,8,2,'#5a5550')+P(2,5,8,8,'#ffd75e')+P(3,6,6,6,'#ffe9a0')+P(5,8,2,3,'#ff922b')+P(5,9,2,1,'#ffd43b')+P(2,13,8,2,'#5a5550')+P(1,5,1,8,'#3f3a36')+P(10,5,1,8,'#3f3a36');
  s+=mood==='ko'?P(4,6,1,1,'#1d1d1f')+P(7,6,1,1,'#1d1d1f')+P(5,8,2,1,'#c2410c'):P(4,6,1,1,'#1d1d1f')+P(7,6,1,1,'#1d1d1f')+(mood==='ok'?P(3,7,1,1,'#ff8a8a')+P(8,7,1,1,'#ff8a8a'):'');
  return `<svg viewBox="0 0 12 15" class="masc-svg px" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`}
 const brow=mood==='ko'?'<path d="M11 13l9 3M37 13l-9 3" stroke="#4a2c18" stroke-width="2.4" stroke-linecap="round"/>':'';
 const eye=x=>mood==='ok'?`<path d="M${x-5} 22q5-6 10 0" stroke="#1d1d1f" stroke-width="2.6" fill="none" stroke-linecap="round"/>`:`<circle cx="${x}" cy="21" r="7" fill="#fff"/><circle cx="${x+(mood==='ko'?0:1)}" cy="22" r="3.3" fill="#1d1d1f"/><circle cx="${x+2}" cy="20" r="1.1" fill="#fff"/>`;
 return `<svg viewBox="0 0 48 48" class="masc-svg" aria-hidden="true"><path d="M9 10l6 7M39 10l-6 7" stroke="#6b4226" stroke-width="5" stroke-linecap="round"/><ellipse cx="24" cy="29" rx="16" ry="17" fill="#8d5a3b"/><ellipse cx="24" cy="33" rx="10" ry="11" fill="#ecd1ad"/><path d="M17 31q2 2 4 0M27 31q2 2 4 0M22 36q2 2 4 0" stroke="#c9a57c" stroke-width="1.5" fill="none"/>${eye(16)}${eye(32)}${brow}<path d="M21.5 26l2.5 4 2.5-4z" fill="#f59f00"/><path d="M18 46h4M26 46h4" stroke="#f59f00" stroke-width="2.5" stroke-linecap="round"/>${mood==='ok'?'<circle cx="11" cy="28" r="2.4" fill="#ff8a8a" opacity=".6"/><circle cx="37" cy="28" r="2.4" fill="#ff8a8a" opacity=".6"/>':''}</svg>`;
}
const tipOfDay=()=>{const T2=PIX?TIPS6:TIPS3,d=new Date();return T2[(d.getFullYear()*372+d.getMonth()*31+d.getDate())%T2.length]};

/* ---------- objectifs de la semaine ---------- */
const GDEF={defi:4,parties:5,exam:1,mj:2,reward:'',pin:''};
const goals=()=>get('goals',null);
function goalsProgress(){
 const g=goals();if(!g)return null;const lg=wlog();
 const v={defi:new Set(lg.filter(x=>x.m==='defi').map(x=>x.d)).size,parties:lg.filter(x=>['normal','err','revue','cinq','duel','fc'].includes(x.m)).length,exam:lg.filter(x=>x.m==='exam').length,mj:lg.filter(x=>x.m==='mj').length};
 const rows=[['defi','Défis du jour'],['parties','Parties'],['exam',T.examTab+'s'],['mj','Mini-jeux']].filter(([k])=>+g[k]>0).map(([k,l])=>({k,l,v:Math.min(v[k],+g[k]),n:+g[k]}));
 return {rows,done:rows.length&&rows.every(r=>r.v>=r.n),g};
}
function goalsCard(){
 const p=goalsProgress();if(!p||!p.rows.length)return '';
 if(p.done&&get('goalsCel','')!==weekStart()){put('goalsCel',weekStart());setTimeout(()=>{celebrate('fireworks');buzz([30,40,60])},400)}
 return `<div class="goals ${p.done?'done':''}${PIX?' pix':''}"><div class="ghd"><b>${p.done?'Objectifs de la semaine atteints !':'Objectifs de la semaine'}</b>${p.g.reward?`<span class="rew">${p.done?'Récompense gagnée : ':'Récompense : '}${esc(p.g.reward)}</span>`:''}<button class="glink" data-a="goals">Modifier (parents)</button></div>
 <div class="grows">${p.rows.map(r=>`<div class="grow"><span>${r.l}</span><div class="tr"><i style="width:${r.v/r.n*100}%"></i></div><b>${r.v}/${r.n}</b></div>`).join('')}</div></div>`;
}
function goalsPanel(){
 const g=goals();
 if(g&&g.pin){openModal('Espace parents',`<form id="gpin" class="cfg"><p>Entre le code parent pour modifier les objectifs.</p><label>Code parent<input id="gp" inputmode="numeric" maxlength="6" autocomplete="off" type="password"></label><button class="b1" type="submit">Valider</button><p class="small" id="gpm"></p></form>`);
  document.getElementById('gpin').addEventListener('submit',e=>{e.preventDefault();if(document.getElementById('gp').value===g.pin)goalsForm();else document.getElementById('gpm').textContent='Code incorrect.'});return}
 goalsForm();
}
function goalsForm(){
 const g=Object.assign({},GDEF,goals()||{});
 const f=(id,l)=>`<label class="gnum">${l}<input id="g_${id}" type="number" min="0" max="20" value="${+g[id]||0}"></label>`;
 openModal('Objectifs de la semaine (parents)',`<form id="gf" class="cfg"><p>Fixe les objectifs de la semaine (du lundi au dimanche). Mets 0 pour ne pas utiliser un objectif.</p>
 <div class="gnums">${f('defi','Défis du jour')}${f('parties','Parties')}${f('exam',T.examTab+'s')}${f('mj','Mini-jeux')}</div>
 <label>Récompense quand tout est atteint<input id="g_rew" maxlength="60" value="${esc(g.reward)}" placeholder="Ex. : soirée pizza, 30 min de console…"></label>
 <label>Code parent (facultatif, pour que seuls les parents modifient)<input id="g_pin" inputmode="numeric" maxlength="6" value="${esc(g.pin)}" placeholder="4 chiffres"></label>
 <div class="bbtns"><button class="b1" type="submit">Enregistrer</button>${goals()?'<button class="b3" type="button" id="gdel">Supprimer les objectifs</button>':''}</div></form>`);
 document.getElementById('gf').addEventListener('submit',e=>{e.preventDefault();const v=id=>Math.max(0,Math.min(20,+document.getElementById('g_'+id).value||0));
  put('goals',{defi:v('defi'),parties:v('parties'),exam:v('exam'),mj:v('mj'),reward:document.getElementById('g_rew').value.trim(),pin:document.getElementById('g_pin').value.trim()});closeModal();home()});
 const d=document.getElementById('gdel');if(d)d.addEventListener('click',()=>{try{localStorage.removeItem(PRE+'goals')}catch(e){}closeModal();home()});
}

/* ---------- bilan de la semaine ---------- */
function weekData(){
 const lg=wlog(),games=lg.filter(g=>g.n&&g.m!=='mj'),ok=games.reduce((a,g)=>a+g.s,0),n=games.reduce((a,g)=>a+g.n,0),t=lg.reduce((a,g)=>a+(g.t||0),0),pts=lg.reduce((a,g)=>a+(g.pts||0),0);
 const ch={};for(const g of lg)for(const [k,v] of Object.entries(g.ch||{})){const c=ch[k]=ch[k]||[0,0];c[0]+=v[0];c[1]+=v[1]}
 const mat={};for(const [k,v] of Object.entries(ch)){const m=k.split('|')[0],c=mat[m]=mat[m]||[0,0];c[0]+=v[0];c[1]+=v[1]}
 const weak=Object.entries(ch).filter(([,v])=>v[1]>=2&&v[0]/v[1]<.6).sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]).slice(0,4);
 return {lg,games,ok,n,t,pts,mat,weak,defi:new Set(lg.filter(x=>x.m==='defi').map(x=>x.d)).size,mj:lg.filter(x=>x.m==='mj').length};
}
const dur=s=>s>=3600?Math.floor(s/3600)+' h '+pad(Math.floor(s%3600/60)):Math.max(0,Math.round(s/60))+' min';
function bilanPanel(){
 const w=weekData(),p=cfg().pseudo,gp=goalsProgress(),end=new Date();
 const matTxt=Object.entries(w.mat).map(([k,v])=>`${S(k)?S(k).n:k} ${v[1]} q (${Math.round(v[0]/v[1]*100)} %)`);
 const weakTxt=w.weak.map(([k,v])=>`${k.split('|')[1]} (${Math.round(v[0]/v[1]*100)} %)`);
 const text=[`Bilan de la semaine · AA School Check ${L.id}${p?' · '+p:''} (du ${frD(weekStart())} au ${frD(today())})`,
  `Parties : ${w.games.length} · Défis du jour : ${w.defi}/7 · Mini-jeux : ${w.mj}`,
  w.n?`Bonnes réponses : ${w.ok}/${w.n} (${Math.round(w.ok/w.n*100)} %)`:'Pas encore de questions cette semaine.',
  w.t?`Temps passé : ${dur(w.t)}`:'',
  matTxt.length?'Matières : '+matTxt.join(', '):'',
  weakTxt.length?'À retravailler : '+weakTxt.join(', '):(w.n?'Aucun point faible marqué cette semaine.':''),
  gp&&gp.rows.length?`Objectifs : ${gp.rows.filter(r=>r.v>=r.n).length}/${gp.rows.length} atteints${gp.done&&gp.g.reward?' · récompense gagnée : '+gp.g.reward:''}`:''].filter(Boolean).join('\n');
 openModal('Bilan de la semaine',`<div class="wstats"><div class="st"><b>${w.games.length}</b><span>parties</span></div><div class="st"><b>${w.n?Math.round(w.ok/w.n*100)+' %':'—'}</b><span>de réussite</span></div><div class="st"><b>${w.t?dur(w.t):'—'}</b><span>de travail</span></div><div class="st"><b>${w.defi}/7</b><span>défis du jour</span></div></div>
 ${Object.keys(w.mat).length?`<div class="box"><h3>Par matière</h3>${Object.entries(w.mat).map(([k,v])=>{const q=v[0]/v[1];return `<div class="row"><span>${esc(S(k)?S(k).n:k)}</span><div class="tr"><i style="width:${q*100}%;background:${q>=.8?'var(--ok)':q>=.5?'#f2a900':'var(--ko)'}"></i></div><span>${v[0]}/${v[1]}</span></div>`}).join('')}</div>`:''}
 ${w.weak.length?`<div class="box"><h3>À retravailler</h3><p>${w.weak.map(([k,v])=>`<span class="chip">${esc(k.split('|')[1])} · ${Math.round(v[0]/v[1]*100)} %</span>`).join(' ')}</p></div>`:''}
 ${shareBox('Envoyer le bilan',text,'Idéal à envoyer chaque dimanche soir.')}`,true);
}

/* ---------- ligue des frères ---------- */
function liguePanel(){
 const w=weekStart(),d=weekData(),me=cfg().pseudo||'Moi';
 const code=`AAL-${L.id}-${w}-${d.pts}-${d.games.length}-${encodeURIComponent(cfg().pseudo||'')}`;
 let lg=get('league',{w,r:{}});if(lg.w!==w)lg={w,r:{}};
 const rows=[{n:me,pts:d.pts,g:d.games.length,lvl:L.id,me:1},...Object.entries(lg.r).map(([n,v])=>({n,pts:v.pts,g:v.g,lvl:v.lvl}))].sort((a,b)=>b.pts-a.pts);
 const msg=`Ligue AA School Check : cette semaine, ${me} (${L.id}) a gagné ${d.pts} ${T.unit} en ${d.games.length} partie${d.games.length>1?'s':''}. Colle ce code dans « Ligue des frères » pour comparer :\n${code}`;
 openModal('Ligue des frères',`<p>Chaque semaine, le plus gros total de ${T.unit} gagnés l'emporte. Échangez vos codes (ils changent à chaque partie jouée) : ça marche entre la 6e et la 3e.</p>
 <div class="box"><h3>Classement de la semaine du ${frD(w)}</h3>${rows.map((r,i)=>`<div class="lrow ${r.me?'me':''}"><b>${i+1}</b><span>${esc(r.n)} <small>(${esc(r.lvl)})</small></span><span>${r.g} partie${r.g>1?'s':''}</span><b>${r.pts.toLocaleString('fr-FR')}</b></div>`).join('')}</div>
 ${shareBox('Mon code de la semaine',msg,'Envoie-le à ton frère.')}
 <div class="box"><h3>Ajouter le code de mon frère</h3><textarea id="lcode" rows="2" placeholder="Colle ici son code (il commence par AAL-)"></textarea><button class="b2" id="ladd">Ajouter au classement</button><p class="small" id="lmsg"></p></div>`,true);
}
function ligueAdd(t){
 const m=String(t).match(/AAL-[^\s]+/),msg=document.getElementById('lmsg');if(!m){msg.textContent='Code introuvable : il commence par AAL-.';return}
 const p=m[0].split('-');// AAL lvl yyyy mm dd pts g name
 if(p.length<8){msg.textContent='Code incomplet.';return}
 const wk=p[2]+'-'+p[3]+'-'+p[4];let name='';try{name=decodeURIComponent(p.slice(7).join('-'))}catch(e){name=p.slice(7).join('-')}
 if(wk!==weekStart()){msg.textContent=`Ce code date de la semaine du ${frD(wk)} : demande un code de cette semaine.`;return}
 const lg=get('league',{w:weekStart(),r:{}});if(lg.w!==weekStart()){lg.w=weekStart();lg.r={}}
 lg.r[name||'Joueur '+p[1]]={pts:+p[5]||0,g:+p[6]||0,lvl:p[1]};put('league',lg);liguePanel();
}

/* ---------- mode 5 minutes ---------- */
function cinqStart(){
 const h=get('hist',{}),due=dueIds(),pool=ALL.filter(x=>x.type!=='dictee'&&x.type!=='etapes'&&visible(x));
 const weak=pool.filter(x=>h[x.id]&&!h[x.id][0]).map(x=>x.id);
 const pri=shuf([...new Set([...due,...weak])]).map(id=>pool.find(q=>q.id===id)).filter(Boolean).slice(0,20);
 const qs=[...pri,...shuf(pool.filter(x=>!pri.includes(x))).slice(0,40-pri.length)];
 st={k:'cinq',tri:0,mode:'cinq',qs,i:0,score:0,streak:0,best:0,noHint:0,pts:0,res:[],t0:Date.now(),limit:300};
 clearInterval(timer);timer=setInterval(()=>{if(!st||st.mode!=='cinq'){clearInterval(timer);return}const r=Math.max(0,st.limit-Math.floor((Date.now()-st.t0)/1000)),t=document.getElementById('tm');if(t){t.textContent=fmt(r).replace(' min ',':');t.classList.toggle('low',r<=30)}
  if(r<=0){st.over=true;clearInterval(timer);if(!st.done){st.qs=st.qs.slice(0,st.i);end()}}},500);
 quiz();
}

/* ---------- Brevet blanc par épreuve (3e) ---------- */
const BB=[{id:'fr',n:'Français',m:['fr'],min:180,q:40,dict:1},{id:'hg',n:'Histoire-géographie et EMC',m:['hg'],min:120,q:30},{id:'sci',n:'Sciences (2 disciplines tirées au sort)',m:['pc','svt','tech'],min:60,q:20,two:1},{id:'maths',n:'Mathématiques',m:['maths'],min:120,q:30}];
function bbCards(){
 if(L.id!=='3e')return '';
 return `<div class="bbwrap"><h2 class="bbh">Brevet blanc par épreuve</h2><p class="small">Une épreuve à la fois, avec sa vraie durée : le chrono descend et la copie est ramassée à la fin du temps. Les exercices en plusieurs étapes rapportent plus de points, comme au Brevet. Pas le temps ? Prends la version courte (moitié du temps et des questions).</p>
 <div class="grid">${BB.map(b=>{const r=get('bestx_bb_'+b.id,null),c=S(b.m[0]).c;return `<div class="sub" style="--c:${c}"><div class="hd"><div class="ic">${icon(b.two?'pc':b.m[0],'')}</div><div><h2>${esc(b.n)}</h2><small>${dur(b.min*60)} · ${b.q} questions</small></div></div>
 <div class="bd"><div class="rec"><span>${r==null?'Pas encore fait':'Meilleure note : '+String(r).replace('.',',')+'/20'}</span>${stars(r==null?0:nStars(r/2))}</div>
 <div class="acts"><button class="play" data-bb="${b.id}">Épreuve complète</button><button class="errb" data-bbs="${b.id}">Version courte</button></div></div></div>`}).join('')}</div></div>`;
}
function bbStart(id,short){
 const b=BB.find(x=>x.id===id);if(!b)return;
 let ms=b.m;if(b.two)ms=shuf(ms).slice(0,2);
 const nq=short?Math.ceil(b.q/2):b.q,per=Math.ceil(nq/ms.length);
 let qs=[];for(const m of ms)qs=qs.concat(bal(ALL.filter(x=>x.k===m&&x.type!=='dictee'),per));
 qs=shuf(qs).slice(0,nq);
 if(b.dict){const d=shuf(ALL.filter(x=>x.k==='fr'&&x.type==='dictee'))[0];if(d)qs.unshift(d)}
 const limit=(short?b.min/2:b.min)*60;
 st={k:'bb_'+id,tri:0,mode:'exam',qs,i:0,score:0,streak:0,best:0,noHint:0,pts:0,res:[],t0:Date.now(),ew:0,bb:{id,n:b.n+(b.two?' : '+ms.map(m=>S(m).n).join(' et '):''),limit,short:!!short}};
 clearInterval(timer);timer=setInterval(()=>{if(!st||!st.bb){clearInterval(timer);return}const r=Math.max(0,limit-Math.floor((Date.now()-st.t0)/1000)),t=document.getElementById('tm');if(t){t.textContent=fmt(r);t.classList.toggle('low',r<=300)}if(r<=0){clearInterval(timer);end()}},1000);
 quiz();
}
const qWeight=x=>x.type==='etapes'?x.etapes.length:1;

/* ---------- cartes à retourner ---------- */
function fcMenu(){
 const tri=tab===T.examId?0:+tab[1];
 openModal('Cartes à retourner',`<p>Lis la question, réfléchis, puis retourne la carte. Sois honnête : « À revoir » renvoie la question dans « À revoir aujourd'hui » dès demain.</p><div class="fcm">${ORDER.map(k=>`<button class="fck" data-fk="${k}" style="--c:${S(k).c}"><span class="ic">${icon(k,S(k).ic)}</span>${esc(S(k).n)}</button>`).join('')}</div><p class="small">${tri?'Questions du '+triName(tri)+'.':'Questions de toute l\'année.'}</p>`);
}
function fcStart(k){
 const tri=tab===T.examId?0:+tab[1];
 const deck=shuf(ALL.filter(x=>x.k===k&&(!tri||x.tri===tri)&&x.type!=='dictee'&&x.type!=='etapes')).slice(0,15);if(!deck.length)return;
 closeModal();clearInterval(timer);seasonStop();rz.hidden=true;hideNav();
 st={k,tri,mode:'fc',qs:deck,i:0,known:0,res:[],t0:Date.now(),pts:0};fcDraw();
}
function fcDraw(){
 const x=st.qs[st.i];if(!x)return fcEnd();
 app.innerHTML=`<div class="qz fcz" style="--c:${S(st.k).c}"><div class="qtop"><button class="back" id="quit">← Retour</button><div class="prog"><i style="width:${st.i/st.qs.length*100}%"></i></div><span class="pill">${st.i+1}/${st.qs.length}</span></div>
 <div class="flip" id="flip"><div class="fin"><div class="ff"><small>${esc(S(x.k).n)} · ${esc(x.chap)}</small><h2>${esc(x.q)}</h2>${x.fig&&L.figures[x.fig]?`<div class="fig">${L.figures[x.fig]}</div>`:''}<button class="b1" id="fturn">Retourner la carte</button></div>
 <div class="fb2"><small>Réponse</small><h2>${esc(answerText(x))}</h2>${x.e?`<p>${esc(x.e)}</p>`:''}${x.t?`<div class="tip"><b>Méthode :</b> ${esc(x.t)}</div>`:''}<div class="bbtns"><button class="b1 fok" id="fyes">Je savais</button><button class="b2" id="fno">À revoir</button></div></div></div></div></div>`;
 window.scrollTo(0,0);
}
function fcAnswer(ok){const x=st.qs[st.i];if(ok)st.known++;else srsUpdate(x,false);st.res.push({x,ok,your:ok?'Je savais':'À revoir'});tone(ok);st.i++;fcDraw()}
function fcEnd(){
 const n=st.qs.length,k=st.known;st.pts=k*20;put('xp',get('xp',0)+st.pts);
 const lg=get('log',[]);lg.push({d:today(),m:'fc',k:st.k,s:k,n,pts:st.pts,t:Math.round((Date.now()-st.t0)/1000),ch:chOf(st.res)});put('log',lg.slice(-300));lvl();
 const rev=st.res.filter(r=>!r.ok);
 app.innerHTML=`<div class="end" style="--c:${S(st.k).c}"><div class="hero"><div class="big">${k}<small>/${n}</small></div><div><h2>${k===n?'Tout su !':k>=n*.7?'Très bien !':'Bon entraînement !'}</h2><p>${rev.length?`${rev.length} carte${rev.length>1?'s':''} à revoir dès demain dans « À revoir aujourd'hui ».`:'Aucune carte à revoir.'}</p></div></div>
 ${mascotSay(k>=n*.7?'ok':'',k===n?'Bravo, rien à revoir !':'Les cartes « À revoir » reviendront demain : c\'est comme ça qu\'on les retient.')}
 <div class="btns"><button class="b1" data-fk="${st.k}">Nouvelle série</button><button class="b3" id="quit">Retour à l'accueil</button></div></div>`;
 window.scrollTo(0,0);if(k===n)celebrate('confetti',.6);
}

/* ---------- mini-jeux ---------- */
const GAMES=[{id:'calc',n:'Calcul mental',d:'Le plus de calculs justes en 2 minutes'},{id:'conj',n:'Conjugaison flash',d:'Trouve la bonne forme du verbe'},{id:'frise',n:'Frise chronologique',d:'Remets les événements dans l\'ordre'},{id:'carte',n:'Villes de France',d:'Touche la ville sur la carte'}];
const GICO={calc:'<path d="M5 3h14v18H5z"/><path d="M8 7h8M8 12h2M12 12h2M16 12v5M8 16h2M12 16h2"/>',conj:'<path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 6l3 3"/>',frise:'<path d="M3 12h18"/><circle cx="6" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 6v3M12 15v3M18 6v3"/>',carte:'<path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12z"/><circle cx="12" cy="9" r="2.5"/>'};
const gico=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${GICO[id]}</svg>`;
function mjMenu(){
 openModal('Mini-jeux express',`<p>2 minutes chrono : enchaîne le plus de bonnes réponses possible. Une erreur ne fait rien perdre, mais elle coûte du temps !</p><div class="mjm">${GAMES.map(g=>{const b=get('mj_'+g.id,null);return `<button class="mjb" data-mj="${g.id}"><span class="mji">${gico(g.id)}</span><span><b>${g.n}</b><small>${g.d}</small><small class="rec">${b==null?'Pas encore joué':'Record : '+b}</small></span></button>`}).join('')}</div>`);
}
const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const fnum=v=>String(Math.round(v*1000)/1000).replace('.',',');
function calcItem(){
 const k=PIX?ri(0,6):ri(0,8);let q,a;
 if(PIX){
  if(k===0){const x=ri(2,10),y=ri(2,10);q=`${x} × ${y}`;a=x*y}
  else if(k===1){const x=ri(12,89),y=ri(11,79);q=`${x} + ${y}`;a=x+y}
  else if(k===2){const x=ri(40,99),y=ri(11,x-5);q=`${x} − ${y}`;a=x-y}
  else if(k===3){const x=ri(2,10),y=ri(2,10);q=`${x*y} ÷ ${x}`;a=y}
  else if(k===4){const x=ri(11,99)/10,m=pick([10,100]);q=`${fnum(x)} × ${m}`;a=x*m}
  else if(k===5){const x=ri(6,60)*2;q=`La moitié de ${x}`;a=x/2}
  else{const x=ri(13,49);q=`Le double de ${x}`;a=x*2}
 }else{
  if(k===0){const x=ri(-15,15),y=ri(-15,15);q=`(${x}) + (${y})`;a=x+y}
  else if(k===1){const x=ri(-9,9)||2,y=ri(-9,9)||-3;q=`(${x}) × (${y})`;a=x*y}
  else if(k===2){const x=ri(2,9),y=ri(2,9),z=ri(2,9);q=`${x} + ${y} × ${z}`;a=x+y*z}
  else if(k===3){const b=pick([2,3,5,10]),e=b===2?ri(2,8):b===10?ri(2,6):ri(2,3);q=`${b}^${e}`;a=Math.pow(b,e)}
  else if(k===4){const p=pick([10,20,25,50,75]),x=ri(2,20)*20;q=`${p} % de ${x}`;a=p*x/100}
  else if(k===5){const x=ri(4,15);q=`${x}²`;a=x*x}
  else if(k===6){const x=ri(2,15);q=`√${x*x}`;a=x}
  else if(k===7){const e=ri(1,3);q=`10^−${e} (en écriture décimale)`;a=Math.pow(10,-e)}
  else{const x=ri(2,9),y=ri(2,9);q=`${x} − ${y} × 2`;a=x-y*2}
 }
 return {kind:'num',q:q.replace(/\^(\S+)/,'<sup>$1</sup>'),a,show:fnum(a)};
}
function conjItem(){
 const v=pick(VERBS),ts=PIX?TENSES6:TENSES3,t=pick(ts),p=ri(0,5),good=withPron(t,p,conj(v,t,p));
 const cand=new Set();for(let i=0;i<40&&cand.size<3;i++){const t2=Math.random()<.5?t:pick(ts),p2=Math.random()<.5?p:ri(0,5);const f=withPron(t,p,conj(v,t2,p2));if(f!==good)cand.add(f)}
 return {kind:'qcm',q:`<b>${esc(v[0].toUpperCase())}</b> · ${esc(t)} · personne : <b>${t==='subjonctif présent'?'que ':''}${PRON[p]}</b>`,opts:shuf([good,...[...cand].slice(0,3)]),good,show:good};
}
function friseItem(){
 const L2=PIX?FRISE6:FRISE3,ev=shuf(L2).slice(0,4).sort((a,b)=>a[0]-b[0]);
 const yr=y=>y<0?(y<=-10000?'vers '+(-y).toLocaleString('fr-FR')+' av. J.-C.':(-y)+' av. J.-C.'):String(y);
 return {kind:'ordre',q:'Du plus ancien au plus récent :',items:ev.map((e,i)=>({t:e[1],i,y:yr(e[0])})),show:ev.map(e=>yr(e[0])+' : '+e[1]).join(' → ')};
}
const prj=(lon,lat)=>[((lon+5)*0.69*40).toFixed(1),((51.3-lat)*40).toFixed(1)];
function carteItem(){const c=pick(CITIES);return {kind:'map',q:`Touche <b>${esc(c[0])}</b>`,good:c[0],show:c[0]}}
function mapSvg(sel){
 const pts=FR_OUT.map(([a,b])=>prj(a,b).join(',')).join(' ');
 return `<svg viewBox="0 0 380 370" class="frmap" role="img" aria-label="Carte de France"><polygon points="${pts}" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" opacity=".95"/>
 ${CITIES.map(c=>{const [x,y]=prj(c[1],c[2]);return `<g class="city ${sel&&sel[c[0]]||''}" data-city="${esc(c[0])}"><circle cx="${x}" cy="${y}" r="15" fill="transparent"/><circle cx="${x}" cy="${y}" r="6.5" class="dot"/>${sel&&sel[c[0]]?`<text x="${x}" y="${+y-11}" text-anchor="middle" font-size="13" font-weight="800">${esc(c[0])}</text>`:''}</g>`}).join('')}</svg>`;
}
const GEN={calc:calcItem,conj:conjItem,frise:friseItem,carte:carteItem};
function mjStart(id){
 closeModal();clearInterval(timer);seasonStop();rz.hidden=true;hideNav();
 st={mode:'mj',game:id,score:0,n:0,combo:0,t0:Date.now(),limit:120,pts:0,res:[]};
 timer=setInterval(()=>{if(!st||st.mode!=='mj'){clearInterval(timer);return}const r=Math.max(0,st.limit-Math.floor((Date.now()-st.t0)/1000)),t=document.getElementById('mjt'),bar=document.getElementById('mjbar');
  if(t){t.textContent=fmt(r).replace(' min ',':');t.classList.toggle('low',r<=15)}if(bar)bar.style.width=(r/st.limit*100)+'%';if(r<=0){clearInterval(timer);mjEnd()}},250);
 mjNext();
}
function mjNext(){
 if(!st||st.mode!=='mj')return;
 const g=GAMES.find(x=>x.id===st.game),it=GEN[st.game]();st.cur=it;st.lock=false;st.ord=[];
 let body='';
 if(it.kind==='num')body=`<form class="saisie" id="mjf" autocomplete="off"><input id="mji" inputmode="decimal" enterkeyhint="go" placeholder="Ta réponse" aria-label="Ta réponse"></form><p class="small">Valide avec Entrée. Nombres décimaux avec une virgule.</p>`;
 else if(it.kind==='qcm')body=`<div class="ch">${it.opts.map((o,j)=>`<button class="opt" data-mjo="${j}"><span class="k">${'ABCD'[j]}</span><span>${esc(o)}</span></button>`).join('')}</div>`;
 else if(it.kind==='ordre'){st.pool=shuf(it.items);body=`<div class="ord"><div class="slots" id="mjs"><span class="empty">Touche les événements dans l'ordre</span></div><div class="pool" id="mjp">${st.pool.map((o,n)=>`<button class="ochip" data-mjc="${n}">${esc(o.t)}</button>`).join('')}</div></div>`}
 else body=`<div class="mapbox" id="mjmap">${mapSvg()}</div>`;
 app.innerHTML=`<div class="qz mj" style="--c:var(--acc)"><div class="qtop"><button class="back" id="quit">← Retour</button><div class="prog"><i id="mjbar" style="width:${Math.max(0,1-(Date.now()-st.t0)/1000/st.limit)*100}%"></i></div><span class="pill" id="mjt">${fmt(Math.max(0,st.limit-Math.floor((Date.now()-st.t0)/1000))).replace(' min ',':')}</span><span class="pill ${st.combo>=2?'fire':''}" style="--f:${Math.min(st.combo,10)}">${FLAME}${st.score}</span></div>
 <div class="qcard enter" id="qc"><div class="qmeta"><span>${esc(g.n)}</span><span>Question ${st.n+1}</span></div><h2>${it.q}</h2>${body}<div id="mjfb"></div></div></div>`;
 if(it.kind==='num'){const i=document.getElementById('mji');document.getElementById('mjf').addEventListener('submit',e=>{e.preventDefault();if(i.value.trim())mjAnswer(num(i.value)!==null&&Math.abs(num(i.value)-it.a)<1e-9,i.value.trim())});setTimeout(()=>i.focus({preventScroll:true}),30)}
}
function mjAnswer(ok,your){
 if(st.lock)return;st.lock=true;const it=st.cur;st.n++;
 if(ok){st.score++;st.combo++}else st.combo=0;
 tone(ok);buzz(ok?12:[30,40,30]);
 const qc=document.getElementById('qc');qc.classList.remove('enter');void qc.offsetWidth;qc.classList.add(ok?'pop':'shake');
 if(!ok)st.res.push({your,good:it.show,q:it.q});
 document.getElementById('mjfb').innerHTML=`<div class="fb ${ok?'ok':'ko'} mjfb"><b>${ok?pick(T.good):'Réponse : '+esc(it.show)}</b></div>`;
 if(it.kind==='map'){const box=document.getElementById('mjmap');const s={};s[it.good]='good';if(!ok&&your)s[your]='bad';box.innerHTML=mapSvg(s)}
 setTimeout(mjNext,ok?(it.kind==='map'?650:350):(it.kind==='ordre'?2600:1500));
}
function mjEnd(){
 clearInterval(timer);const g=GAMES.find(x=>x.id===st.game),b=get('mj_'+st.game,null),rec=b==null||st.score>b;
 if(rec)put('mj_'+st.game,st.score);st.pts=st.score*20;put('xp',get('xp',0)+st.pts);
 const lg=get('log',[]);lg.push({d:today(),m:'mj',k:st.game,s:st.score,n:st.n,pts:st.pts,t:120});put('log',lg.slice(-300));lvl();
 const errs=st.res.slice(-6);
 app.innerHTML=`<div class="end"><div class="hero"><div class="big">${st.score}<small> en 2 min</small></div><div><h2>${rec&&st.score?'Nouveau record !':'Temps écoulé !'}</h2><p>${g.n} · ${st.n} réponse${st.n>1?'s':''} · ${st.pts} ${T.unit} gagnés${!rec?' · record : '+b:''}</p></div></div>
 ${mascotSay(st.score>=10?'ok':'',st.score>=15?'Impressionnant, quelle vitesse !':st.score>=8?'Joli score ! Encore une partie pour battre ton record ?':'La vitesse vient avec l\'entraînement : rejoue une partie !')}
 ${errs.length?`<div class="box"><h3>Tes dernières erreurs</h3>${errs.map(r=>`<div class="er"><div class="q">${r.q.replace(/<\/?b>/g,'')}</div><div class="y">${esc(r.your||'—')}</div><div class="a">✓ ${esc(r.good)}</div></div>`).join('')}</div>`:''}
 <div class="btns"><button class="b1" data-mj="${st.game}">Rejouer</button><button class="b2" data-a="mj">Autres mini-jeux</button><button class="b3" id="quit">Retour à l'accueil</button></div></div>`;
 window.scrollTo(0,0);if(rec&&st.score>=5)celebrate('confetti',.6);
}
app.addEventListener('click',e=>{
 if(!st||st.mode!=='mj'||st.lock)return;
 const c=e.target.closest('[data-city]');if(c&&st.cur.kind==='map'){mjAnswer(c.dataset.city===st.cur.good,c.dataset.city);return}
 const o=e.target.closest('[data-mjo]');if(o){const v=st.cur.opts[+o.dataset.mjo];document.querySelectorAll('[data-mjo]').forEach((b,j)=>{b.disabled=true;if(st.cur.opts[j]===st.cur.good)b.classList.add('good');else if(b===o)b.classList.add('bad')});mjAnswer(v===st.cur.good,v);return}
 const ch=e.target.closest('[data-mjc]');if(ch&&!ch.disabled){const it=st.pool[+ch.dataset.mjc];ch.disabled=true;ch.classList.add('used');st.ord.push(it);
  document.getElementById('mjs').innerHTML=st.ord.map((o,n)=>`<span class="ochip on"><b>${n+1}</b>${esc(o.t)}</span>`).join('');
  if(st.ord.length===st.cur.items.length)mjAnswer(st.ord.every((o,n)=>o.i===n),st.ord.map(o=>o.t).join(' → '))}
});

/* ---------- bulle de mascotte ---------- */
const mascotSay=(mood,txt)=>`<div class="masc ${PIX?'pix':''}">${mascot(mood)}<p><b>${MNAME} :</b> ${esc(txt)}</p></div>`;

/* ---------- barre des modes ---------- */
const MICO={cinq:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>',mj:'<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3M15.5 11.5h.01M17.5 13.5h.01"/>',fc:'<rect x="4" y="5" width="12" height="15" rx="2"/><path d="M8 3h10a2 2 0 0 1 2 2v13"/>',duel:'<path d="M4 4l10 10M20 4L10 14M14 14l-3 3M10 14l3 3M6 20l3-3M18 20l-3-3"/>',ligue:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',bilan:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',goals:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'};
const mico=k=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MICO[k]}</svg>`;
function modesHtml(){
 const items=[['cinq','Mode 5 minutes','Session express'],['mj','Mini-jeux','2 min chrono'],['fc','Cartes à retourner','Je sais / À revoir'],['duel','Défi Papa','Mêmes 10 questions'],['ligue','Ligue des frères','Classement de la semaine'],['bilan','Bilan de la semaine',new Date().getDay()===0?'C\'est dimanche !':'À envoyer aux parents']];
 if(!goals())items.push(['goals','Objectifs','Fixés par les parents']);
 return `${mascotSay('',tipOfDay())}<div class="modes${PIX?' pix':''}">${items.map(([k,n,d])=>`<button class="mode ${k==='bilan'&&new Date().getDay()===0?'hot':''}" data-a="${k}">${mico(k)}<span><b>${n}</b><small>${d}</small></span></button>`).join('')}</div>`;
}


/* ---------- chapitres vus en classe (filtre parents) ---------- */
let HID=null;
const hidSet=()=>HID||(HID=new Set(get('hide',[])));
const visible=x=>!hidSet().has(x.k+'|'+x.chap);
function chapsPanel(t0){
 const tri=t0||(tab===T.examId?1:+tab[1]);
 openModal('Chapitres vus en classe',`<p>Décoche les chapitres que ${PIX?'ton enfant':'ton fils'} n'a pas encore vus : ils ne seront plus proposés dans les parties, le défi du jour, le mode 5 minutes et le diagnostic. Les examens restent sur toute l'année.</p>
 <div class="seg trisel">${[1,2,3].map(t=>`<button class="b3 ${t===tri?'on':''}" data-chapt="${t}">${triName(t)}</button>`).join('')}</div>
 <form id="chf" class="chf">${ORDER.map(k=>{const cs=[...new Set(ALL.filter(x=>x.k===k&&x.tri===tri).map(x=>x.chap))];return cs.length?`<fieldset style="--c:${S(k).c}"><legend>${esc(S(k).n)}</legend>${cs.map(c=>`<label class="chk"><input type="checkbox" value="${esc(k+'|'+c)}" ${hidSet().has(k+'|'+c)?'':'checked'}> ${esc(c)}</label>`).join('')}</fieldset>`:''}).join('')}
 <button class="b1" type="submit">Enregistrer</button></form>`,true);
 document.getElementById('chf').addEventListener('submit',e=>{e.preventDefault();const h=new Set(get('hide',[]));document.querySelectorAll('#chf input').forEach(i=>{if(i.checked)h.delete(i.value);else h.add(i.value)});put('hide',[...h]);HID=null;closeModal();home()});
}

/* ---------- navigation du bas ---------- */
let view=null;
const NAV=[['rev','Réviser','<path d="M3 5.5c3-1.2 6-1.2 9 .8v13.2c-3-1.8-6-1.8-9-.6z"/><path d="M21 5.5c-3-1.2-6-1.2-9 .8v13.2c3-1.8 6-1.8 9-.6z"/>'],['jeu','Jouer','<rect x="3" y="7" width="18" height="11" rx="4"/><path d="M8 11v3M6.5 12.5h3M15.5 11.5h.01M17.5 13.5h.01"/>'],['prog','Progresser','<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'],['moi','Moi','<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.5 4.5-6.5 8-6.5s7 2 8 6.5"/>']];
const bnav=document.createElement('nav');bnav.className='bnav'+(PIX?' pix':'');bnav.hidden=true;bnav.setAttribute('aria-label','Sections');document.body.appendChild(bnav);
function drawNav(){view=view||get('view','rev');bnav.innerHTML=NAV.map(([v,l,p])=>`<button data-v="${v}" class="${v===view?'on':''}" ${v===view?'aria-current="page"':''}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg><span>${l}</span></button>`).join('');bnav.hidden=false;document.body.classList.add('hasnav')}
const hideNav=()=>{bnav.hidden=true;document.body.classList.remove('hasnav')};
bnav.addEventListener('click',e=>{const b=e.target.closest('[data-v]');if(!b)return;view=b.dataset.v;put('view',view);closeModal();home()});
function tilesRev(){
 const due=dueIds().length,dd=defiDays();
 return `<div class="tiles two">
 <button class="tile t-defi" data-a="defi"><b>Défi du jour</b><span>${defiDone()?'Fait aujourd\'hui ✓':'5 questions surprises'}</span><small>${dd?dd+' jour'+(dd>1?'s':'')+' d\'affilée':'Lance ta série !'}</small></button>
 <button class="tile t-revue" data-a="revue" ${due?'':'disabled'}><b>À revoir aujourd'hui</b><span>${due?due+' question'+(due>1?'s':''):'Rien pour l\'instant'}</span><small>Après 1, 3 puis 7 jours</small></button></div>`;
}
function viewJeu(){
 const items=[['cinq','Mode 5 minutes','Session express sur tes points faibles'],['mj','Mini-jeux','Calcul, conjugaison, frise, carte'],['fc','Cartes à retourner','Je sais / À revoir'],['duel','Défi Papa','Les mêmes 10 questions contre un adulte'],['ligue','Ligue des frères','Le classement de la semaine']];
 return `${mascotSay('',tipOfDay())}<div class="modes wide${PIX?' pix':''}">${items.map(([k,n,d])=>`<button class="mode" data-a="${k}">${mico(k)}<span><b>${n}</b><small>${d}</small></span></button>`).join('')}</div>`;
}
function viewProg(){
 const nb=Object.keys(get('badges',{})).length,h=get('hist',{}),nm=Object.values(h).filter(v=>v[0]).length,sun=new Date().getDay()===0;
 return journey()+goalsCard()+planCard(true)+`<div class="tiles">
 <button class="tile t-prog" data-a="prog"><b>Ma progression</b><span>${nm} / ${ALL.length}</span><small>questions maîtrisées</small></button>
 <button class="tile t-badge" data-a="badges"><b>Trophées</b><span>${nb} / ${BADGES.length}</span><small>Voir ma vitrine</small></button>
 <button class="tile t-diag" data-a="diag"><b>Diagnostic</b><span>${tab===T.examId?'Toute l\'année':triName(+tab[1])}</span><small>20 questions + plan sur 2 semaines</small></button>
 <button class="tile t-bilan ${sun?'hot':''}" data-a="bilan"><b>Bilan de la semaine</b><span>${sun?'C\'est dimanche !':'À envoyer'}</span><small>Pour les parents</small></button></div>`;
}
function viewMoi(){
 const c=cfg(),nh=get('hide',[]).length;
 return `<div class="moi${PIX?' pix':''}"><div class="mav">${avatar()}</div><div><h2>${c.pseudo?esc(c.pseudo):'Sans pseudo'}</h2><p class="small">${esc(T.lvlText(get('xp',0),lvN(),T.ranks[lvN()]).replace(/<[^>]+>/g,''))}</p><button class="b1" data-cfg="1">Modifier mon avatar et mes réglages</button></div></div>
 <div class="modes${PIX?' pix':''}">
 <button class="mode" data-a="goals">${mico('goals')}<span><b>Objectifs de la semaine</b><small>${goals()?'Modifier (parents)':'À fixer par les parents'}</small></span></button>
 <button class="mode" data-a="chaps">${mico('fc')}<span><b>Chapitres vus en classe</b><small>${nh?nh+' chapitre'+(nh>1?'s':'')+' masqué'+(nh>1?'s':''):'Tous les chapitres actifs'}</small></span></button>
 <button class="mode" data-print="errs">${PRICO}<span><b>Imprimer mes erreurs</b><small>Avec les corrections</small></span></button>
 <button class="mode" data-print="fiches">${PRICO}<span><b>Imprimer les fiches</b><small>${tab===T.examId?'Toute l\'année':triName(+tab[1])}</small></span></button>
 </div>`;
}
const PRICO='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M7 14h10v7H7z"/></svg>';
function otherView(){
 rz.hidden=view!=='moi';
 app.innerHTML=view==='jeu'?viewJeu():view==='prog'?viewProg():viewMoi();
 window.scrollTo(0,0);
}

/* ---------- impression ---------- */
function printOut(title,body){
 let z=document.getElementById('printzone');if(!z){z=document.createElement('div');z.id='printzone';document.body.appendChild(z)}
 z.innerHTML=`<h1>${esc(title)}</h1>${body}`;
 const doc=`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${esc(title)}</title><style>body{font:14px/1.5 system-ui,sans-serif;color:#111;max-width:760px;margin:24px auto;padding:0 16px}h1{font-size:22px}h2{font-size:17px;border-bottom:2px solid #333;margin-top:22px}h3{font-size:15px;margin:14px 0 4px}.pq{break-inside:avoid;border:1px solid #bbb;border-radius:6px;padding:8px 10px;margin:8px 0}.pa{color:#1a6e2a;font-weight:700}.pm{font-style:italic}</style></head><body><h1>${esc(title)}</h1>${body}</body></html>`;
 const url=URL.createObjectURL(new Blob([doc],{type:'text/html'}));
 openModal('Version imprimable',`<p>Imprime directement, ou télécharge le fichier pour l'imprimer plus tard (il s'ouvre dans le navigateur).</p><div class="bbtns"><button class="b1" id="pgo">Imprimer</button><a class="b3" href="${url}" download="${esc(title.replace(/[^\wÀ-ÿ -]/g,'').trim().replace(/\s+/g,'-'))}.html">Télécharger le fichier</a></div>`);
}
function printErrs(){
 let body='',n=0;
 for(const k of ORDER){let part='';for(const t of [1,2,3]){const ids=get(errKey(k,t),[]),qs=ids.map(id=>ALL.find(q=>q.id===id)).filter(Boolean);if(!qs.length)continue;n+=qs.length;
  part+=`<h3>${triName(t)}</h3>`+qs.map(x=>`<div class="pq"><b>${esc(x.chap)}</b> · ${esc(x.q)}<div class="pa">Réponse : ${esc(answerText(x))}</div>${x.e?`<div>${esc(x.e)}</div>`:''}${x.t?`<div class="pm">Méthode : ${esc(x.t)}</div>`:''}</div>`).join('')}
  if(part)body+=`<h2>${esc(S(k).n)}</h2>`+part}
 if(!n){openModal('Imprimer mes erreurs','<p>Aucune erreur enregistrée pour l\'instant : bravo !</p>');return}
 printOut(`Mes erreurs à retravailler · ${L.id}${cfg().pseudo?' · '+cfg().pseudo:''} · ${frDate()}`,body);
}
function printFiches(only){
 const tris=tab===T.examId?[1,2,3]:[+tab[1]];let body='';
 for(const k of (only?[only]:ORDER)){let part='';for(const t of tris){const cs=[...new Set(ALL.filter(x=>x.k===k&&x.tri===t).map(x=>x.chap))].filter(c=>L.fiches[k+'|'+c]);
  part+=cs.map(c=>`<div class="pq"><h3>${esc(c)}${tris.length>1?' · '+triName(t):''}</h3><div>${esc(L.fiches[k+'|'+c]).replace(/\n/g,'<br>')}</div></div>`).join('')}
  if(part)body+=`<h2>${esc(S(k).n)}</h2>`+part}
 printOut(`Fiches de cours · ${L.id} · ${tab===T.examId?'toute l\'année':triName(+tab[1])}`,body||'<p>Aucune fiche.</p>');
}

/* ---------- diagnostic + plan de révision ---------- */
function diagStart(){
 const tri=tab===T.examId?0:+tab[1];
 const pool=ALL.filter(x=>(!tri||x.tri===tri)&&visible(x)&&x.type!=='dictee'&&x.type!=='etapes');
 const g={};for(const x of shuf(pool))(g[x.k+'|'+x.chap]=g[x.k+'|'+x.chap]||[]).push(x);
 let keys=[];const byK={};for(const key of Object.keys(g)){const k=key.split('|')[0];(byK[k]=byK[k]||[]).push(key)}
 for(const k of Object.keys(byK))byK[k]=shuf(byK[k]);
 while(keys.length<Object.keys(g).length){for(const k of ORDER)if(byK[k]&&byK[k].length)keys.push(byK[k].shift())}
 const qs=[];for(const key of keys){if(qs.length>=20)break;qs.push(g[key].shift())}
 for(const key of shuf(Object.keys(g))){if(qs.length>=20)break;if(g[key].length)qs.push(g[key].shift())}
 if(!qs.length)return;
 closeModal();clearInterval(timer);
 st={k:'diag',tri,mode:'diag',qs:shuf(qs),i:0,score:0,streak:0,best:0,noHint:0,pts:0,res:[],t0:Date.now()};quiz();
}
function diagEnd(){
 clearInterval(timer);const sc=st.score,tot=st.qs.length,s=stats();
 s.games++;s.correct+=sc;s.bestStreak=Math.max(s.bestStreak,st.best);put('stats',s);put('xp',get('xp',0)+st.pts);
 const lg=get('log',[]);lg.push({d:today(),m:'diag',k:'diag',s:sc,n:tot,pts:st.pts,t:Math.round((Date.now()-st.t0)/1000),ch:chOf(st.res)});put('log',lg.slice(-300));lvl();
 const ch=chOf(st.res),h=get('hist',{});
 const weak=Object.keys(ch).filter(k=>ch[k][0]<ch[k][1]);
 const mid=Object.keys(ch).filter(k=>!weak.includes(k)&&ALL.filter(x=>x.k+'|'+x.chap===k).some(q=>!h[q.id]||!h[q.id][0]));
 const rest=Object.keys(ch).filter(k=>!weak.includes(k)&&!mid.includes(k));
 const seq=[];const W=shuf(weak),M=shuf(mid),R=shuf(rest);
 W.forEach(k=>seq.push(k));M.forEach(k=>seq.push(k));W.forEach(k=>seq.push(k));R.forEach(k=>seq.push(k));
 while(seq.length&&seq.length<14)seq.push(...seq.slice(0,14-seq.length));
 const days=seq.slice(0,14).map(k=>({k:k.split('|')[0],c:k.split('|')[1],done:0}));
 put('plan',{start:today(),tri:st.tri,days});
 checkBadges();
 const rowsH=ORDER.filter(k=>st.res.some(r=>r.x.k===k)).map(k=>{const rr=st.res.filter(r=>r.x.k===k),o=rr.filter(r=>r.ok).length,q=o/rr.length;return `<div class="row"><span>${esc(S(k).n)}</span><div class="tr"><i style="width:${q*100}%;background:${q>=.8?'var(--ok)':q>=.5?'#f2a900':'var(--ko)'}"></i></div><span>${o}/${rr.length}</span></div>`}).join('');
 app.innerHTML=`<div class="end"><div class="hero"><div class="big">${sc}<small>/${tot}</small></div><div><h2>Diagnostic terminé</h2><p>${weak.length?`${weak.length} chapitre${weak.length>1?'s':''} à retravailler en priorité. Ton plan de révision sur 2 semaines est prêt !`:'Aucun chapitre raté : ton plan va consolider tout le trimestre.'}</p></div></div>
 ${mascotSay(sc/tot>=.7?'ok':'','Un chapitre par jour, environ 10 minutes : fiche de cours puis 6 questions. Tu le retrouves dans Réviser et Progresser.')}
 <div class="box"><h3>Par matière</h3>${rowsH}</div>
 ${weak.length?`<div class="box"><h3>À retravailler en priorité</h3><p>${weak.map(k=>`<span class="chip">${esc(S(k.split('|')[0]).n)} · ${esc(k.split('|')[1])}</span>`).join(' ')}</p></div>`:''}
 <div class="box"><h3>Ton plan sur 14 jours</h3>${planList(get('plan'))}</div>
 <div class="btns"><button class="b1" data-plan="go">Commencer aujourd'hui</button><button class="b3" id="quit">Retour à l'accueil</button></div></div>`;
 window.scrollTo(0,0);
}
const planIdx=p=>Math.floor((new Date(today())-new Date(p.start))/864e5);
function planList(p){const i=planIdx(p);return `<ol class="plan">${p.days.map((d,n)=>{const dt=new Date(p.start);dt.setDate(dt.getDate()+n);return `<li class="${d.done?'done':''} ${n===i?'today':''}"><small>${dt.toLocaleDateString('fr-FR',{weekday:'short',day:'numeric',month:'numeric'})}</small><span>${esc(S(d.k)?S(d.k).n:d.k)} · ${esc(d.c)}</span>${d.done?'<b>✓</b>':''}</li>`}).join('')}</ol>`}
function planCard(inProg){
 const p=get('plan',null);if(!p)return '';const i=planIdx(p);
 if(i>=p.days.length)return inProg?`<div class="plancard${PIX?' pix':''}"><b>Plan de révision terminé !</b><span>${p.days.filter(d=>d.done).length}/${p.days.length} jours faits. Refais un diagnostic pour en créer un nouveau.</span></div>`:'';
 const d=p.days[i];
 return `<div class="plancard${PIX?' pix':''} ${d.done?'ok':''}"><div><b>Mon plan · jour ${i+1}/${p.days.length}</b><span>${esc(S(d.k)?S(d.k).n:d.k)} · ${esc(d.c)}${d.done?' · fait ✓':''}</span></div><div class="bbtns"><button class="b1" data-plan="go">${d.done?'Refaire':'Réviser (10 min)'}</button><button class="b3" data-plan="see">Voir le plan</button></div></div>`;
}
function chapStart(k,c,fromPlan){
 const qs=shuf(ALL.filter(x=>x.k===k&&x.chap===c&&x.type!=='dictee')).slice(0,6);if(!qs.length)return;
 const go=()=>{closeModal();clearInterval(timer);st={k,tri:0,mode:'chap',chap:c,plan:!!fromPlan,qs,i:0,score:0,streak:0,best:0,noHint:0,pts:0,res:[],t0:Date.now()};quiz()};
 const f=L.fiches[k+'|'+c];
 if(f){openModal('Avant de commencer',`${ficheHtml(k,c)}<button class="b1" id="chgo">J'ai lu, c'est parti !</button>`);document.getElementById('chgo').addEventListener('click',go)}else go();
}
function planGo(){const p=get('plan',null);if(!p)return;const i=Math.min(planIdx(p),p.days.length-1),d=p.days[i];chapStart(d.k,d.c,true)}

/* ---------- Explique-moi ---------- */
function explain(){
 const x=st.x;if(!x)return;const f=L.fiches[x.k+'|'+x.chap];
 const ex=shuf(ALL.filter(q=>q.k===x.k&&q.chap===x.chap&&q.id!==x.id&&q.type!=='dictee'&&q.type!=='etapes'))[0];
 const can=!['exam','duel2'].includes(st.mode)&&!st.added?.[x.id];
 openModal('Explique-moi',`${mascotSay('','On reprend calmement. D\'abord le cours, ensuite un exemple corrigé.')}
 ${f?ficheHtml(x.k,x.chap):`<div class="box"><h3>${esc(x.chap)}</h3><p>${esc(x.e)}</p></div>`}
 ${x.t?`<div class="tip"><b>La méthode :</b> ${esc(x.t)}</div>`:''}
 ${ex?`<div class="box exg"><h3>Exemple corrigé</h3><p><b>${esc(ex.q)}</b></p><p class="pa">→ ${esc(answerText(ex))}</p>${ex.e?`<p>${esc(ex.e)}</p>`:''}</div>`:''}
 ${can?'<button class="b1" id="xadd">Ajouter 2 questions sur cette notion à ma partie</button>':''}`,true);
}
function explainAdd(){
 const x=st.x;const have=new Set(st.qs.map(q=>q.id));
 const add=shuf(ALL.filter(q=>q.k===x.k&&q.chap===x.chap&&!have.has(q.id)&&q.type!=='dictee')).slice(0,2);
 st.added=st.added||{};st.added[x.id]=1;
 if(add.length){st.qs.splice(st.i+1,0,...add);const b=document.getElementById('next');if(b)b.textContent='Question suivante →'}
 closeModal();
 const fb=document.querySelector('.fbl');if(fb)fb.insertAdjacentHTML('beforeend',`<span class="small">${add.length?add.length+' question'+(add.length>1?'s':'')+' ajoutée'+(add.length>1?'s':'')+' juste après !':'Plus d\'autre question sur cette notion.'}</span>`);
}

/* ---------- simulateur de note du Brevet ---------- */
function simuPanel(pre){
 const b=id=>get('bestx_bb_'+id,null);
 const v=Object.assign({cc:'',fr:b('fr')??'',ma:b('maths')??'',hg:b('hg')??'',emc:b('hg')??'',sci:b('sci')??'',oral:''},get('simu',{}),pre||{});
 const f=(id,l,co,note)=>`<label class="sim"><span>${l}${co?` <small>coef. ${co}</small>`:''}${note?`<small class="sn">${note}</small>`:''}</span><input id="s_${id}" type="number" min="0" max="20" step="0.1" inputmode="decimal" value="${v[id]}" placeholder="/20"></label>`;
 openModal('Simulateur de note du Brevet 2027',`<p class="small">Calcul officiel depuis 2026 : <b>contrôle continu 40 %</b> (moyenne de toutes les moyennes annuelles de 3e) + <b>épreuves finales 60 %</b>. Le Brevet est obtenu à partir de 10/20. Les notes de brevet blanc du quiz sont préremplies quand elles existent.</p>
 <form id="simf" class="simf"><fieldset><legend>Contrôle continu (40 %)</legend>${f('cc','Moyenne générale de l\'année de 3e','', 'Toutes les matières au même coefficient')}</fieldset>
 <fieldset><legend>Épreuves finales (60 %)</legend>${f('fr','Français',2)}${f('ma','Mathématiques',2)}${f('hg','Histoire-géographie',1.5)}${f('emc','EMC',0.5)}${f('sci','Sciences',2)}${f('oral','Oral',2)}</fieldset></form>
 <div class="simres" id="simres"></div>`,true);
 const calc=()=>{const g=id=>{const x=parseFloat(String(document.getElementById('s_'+id).value).replace(',','.'));return isNaN(x)?null:Math.max(0,Math.min(20,x))};
  const o={};['cc','fr','ma','hg','emc','sci','oral'].forEach(id=>o[id]=document.getElementById('s_'+id).value);put('simu',o);
  const cc=g('cc'),ep=[['fr',2],['ma',2],['hg',1.5],['emc',.5],['sci',2],['oral',2]],have=ep.filter(([id])=>g(id)!=null);
  const box=document.getElementById('simres');
  if(cc==null||have.length<ep.length){box.innerHTML=`<p class="small">Remplis toutes les cases pour voir le résultat.${cc!=null?` Avec ${String(cc).replace('.',',')} de contrôle continu, il faut <b>${need(cc,10)}</b> de moyenne aux épreuves pour avoir le Brevet.`:''}</p>`;return}
  const E=ep.reduce((a,[id,c])=>a+g(id)*c,0)/10,F=.4*cc+.6*E,r=x=>String(Math.round(x*100)/100).replace('.',',');
  const men=F>=16?'mention Très bien':F>=14?'mention Bien':F>=12?'mention Assez bien':F>=10?'sans mention':'';
  box.innerHTML=`<div class="simbig ${F>=10?'ok':'ko'}"><b>${r(F)}/20</b><span>${F>=10?'Brevet obtenu · '+men:'Brevet non obtenu (il faut 10/20)'}</span></div>
  <p class="small">Moyenne des épreuves : ${r(E)}/20 · contrôle continu : ${r(cc)}/20.</p>
  <div class="box"><h3>Ce qu'il faut aux épreuves (avec ce contrôle continu)</h3>${[[10,'Brevet'],[12,'Assez bien'],[14,'Bien'],[16,'Très bien']].map(([t,l])=>`<div class="row"><span>${l} (${t}/20)</span><span></span><b>${need(cc,t)}</b></div>`).join('')}</div>
  <p class="small">Seuils de mention habituels : 12 (assez bien), 14 (bien), 16 (très bien).</p>`};
 const need=(cc,t)=>{const x=(t-.4*cc)/.6;return x<=0?'déjà atteint':x>20?'impossible':String(Math.round(x*10)/10).replace('.',',')+'/20'};
 document.getElementById('simf').addEventListener('input',calc);calc();
}

/* ---------- journée du Brevet ---------- */
let DAY=null;
const DAYORDER=['fr','hg','sci','maths'];
function dayStart(short){DAY={i:0,short,notes:{}};closeModal();bbStart(DAYORDER[0],short)}
function dayAfter(){
 if(!DAY||!st||!st.bb)return;const id=st.bb.id,note=Math.round(st.ew/st.qs.reduce((a,q)=>a+qWeight(q),0)*40)/2;DAY.notes[id]=note;DAY.i++;
 const btns=document.querySelector('.end .btns');if(!btns)return;
 const nxt=DAYORDER[DAY.i];
 btns.innerHTML=nxt?`<button class="b1" data-day="pause">Pause, puis épreuve suivante : ${esc(BB.find(b=>b.id===nxt).n.split(' (')[0])}</button><button class="b3" data-day="stop">Arrêter la journée</button>`:`<button class="b1" data-day="res">Voir le résultat de ma journée</button>`;
}
function dayPause(){
 const nxt=BB.find(b=>b.id===DAYORDER[DAY.i]);let left=DAY.short?300:900;
 app.innerHTML=`<div class="end"><div class="hero"><div class="big" id="pz">${fmt(left).replace(' min ',':')}</div><div><h2>Pause !</h2><p>Bois un verre d'eau, bouge un peu. Prochaine épreuve : <b>${esc(nxt.n.split(' (')[0])}</b> (${dur((DAY.short?nxt.min/2:nxt.min)*60)}).</p></div></div>${mascotSay('','Respire : une épreuve à la fois. Ce qui est fait est fait !')}<div class="btns"><button class="b1" data-day="next">Je suis prêt</button></div></div>`;
 clearInterval(timer);timer=setInterval(()=>{left--;const z=document.getElementById('pz');if(z)z.textContent=fmt(Math.max(0,left)).replace(' min ',':');if(left<=0){clearInterval(timer);bbStart(DAYORDER[DAY.i],DAY.short)}},1000);
}
function dayResult(){
 const n=DAY.notes,E=(n.fr*2+n.hg*2+n.sci*2+n.maths*2)/8,r=x=>String(Math.round(x*100)/100).replace('.',',');
 app.innerHTML=`<div class="end"><div class="hero"><div class="big">${r(E)}<small>/20</small></div><div><h2>Journée du Brevet terminée !</h2><p>Moyenne de tes 4 écrits (sans l'oral)${DAY.short?' · version courte':''}.</p></div></div>
 <div class="box"><h3>Tes épreuves</h3>${DAYORDER.map(id=>{const q=n[id]/20;return `<div class="row"><span>${esc(BB.find(b=>b.id===id).n.split(' (')[0])}</span><div class="tr"><i style="width:${q*100}%;background:${q>=.7?'var(--ok)':q>=.5?'#f2a900':'var(--ko)'}"></i></div><span>${r(n[id])}/20</span></div>`}).join('')}</div>
 ${mascotSay(E>=12?'ok':'',E>=14?'Superbe journée, tu es prêt !':E>=10?'Le Brevet est à ta portée. Travaille l\'épreuve la plus faible.':'Courage : repère l\'épreuve la plus faible et entraîne-toi dessus cette semaine.')}
 <div class="btns"><button class="b1" data-day="simu">Simuler ma note finale</button><button class="b3" id="quit">Retour à l'accueil</button></div></div>`;
 window.scrollTo(0,0);if(E>=14)celebrate('fireworks');
}

/* ---------- oral du Brevet ---------- */
const ORAL_TYPES=['Projet interdisciplinaire (EPI)','Parcours Avenir (stage, métiers, orientation)','Parcours citoyen','Parcours d\'éducation artistique et culturelle (histoire des arts)','Parcours éducatif de santé'];
const ORAL_PLAN=[['acc','Accroche et présentation du sujet','Une phrase qui donne envie d\'écouter, puis le sujet en une phrase.'],['pb','Problématique','La question à laquelle ton exposé répond.'],['p1','Première partie','Ce que tu as fait / découvert.'],['p2','Deuxième partie','Analyse, difficultés, solutions.'],['bil','Bilan personnel','Ce que tu as appris, ce que ça t\'a apporté.'],['ccl','Conclusion et ouverture','Réponse à la problématique + un lien vers autre chose.']];
const ORAL_Q=['Pourquoi as-tu choisi ce sujet ?','Quelle a été la plus grande difficulté et comment l\'as-tu surmontée ?','Qu\'as-tu appris personnellement grâce à ce projet ?','Si tu devais refaire ce projet, que changerais-tu ?','Quel lien fais-tu avec les matières étudiées en classe ?','Peux-tu expliquer plus précisément ce point de ton exposé ?','Quel rôle as-tu joué dans le groupe ?','Quelles sources as-tu utilisées et comment les as-tu vérifiées ?','En quoi ce projet peut-il t\'aider pour ton orientation ?','Que retiens-tu de plus important en une phrase ?','Quel message voudrais-tu faire passer au jury ?','As-tu un exemple concret pour illustrer ton propos ?','Qu\'est-ce qui t\'a le plus surpris pendant ce projet ?','Comment as-tu organisé ton travail dans le temps ?'];
const ORAL_GRID=['Je parle sans lire mes notes','Je regarde le jury','Je parle assez fort et pas trop vite','J\'annonce mon plan au début','J\'utilise un vocabulaire précis','J\'explique ce que j\'ai appris','Je réponds par des phrases complètes','Je tiens environ 5 minutes d\'exposé'];
let oralT=null;
function oralPanel(){
 const o=Object.assign({type:'',titre:'',grid:{}},get('oral',{}));
 openModal('Préparer l\'oral du Brevet',`<p class="small">Épreuve de 15 minutes seul (environ 5 min d'exposé + 10 min d'entretien) ou 25 minutes en groupe (10 + 15), coefficient 2, notée sur 20. Tout ce que tu écris ici est enregistré sur cet appareil.</p>
 <div class="box"><h3>1. Ton sujet</h3><form class="cfg oralf" id="oralf"><label>Type de projet<select id="o_type"><option value="">Choisis…</option>${ORAL_TYPES.map(t=>`<option ${o.type===t?'selected':''}>${esc(t)}</option>`).join('')}</select></label>
 <label>Titre de ton sujet<input id="o_titre" maxlength="120" value="${esc(o.titre)}" placeholder="Ex. : Mon stage chez un boulanger"></label></form></div>
 <div class="box"><h3>2. Ton plan</h3>${ORAL_PLAN.map(([id,l,h])=>`<label class="oplan"><b>${l}</b><small>${h}</small><textarea data-o="${id}" rows="2">${esc(o[id]||'')}</textarea></label>`).join('')}<button class="b3" data-print="oral">Imprimer ma fiche d'oral</button></div>
 <div class="box"><h3>3. Les questions du jury</h3><div id="oq" class="oq">Touche le bouton pour tirer une question au hasard, puis réponds à voix haute.</div><button class="b2" id="oqb">Tirer une question</button>
 <details><summary>Voir toutes les questions fréquentes</summary><ul>${ORAL_Q.map(q=>`<li>${esc(q)}</li>`).join('')}</ul></details></div>
 <div class="box"><h3>4. Entraînement chronométré</h3><div class="otimer"><b id="ot">5:00</b><span id="otl">Exposé</span></div><div class="bbtns"><button class="b1" id="oexp">Lancer l'exposé (5 min)</button><button class="b2" id="oent">Lancer l'entretien (10 min)</button><button class="b3" id="ostop">Stop</button></div></div>
 <div class="box"><h3>5. Ma grille d'auto-évaluation</h3>${ORAL_GRID.map((g,i)=>`<label class="chk"><input type="checkbox" data-og="${i}" ${o.grid[i]?'checked':''}> ${esc(g)}</label>`).join('')}<p class="small" id="ogs"></p></div>`,true);
 const save=()=>{const n=Object.assign({},get('oral',{}));n.type=document.getElementById('o_type').value;n.titre=document.getElementById('o_titre').value;document.querySelectorAll('[data-o]').forEach(t=>n[t.dataset.o]=t.value);n.grid={};document.querySelectorAll('[data-og]').forEach(c=>{if(c.checked)n.grid[c.dataset.og]=1});put('oral',n);const k=Object.keys(n.grid).length;document.getElementById('ogs').textContent=`${k}/${ORAL_GRID.length} points maîtrisés`};
 const mb=modal.querySelector('.mbd');mb.addEventListener('input',save);mb.addEventListener('change',save);save();
 const run=(sec,lab)=>{clearInterval(oralT);let left=sec;const t=document.getElementById('ot');document.getElementById('otl').textContent=lab;t.textContent=fmt(left).replace(' min ',':');t.classList.remove('low');
  oralT=setInterval(()=>{left--;const e=document.getElementById('ot');if(!e){clearInterval(oralT);return}e.textContent=fmt(Math.max(0,left)).replace(' min ',':');e.classList.toggle('low',left<=30);if(left<=0){clearInterval(oralT);tone(true);buzz([60,60,60]);document.getElementById('otl').textContent=lab+' terminé !'}},1000)};
 document.getElementById('oexp').addEventListener('click',()=>run(300,'Exposé'));
 document.getElementById('oent').addEventListener('click',()=>{run(600,'Entretien');document.getElementById('oq').textContent=pick(ORAL_Q)});
 document.getElementById('ostop').addEventListener('click',()=>{clearInterval(oralT);document.getElementById('otl').textContent='Arrêté'});
 document.getElementById('oqb').addEventListener('click',()=>{document.getElementById('oq').textContent=pick(ORAL_Q)});
}
function printOral(){
 const o=get('oral',{});
 printOut(`Fiche d'oral du Brevet${cfg().pseudo?' · '+cfg().pseudo:''}`,`<p><b>Type :</b> ${esc(o.type||'—')}<br><b>Sujet :</b> ${esc(o.titre||'—')}</p>${ORAL_PLAN.map(([id,l])=>`<div class="pq"><h3>${l}</h3><div>${esc(o[id]||'').replace(/\n/g,'<br>')||'&nbsp;'}</div></div>`).join('')}<h2>Questions possibles du jury</h2><ul>${ORAL_Q.map(q=>`<li>${esc(q)}</li>`).join('')}</ul>`);
}
function brevetTools(){
 if(L.id!=='3e')return '';
 return `<div class="bbwrap"><h2 class="bbh">Le Brevet en entier</h2><div class="modes wide">
 <button class="mode" data-day="full">${mico('cinq')}<span><b>Journée du Brevet</b><small>Les 4 épreuves à la suite, avec pauses (8 h)</small></span></button>
 <button class="mode" data-day="short">${mico('cinq')}<span><b>Journée du Brevet (courte)</b><small>Moitié du temps et des questions (4 h)</small></span></button>
 <button class="mode" data-a="simu">${mico('bilan')}<span><b>Simulateur de note</b><small>Contrôle continu 40 % + épreuves 60 %</small></span></button>
 <button class="mode" data-a="oral">${mico('ligue')}<span><b>Préparer l'oral</b><small>Plan, questions du jury, chrono</small></span></button></div></div>`;
}

/* ---------- démarrage ---------- */
window.AASC={niveau(data){
 L=data;PRE=data.stockage;ORDER=Object.keys(data.matieres);L.fiches=data.fiches||{};L.figures=data.figures||{};
 for(const k of ORDER){const m=data.matieres[k];m.n=m.nom;m.c=m.couleur;m.ic=m.icone}
 ALL=data.questions.filter(q=>q&&q.id&&data.matieres[q.matiere]).map(q=>({id:q.id,k:q.matiere,tri:+q.trimestre||1,chap:q.chapitre||'Divers',q:q.question,type:q.type||'qcm',ch:q.bonne!=null?[q.bonne,...(q.autres||[])]:null,rep:q.reponses||[],ordre:q.ordre,paires:q.paires,texte:q.texte,contexte:q.contexte,etapes:q.etapes,e:q.explication||'',t:q.methode||'',fig:q.figure,ecouter:q.ecouter}))
  .filter(q=>q.type==='saisie'?q.rep.length:q.type==='ordre'?q.ordre&&q.ordre.length>1:q.type==='associer'?q.paires&&q.paires.length>1:q.type==='dictee'?!!q.texte:q.type==='etapes'?q.etapes&&q.etapes.length&&q.etapes.every(s=>s.q&&(s.bonne!=null||(s.reponses&&s.reponses.length))):q.ch&&q.ch.length>1);
 migrate();applyCfg();
 const route=()=>{const h=decodeURIComponent(location.hash.slice(1));if(/^AAD-/.test(h)){history.replaceState(null,'',location.pathname+location.search);tab='t1';closeModal();home();duelPanel(h);return}tab=TABS().some(t=>t[0]===h)?h:'t1';closeModal();home()};
 addEventListener('hashchange',route);route();
 if(!cfg().pseudo&&!get('welcome',0)&&modal.hidden)welcome();
 if(document.querySelector('link[rel=manifest]')&&'serviceWorker' in navigator&&window.isSecureContext&&location.protocol!=='file:'){try{navigator.serviceWorker.register('sw.js').then(reg=>{
  if(reg.waiting&&navigator.serviceWorker.controller)updToast(reg);
  reg.addEventListener('updatefound',()=>{const w=reg.installing;if(w)w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)updToast(reg)})});
  setInterval(()=>reg.update().catch(()=>{}),30*60*1000);
 }).catch(()=>{})}catch(e){}}
}};
})();
