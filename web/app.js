import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getFirestore, collection, query, orderBy, limit, startAfter, getDocs, doc, setDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { getMessaging, getToken } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging.js";
import { renderLearn, dueCount, initLearn } from "./learn.js?v=6";
import { renderFacts } from "./facts.js?v=2";

const CFG = {apiKey:"AIzaSyCzPn1qcA3LIbDjEdNYV2lRB5K6bZ7MwrI",authDomain:"clearfeed-hai.firebaseapp.com",projectId:"clearfeed-hai",storageBucket:"clearfeed-hai.firebasestorage.app",messagingSenderId:"589310998288",appId:"1:589310998288:web:2a7c2839043943fff89795"};
const VAPID = "BEFanTHREbH8NGxXRSytSU00QY9ZALuN-nIFSMNhRaBXG4AcO0bsObR2K4UAiaoSJN7yecCVi2OeokN1b0Zc9Q0";
const app = initializeApp(CFG), db = getFirestore(app);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------------- icons (from the design canvas) ---------------- */
const sv = (body, { w = 24, sw = 2, fill = "none", extra = "" } = {}) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="${fill}" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;
const I = {
  menu: (rtl) => sv(`<path d="${rtl ? "M4 7h16M4 12h16M9 17h11" : "M4 7h16M4 12h16M4 17h11"}"/>`, { w: 26, sw: 2.2 }),
  search: () => sv(`<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/>`, { sw: 2.2 }),
  home: (w = 22) => sv(`<path d="M4 11l8-7 8 7v9H4z"/>`, { w, sw: 2.2 }),
  learn: (w = 24) => sv(`<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v5c0 1.5 2.2 3 5 3s5-1.5 5-3v-5"/>`, { w }),
  facts: (w = 24) => sv(`<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>`, { w }),
  saved: (w = 24, filled) => sv(`<path d="M7 4h10v16l-5-4-5 4z"/>`, { w, fill: filled ? "currentColor" : "none" }),
  filters: () => sv(`<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>`),
  bellOff: (w = 24) => sv(`<path d="M6 8a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 19a2 2 0 0 0 4 0M4 4l16 16"/>`, { w }),
  bell: (w = 24) => sv(`<path d="M6 8a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 19a2 2 0 0 0 4 0"/>`, { w }),
  gear: () => sv(`<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>`),
  moon: () => sv(`<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>`),
  globe: () => sv(`<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>`),
  info: (w = 22) => sv(`<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>`, { w, sw: w < 20 ? 2.2 : 2 }),
  ban: () => sv(`<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>`, { w: 22 }),
  block: () => sv(`<path d="M4 6h16M4 12h10M4 18h6M17 15l5 5M22 15l-5 5"/>`, { w: 22 }),
  dots: (w = 20) => `<svg width="${w}" height="${w}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="12" cy="5" r="1.8"/><circle cx="12" cy="12" r="1.8"/><circle cx="12" cy="19" r="1.8"/></svg>`,
  star: (on) => `<svg width="34" height="34" viewBox="0 0 24 24" fill="${on ? "var(--star)" : "none"}" stroke="${on ? "var(--star)" : "var(--starOff)"}" stroke-width="${on ? 1.5 : 1.8}" stroke-linejoin="round" aria-hidden="true"><polygon points="12,3 14.8,9 21,9.6 16.3,13.8 17.8,20 12,16.8 6.2,20 7.7,13.8 3,9.6 9.2,9"/></svg>`,
  sound: (on) => sv(on ? `<path d="M4 9v6h4l5 4V5L8 9zM17 9a4 4 0 0 1 0 6"/>` : `<path d="M4 9v6h4l5 4V5L8 9zM17 9l4 6M21 9l-4 6"/>`, { sw: 2.2 }),
  close: () => sv(`<path d="M6 6l12 12M18 6L6 18"/>`, { sw: 2.4 }),
  heart: (filled, w = 24) => sv(`<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>`, { w, sw: 2.2, fill: filled ? "currentColor" : "none" }),
  share: (w = 22) => sv(`<path d="M12 16V4M7 9l5-5 5 5M5 14v5h14v-5"/>`, { w, sw: 2.2 }),
  up: () => sv(`<path d="M6 14l6-6 6 6"/><path d="M6 20l6-6 6 6" opacity=".5"/>`, { w: 30, sw: 2.8 }),
  x: () => sv(`<path d="M7 7l10 10M17 7L7 17"/>`, { w: 16, sw: 2.4 }),
  chevL: () => sv(`<path d="M15 6l-6 6 6 6"/>`, { sw: 2.6 }),
  chevR: () => sv(`<path d="M9 6l6 6-6 6"/>`, { sw: 2.6 }),
  refresh: () => sv(`<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/>`, { w: 22, sw: 2.6 }),
  news: () => sv(`<rect x="3" y="5" width="14" height="15" rx="2"/><path d="M17 9h3v9a2 2 0 0 1-2 2M7 9h6M7 13h6M7 17h4"/>`),
  play: () => sv(`<rect x="3" y="5" width="18" height="14" rx="4"/><path d="M10 9l5 3-5 3z" fill="currentColor"/>`, { w: 20 }),
  // topic glyphs for illustration fallback
  t_israel: () => sv(`<path d="M12 3l3 5.2h6L18 13.5l3 5.2h-6L12 24l-3-5.3H3l3-5.2-3-5.3h6z" transform="scale(.9) translate(1.3 0)"/>`, { w: 64, sw: 1.6 }),
  t_world: () => sv(`<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>`, { w: 64, sw: 1.6 }),
  t_markets: () => sv(`<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/><path d="M3 9l6-4 6 5 6-6"/>`, { w: 64, sw: 1.6 }),
  t_politics: () => sv(`<path d="M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-6 10 6z"/>`, { w: 64, sw: 1.6 }),
  t_tech: () => sv(`<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M10 3v4M14 3v4M10 17v4M14 17v4M3 10h4M3 14h4M17 10h4M17 14h4"/>`, { w: 64, sw: 1.6 }),
  t_science: () => sv(`<circle cx="12" cy="12" r="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)"/>`, { w: 64, sw: 1.6 }),
  t_sports: () => sv(`<circle cx="12" cy="12" r="9"/><path d="M12 7l4 3-1.5 5h-5L8 10z"/><path d="M12 3v4M21 10l-5 0M18 19l-3.5-4M6 19l3.5-4M3 10h5"/>`, { w: 64, sw: 1.6 }),
};

