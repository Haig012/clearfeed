import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, query, orderBy, limit, startAfter, getDocs, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getMessaging, getToken } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js";

const CFG = {apiKey:"AIzaSyCzPn1qcA3LIbDjEdNYV2lRB5K6bZ7MwrI",authDomain:"clearfeed-hai.firebaseapp.com",projectId:"clearfeed-hai",storageBucket:"clearfeed-hai.firebasestorage.app",messagingSenderId:"589310998288",appId:"1:589310998288:web:2a7c2839043943fff89795"};
const VAPID = "BEFanTHREbH8NGxXRSytSU00QY9ZALuN-nIFSMNhRaBXG4AcO0bsObR2K4UAiaoSJN7yecCVi2OeokN1b0Zc9Q0";
const app = initializeApp(CFG), db = getFirestore(app);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

const T = {
  en: {home:"Home",saved:"Saved",learn:"Learn",facts:"Facts",dark:"Dark mode",lang:"Language",alerts:"Breaking alerts",quiet:"Quiet hours",pos:"Keywords I want",neg:"Keywords to block",muted:"Muted",swipe:"Swipe up to read the story",all:"For you",israel:"Israel",world:"World",markets:"Markets",politics:"Politics",tech:"Tech",science:"Science",sports:"Sports",also:"Also covered by",rate:"Rate relevance",why:"Why am I seeing this?",mute7:"Mute topic for 7 days",muteSrc:"Mute source",block:"Block keyword…",save:"Save",unsave:"Remove from saved",hide:"Hide",soon:"Coming in the next phase",nothing:"Nothing here yet",loading:"Loading…"},
  he: {home:"בית",saved:"שמורים",learn:"למידה",facts:"עובדות",dark:"מצב כהה",lang:"שפה",alerts:"התראות מבזק",quiet:"שעות שקט",pos:"מילות מפתח שאני רוצה",neg:"מילים לחסימה",muted:"מושתק",swipe:"החלק למעלה לקריאת הכתבה",all:"בשבילך",israel:"ישראל",world:"עולם",markets:"שווקים",politics:"פוליטיקה",tech:"טכנולוגיה",science:"מדע",sports:"ספורט",also:"מופיע גם ב-",rate:"דרג רלוונטיות",why:"למה אני רואה את זה?",mute7:"השתק נושא ל-7 ימים",muteSrc:"השתק מקור",block:"חסום מילה…",save:"שמור",unsave:"הסר משמורים",hide:"הסתר",soon:"יגיע בשלב הבא",nothing:"אין כלום עדיין",loading:"טוען…"}
};
const TOPICS = ["all","israel","world","markets","politics","tech","science","sports"];
const EMO = {israel:"🇮🇱",world:"🌍",markets:"📈",politics:"🏛️",tech:"💻",science:"🔬",sports:"⚽"};
const COL = {israel:["#2b6cb0","#63b3ed"],world:["#2f855a","#68d391"],markets:["#b7791f","#f6e05e"],politics:["#6b46c1","#b794f4"],tech:["#2c5282","#4299e1"],science:["#285e61","#4fd1c5"],sports:["#c53030","#fc8181"]};

