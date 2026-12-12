/* AA School Check — avatars (partagé entre les quiz et l'accueil du pack) */
(function(){
'use strict';
const SKIN=['#f6d2b4','#e3ae86','#b87b52','#7b4a2b'];
const HAIRC=['#2b1d14','#6b3e1e','#d9a441','#b8432f','#28407a'];
const HAIRS=['Court','Mèche','Bouclé','Long'];
/* accessoires : débloqués par niveau (0 = dès le départ) */
const ACC=[
 {id:'',lv:0,n:'Aucun',n6:'Aucun'},
 {id:'lunettes',lv:1,n:'Lunettes',n6:'Lunettes'},
 {id:'casquette',lv:2,n:'Casquette',n6:'Casque de mineur'},
 {id:'audio',lv:3,n:'Casque audio',n6:'Casque audio'},
 {id:'toque',lv:4,n:'Toque de diplômé',n6:'Toque de diplômé'},
 {id:'couronne',lv:5,n:'Couronne',n6:'Couronne de gemmes'},
 {id:'etoiles',lv:6,n:'Étoiles',n6:'Étoiles'}
];
const def={s:0,h:0,c:0,a:''};
const norm=a=>Object.assign({},def,a||{});

/* --- version illustrée (3e) --- */
function smooth(a,bg){
 a=norm(a);const sk=SKIN[a.s]||SKIN[0],hc=HAIRC[a.c]||HAIRC[0];
 let hairBack='',hairFront='';
 if(a.h===0)hairFront=`<path d="M14 34c0-12 8-20 18-20s18 8 18 20c-3-6-9-9-18-9s-15 3-18 9z" fill="${hc}"/>`;
 else if(a.h===1)hairFront=`<path d="M14 34c0-12 8-20 18-20s18 8 18 20c-2-4-5-7-9-8-4 6-14 9-24 9z" fill="${hc}"/><path d="M36 24c3 2 8 6 13 9" stroke="${hc}" stroke-width="3" fill="none"/>`;
 else if(a.h===2)hairFront=[[18,26],[24,19],[32,16],[40,19],[46,26],[15,33],[49,33]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="7" fill="${hc}"/>`).join('');
 else{hairBack=`<path d="M12 36c0-14 9-22 20-22s20 8 20 22v18H12z" fill="${hc}"/>`;hairFront=`<path d="M14 33c0-11 8-19 18-19s18 8 18 19c-4-5-10-8-18-8s-14 3-18 8z" fill="${hc}"/>`}
 let acc='';
 if(a.a==='lunettes')acc=`<g fill="none" stroke="#1d1d1f" stroke-width="2"><circle cx="25" cy="37" r="5"/><circle cx="39" cy="37" r="5"/><path d="M30 37h4M20 36l-5-2M44 36l5-2"/></g>`;
 else if(a.a==='casquette')acc=`<path d="M13 30c1-10 9-17 19-17s18 7 19 17z" fill="#e8590c"/><path d="M32 30h22c0 3-3 5-7 5H32z" fill="#c24a08"/><circle cx="32" cy="14" r="2" fill="#c24a08"/>`;
 else if(a.a==='audio')acc=`<path d="M12 38c0-15 9-24 20-24s20 9 20 24" fill="none" stroke="#1d1d1f" stroke-width="4"/><rect x="8" y="34" width="8" height="12" rx="3" fill="#e03131"/><rect x="48" y="34" width="8" height="12" rx="3" fill="#e03131"/>`;
 else if(a.a==='toque')acc=`<path d="M18 22h28v7H18z" fill="#1d1d1f"/><path d="M32 8l24 9-24 9-24-9z" fill="#2b2b2e"/><path d="M50 19v12" stroke="#ffc531" stroke-width="2"/><circle cx="50" cy="32" r="2.5" fill="#ffc531"/>`;
 else if(a.a==='couronne')acc=`<path d="M17 24l3-14 7 8 5-11 5 11 7-8 3 14z" fill="#ffc531" stroke="#d99a00" stroke-width="1.5"/><circle cx="32" cy="18" r="2" fill="#e03131"/><circle cx="23" cy="20" r="1.6" fill="#3b5bdb"/><circle cx="41" cy="20" r="1.6" fill="#2f9e44"/>`;
 else if(a.a==='etoiles')acc=[[10,14,4],[54,12,5],[56,30,3],[8,30,3]].map(([x,y,r])=>`<path d="M${x} ${y-r}l${r*.3} ${r*.7} ${r*.7} ${r*.3}-${r*.7} ${r*.3}-${r*.3} ${r*.7}-${r*.3}-${r*.7}-${r*.7}-${r*.3} ${r*.7}-${r*.3}z" fill="#ffc531"/>`).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="av" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="${bg||'#3b5bdb'}"/>${hairBack}
 <path d="M16 64c2-9 8-13 16-13s14 4 16 13z" fill="rgba(255,255,255,.85)"/>
 <circle cx="32" cy="37" r="16" fill="${sk}"/>${hairFront}
 <circle cx="25.5" cy="38" r="2" fill="#1d1d1f"/><circle cx="38.5" cy="38" r="2" fill="#1d1d1f"/>
 <path d="M26.5 44c3 3 8 3 11 0" fill="none" stroke="#1d1d1f" stroke-width="2" stroke-linecap="round"/>
 <circle cx="22" cy="43" r="2.4" fill="#ff8a8a" opacity=".45"/><circle cx="42" cy="43" r="2.4" fill="#ff8a8a" opacity=".45"/>${acc}</svg>`;
}

/* --- version pixel (6e) --- */
function pixel(a,bg){
 a=norm(a);const sk=SKIN[a.s]||SKIN[0],hc=HAIRC[a.c]||HAIRC[0];
 const px=[];const P=(x,y,w,h,c)=>px.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
 P(0,0,16,16,bg||'#3a3530');
 if(a.h===3)P(3,4,10,9,hc);
 P(2,13,12,3,'#5a7bd8');P(6,13,4,1,sk);
 P(4,4,8,9,sk);
 // cheveux
 P(4,3,8,2,hc);P(3,4,1,3,hc);P(12,4,1,3,hc);
 if(a.h===1){P(4,5,4,1,hc);P(4,6,2,1,hc)}
 if(a.h===2){P(3,2,2,2,hc);P(6,2,2,1,hc);P(9,2,2,1,hc);P(11,2,2,2,hc);P(2,4,1,2,hc);P(13,4,1,2,hc)}
 if(a.h===3){P(3,7,1,6,hc);P(12,7,1,6,hc)}
 // visage
 P(5,8,2,1,'#fff');P(9,8,2,1,'#fff');P(6,8,1,1,'#1d1d1f');P(10,8,1,1,'#1d1d1f');
 P(6,11,4,1,'#8a3b2a');P(5,10,1,1,'rgba(255,120,120,.5)');P(10,10,1,1,'rgba(255,120,120,.5)');
 if(a.a==='lunettes'){P(4,7,3,3,'#1d1d1f');P(9,7,3,3,'#1d1d1f');P(5,8,1,1,'#9fd8ff');P(10,8,1,1,'#9fd8ff');P(7,8,2,1,'#1d1d1f')}
 if(a.a==='casquette'){P(3,2,10,3,'#f2c230');P(3,4,10,1,'#c99a12');P(7,1,2,2,'#fff6c4');P(7,2,2,1,'#ffe066')}
 if(a.a==='audio'){P(3,1,10,1,'#1d1d1f');P(2,2,1,4,'#1d1d1f');P(13,2,1,4,'#1d1d1f');P(2,6,2,3,'#e03131');P(12,6,2,3,'#e03131')}
 if(a.a==='toque'){P(2,1,12,2,'#1d1d1f');P(4,3,8,1,'#2b2b2e');P(13,3,1,3,'#ffc531')}
 if(a.a==='couronne'){P(4,1,8,2,'#ffc531');P(4,0,1,1,'#ffc531');P(7,0,2,1,'#ffc531');P(11,0,1,1,'#ffc531');P(7,1,2,1,'#5ad1ff');P(5,2,1,1,'#ff6050');P(10,2,1,1,'#52c76e')}
 if(a.a==='etoiles'){[[1,1],[14,2],[1,10],[14,11]].forEach(([x,y])=>{P(x,y,1,1,'#ffe066');P(x-1<0?0:x-1,y,1,1,'rgba(255,224,102,.5)')})}
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" class="av px" shape-rendering="crispEdges" aria-hidden="true">${px.join('')}</svg>`;
}

window.AASC_AV={SKIN,HAIRC,HAIRS,ACC,norm,svg:(a,isPixel,bg)=>isPixel?pixel(a,bg):smooth(a,bg)};
})();