/* ---------------- i18n ---------------- */
const T = {
  en: {all:"All",israel:"Israel",world:"World",markets:"Economy",politics:"Politics",tech:"Tech",science:"Science",sports:"Sports",
    home:"Home",learn:"Learn",facts:"Facts",saved:"Saved",filters:"Topics and filters",muted:"Muted",alerts:"Alerts and quiet hours",settings:"Settings",dark:"Dark mode",lang:"Language",
    profSub:"English · reading Hebrew + English",search:"Search stories…",menu:"Open menu",
    rateQ:"How relevant is this story to you?",rl:["","Not for me","Meh","Okay","Relevant","Must-read"],why:"Why am I seeing this?",mute7:(t)=>`Mute «${t}» for 7 days`,muteSrc:(s)=>`Mute the source «${s}»`,block:"Block a keyword…",save:"Save",unsave:"Saved ✓",share:"Share",hide:"Hide",
    sources:(n)=>`${n} sources`,also:(n)=>`Also covered by ${n} more`,ago:{m:"min ago",h:"h",d:"d"},breaking:"BREAKING",video:"VIDEO",moreIn:(t)=>`More in ${t}`,stories:(n)=>`${n} stories`,
    swipe:"Swipe up to read the story",nothing:"Nothing here yet",savedEmpty:"Stories you save will wait for you here — even offline.",soonLearn:"Lessons are coming in the next phase.",soonFacts:"Daily facts are coming in the next phase.",
    topicsT:"Topics and filters",topicsS:"Stories with words you want get a boost. Stories with blocked words never show up.",posL:"Words I want more of",negL:"Words to block",add:"Add",
    mutedT:"Muted",mutedS:"Topics come back automatically after 7 days.",noneMuted:"Nothing is muted.",until:"until",
    alertsT:"Alerts and quiet hours",alertsS:"Breaking news only. No alerts during quiet hours.",alertsOn:"Breaking alerts",from:"From",to:"To",
    settingsT:"Settings",clear:"Clear offline cache",done:"Done",sources:"News sources",sourcesS:"Turn off any site or channel you don't want to see.",sitesH:"News sites",chansH:"Video channels (stories)",heL:"Hebrew",enL:"English",
    whyR:{topic:(t)=>`You follow ${t}`,liked:"You liked similar stories",src:(s)=>`From ${s}, a source you rate well`,multi:"Covered by several sources",brk:"It's breaking news",kw:(k)=>`Matches your keyword «${k}»`,fresh:"It's one of the newest stories"},
    rated:"Thanks — your feed will adapt",mutedToast:"Muted for 7 days",hidden:"Hidden",blocked:"Blocked",copied:"Link copied",notif:"Notifications aren't available here"},
  he: {all:"הכול",israel:"ישראל",world:"עולם",markets:"כלכלה",politics:"פוליטיקה",tech:"טכנולוגיה",science:"מדע",sports:"ספורט",
    home:"בית",learn:"למידה",facts:"עובדות",saved:"שמורים",filters:"נושאים ומסננים",muted:"מושתקים",alerts:"התראות ושעות שקט",settings:"הגדרות",dark:"מצב כהה",lang:"שפה",
    profSub:"עברית · קורא עברית + אנגלית",search:"חיפוש כתבות…",menu:"פתיחת תפריט",
    rateQ:"עד כמה הכתבה רלוונטית לך?",rl:["","לא בשבילי","פחות","בסדר","רלוונטי","חובה"],why:"למה אני רואה את זה?",mute7:(t)=>`השתק נושא «${t}» ל־7 ימים`,muteSrc:(s)=>`השתק את המקור «${s}»`,block:"חסום מילת מפתח…",save:"שמור",unsave:"נשמר ✓",share:"שתף",hide:"הסתר",
    sources:(n)=>`${n} מקורות`,also:(n)=>`מופיע גם ב־${n} מקורות נוספים`,ago:{m:"דק׳",h:"שע׳",d:"ימים"},breaking:"מבזק",video:"וידאו",moreIn:(t)=>`עוד ב${t}`,stories:(n)=>`${n} כתבות`,
    swipe:"החלק למעלה לקריאת הכתבה",nothing:"אין כאן כלום עדיין",savedEmpty:"כתבות ששמרת יחכו לך כאן — גם בלי אינטרנט.",soonLearn:"השיעורים מגיעים בשלב הבא.",soonFacts:"העובדות היומיות מגיעות בשלב הבא.",
    topicsT:"נושאים ומסננים",topicsS:"כתבות עם מילים שאתה רוצה מקבלות עדיפות. כתבות עם מילים חסומות לא יופיעו בכלל.",posL:"מילים שאני רוצה יותר",negL:"מילים לחסימה",add:"הוסף",
    mutedT:"מושתקים",mutedS:"נושאים חוזרים אוטומטית אחרי 7 ימים.",noneMuted:"אין כרגע שום דבר מושתק.",until:"עד",
    alertsT:"התראות ושעות שקט",alertsS:"רק מבזקים. בשעות השקט לא יישלחו התראות.",alertsOn:"התראות מבזק",from:"מ־",to:"עד",
    settingsT:"הגדרות",clear:"ניקוי זיכרון אופליין",done:"סיום",sources:"מקורות חדשות",sourcesS:"כבה כל אתר או ערוץ שאתה לא רוצה לראות.",sitesH:"אתרי חדשות",chansH:"ערוצי וידאו (סטורי)",heL:"עברית",enL:"אנגלית",
    whyR:{topic:(t)=>`אתה עוקב אחרי ${t}`,liked:"אהבת כתבות דומות",src:(s)=>`מ־${s}, מקור שדירגת גבוה`,multi:"מכוסה בכמה מקורות",brk:"זה מבזק",kw:(k)=>`תואם למילת המפתח «${k}»`,fresh:"אחת הכתבות הכי חדשות"},
    rated:"תודה — הפיד יתאים את עצמו",mutedToast:"הושתק ל־7 ימים",hidden:"הוסתר",blocked:"נחסם",copied:"הקישור הועתק",notif:"התראות לא זמינות כאן"}
};
const TOPICS = ["all","israel","world","markets","politics","tech","science","sports"];
// topic pill colors [light bg, light fg, dark bg, dark fg] + illustration tint
const TC = {
  israel:  ["#DBEAFE","#1D4ED8","#1E3A8A","#BFDBFE","#2563EB"],
  world:   ["#CCFBF1","#0F766E","#134E4A","#99F6E4","#0F766E"],
  markets: ["#D1FAE5","#047857","#134E4A","#99F6E4","#059669"],
  politics:["#EDE9FE","#6D28D9","#2E1065","#DDD6FE","#7C3AED"],
  tech:    ["#FEF3C7","#B45309","#451A03","#FDE68A","#D97706"],
  science: ["#E0E7FF","#4338CA","#1E2440","#C7D2FE","#4F46E5"],
  sports:  ["#FDE8D4","#9A3412","#431407","#FED7AA","#EA580C"],
};
const AVC = ["#0F766E","#B45309","#312E81","#9A3412","#14B8A6","#7C3AED","#BE185D","#1D4ED8","#047857","#C2410C"];

/* ---------------- state ---------------- */
const load = (k, d) => { try { return JSON.parse(localStorage.getItem("cf_" + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem("cf_" + k, JSON.stringify(v)); } catch {} };
const S = { lang: load("lang", "he"), dark: load("dark", false), pos: load("pos", []), neg: load("neg", []), liked: load("liked", {}), saved: load("saved", {}), rated: load("rated", {}), hidden: load("hidden", {}), muteTopic: load("muteTopic", {}), muteSrc: load("muteSrc", {}), w: load("w", { topic: {}, src: {} }), seen: load("seen", {}), quiet: load("quiet", { start: "23:00", end: "07:00" }), alerts: load("alerts", false), sound: false };
const L = () => T[S.lang];
let items = load("cache", []), stories = load("scache", []), cursor = null, busy = false, done = false, topic = "all", view = "home", qstr = "";

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const tName = (k) => L()[k] || k;
const hash = (s) => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const initials = (s) => { const w = String(s).replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/); return (w.length > 1 ? w[0][0] + w[1][0] : (w[0] || "?").slice(0, 2)).toUpperCase(); };
const avatar = (src, cls = "") => `<span class="av ${cls}" style="background:${AVC[hash(src) % AVC.length]}">${esc(initials(src))}</span>`;
const pill = (tp) => { const c = TC[tp] || TC.world; return `<span class="tpill" style="background:${S.dark ? c[2] : c[0]};color:${S.dark ? c[3] : c[1]}">${esc(tName(tp))}</span>`; };
const tColor = (tp) => { const c = TC[tp] || TC.world; return S.dark ? c[3] : c[1]; };
const ago = (ts) => { const a = L().ago, m = Math.max(1, (Date.now() - ts) / 60000 | 0); return m < 60 ? `${m} ${a.m}` : m < 1440 ? `${m / 60 | 0} ${a.h}` : `${m / 1440 | 0} ${a.d}`; };
const ph = (tp) => { const c = TC[tp] || TC.world; return `<div class="ph" style="width:100%;height:100%;background:linear-gradient(135deg,${c[4]},${c[4]}99);color:#fff">${(I["t_" + tp] || I.t_world)()}</div>`; };
const img = (i, cls = "") => `<img class="${cls}" loading="lazy" decoding="async" src="${esc(i.image || i.fb || "")}" data-fb="${esc(i.fb && i.fb !== i.image ? i.fb : "")}" alt="" referrerpolicy="no-referrer" onerror="window.__imgFail(this)">`;
window.__imgFail = (el) => { const fb = el.dataset.fb; if (fb) { el.dataset.fb = ""; el.src = fb; return; } const card = el.closest("[data-id]"); if (card) card.remove(); };

function toast(m) { const e = $("#toast"); e.textContent = m; e.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove("on"), 1900); }