const load = (k, d) => { try { return JSON.parse(localStorage.getItem("cf_" + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem("cf_" + k, JSON.stringify(v)); } catch {} };
const S = { lang: load("lang", "he"), dark: load("dark", true), pos: load("pos", []), neg: load("neg", []), liked: load("liked", {}), saved: load("saved", {}), rated: load("rated", {}), hidden: load("hidden", {}), muteTopic: load("muteTopic", {}), muteSrc: load("muteSrc", {}), w: load("w", { topic: {}, src: {} }), seen: load("seen", {}), quiet: load("quiet", { start: "23:00", end: "07:00" }), alerts: load("alerts", false) };
const t = (k) => T[S.lang][k] || k;
let items = load("cache", []), stories = load("scache", []), cursor = null, busy = false, done = false, topic = "all", view = "home", qstr = "";

function applyLang() {
  document.documentElement.lang = S.lang; document.body.dir = S.lang === "he" ? "rtl" : "ltr";
  $$("[data-i]").forEach((e) => (e.textContent = t(e.dataset.i)));
  $("#chips").innerHTML = TOPICS.map((k) => `<button data-t="${k}" class="${k === topic ? "on" : ""}">${t(k)}</button>`).join("");
  $("#q").placeholder = S.lang === "he" ? "חיפוש…" : "Search…";
}
function toast(m) { const e = $("#toast"); e.textContent = m; e.classList.add("on"); setTimeout(() => e.classList.remove("on"), 1800); }

// ---------- data ----------
async function fetchPage(reset) {
  if (busy || (done && !reset)) return; busy = true;
  try {
    if (reset) { cursor = null; done = false; }
    const q = cursor ? query(collection(db, "items"), orderBy("ts", "desc"), startAfter(cursor), limit(40)) : query(collection(db, "items"), orderBy("ts", "desc"), limit(40));
    const snap = await getDocs(q);
    if (snap.empty || snap.size < 40) done = snap.size < 40;
    if (snap.size) cursor = snap.docs[snap.docs.length - 1];
    const got = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (reset) items = got; else { const ids = new Set(items.map((i) => i.id)); items = items.concat(got.filter((g) => !ids.has(g.id))); }
    save("cache", items.slice(0, 120));
  } catch (e) { console.warn(e); }
  busy = false;
}
async function fetchStories() {
  try { const s = await getDocs(query(collection(db, "stories"), orderBy("ts", "desc"), limit(30))); stories = s.docs.map((d) => ({ id: d.id, ...d.data() })); save("scache", stories); } catch (e) { console.warn(e); }
}

// ---------- ranking / filtering ----------
function visible(i) {
  if (S.hidden[i.id]) return false;
  if (S.muteTopic[i.topic] > Date.now() || S.muteSrc[i.source]) return false;
  const h = (i.title + " " + (i.summary || "")).toLowerCase();
  if (S.neg.some((k) => k && h.includes(k.toLowerCase()))) return false;
  if (topic !== "all" && i.topic !== topic) return false;
  if (qstr && !h.includes(qstr.toLowerCase())) return false;
  return true;
}
function score(i) {
  const age = (Date.now() - i.ts) / 3600e3;
  let s = (i.importance || 1) * 2 - age * 0.35 + (S.w.topic[i.topic] || 0) + (S.w.src[i.source] || 0);
  if (S.pos.some((k) => k && (i.title + " " + (i.summary || "")).toLowerCase().includes(k.toLowerCase()))) s += 4;
  if (i.image) s += 0.5;
  return s;
}
const ago = (ts) => { const m = Math.max(1, (Date.now() - ts) / 60000 | 0); return m < 60 ? m + (S.lang === "he" ? " ד׳" : "m") : m < 1440 ? (m / 60 | 0) + (S.lang === "he" ? " ש׳" : "h") : (m / 1440 | 0) + (S.lang === "he" ? " ימים" : "d"); };
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------- render ----------
function cardHTML(i, kind) {
  const img = i.image ? `<img class="im" loading="lazy" src="${esc(i.image)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : "";
  const ph = !i.image ? `<div class="ph" style="--c1:${(COL[i.topic] || COL.world)[0]};--c2:${(COL[i.topic] || COL.world)[1]}">${EMO[i.topic] || "📰"}</div>` : "";
  const also = i.alt?.length ? `<div class="also">${t("also")} ${i.alt.length} ${S.lang === "he" ? "מקורות" : "sources"}</div>` : "";
  return `<article class="card ${kind}" data-id="${i.id}">${img}${ph}<div class="bd"><div class="meta">${i.breaking ? `<span class="tag br">${S.lang === "he" ? "מבזק" : "BREAKING"}</span>` : `<span class="tag">${esc(t(i.topic))}</span>`}<span dir="auto">${esc(i.source)}</span><span>· ${ago(i.ts)}</span><span class="sp"></span><button class="dots" aria-label="menu">⋯</button></div><h2 dir="auto">${esc(i.title)}</h2>${kind === "compact" ? "" : `<p dir="auto">${esc(i.summary)}</p>`}${also}</div><div class="heart">♥</div></article>`;
}
function render() {
  const list = items.filter(visible).sort((a, b) => score(b) - score(a));
  const root = $("#list"); let html = "", n = 0;
  if (view === "saved") {
    const s = Object.values(S.saved); root.innerHTML = s.length ? s.map((i) => cardHTML(i, "std")).join("") : `<div class="empty">${t("nothing")}</div>`; return;
  }
  if (view === "learn" || view === "facts") { root.innerHTML = `<div class="empty">${view === "learn" ? "🎓" : "💡"}<br>${t("soon")}</div>`; return; }
  if (!list.length) { root.innerHTML = `<div class="empty">${done || !busy ? t("nothing") : t("loading")}</div>`; return; }
  let k = 0;
  while (k < list.length) {
    const i = list[k], pos = n++;
    if (pos % 9 === 6 && list.length - k >= 5) { html += `<div class="sec">${S.lang === "he" ? "עוד חדשות" : "More to explore"}</div><div class="car">${list.slice(k, k + 5).map((x) => cardHTML(x, "std")).join("")}</div>`; k += 5; continue; }
    if (pos % 9 === 3 && list.length - k >= 4 && list.slice(k, k + 4).every((x) => x.image)) { html += `<div class="grid">${list.slice(k, k + 4).map((x) => cardHTML(x, "std")).join("")}</div>`; k += 4; continue; }
    const kind = !i.image ? "illus" : i.importance >= 5 && i.image && pos < 12 ? "hero" : pos % 4 === 2 ? "compact" : "std";
    html += cardHTML(i, kind); k++;
  }
  root.innerHTML = html;
}
function storyList() {
  const s = stories.filter((x) => !S.muteSrc[x.source] && !S.neg.some((k) => k && x.title.toLowerCase().includes(k.toLowerCase())));
  const groups = new Map(); for (const x of s) { if (!groups.has(x.source)) groups.set(x.source, []); groups.get(x.source).push(x); }
  // unseen groups first, newest first inside each group
  const g = [...groups.values()].map((a) => a.sort((p, q) => q.ts - p.ts)).sort((a, b) => (a.every((x) => S.seen[x.id]) - b.every((x) => S.seen[x.id])) || b[0].ts - a[0].ts);
  return g;
}
function renderStories() {
  const el = $("#stories"); const g = storyList(); let n = 0;
  el.style.display = g.length && view === "home" ? "flex" : "none";
  el.innerHTML = g.map((a) => { const first = a.findIndex((x) => !S.seen[x.id]); const start = n + Math.max(0, first); n += a.length; const allSeen = first < 0;
    return `<div class="st ${allSeen ? "seen" : ""}" data-n="${start}"><div class="ring"><img src="${esc(a[0].thumb)}" alt="" referrerpolicy="no-referrer"></div><span dir="auto">${esc(a[0].source)}</span></div>`; }).join("");
}
// ---------- interactions ----------
function findItem(id) { return items.find((i) => i.id === id) || S.saved[id]; }
function like(id, el) {
  const i = findItem(id); if (!i) return;
  S.liked[id] = 1; save("liked", S.liked); bump(i, 0.6);
  const h = $(".heart", el); if (h) { h.classList.remove("go"); void h.offsetWidth; h.classList.add("go"); }
}
function bump(i, d) { S.w.topic[i.topic] = (S.w.topic[i.topic] || 0) + d; S.w.src[i.source] = (S.w.src[i.source] || 0) + d; save("w", S.w); }
let lastTap = 0, lastId = "";
$("#list").addEventListener("click", (e) => {
  const card = e.target.closest(".card"); if (!card) return; const id = card.dataset.id;
  if (e.target.closest(".dots")) return openSheet(id);
  const now = Date.now();
  if (lastId === id && now - lastTap < 320) { like(id, card); lastTap = 0; return; }
  lastTap = now; lastId = id;
  setTimeout(() => { if (lastTap === now) { const i = findItem(id); if (i) window.open(i.url, "_blank", "noopener"); } }, 330);
});
function openSheet(id) {
  const i = findItem(id), sh = $("#sheet"); const rated = S.rated[id] || 0; const sv = !!S.saved[id];
  const why = [`${t(i.topic)}`, i.source, (S.w.topic[i.topic] || 0) > 0 ? (S.lang === "he" ? "אהבת תכנים דומים" : "you liked similar") : "", i.alt?.length ? (S.lang === "he" ? "מכוסה בכמה מקורות" : "covered by several sources") : "", i.breaking ? (S.lang === "he" ? "מבזק" : "breaking") : ""].filter(Boolean).join(" · ");
  sh.innerHTML = `<div class="in"><div class="stars">${[1, 2, 3, 4, 5].map((n) => `<button data-star="${n}" style="border:0;padding:0">${n <= rated ? "★" : "☆"}</button>`).join("")}</div><div class="why"><b>${t("why")}</b><br>${esc(why)}</div><button data-a="save">🔖 ${sv ? t("unsave") : t("save")}</button><button data-a="mute7">🔕 ${t("mute7")}</button><button data-a="muteSrc">🚫 ${t("muteSrc")} (${esc(i.source)})</button><button data-a="block">✋ ${t("block")}</button><button data-a="hide">🙈 ${t("hide")}</button></div>`;
  sh.hidden = false; sh.dataset.id = id;
}
$("#sheet").addEventListener("click", (e) => {
  const sh = $("#sheet"), id = sh.dataset.id, i = findItem(id);
  if (e.target === sh) { sh.hidden = true; return; }
  const st = e.target.closest("[data-star]"); const a = e.target.closest("[data-a]")?.dataset.a;
  if (st) { const n = +st.dataset.star; S.rated[id] = n; save("rated", S.rated); bump(i, (n - 3) * 0.5); toast("★".repeat(n)); sh.hidden = true; render(); return; }
  if (a === "save") { if (S.saved[id]) delete S.saved[id]; else S.saved[id] = i; save("saved", S.saved); }
  if (a === "mute7") { S.muteTopic[i.topic] = Date.now() + 7 * 864e5; save("muteTopic", S.muteTopic); toast(t(i.topic) + " 🔕 7d"); }
  if (a === "muteSrc") { S.muteSrc[i.source] = 1; save("muteSrc", S.muteSrc); renderMuted(); }
  if (a === "block") { const k = prompt(t("block")); if (k) { S.neg.push(k.trim()); save("neg", S.neg); $("#neg").value = S.neg.join(","); pushPrefs(); } }
  if (a === "hide") { S.hidden[id] = 1; save("hidden", S.hidden); }
  if (a) { sh.hidden = true; render(); renderStories(); }
});
$("#chips").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (!b) return; topic = b.dataset.t; $$("#chips button").forEach((x) => x.classList.toggle("on", x === b)); render(); });
$("#dock").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (!b) return; view = b.dataset.v; $$("#dock button").forEach((x) => x.classList.toggle("on", x === b)); render(); renderStories(); window.scrollTo(0, 0); });
$("#searchBtn").onclick = () => { const b = $("#searchBar"); b.hidden = !b.hidden; if (!b.hidden) $("#q").focus(); else { qstr = ""; $("#q").value = ""; render(); } };
$("#q").oninput = (e) => { qstr = e.target.value.trim(); render(); };

// drawer
const openD = (o) => { $("#drawer").classList.toggle("open", o); $("#scrim").classList.toggle("on", o); };
$("#menuBtn").onclick = () => openD(true); $("#scrim").onclick = () => openD(false);
function renderMuted() { const m = [...Object.keys(S.muteSrc).map((k) => `<span class="pill" data-ms="${esc(k)}">${esc(k)} ✕</span>`), ...Object.entries(S.muteTopic).filter(([, v]) => v > Date.now()).map(([k]) => `<span class="pill">${t(k)} 🔕</span>`)]; $("#mutedList").innerHTML = m.join("") || "—"; }
$("#mutedList").onclick = (e) => { const k = e.target.dataset.ms; if (k) { delete S.muteSrc[k]; save("muteSrc", S.muteSrc); renderMuted(); render(); renderStories(); } };
$("#dark").onchange = (e) => { S.dark = e.target.checked; save("dark", S.dark); document.body.classList.toggle("dark", S.dark); };
$("#lang").onchange = (e) => { S.lang = e.target.value; save("lang", S.lang); applyLang(); render(); renderMuted(); };
const csv = (v) => v.split(",").map((x) => x.trim()).filter(Boolean);
$("#pos").onchange = (e) => { S.pos = csv(e.target.value); save("pos", S.pos); render(); };
$("#neg").onchange = (e) => { S.neg = csv(e.target.value); save("neg", S.neg); render(); renderStories(); pushPrefs(); };
$("#qs").onchange = $("#qe").onchange = () => { S.quiet = { start: $("#qs").value, end: $("#qe").value }; save("quiet", S.quiet); pushPrefs(); };
$("#clearCache").onclick = async () => { localStorage.removeItem("cf_cache"); localStorage.removeItem("cf_scache"); for (const k of await caches.keys()) await caches.delete(k); toast("OK"); };

// push
let myToken = load("token", null);
async function pushPrefs() {
  if (!myToken) return;
  try { await setDoc(doc(db, "tokens", myToken.slice(-40).replace(/[^\w-]/g, "_")), { token: myToken, alerts: S.alerts, quiet: S.quiet, negKeywords: S.neg, updated: Date.now() }); } catch (e) { console.warn(e); }
}
$("#alerts").onchange = async (e) => {
  S.alerts = e.target.checked; save("alerts", S.alerts);
  if (S.alerts && !myToken) {
    try {
      if (await Notification.requestPermission() !== "granted") throw new Error("denied");
      const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
      myToken = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg }); save("token", myToken);
    } catch (err) { S.alerts = false; e.target.checked = false; save("alerts", false); toast("Notifications unavailable"); return; }
  }
  pushPrefs();
};

// stories viewer
let sIdx = 0, sTimer = null, sList = [], sLiked = {};
function openStory(n) {
  sList = storyList().flat(); sIdx = n; $("#viewer").hidden = false; document.body.style.overflow = "hidden"; showStory();
}
function showStory() {
  const s = sList[sIdx]; if (!s) return closeStory(); S.seen[s.id] = 1; save("seen", S.seen);
  $("#vstage").innerHTML = `<iframe allow="autoplay; encrypted-media" src="https://www.youtube.com/embed/${s.videoId}?autoplay=1&mute=1&playsinline=1&controls=0&loop=1&playlist=${s.videoId}&modestbranding=1&rel=0&enablejsapi=1&cc_load_policy=0&iv_load_policy=3&fs=0&disablekb=1"></iframe>`;
  $("#vbar").innerHTML = sList.map((_, n) => `<i class="${n < sIdx ? "d" : n === sIdx ? "a" : ""}"><b></b></i>`).join("");
  $("#vhead").textContent = s.source + " · " + ago(s.ts); $("#vlike").textContent = S.liked[s.id] ? "♥" : "♡";
  const caps = s.captions?.length ? s.captions : [s.title]; let c = 0; clearInterval(sTimer);
  const put = () => { $("#vcap").innerHTML = `<span dir="auto">${esc(caps[c % caps.length])}</span>`; c++; }; put(); sTimer = setInterval(put, 2600);
  clearTimeout(showStory.t); showStory.t = setTimeout(() => nextStory(1), 12000);
}
function nextStory(d) { sIdx += d; if (sIdx < 0) sIdx = 0; clearTimeout(showStory.t); showStory(); }
function closeStory() { clearInterval(sTimer); clearTimeout(showStory.t); $("#vstage").innerHTML = ""; $("#viewer").hidden = true; document.body.style.overflow = ""; renderStories(); }
$("#stories").onclick = (e) => { const s = e.target.closest(".st"); if (s) openStory(+s.dataset.n); };
let y0 = 0, x0 = 0, t0 = 0;
$("#vtap").addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); }, { passive: true });
$("#vtap").addEventListener("touchend", (e) => {
  const dy = e.changedTouches[0].clientY - y0, dx = e.changedTouches[0].clientX - x0;
  if (dy < -70 && Math.abs(dx) < 80) { const s = sList[sIdx]; window.open(s.articleUrl || s.url, "_blank", "noopener"); return; }
  if (dy > 90) return closeStory();
  if (Math.abs(dx) < 15 && Math.abs(dy) < 15) { const w = innerWidth, left = e.changedTouches[0].clientX < w / 3; nextStory(S.lang === "he" ? (left ? 1 : -1) : (left ? -1 : 1)); }
});
$("#vtap").addEventListener("click", (e) => { if (e.pointerType === "mouse") { const left = e.clientX < innerWidth / 3; nextStory(left ? -1 : 1); } });
$("#vtap").addEventListener("dblclick", () => { const s = sList[sIdx]; S.liked[s.id] = 1; save("liked", S.liked); bump(s, 0.6); $("#vlike").textContent = "♥"; });
$("#vlike").onclick = () => { const s = sList[sIdx]; S.liked[s.id] = 1; save("liked", S.liked); bump(s, 0.6); $("#vlike").textContent = "♥"; };
$("#vwhy").onclick = () => { const s = sList[sIdx]; toast(`${t(s.topic)} · ${s.source}`); };
$("#vsound").onclick = () => { const f = $("#vstage iframe"); f?.contentWindow.postMessage(JSON.stringify({ event: "command", func: "unMute", args: [] }), "*"); };
document.addEventListener("keydown", (e) => { if ($("#viewer").hidden) return; if (e.key === "Escape") closeStory(); if (e.key === "ArrowRight") nextStory(1); if (e.key === "ArrowLeft") nextStory(-1); });

// scroll: hide dock on scroll down, show on scroll up; infinite scroll
let ly = 0;
addEventListener("scroll", () => { const y = scrollY; const down = y > ly + 6, up = y < ly - 6; if (down && y > 120) { $("#dock").classList.add("hide"); $("#top").classList.add("hide"); } else if (up) { $("#dock").classList.remove("hide"); $("#top").classList.remove("hide"); } ly = y; }, { passive: true });
new IntersectionObserver(async (en) => { if (en[0].isIntersecting && view === "home" && !busy) { await fetchPage(false); render(); } }, { rootMargin: "800px" }).observe($("#sentinel"));
// pull to refresh
let py = 0, pulling = false;
addEventListener("touchstart", (e) => { if (scrollY === 0 && $("#viewer").hidden) { py = e.touches[0].clientY; pulling = true; } }, { passive: true });
addEventListener("touchmove", (e) => { if (pulling) $("#ptr").style.height = Math.min(60, Math.max(0, (e.touches[0].clientY - py) / 2)) + "px"; }, { passive: true });
addEventListener("touchend", async () => { if (!pulling) return; pulling = false; const h = parseInt($("#ptr").style.height) || 0; $("#ptr").style.height = "0"; if (h > 40) { await Promise.all([fetchPage(true), fetchStories()]); render(); renderStories(); toast("✓"); } });

// boot
document.body.classList.toggle("dark", S.dark); $("#dark").checked = S.dark; $("#lang").value = S.lang; $("#alerts").checked = S.alerts;
$("#qs").value = S.quiet.start; $("#qe").value = S.quiet.end; $("#pos").value = S.pos.join(","); $("#neg").value = S.neg.join(",");
applyLang(); renderMuted(); render(); renderStories();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/firebase-messaging-sw.js").catch(() => {});
(async () => { await Promise.all([fetchPage(true), fetchStories()]); render(); renderStories(); })();
setInterval(async () => { if (!document.hidden && view === "home" && scrollY < 50) { await fetchPage(true); render(); } }, 120000);
