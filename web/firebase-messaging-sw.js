importScripts("https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js","https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js");
firebase.initializeApp({apiKey:"AIzaSyCzPn1qcA3LIbDjEdNYV2lRB5K6bZ7MwrI",authDomain:"clearfeed-hai.firebaseapp.com",projectId:"clearfeed-hai",storageBucket:"clearfeed-hai.firebasestorage.app",messagingSenderId:"589310998288",appId:"1:589310998288:web:2a7c2839043943fff89795"});
const m=firebase.messaging();
m.onBackgroundMessage(p=>{const d=p.data||{};self.registration.showNotification(d.title||"Clearfeed",{body:d.body,icon:"/icon.svg",image:d.image||undefined,data:{url:d.url},tag:"breaking",renotify:true});});
self.addEventListener("notificationclick",e=>{e.notification.close();e.waitUntil(clients.openWindow(e.notification.data?.url||"/"));});
const C="cf-v8";
self.addEventListener("install",e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(["/","/app.js","/styles.css","/icon.svg"])));self.skipWaiting();});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname==="/version.json")return;e.respondWith(fetch(e.request).then(r=>{const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp));return r;}).catch(()=>caches.match(e.request)));});