/* ---------------- data ---------------- */
let fetchChain = Promise.resolve();
function fetchPage(reset) { const run = fetchChain.then(() => fetchPage1(reset)); fetchChain = run.catch(() => {}); return run; } // serialized: no races between refresh and paging
async function fetchPage1(reset) {
  if (done && !reset) return; busy = true;
  try {
    if (reset) { cursor = null; done = false; }
    const base = [collection(db, "items"), orderBy("ts", "desc")];
    const snap = await getDocs(cursor ? query(...base, startAfter(cursor), limit(60)) : query(...base, limit(60)));
    done = snap.size < 60;
    if (snap.size) cursor = snap.docs[snap.docs.length - 1];
    const got = snap.docs.map((d) => ({ id: d.id, ...d.data() })).map((i) => (i.image || !i.fb ? i : { ...i, image: i.fb }));
    if (reset) { const ids = new Set(got.map((g) => g.id)); items = got.concat(items.filter((i) => !ids.has(i.id) && Date.now() - i.ts < 7 * 864e5)); }
    else { const ids = new Set(items.map((i) => i.id)); items = items.concat(got.filter((g) => !ids.has(g.id))); }
    cleanImages();
    save("cache", items.slice(0, 150));
  } catch (e) { console.warn(e); }
  busy = false;
}
// the fetcher gives every story a real photo plus a backup photo (fb); use the backup if the main one is missing
function cleanImages() { items.forEach((i) => { if (!i.image && i.fb) i.image = i.fb; }); }
let SOURCES = load("sources", null);
async function fetchSources() { try { const s = await getDocs(query(collection(db, "meta"), limit(5))); const d = s.docs.find((x) => x.id === "sources"); if (d) { SOURCES = d.data(); save("sources", SOURCES); } } catch (e) { console.warn(e); } }
async function fetchTop() {
  try { const s = await getDocs(query(collection(db, "meta"), limit(5))); const d = s.docs.find((x) => x.id === "top"); if (!d) return;
    const top = (d.data().items || []).map((i) => (i.image || !i.fb ? i : { ...i, image: i.fb }));
    const byId = new Map(items.map((i) => [i.id, i])); for (const t of top) byId.set(t.id, { ...(byId.get(t.id) || {}), ...t });
    items = [...byId.values()].sort((a, b) => b.ts - a.ts);
  } catch (e) { console.warn(e); }
}
// search looks back 3 days, not just what's loaded
let deepLoaded = false;
async function loadDeep() { if (deepLoaded) return; deepLoaded = true; let g = 0; while (!done && g++ < 15 && items.length && Date.now() - items[items.length - 1].ts < 72 * 3600e3) await fetchPage(false); }
async function fetchStories() {
  try { const s = await getDocs(query(collection(db, "stories"), orderBy("ts", "desc"), limit(60))); stories = s.docs.map((d) => ({ id: d.id, ...d.data() })); save("scache", stories); } catch (e) { console.warn(e); }
}

/* ---------------- ranking ---------------- */
const textOf = (i) => (i.title + " " + (i.summary || "")).toLowerCase();
// Hebrew mode: everything in Hebrew, except world news which may be in English
const normSrc = (s) => String(s).toLowerCase().replace(/וידאו|video|english|news/g, "").replace(/[^\p{L}\p{N}]/gu, "");
function isMuted(src) { const a = normSrc(src); if (!a) return !!S.muteSrc[src]; return Object.keys(S.muteSrc).some((m) => { const b = normSrc(m); return b && (a.startsWith(b) || b.startsWith(a)); }); }
// apply a block/mute immediately to everything already on screen
function applyFilters() { $$("#list [data-id]").forEach((el) => { const i = findItem(el.dataset.id); if (i && !visible(i)) { const sec = el.closest(".sec"); el.remove(); if (sec && !sec.querySelector("[data-id]")) sec.remove(); } }); seq = seq.filter(visible); renderStories(); renderDrawer(); }
const langOk = (x) => S.lang !== "he" || x.lang === "he" || x.topic === "world";
function visible(i) {
  if (S.hidden[i.id] || !langOk(i) || !(i.image || i.fb)) return false; // no photo → not shown (the fetcher fills photos in within minutes)
  if (S.muteTopic[i.topic] > Date.now() || isMuted(i.source)) return false;
  const h = textOf(i);
  if (S.neg.some((k) => k && h.includes(k.toLowerCase()))) return false;
  if (topic !== "all" && i.topic !== topic) return false;
  if (qstr && !h.includes(qstr.toLowerCase())) return false;
  return true;
}
const IMP = load("imp", {}); let jitter = {};
// new since your last refresh → top; already seen on screen → sinks hard; plenty of shuffle so every refresh looks different
let lastVisit = load("lastVisit", 0), thisVisit = Date.now();
function score(i) {
  const age = (Date.now() - i.ts) / 3600e3;
  const imp = Math.min(10, i.importance || 1);
  let s = imp * 1.8 - age * (imp >= 5 ? 0.12 : 0.3) + (S.w.topic[i.topic] || 0) + (S.w.src[i.source] || 0);
  if (S.pos.some((k) => k && textOf(i).includes(k.toLowerCase()))) s += 4;
  if (i.image) s += 0.5;
  if (S.rated[i.id]) s -= 4;
  if (i.ts > lastVisit && lastVisit) s += 6;
  const seen = IMP[i.id] || 0; if (seen) s -= 5 + seen * 3;
  s += jitter[i.id] ?? (jitter[i.id] = Math.random() * 4);
  return s;
}
function markVisit() { lastVisit = thisVisit; thisVisit = Date.now(); save("lastVisit", lastVisit); }
const impObs = new IntersectionObserver((en) => {
  for (const e of en) {
    const el = e.target;
    if (e.isIntersecting) el._t = setTimeout(() => { const id = el.dataset.id; IMP[id] = (IMP[id] || 0) + 1; impObs.unobserve(el); saveImp(); }, 900);
    else clearTimeout(el._t);
  }
}, { threshold: 0.6 });
let impT; function saveImp() { clearTimeout(impT); impT = setTimeout(() => { const keys = Object.keys(IMP); if (keys.length > 3000) keys.slice(0, keys.length - 2500).forEach((k) => delete IMP[k]); save("imp", IMP); }, 1500); }

/* ---------------- cards ---------------- */
const dotsBtn = () => `<button class="dots" data-act="menu" aria-label="${esc(L().why)}">${I.dots()}</button>`;
const heartEl = () => `<div class="heart">${I.heart(true, 96)}</div><div class="likemark">${I.heart(true, 16)}</div>`;
const lk = (i) => (S.liked[i.id] ? " liked" : "");

function heroCard(i) {
  const badge = i.breaking ? `<div class="breaking"><i></i>${L().breaking}</div>` : `<div class="toppill">${esc(tName(i.topic))}</div>`;
  return `<article class="card hero${lk(i)}" data-id="${i.id}">${img(i, "im")}<div class="scrim"></div>
    <div class="tr">${badge}<button class="dots" data-act="menu">${I.dots()}</button></div>
    <div class="txt"><div class="meta" dir="auto">${esc(i.source)} · ${ago(i.ts)}</div><h2 dir="auto">${esc(i.title)}</h2>${i.summary ? `<p dir="auto" class="clamp2">${esc(i.summary)}</p>` : ""}</div>${heartEl()}</article>`;
}
function compactCard(i) {
  return `<article class="card compact${lk(i)}" data-id="${i.id}"><div class="thumb">${img(i)}</div>
    <div class="b"><div class="meta"><span style="color:${tColor(i.topic)};font-weight:700">${esc(tName(i.topic))}</span> · <span class="src" dir="auto">${esc(i.source)}</span> · <span>${ago(i.ts)}</span></div>
    <h2 dir="auto" class="clamp3">${esc(i.title)}</h2></div>${dotsBtn()}${heartEl()}</article>`;
}
function stdCard(i) {
  return `<article class="card std${lk(i)}" data-id="${i.id}">
    <div class="hdr">${avatar(i.source)}<b dir="auto">${esc(i.source)}</b><span class="t">· ${ago(i.ts)}</span><span class="sp"></span>${i.breaking ? `<div class="breaking" style="height:24px"><i></i>${L().breaking}</div>` : pill(i.topic)}${dotsBtn()}</div>
    <div class="pic">${img(i)}</div>
    <h2 dir="auto">${esc(i.title)}</h2>${i.summary ? `<p dir="auto" class="clamp3">${esc(i.summary)}</p>` : ""}
    ${i.alt?.length ? `<div class="also">${L().also(i.alt.length)}</div>` : ""}${heartEl()}</article>`;
}
function illusCard(i) {
  const c = TC[i.topic] || TC.world;
  return `<article class="card illus${lk(i)}" data-id="${i.id}"><div class="art" style="background:${S.dark ? c[2] : c[0]};color:${c[4]}">${(I["t_" + i.topic] || I.t_world)()}${dotsBtn()}</div>
    <div class="bd"><div class="hdr">${avatar(i.source, "s")}<b dir="auto">${esc(i.source)}</b><span class="t">· ${ago(i.ts)}</span></div>
    <h2 dir="auto">${esc(i.title)}</h2>${i.summary ? `<p dir="auto" class="clamp3">${esc(i.summary)}</p>` : ""}</div>${heartEl()}</article>`;
}
function carousel(list, tp) {
  const c = TC[tp] || TC.world;
  return `<section class="sec"><div class="sech"><div class="h">${esc(L().moreIn(tName(tp)))}</div><div class="pill" style="background:var(--brandSoft);color:var(--brand)">${L().stories(list.length)}</div></div>
    <div class="car">${list.map((i) => `<article class="card cc${lk(i)}" data-id="${i.id}"><div class="pic">${img(i)}</div><div class="bd"><div class="m" dir="auto">${esc(i.source)} · ${ago(i.ts)}</div><h3 dir="auto" class="clamp2">${esc(i.title)}</h3></div>${heartEl()}</article>`).join("")}</div></section>`;
}
function grid(list, tp) {
  const c = TC[tp] || TC.world;
  return `<section class="sec"><div class="sech"><div class="h">${esc(L().moreIn(tName(tp)))}</div><div class="pill" style="background:${S.dark ? c[2] : c[0]};color:${S.dark ? c[3] : c[1]}">${esc(tName(tp))}</div></div>
    <div class="grid">${list.map((i) => `<div class="gc" data-id="${i.id}">${img(i)}<div class="gt clamp3" dir="auto">${esc(i.title)}</div></div>`).join("")}</div></section>`;
}
function empty(icon, text) { return `<div class="empty">${icon}${esc(text)}</div>`; }

