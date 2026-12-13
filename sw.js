/* Fonctionnement hors ligne : on essaie toujours le réseau d'abord (pour avoir
   les dernières questions), et on se rabat sur la copie enregistrée sans réseau.
   Après avoir modifié des fichiers, augmente le numéro de VERSION. */
const VERSION='aasc-v10';
const FILES=['./','index.html','quizz-3e.html','quizz-6e.html','app/avatar.js','app/engine.js','app/components.css','donnees/questions-3e.js','donnees/questions-6e.js','images/banniere-accueil.webp','images/banniere-3e.webp','images/banniere-6e.webp','images/icone-192.png','images/icone-512.png','manifest.webmanifest','outils/ajouter-une-question.html'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return;
 e.respondWith(fetch(e.request).then(r=>{if(r.ok&&new URL(e.request.url).origin===location.origin){const cp=r.clone();caches.open(VERSION).then(c=>c.put(e.request,cp))}return r}).catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