/* endless feed: ranked sequence, appended in chunks; when it runs out we page Firestore, then recycle least-seen stories */
let seq = [], seqPos = 0, posN = 0, used = new Set(), recent = [];
function rankSeq(list) { return list.sort((a, b) => score(b) - score(a)); }
function render() {
  const root = $("#list"); root.onclick = null;
  if (view === "saved") {
    document.body.classList.remove("facts-mode");
    const s = Object.values(S.saved).sort((a, b) => b.ts - a.ts);
    root.innerHTML = s.length ? s.map(stdCard).join("") : empty(I.saved(40), L().savedEmpty); return;
  }
  document.body.classList.remove("facts-mode");
  if (view === "learn") { renderLearn(root, learnCtx); return; }
  document.body.classList.toggle("facts-mode", view === "facts");
  if (view === "facts") { renderFacts(root, factsCtx); return; }
  jitter = {}; seq = rankSeq(items.filter(visible)); seqPos = 0; posN = 0; used = new Set(); recent = [];
  root.innerHTML = "";
  if (!seq.length) { root.innerHTML = empty(I.search(), busy ? "…" : L().nothing); if (!done) more(); return; }
  appendChunk(22);
  if (seq.length < 30 && !done) more();
}
function appendChunk(n) {
  const root = $("#list"); let html = "", c = 0;
  const take = (pred, k) => { const out = []; for (let j = seqPos; j < seq.length && out.length < k; j++) { const x = seq[j]; if (!used.has(x.id) && pred(x)) out.push(x); } return out; };
  while (c < n && seqPos < seq.length) {
    const i = seq[seqPos++]; if (used.has(i.id)) continue;
    const pos = posN++; c++;
    const mark = (x) => { used.add(x.id); recent.push(x.id); };
    if ((pos === 0 || (i.breaking && pos < 8)) && i.image) { mark(i); html += heroCard(i); continue; }
    if (pos % 9 === 5) { const g = take((x) => x.topic === i.topic && x.image && x.id !== i.id, 5); if (g.length >= 2) { const grp = [i.image ? i : null, ...g].filter(Boolean); grp.forEach(mark); html += carousel(grp, i.topic); continue; } }
    if (pos % 11 === 8 && i.image) { const g = take((x) => x.topic === i.topic && x.image && x.id !== i.id, 2); if (g.length === 2) { const grp = [i, ...g]; grp.forEach(mark); html += grid(grp, i.topic); continue; } }
    mark(i);
    if (pos % 3 === 0 || (i.importance || 1) >= 3) html += stdCard(i);
    else html += compactCard(i);
  }
  if (recent.length > 400) recent = recent.slice(-200);
  root.insertAdjacentHTML("beforeend", html);
  $$("#list [data-id]:not([data-o])").forEach((el) => { el.dataset.o = 1; impObs.observe(el); });
}
let moreBusy = false;
async function more() {
  if (moreBusy || view !== "home") return; moreBusy = true;
  try {
    let guard = 0;
    while (seq.length - seqPos < 14 && !done && guard++ < 6) {
      const before = new Set(items.map((i) => i.id));
      await fetchPage(false);
      const fresh = items.filter((i) => !before.has(i.id) && visible(i));
      seq.push(...rankSeq(fresh));
    }
    if (seq.length - seqPos < 14) { // recycle: never hit an end
      const avoid = new Set(recent.slice(-60));
      const pool = items.filter((i) => visible(i) && !avoid.has(i.id));
      pool.forEach((i) => (jitter[i.id] = Math.random() * 6));
      pool.sort((a, b) => (IMP[a.id] || 0) - (IMP[b.id] || 0) || score(b) - score(a));
      used = new Set(avoid); seq.push(...pool);
    }
    if (!$("#list .card, #list .sec, #list .gc")) $("#list").innerHTML = "";
    appendChunk(16);
  } finally { moreBusy = false; }
}

/* ---------------- stories tray ---------------- */
function storyGroups() {
  const s = stories.filter((x) => !isMuted(x.source) && langOk(x) && !S.neg.some((k) => k && x.title.toLowerCase().includes(k.toLowerCase())));
  const g = new Map(); for (const x of s) { if (!g.has(x.source)) g.set(x.source, []); g.get(x.source).push(x); }
  return [...g.values()].map((a) => a.sort((p, q) => q.ts - p.ts))
    .sort((a, b) => (a.every((x) => S.seen[x.id]) - b.every((x) => S.seen[x.id])) || b[0].ts - a[0].ts);
}
function renderStories() {
  const el = $("#stories"); const g = storyGroups(); let n = 0;
  el.style.display = g.length && view === "home" && !qstr ? "flex" : "none";
  el.innerHTML = g.map((a) => { const f = a.findIndex((x) => !S.seen[x.id]); const start = n + Math.max(0, f); n += a.length;
    return `<div class="st ${f < 0 ? "seen" : ""}" role="listitem" data-n="${start}"><div class="ring"><div class="in"><img src="${esc(a[0].thumb)}" alt="" referrerpolicy="no-referrer"></div></div><div class="lbl" dir="auto">${esc(a[0].source)}</div></div>`; }).join("");
  el.scrollLeft = 0;
}

/* ---------------- chrome: chips, dock, drawer ---------------- */
function renderChrome() {
  const rtl = S.lang === "he";
  document.documentElement.lang = S.lang; document.documentElement.dir = rtl ? "rtl" : "ltr"; document.body.dir = rtl ? "rtl" : "ltr";
  document.body.classList.toggle("dark", S.dark);
  $('meta[name=theme-color]').content = S.dark ? "#0E1116" : "#F3F4F6";
  $("#menuBtn").innerHTML = I.menu(rtl); $("#menuBtn").setAttribute("aria-label", L().menu);
  $("#searchBtn").innerHTML = I.search(); $("#searchBtn").setAttribute("aria-label", L().search);
  $("#q").placeholder = L().search;
  $("#chips").innerHTML = TOPICS.map((k) => `<button data-t="${k}" class="${k === topic ? "on" : ""}">${esc(tName(k))}</button>`).join("");
  const D = [["home", I.home(22)], ["learn", I.learn()], ["facts", I.facts()], ["saved", I.saved()]];
  const due = dueCount();
  $("#dock").innerHTML = D.map(([k, ic]) => `<button data-v="${k}" class="${view === k ? "on" : ""}" aria-label="${esc(L()[k])}">${ic}<span>${esc(L()[k])}</span>${k === "learn" && due && view !== "learn" ? `<i class="dot"></i>` : ""}</button>`).join("");
  renderDrawer();
}
function renderDrawer() {
  const m = Object.keys(S.muteSrc).length + Object.values(S.muteTopic).filter((v) => v > Date.now()).length;
  const nav = [["home", I.home(24)], ["learn", I.learn()], ["facts", I.facts()], ["saved", I.saved()]];
  $("#drawer").innerHTML = `
    <div class="prof"><div class="pa">H</div><div><div class="n">Hai</div><div class="s">${esc(L().profSub)}</div></div></div>
    <div class="dv"></div>
    <nav class="dnav">${nav.map(([k, ic]) => `<button data-v="${k}" class="${view === k ? "on" : ""}">${ic}${esc(L()[k])}${k === "saved" && Object.keys(S.saved).length ? `<span class="aux">${Object.keys(S.saved).length}</span>` : ""}${k === "learn" && dueCount() ? `<span class="badge">${dueCount()}</span>` : ""}</button>`).join("")}</nav>
    <div class="dv" style="margin:4px 24px"></div>
    <nav class="dnav">
      <button data-sheet="sources">${I.news()}${esc(L().sources)}${Object.keys(S.muteSrc).length ? `<span class="aux">${Object.keys(S.muteSrc).length} ✕</span>` : ""}</button>
      <button data-sheet="filters">${I.filters()}${esc(L().filters)}</button>
      <button data-sheet="muted">${I.bellOff()}${esc(L().muted)}${m ? `<span class="aux">${m}</span>` : ""}</button>
      <button data-sheet="alerts">${I.bell()}${esc(L().alerts)}<span class="aux" dir="ltr">${S.quiet.start}–${S.quiet.end}</span></button>
      <button data-sheet="settings">${I.gear()}${esc(L().settings)}</button>
    </nav>
    <div class="dfoot">
      <div class="drow"><div class="l">${I.moon()}${esc(L().dark)}</div><button class="switch" role="switch" id="darkSw" aria-checked="${S.dark}" aria-label="${esc(L().dark)}"><i></i></button></div>
      <div class="drow"><div class="l">${I.globe()}${esc(L().lang)}</div><div class="seg"><button data-lang="en" class="${S.lang === "en" ? "on" : ""}">EN</button><button data-lang="he" class="${S.lang === "he" ? "on" : ""}">עב</button></div></div>
    </div>`;
}
const openDrawer = (o) => { $("#drawer").classList.toggle("open", o); $("#scrim").classList.toggle("on", o); };
$("#menuBtn").onclick = () => { renderDrawer(); openDrawer(true); };
$("#scrim").onclick = () => openDrawer(false);
$("#drawer").addEventListener("click", (e) => {
  const v = e.target.closest("[data-v]"); if (v) { setView(v.dataset.v); openDrawer(false); return; }
  const sh = e.target.closest("[data-sheet]"); if (sh) { openDrawer(false); setTimeout(() => openSettingsSheet(sh.dataset.sheet), 180); return; }
  if (e.target.closest("#darkSw")) { S.dark = !S.dark; save("dark", S.dark); renderChrome(); render(); return; }
  const lg = e.target.closest("[data-lang]"); if (lg) { S.lang = lg.dataset.lang; save("lang", S.lang); renderChrome(); render(); renderStories(); }
});
function setView(v) { view = v; renderChrome(); render(); renderStories(); window.scrollTo({ top: 0 }); }
$("#dock").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (b) setView(b.dataset.v); });
$("#chips").addEventListener("click", (e) => { const b = e.target.closest("[data-t]"); if (!b) return; topic = b.dataset.t; $$("#chips button").forEach((x) => x.classList.toggle("on", x === b)); b.scrollIntoView({ inline: "center", behavior: "smooth", block: "nearest" }); render(); window.scrollTo({ top: 0 }); });
$("#searchBtn").onclick = () => { const b = $("#searchBar"); b.hidden = !b.hidden; if (!b.hidden) $("#q").focus(); else { qstr = ""; $("#q").value = ""; render(); renderStories(); } };
let qT; $("#q").oninput = (e) => { qstr = e.target.value.trim(); render(); renderStories(); clearTimeout(qT); if (qstr && !deepLoaded) qT = setTimeout(async () => { await loadDeep(); if (qstr) render(); }, 300); };

/* ---------------- sheets ---------------- */
function openSheet(html) { $("#sheet").innerHTML = `<div class="handle"></div>` + html; $("#sheetWrap").hidden = false; }
function closeSheet() { const was = !$("#sheetWrap").hidden; $("#sheetWrap").hidden = true; if (was && view === "home") applyFilters(); }
$("#sheetScrim").onclick = () => { closeSheet(); if (view === "home") { render(); renderStories(); } };
let sheetY = 0;
$("#sheet").addEventListener("touchstart", (e) => { sheetY = e.touches[0].clientY; }, { passive: true });
$("#sheet").addEventListener("touchend", (e) => { if (e.changedTouches[0].clientY - sheetY > 90 && $("#sheet").scrollTop <= 0) closeSheet(); });

function findItem(id) { return items.find((i) => i.id === id) || S.saved[id]; }
function whyReasons(i) {
  const W = L().whyR, r = [];
  if (i.breaking) r.push(W.brk);
  const kw = S.pos.find((k) => k && textOf(i).includes(k.toLowerCase())); if (kw) r.push(W.kw(kw));
  if ((S.w.topic[i.topic] || 0) > 0.5) r.push(W.liked); else r.push(W.topic(tName(i.topic)));
  if ((S.w.src[i.source] || 0) > 0.5) r.push(W.src(i.source));
  if (i.alt?.length) r.push(W.multi);
  if (Date.now() - i.ts < 2 * 3600e3) r.push(W.fresh);
  return r.join(" · ");
}
function openCardSheet(id) {
  const i = findItem(id); if (!i) return;
  const rated = S.rated[id] || 0, sv2 = !!S.saved[id];
  openSheet(`
    <div class="sq">${esc(L().rateQ)}</div>
    <div class="stars">${[1, 2, 3, 4, 5].map((n) => `<button data-star="${n}" aria-label="${n}/5">${I.star(n <= rated)}</button>`).join("")}<div class="lab" id="rlab">${rated ? `${rated} · ${L().rl[rated]}` : ""}</div></div>
    <div class="sdiv"></div>
    <button class="srow" data-a="why">${I.info()}${esc(L().why)}</button><div class="why" id="whyText" hidden>${esc(whyReasons(i))}</div>
    <button class="srow" data-a="mute7">${I.bellOff(22)}${esc(L().mute7(tName(i.topic)))}</button>
    <button class="srow" data-a="muteSrc">${I.ban()}<span dir="auto">${esc(L().muteSrc(i.source))}</span></button>
    <button class="srow" data-a="block">${I.block()}${esc(L().block)}</button>
    <div id="blockBox" style="display:none;gap:8px;margin:4px 0 8px"><div class="field" style="flex:1;margin:0"><input id="blockIn" dir="auto"></div><div class="pbtns" style="margin:0"><button class="pri" data-a="blockGo" style="padding:0 20px">${esc(L().add)}</button></div></div>
    <div class="pbtns"><button data-a="save">${esc(sv2 ? L().unsave : L().save)}</button><button data-a="share">${esc(L().share)}</button><button data-a="hide">${esc(L().hide)}</button></div>`);
  $("#sheet").dataset.id = id;
}
$("#sheet").addEventListener("click", async (e) => {
  const id = $("#sheet").dataset.id, i = findItem(id);
  const st = e.target.closest("[data-star]");
  if (st && i) {
    const n = +st.dataset.star; S.rated[id] = n; save("rated", S.rated); bump(i, (n - 3) * 0.5);
    $$("#sheet [data-star]").forEach((b, k) => (b.innerHTML = I.star(k < n))); $("#rlab").textContent = `${n} · ${L().rl[n]}`;
    setTimeout(() => { closeSheet(); toast(L().rated); render(); }, 450); return;
  }
  const a = e.target.closest("[data-a]")?.dataset.a; if (!a) return;
  if (a === "why") { const w = $("#whyText"); w.hidden = !w.hidden; return; }
  if (a === "block") { const b = $("#blockBox"); b.style.display = "flex"; $("#blockIn").focus(); return; }
  if (a === "blockGo") { const k = $("#blockIn").value.trim(); if (k) { S.neg.push(k); save("neg", S.neg); pushPrefs(); toast(`${L().blocked}: ${k}`); } }
  if (a === "mute7") { S.muteTopic[i.topic] = Date.now() + 7 * 864e5; save("muteTopic", S.muteTopic); applyFilters(); toast(L().mutedToast); }
  if (a === "muteSrc") { S.muteSrc[i.source] = 1; save("muteSrc", S.muteSrc); applyFilters(); toast(L().mutedToast.replace(/ ?(ל־)?7.*|for 7 days/, "")); }
  if (a === "save") { if (S.saved[id]) delete S.saved[id]; else S.saved[id] = i; save("saved", S.saved); }
  if (a === "share") { try { if (navigator.share) await navigator.share({ title: i.title, url: i.url }); else { await navigator.clipboard.writeText(i.url); toast(L().copied); } } catch {} }
  if (a === "hide") { S.hidden[id] = 1; save("hidden", S.hidden); applyFilters(); toast(L().hidden); }
  closeSheet(); render(); renderStories();
});

function tagList(arr, key) { return `<div class="tags">${arr.map((k, n) => `<span class="tag" dir="auto">${esc(k)}<button data-rm="${key}:${n}" aria-label="remove">${I.x()}</button></span>`).join("")}</div>`; }
function openSettingsSheet(kind) {
  $("#sheet").dataset.id = "";
  if (kind === "filters") openSheet(`<div class="sh">${esc(L().topicsT)}</div><div class="ssub">${esc(L().topicsS)}</div>
    <div class="field"><label>${esc(L().posL)}</label><div style="display:flex;gap:8px"><input id="posIn" dir="auto" style="flex:1"><div class="pbtns" style="margin:0"><button class="pri" data-kw="pos" style="padding:0 20px">${esc(L().add)}</button></div></div></div>${tagList(S.pos, "pos")}
    <div class="field" style="margin-top:18px"><label>${esc(L().negL)}</label><div style="display:flex;gap:8px"><input id="negIn" dir="auto" style="flex:1"><div class="pbtns" style="margin:0"><button class="pri" data-kw="neg" style="padding:0 20px">${esc(L().add)}</button></div></div></div>${tagList(S.neg, "neg")}
    <div class="pbtns" style="margin-top:20px"><button data-close>${esc(L().done)}</button></div>`);
  if (kind === "muted") {
    const rows = [...Object.entries(S.muteTopic).filter(([, v]) => v > Date.now()).map(([k, v]) => `<span class="tag">${esc(tName(k))} · ${esc(L().until)} ${new Date(v).toLocaleDateString(S.lang === "he" ? "he-IL" : "en-GB", { day: "numeric", month: "short" })}<button data-unmute="t:${k}">${I.x()}</button></span>`),
      ...Object.keys(S.muteSrc).map((k) => `<span class="tag" dir="auto">${esc(k)}<button data-unmute="s:${esc(k)}">${I.x()}</button></span>`)];
    openSheet(`<div class="sh">${esc(L().mutedT)}</div><div class="ssub">${esc(L().mutedS)}</div>${rows.length ? `<div class="tags">${rows.join("")}</div>` : `<div class="ssub">${esc(L().noneMuted)}</div>`}<div class="pbtns" style="margin-top:20px"><button data-close>${esc(L().done)}</button></div>`);
  }
  if (kind === "alerts") openSheet(`<div class="sh">${esc(L().alertsT)}</div><div class="ssub">${esc(L().alertsS)}</div>
    <div class="drow" style="margin-bottom:16px"><div class="l">${I.bell()}${esc(L().alertsOn)}</div><button class="switch" role="switch" id="alertSw" aria-checked="${S.alerts}"><i></i></button></div>
    <div class="times"><div class="field"><label>${esc(L().from)}</label><input type="time" id="qs" value="${S.quiet.start}"></div><div class="field"><label>${esc(L().to)}</label><input type="time" id="qe" value="${S.quiet.end}"></div></div>
    <div class="pbtns"><button class="pri" data-saveq>${esc(L().done)}</button></div>`);
  if (kind === "sources") {
    let list = SOURCES?.list;
    if (!list) { const m = new Map(); items.forEach((i) => m.set(i.source, { name: i.source, lang: i.lang, type: "rss" })); stories.forEach((x) => m.set(x.source, { name: x.source, lang: x.lang, type: "yt" })); list = [...m.values()]; }
    const row = (x) => `<div class="drow srcrow"><div class="l" dir="auto">${x.type === "yt" ? I.play() : avatar(x.name, "s")}<span>${esc(x.name)}</span><span class="lg">${x.lang === "he" ? "עב" : "EN"}</span></div><button class="switch" role="switch" data-src="${esc(x.name)}" aria-checked="${!isMuted(x.name)}"><i></i></button></div>`;
    const sortL = (a, b) => (a.lang === S.lang ? -1 : 0) - (b.lang === S.lang ? -1 : 0) || a.name.localeCompare(b.name);
    const rss = list.filter((x) => x.type !== "yt").sort(sortL), yt = list.filter((x) => x.type === "yt").sort(sortL);
    openSheet(`<div class="sh">${esc(L().sources)}</div><div class="ssub">${esc(L().sourcesS)}</div>
      <div class="sq">${esc(L().sitesH)}</div><div class="srclist">${rss.map(row).join("")}</div>
      <div class="sq" style="margin-top:16px">${esc(L().chansH)}</div><div class="srclist">${yt.map(row).join("")}</div>
      <div class="pbtns" style="margin-top:18px"><button data-close>${esc(L().done)}</button></div>`);
  }
  if (kind === "settings") openSheet(`<div class="sh">${esc(L().settingsT)}</div>
    <button class="srow" data-clear>${I.block()}${esc(L().clear)}</button>
    <div class="ssub" style="margin-top:12px">Clearfeed · v1</div><div class="pbtns"><button data-close>${esc(L().done)}</button></div>`);
}
$("#sheet").addEventListener("click", async (e) => {
  if (e.target.closest("[data-close]")) { closeSheet(); render(); renderStories(); return; }
  const sw = e.target.closest("[data-src]");
  if (sw) { const n = sw.dataset.src; if (S.muteSrc[n]) delete S.muteSrc[n]; else S.muteSrc[n] = 1; save("muteSrc", S.muteSrc); $$("#sheet [data-src]").forEach((b) => b.setAttribute("aria-checked", !isMuted(b.dataset.src))); applyFilters(); if (!S.muteSrc[n]) render(); return; }
  const kw = e.target.closest("[data-kw]");
  if (kw) { const k = kw.dataset.kw, inp = $(`#${k}In`), v = inp.value.trim(); if (v) { S[k].push(v); save(k, S[k]); if (k === "neg") pushPrefs(); render(); renderStories(); openSettingsSheet("filters"); } return; }
  const rm = e.target.closest("[data-rm]");
  if (rm) { const [k, n] = rm.dataset.rm.split(":"); S[k].splice(+n, 1); save(k, S[k]); if (k === "neg") pushPrefs(); render(); renderStories(); openSettingsSheet("filters"); return; }
  const um = e.target.closest("[data-unmute]");
  if (um) { const [t, k] = um.dataset.unmute.split(/:(.*)/); if (t === "t") delete S.muteTopic[k]; else delete S.muteSrc[k]; save("muteTopic", S.muteTopic); save("muteSrc", S.muteSrc); render(); renderStories(); openSettingsSheet("muted"); return; }
  if (e.target.closest("#alertSw")) { await toggleAlerts(); $("#alertSw").setAttribute("aria-checked", S.alerts); return; }
  if (e.target.closest("[data-saveq]")) { S.quiet = { start: $("#qs").value, end: $("#qe").value }; save("quiet", S.quiet); pushPrefs(); closeSheet(); return; }
  if (e.target.closest("[data-clear]")) { localStorage.removeItem("cf_cache"); localStorage.removeItem("cf_scache"); for (const k of await caches.keys()) await caches.delete(k); toast("✓"); closeSheet(); }
});
$("#sheet").addEventListener("keydown", (e) => { if (e.key === "Enter") { const b = e.target.id === "posIn" ? "[data-kw=pos]" : e.target.id === "negIn" ? "[data-kw=neg]" : e.target.id === "blockIn" ? "[data-a=blockGo]" : null; if (b) $(b).click(); } });

/* ---------------- card interactions ---------------- */
function bump(i, d) { S.w.topic[i.topic] = (S.w.topic[i.topic] || 0) + d; S.w.src[i.source] = (S.w.src[i.source] || 0) + d; save("w", S.w); }
function like(id, el) {
  const i = findItem(id); if (!i) return;
  if (!S.liked[id]) { S.liked[id] = 1; save("liked", S.liked); bump(i, 0.6); }
  el.classList.add("liked");
  const h = $(".heart", el); if (h) { h.classList.remove("go"); void h.offsetWidth; h.classList.add("go"); }
  navigator.vibrate?.(12);
}
let lastTap = 0, lastId = "";
$("#list").addEventListener("click", (e) => {
  const card = e.target.closest("[data-id]"); if (!card) return; const id = card.dataset.id;
  if (e.target.closest("[data-act=menu]")) { e.stopPropagation(); return openCardSheet(id); }
  const now = Date.now();
  if (lastId === id && now - lastTap < 320) { like(id, card); lastTap = 0; return; }
  lastTap = now; lastId = id;
  setTimeout(() => { if (lastTap === now) { const i = findItem(id); if (i) window.open(i.url, "_blank", "noopener"); } }, 330);
});
$("#list").addEventListener("contextmenu", (e) => { const c = e.target.closest("[data-id]"); if (c) { e.preventDefault(); openCardSheet(c.dataset.id); } });

/* ---------------- push ---------------- */
let myToken = load("token", null);
async function pushPrefs() {
  if (!myToken) return;
  try { await setDoc(doc(db, "tokens", myToken.slice(-40).replace(/[^\w-]/g, "_")), { token: myToken, alerts: S.alerts, quiet: S.quiet, negKeywords: S.neg, updated: Date.now() }); } catch (e) { console.warn(e); }
}
async function toggleAlerts() {
  S.alerts = !S.alerts;
  if (S.alerts && !myToken) {
    try {
      if (await Notification.requestPermission() !== "granted") throw new Error("denied");
      const reg = await navigator.serviceWorker.register("/firebase-messaging-sw.js");
      myToken = await getToken(getMessaging(app), { vapidKey: VAPID, serviceWorkerRegistration: reg }); save("token", myToken);
    } catch { S.alerts = false; toast(L().notif); }
  }
  save("alerts", S.alerts); pushPrefs();
}

/* ---------------- stories viewer (YouTube IFrame API, single player) ---------------- */
let sIdx = 0, sList = [], YTP = null, ytReady = null, failT = null, endT = null, holding = false, holdT = null;
function loadYT() {
  if (ytReady) return ytReady;
  ytReady = new Promise((res) => { if (window.YT?.Player) return res(); window.onYouTubeIframeAPIReady = res; const s = document.createElement("script"); s.src = "https://www.youtube.com/iframe_api"; document.head.appendChild(s); });
  return ytReady;
}
loadYT(); // warm up early so the first story starts fast
function sizeFrame() { const f = $("#ytp"); if (!f) return; const W = innerWidth, H = innerHeight; const w = Math.max(W, H * 9 / 16); f.style.width = w + "px"; f.style.height = w * 16 / 9 + 140 + "px"; }
async function openStory(n) {
  sList = storyGroups().flat(); sIdx = n; $("#viewer").hidden = false; document.body.style.overflow = "hidden";
  $("#vstage").innerHTML = `<img id="vthumb" alt="" referrerpolicy="no-referrer"><div id="ytp"></div>`;
  paintStory();
  await loadYT();
  const s = sList[sIdx]; if (!s || $("#viewer").hidden) return;
  YTP = new YT.Player("ytp", {
    videoId: s.videoId,
    playerVars: { autoplay: 1, mute: 1, controls: 0, playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, cc_load_policy: 0, fs: 0, disablekb: 1 },
    events: { onReady: (e) => { sizeFrame(); e.target.mute(); if (S.sound) e.target.unMute(); e.target.playVideo(); }, onStateChange: onYT, onError: () => nextStory(1) },
  });
  sizeFrame();
}
function paintStory() {
  const s = sList[sIdx]; if (!s) return closeStory();
  S.seen[s.id] = 1; save("seen", S.seen);
  const th = $("#vthumb"); if (th) { th.style.opacity = 1; th.src = s.thumb; }
  const grp = sList.filter((x) => x.source === s.source), gi = grp.indexOf(s);
  $("#vbar").innerHTML = grp.map((_, k) => `<span class="${k < gi ? "d" : k === gi ? "cur" : ""}"><i></i></span>`).join("");
  $("#vhead").innerHTML = `${avatar(s.source)}<div class="nm"><b dir="auto">${esc(s.source)}</b><span>${ago(s.ts)} · ${esc(tName(s.topic))}</span></div>
    <div class="acts"><button data-v="sound" aria-label="sound">${I.sound(S.sound)}</button><button data-v="open" aria-label="open">${I.dots(22)}</button><button data-v="close" aria-label="close">${I.close()}</button></div>`;
  $("#vbottom").innerHTML = `<div class="hint">${I.up()}<div>${esc(L().swipe)}</div></div>
    <div class="vrow"><button class="vwhy" data-v="why">${I.info(15)}${esc(L().why)}</button><div class="vbtns"><button data-v="like" class="${S.liked[s.id] ? "on" : ""}" aria-label="like">${I.heart(!!S.liked[s.id])}</button><button data-v="share" aria-label="share">${I.share()}</button></div></div>`;
  $("#vwhytext")?.remove();
  clearTimeout(failT); clearTimeout(endT);
  failT = setTimeout(() => nextStory(1), 9000); // never get stuck on a video that won't load
  // preload next thumbnail
  const nx = sList[sIdx + 1]; if (nx) { const im = new Image(); im.referrerPolicy = "no-referrer"; im.src = nx.thumb; }
}
function startBar(sec) {
  const cur = $("#vbar .cur"); if (!cur) return;
  cur.classList.remove("a"); void cur.offsetWidth; $("#vbar").style.setProperty("--dur", sec + "s"); cur.classList.add("a"); $("#vbar").classList.remove("paused");
}
function onYT(e) {
  if (e.data === 1) { // playing
    clearTimeout(failT); const th = $("#vthumb"); if (th) th.style.opacity = 0;
    const dur = YTP.getDuration?.() || 30, cur = YTP.getCurrentTime?.() || 0, left = Math.max(2, Math.min(90, dur - cur));
    if (!$("#vbar .cur.a")) startBar(left); else $("#vbar").classList.remove("paused");
    clearTimeout(endT); endT = setTimeout(() => nextStory(1), (left + 1.5) * 1000);
  } else if (e.data === 2 || e.data === 3) { $("#vbar").classList.add("paused"); clearTimeout(endT); }
  else if (e.data === 0) nextStory(1);
}
function nextStory(d) {
  sIdx += d; if (sIdx < 0) sIdx = 0;
  if (sIdx >= sList.length) return closeStory();
  paintStory();
  const s = sList[sIdx]; if (YTP?.loadVideoById) { YTP.loadVideoById(s.videoId); if (S.sound) YTP.unMute(); else YTP.mute(); }
}
function nextGroup(d) {
  const src = sList[sIdx]?.source; let k = sIdx;
  if (d > 0) { while (k < sList.length && sList[k].source === src) k++; if (k >= sList.length) return closeStory(); }
  else { while (k > 0 && sList[k - 1].source === src) k--; k--; if (k < 0) k = 0; const s2 = sList[k]?.source; while (k > 0 && sList[k - 1].source === s2) k--; }
  sIdx = k - 0; nextStory(0);
}
function closeStory() { clearTimeout(failT); clearTimeout(endT); try { YTP?.destroy?.(); } catch {} YTP = null; $("#vstage").innerHTML = ""; $("#viewer").hidden = true; document.body.style.overflow = ""; renderStories(); }
function openArticle(s) { if (s) window.open(s.articleUrl || s.url, "_blank", "noopener"); }
function likeStory() { const s = sList[sIdx]; if (!s) return; S.liked[s.id] = 1; save("liked", S.liked); bump(s, 0.6); const lb = $("#viewer [data-v=like]"); if (lb) { lb.classList.add("on"); lb.innerHTML = I.heart(true); } navigator.vibrate?.(12); }
$("#stories").onclick = (e) => { const s = e.target.closest(".st"); if (s) openStory(+s.dataset.n); };
$("#viewer").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-v]"); if (!b) return; const s = sList[sIdx];
  const v = b.dataset.v;
  if (v === "close") return closeStory();
  if (v === "open") return openArticle(s);
  if (v === "sound") { S.sound = !S.sound; if (YTP) S.sound ? YTP.unMute() : YTP.mute(); b.innerHTML = I.sound(S.sound); return; }
  if (v === "like") return likeStory();
  if (v === "share") { try { if (navigator.share) await navigator.share({ title: s.title, url: s.url }); else { await navigator.clipboard.writeText(s.url); toast(L().copied); } } catch {} return; }
  if (v === "why") { const ex = $("#vwhytext"); if (ex) return ex.remove(); const d = document.createElement("div"); d.id = "vwhytext"; d.textContent = whyReasons(s); $("#viewer").appendChild(d); }
});
// gestures: tap left third = back, elsewhere = next (same physical sides in Hebrew and English, like Instagram);
// hold = pause, swipe up = open article, swipe down = close, swipe sideways = next/previous channel, double-tap = like
let y0 = 0, x0 = 0, t0 = 0, lastVTap = 0, tapT = null;
const vt = $("#vtap");
vt.addEventListener("touchstart", (e) => { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = Date.now(); holding = false; clearTimeout(holdT); holdT = setTimeout(() => { holding = true; YTP?.pauseVideo?.(); $("#vbar").classList.add("paused"); clearTimeout(endT); }, 260); }, { passive: true });
vt.addEventListener("touchmove", (e) => { if (Math.abs(e.touches[0].clientY - y0) > 12 || Math.abs(e.touches[0].clientX - x0) > 12) clearTimeout(holdT); }, { passive: true });
vt.addEventListener("touchend", (e) => {
  clearTimeout(holdT);
  if (holding) { holding = false; YTP?.playVideo?.(); return; }
  const x = e.changedTouches[0].clientX, dy = e.changedTouches[0].clientY - y0, dx = x - x0;
  if (dy < -70 && Math.abs(dx) < 90) return openArticle(sList[sIdx]);
  if (dy > 90 && Math.abs(dx) < 90) return closeStory();
  if (Math.abs(dx) > 70) return nextGroup(dx < 0 ? 1 : -1);
  if (Math.abs(dx) < 14 && Math.abs(dy) < 14) {
    const now = Date.now();
    if (now - lastVTap < 280) { clearTimeout(tapT); lastVTap = 0; return likeStory(); }
    lastVTap = now; const back = x < innerWidth / 3;
    clearTimeout(tapT); tapT = setTimeout(() => nextStory(back ? -1 : 1), 220);
  }
  e.preventDefault();
});
vt.addEventListener("click", (e) => { if (e.pointerType === "touch" || e.detail === 0) return; nextStory(e.clientX < innerWidth / 3 ? -1 : 1); });
vt.addEventListener("wheel", (e) => { if (e.deltaY < -40) openArticle(sList[sIdx]); }, { passive: true });
addEventListener("resize", sizeFrame);
document.addEventListener("keydown", (e) => { if ($("#viewer").hidden) { if (e.key === "Escape") { closeSheet(); openDrawer(false); } return; } if (e.key === "Escape") closeStory(); if (e.key === "ArrowRight") nextStory(1); if (e.key === "ArrowLeft") nextStory(-1); if (e.key === "ArrowUp") openArticle(sList[sIdx]); if (e.key === " ") { const p = YTP?.getPlayerState?.() === 1; p ? YTP.pauseVideo() : YTP?.playVideo(); } });

/* ---------------- scroll behaviour ---------------- */
let ly = 0;
addEventListener("scroll", () => {
  const y = scrollY, down = y > ly + 6, up = y < ly - 6;
  if (down && y > 140) ["#dock", "#top", "#chips"].forEach((s) => $(s).classList.add("hide"));
  else if (up || y < 60) ["#dock", "#top", "#chips"].forEach((s) => $(s).classList.remove("hide"));
  ly = y;
}, { passive: true });
new IntersectionObserver((en) => { if (en[0].isIntersecting && view === "home") more(); }, { rootMargin: "1400px" }).observe($("#sentinel"));
setInterval(() => { if (view === "home" && $("#viewer").hidden && document.documentElement.scrollHeight - scrollY - innerHeight < 1600) more(); }, 1500);

/* pull to refresh (own gesture; Chrome's native reload is disabled via overscroll-behavior) */
const PTR_MAX = 120, PTR_GO = 72; let py = 0, pd = 0, pulling = false, refreshing = false;
const ptr = $("#ptr");
function ptrSet(dist) { const k = Math.min(1, dist / PTR_GO); ptr.style.transform = `translate(-50%, ${Math.min(PTR_MAX, dist) - 56}px)`; ptr.style.opacity = Math.min(1, dist / 30); ptr.querySelector("svg").style.transform = `rotate(${k * 300}deg)`; ptr.classList.toggle("ready", dist >= PTR_GO); }
addEventListener("touchstart", (e) => { if (refreshing || scrollY > 0 || !$("#viewer").hidden || !$("#sheetWrap").hidden || $("#drawer").classList.contains("open") || (document.getElementById("lesson") && !document.getElementById("lesson").hidden)) return; py = e.touches[0].clientY; pd = 0; pulling = true; ptr.classList.remove("spin", "back"); }, { passive: true });
addEventListener("touchmove", (e) => { if (!pulling) return; const d = e.touches[0].clientY - py; if (d <= 0 || scrollY > 0) { pd = 0; ptrSet(0); return; } pd = d * 0.55; ptrSet(pd); }, { passive: true });
addEventListener("touchend", async () => {
  if (!pulling) return; pulling = false;
  if (pd < PTR_GO) { ptr.classList.add("back"); ptrSet(0); return; }
  refreshing = true; ptr.classList.add("spin"); ptr.style.transform = `translate(-50%, ${PTR_GO - 40}px)`;
  navigator.vibrate?.(8);
  await refreshAll();
  ptr.classList.remove("spin"); ptr.classList.add("back"); ptrSet(0); refreshing = false;
});
async function refreshAll() {
  markVisit();
  await Promise.all([fetchPage(true), fetchStories()]); await fetchTop();
  render(); renderStories(); window.scrollTo({ top: 0 });
}

/* ---------------- auto-update ---------------- */
const APP_V = "2026-12-02b";
async function checkUpdate() {
  try { const r = await fetch("/version.json?t=" + Date.now(), { cache: "no-store" }); const v = (await r.json()).v;
    if (v && v !== APP_V && !sessionStorage.getItem("cf_upd_" + v)) { sessionStorage.setItem("cf_upd_" + v, 1); const reg = await navigator.serviceWorker?.getRegistration(); await reg?.update(); for (const k of await caches.keys()) await caches.delete(k); location.reload(); }
  } catch {}
}
document.addEventListener("visibilitychange", () => { if (!document.hidden) checkUpdate(); });
setInterval(checkUpdate, 5 * 60e3); checkUpdate();

/* ---------------- boot ---------------- */
const factsCtx = { load, save, lang: () => S.lang, toast, openSheet, isActive: () => view === "facts", icon: (n, ...a) => (I[n] ? I[n](...a) : ""), saveItem: (o) => { S.saved[o.id] = o; save("saved", S.saved); } };
const learnCtx = { load, save, lang: () => S.lang, toast, icon: (n) => (I[n] ? I[n]() : ""), refresh: () => { renderChrome(); if (view === "learn") render(); } };
initLearn(learnCtx);
setTimeout(() => save("lastVisit", thisVisit), 8000); // next app open treats everything after now as new
renderChrome(); render(); renderStories();
if ("serviceWorker" in navigator) navigator.serviceWorker.register("/firebase-messaging-sw.js").catch(() => {});
(async () => { await Promise.all([fetchPage(true), fetchStories(), fetchSources()]); await fetchTop(); if (view === "home") render(); renderStories(); })();
setInterval(async () => { if (!document.hidden && view === "home" && scrollY < 50 && $("#sheetWrap").hidden && $("#viewer").hidden) { await Promise.all([fetchPage(true), fetchStories()]); await fetchTop(); render(); renderStories(); } }, 180000);
