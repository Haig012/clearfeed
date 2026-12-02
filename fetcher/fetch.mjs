import fs from "node:fs";
import { XMLParser } from "fast-xml-parser";
import admin from "firebase-admin";
import crypto from "node:crypto";

const SRC = JSON.parse(fs.readFileSync(new URL("./sources.json", import.meta.url)));
const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
admin.initializeApp({ credential: admin.credential.cert(sa) });
const db = admin.firestore();
const UA = { "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36", "Accept": "application/rss+xml,application/xml,text/xml,text/html;q=0.9,*/*;q=0.8", "Accept-Language": "he,en;q=0.8" };
const xml = new XMLParser({ ignoreAttributes: false, attributeNamePrefix: "@_", textNodeName: "#t", processEntities: false, htmlEntities: false });
const arr = (x) => (x == null ? [] : Array.isArray(x) ? x : [x]);
const txt = (x) => (x == null ? "" : typeof x === "object" ? x["#t"] ?? "" : String(x));
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", hellip: "…" };
const decode = (s) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1").replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => e[0] === "#" ? String.fromCodePoint(e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e.toLowerCase()] ?? m);
const strip = (h) => decode(decode(txt(h))).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
const id = (s) => crypto.createHash("sha1").update(s).digest("hex").slice(0, 20);
const log = (...a) => console.log(...a);

const BOT = { "User-Agent": "Mozilla/5.0 (compatible; ClearfeedReader/1.0; +https://github.com/Haig012/clearfeed)", "Accept": "application/rss+xml,application/xml,text/xml,*/*" };
async function get1(url, headers, ms, opts) {
  const c = new AbortController(); const t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { headers, signal: c.signal, redirect: "follow", ...opts }); } finally { clearTimeout(t); }
}
async function get(url, ms = 15000, opts = {}) {
  const r = await get1(url, UA, ms, opts);
  if (r.status === 403 || r.status === 429) return get1(url, BOT, ms, opts);
  return r;
}

function pickImage(it) {
  const m = arr(it["media:content"]).concat(arr(it["media:thumbnail"]));
  for (const x of m) if (x?.["@_url"] && !/\.(mp4|webm)/i.test(x["@_url"])) return x["@_url"];
  const e = arr(it.enclosure).find((x) => /image/.test(x?.["@_type"] || "") || /\.(jpe?g|png|webp)/i.test(x?.["@_url"] || ""));
  if (e) return e["@_url"];
  const html = txt(it["content:encoded"]) + txt(it.description);
  const mm = html.match(/<img[^>]+src=["']([^"']+)["']/i);
  return mm ? mm[1] : null;
}


/* ---------------- images: every item gets a real photo ---------------- */
async function pmap(arr, n, fn) { let i = 0; await Promise.all([...Array(Math.min(n, arr.length))].map(async () => { while (i < arr.length) { const k = i++; await fn(arr[k]); } })); }
const BADNAME = /logo|placeholder|default|blank|avatar|icon|sprite|spacer|1x1|pixel|share[-_]?image|og[-_]default|fallback/i;
const isBadImg = (u, state) => !u || !/^https?:/.test(u) || BADNAME.test(u.split("?")[0]) || (state.badImg || {})[u];
async function wjson(url) { try { const r = await get1(url, BOT, 10000); return r.ok ? await r.json() : null; } catch { return null; } }
function keywords(title, lang) {
  const words = title.replace(/[“”"״׳'`:,.;!?()\[\]|–—\-]/g, " ").split(/\s+/).filter(Boolean);
  const clean = words.map((w) => (lang === "he" ? w.replace(HEPRE, "") : w)).filter((w) => w.length > 2 && !STOP.has(w.toLowerCase()) && !/^\d+$/.test(w));
  if (lang === "en") { const proper = clean.filter((w, k) => k > 0 && /^[A-Z]/.test(w)); if (proper.length) return [...new Set([...proper, ...clean])].slice(0, 5); }
  return [...clean].sort((a, b) => b.length - a.length).slice(0, 5);
}
const BADPAGE = /flag|coat[_ ]of[_ ]arms|emblem|logo|לוגו|סמל|seal[_ ]of|map|מפה|locator|\.svg|\.png|\.gif/i;
// exact-title lookup: only names/places/things that literally appear in the headline (person, city, team, company…)
const HEPRE1 = /^[והבלמשכ](?=[\u05D0-\u05EA]{3,})/, HEPRE2 = /^(?:וכש|[ושכ][הבלמ]|מה)(?=[\u05D0-\u05EA]{3,})/;
async function wikiImage(title, lang) {
  const raw = title.replace(/[“”"״'`:,.;!?()\[\]|–—]/g, " ").replace(/\s-\s/g, " ").split(/\s+/).filter(Boolean);
  const vars = (w) => (lang === "he" ? [...new Set([w.replace(HEPRE1, ""), w.replace(HEPRE2, ""), w])] : [w]);
  const cands = []; const add = (t, pr) => { if (t && !cands.some((x) => x.t === t)) cands.push({ t, pr }); };
  for (let i = 0; i < raw.length - 1; i++) {
    const a = raw[i], b = raw[i + 1];
    if (STOP.has(a.toLowerCase()) || STOP.has(b.toLowerCase())) continue;
    if (lang === "en" && !(/^[A-Z]/.test(a) && /^[A-Z]/.test(b))) continue;
    for (const v of vars(a)) { add(`${v} ${b}`, 3); if (i + 2 < raw.length && (lang !== "en" || /^[A-Z]/.test(raw[i + 2]))) add(`${v} ${b} ${raw[i + 2]}`, 4); }
  }
  for (const [k, w] of raw.entries()) {
    if (lang === "en" && (k === 0 || !/^[A-Z]/.test(w))) continue;
    for (const n of vars(w)) { if (n.length < (lang === "he" ? 4 : 3) || STOP.has(n.toLowerCase())) continue; add(n, 1 + n.length / 100); }
  }
  if (!cands.length) return null;
  const host = lang === "he" ? "he.wikipedia.org" : "en.wikipedia.org";
  const j = await wjson(`https://${host}/w/api.php?action=query&format=json&redirects=1&prop=pageimages|pageprops&ppprop=disambiguation|wikibase_item&piprop=thumbnail|name&pithumbsize=900&titles=${encodeURIComponent(cands.slice(0, 50).map((x) => x.t).join("|"))}`);
  if (!j?.query?.pages) return null;
  const map = {}; for (const n of j.query.normalized || []) map[n.from] = n.to; for (const r of j.query.redirects || []) map[r.from] = r.to;
  const byTitle = {}; for (const pg of Object.values(j.query.pages)) byTitle[pg.title] = pg;
  const resolve = (t) => { let x = t; for (let k = 0; k < 3 && map[x]; k++) x = map[x]; return byTitle[x]; };
  const picks = [];
  for (const cd of cands.sort((a, b) => b.pr - a.pr)) {
    const pg = resolve(cd.t); const th = pg?.thumbnail;
    if (!pg || pg.missing !== undefined || pg.pageprops?.disambiguation !== undefined || !th?.source || !pg.pageprops?.wikibase_item) continue;
    if (BADPAGE.test(pg.pageimage || "") || BADPAGE.test(th.source) || th.width < 300) continue;
    if (!picks.some((x) => x.q === pg.pageprops.wikibase_item)) picks.push({ q: pg.pageprops.wikibase_item, src: th.source });
  }
  if (!picks.length) return null;
  const ok = await entities(picks.slice(0, 15).map((x) => x.q));
  if (!ok) return undefined; // Wikidata unavailable → try again next run
  const hit = picks.find((x) => ok.has(x.q));
  return hit ? hit.src : null;
}
// only real-world things: a person, a place (has coordinates), or an organization/team/company/band/event
const ORG = new Set(["Q43229","Q4830453","Q891723","Q783794","Q6881511","Q476028","Q13393265","Q7278","Q327333","Q2659904","Q7188","Q11691","Q22687","Q3918","Q875538","Q31855","Q215380","Q5741069","Q11032","Q1002697","Q41487","Q245065","Q15911314","Q17270000","Q484652","Q161726","Q1785733","Q1656682","Q645883","Q198","Q178561","Q2001676","Q1190554","Q167037","Q12973014","Q847017","Q1331793","Q18127","Q2085381"]);
// one SPARQL query per headline: which of these Wikidata items are people, places or organizations?
async function entities(qs) {
  const vals = qs.map((q) => "wd:" + q).join(" "), orgs = [...ORG].map((q) => "wd:" + q).join(" ");
  const sparql = `SELECT DISTINCT ?i WHERE { VALUES ?i { ${vals} } { ?i wdt:P31 wd:Q5 } UNION { ?i wdt:P625 [] } UNION { ?i wdt:P159 [] } UNION { VALUES ?c { ${orgs} } ?i wdt:P31 ?c } }`;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await get1("https://query.wikidata.org/sparql?format=json&query=" + encodeURIComponent(sparql), { "User-Agent": BOT["User-Agent"], Accept: "application/sparql-results+json" }, 15000);
      if (r.ok) { const j = await r.json(); return new Set(j.results.bindings.map((b) => b.i.value.split("/").pop())); }
      if (r.status !== 429 && r.status < 500) return null;
    } catch {}
    await new Promise((res) => setTimeout(res, 1500 * (attempt + 1)));
  }
  return null;
}
const THEMES = {
  police: [["Israel Police car", "police officers street"], ["משטרה", "שוטר", "שוטרים", "נעצר", "נעצרו", "חשוד", "חשודים", "כתב אישום", "רצח", "נרצח", "נרצחו", "ירי", "פשע", "עבריינ", "חקירה", "police", "arrested", "murder", "shooting", "suspect"]],
  court: [["Supreme Court of Israel building", "courtroom interior", "judge gavel"], ["בית המשפט", "בית משפט", "שופט", "שופטת", "גזר הדין", "גזר דין", "הורשע", "הורשעו", "מאסר", "עתירה", "בג\"ץ", "פרקליטות", "court", "judge", "sentenced", "convicted", "trial"]],
  military: [["Israel Defense Forces soldiers", "IDF Merkava tank", "military helicopter"], ["צה\"ל", "חיילים", "חייל", "לוחמים", "מלחמה", "תקיפה", "טיל", "רקטות", "יירוט", "חמאס", "חיזבאללה", "עזה", "לבנון", "חוסל", "IDF", "army", "military", "missile", "airstrike", "troops", "war"]],
  health: [["hospital corridor", "doctor stethoscope", "operating room surgeons"], ["בית חולים", "רופא", "רופאים", "מטופל", "מחלה", "בריאות", "חולים", "אשפוז", "נפש", "hospital", "doctor", "patients", "health", "disease"]],
  weather: [["rain storm city street", "thunderstorm clouds", "snow Jerusalem"], ["גשם", "סערה", "מזג האוויר", "שלג", "שרב", "הצפות", "weather", "storm", "rain", "heatwave", "flood"]],
  traffic: [["highway traffic Israel", "Ayalon Highway", "Israel Railways train"], ["תאונה", "תאונת", "כביש", "נהג", "רכב", "פקקים", "תחבורה", "רכבת", "accident", "traffic", "highway", "train"]],
  fire: [["firefighters fire hose", "forest fire smoke"], ["שריפה", "כבאים", "כבאות", "שרפה", "fire", "firefighters", "blaze"]],
  protest: [["protest crowd Tel Aviv", "demonstration signs crowd"], ["הפגנה", "מפגינים", "מחאה", "protest", "demonstrators", "rally"]],
  school: [["classroom students", "university lecture hall"], ["תלמידים", "בית ספר", "מורים", "חינוך", "סטודנטים", "אוניברסיט", "school", "students", "teachers", "education", "university"]],
  music: [["concert stage lights crowd", "singer microphone stage"], ["זמר", "זמרת", "להקה", "להקת", "הופעה", "שיר", "אלבום", "מוזיקה", "פסטיבל", "להיט", "singer", "band", "concert", "album", "music"]],
  tv: [["television studio cameras", "film set camera crew"], ["ריאליטי", "טלוויזיה", "סדרה", "תוכנית", "שחקן", "שחקנית", "סלבס", "television", "series", "actor", "actress", "celebrity"]],
  food: [["restaurant table food", "chef cooking kitchen", "market vegetables stall"], ["מסעדה", "מתכון", "אוכל", "שף", "בישול", "סופגניות", "restaurant", "recipe", "food", "chef"]],
  family: [["family walking park", "parents with children", "couple holding hands"], ["זוגית", "הורים", "ילדים", "משפחה", "הורות", "זוג", "נשים", "family", "parents", "children", "couple", "women"]],
  realestate: [["apartment buildings Tel Aviv", "construction crane building site"], ["דירה", "דירות", "נדל\"ן", "משכנתא", "שכירות", "בנייה", "קבלן", "אתר בנייה", "housing", "apartment", "real estate", "mortgage", "construction"]],
  aviation: [["airplane takeoff", "Ben Gurion Airport terminal"], ["טיסה", "טיסות", "נמל התעופה", "נתב\"ג", "אל על", "מטוס", "flight", "airline", "airport", "plane"]],
  energy: [["power plant", "solar panels field", "gas platform sea"], ["חשמל", "אנרגיה", "גז", "דלק", "energy", "electricity", "oil", "gas"]],
  history: [["World War II soldiers archive photo", "old black and white street photo"], ["מלחמת העולם", "היסטוריה", "שואה", "הנאצים", "history", "world war", "holocaust"]],
  religion: [["Western Wall prayer", "synagogue interior", "yeshiva students"], ["הרב ", "חרדים", "חרדי", "ישיבה", "דתי", "בית כנסת", "rabbi", "religious", "synagogue"]],
  tourism: [["beach tourists", "hotel pool resort"], ["חופש", "תיירות", "תיירים", "מלון", "חופשה", "חוף", "tourism", "tourists", "hotel", "vacation", "beach"]],
};
const themeOf = (c) => { const t = (c.title + " " + (c.summary || "").slice(0, 160)).toLowerCase(); let best = null, bs = 0; for (const [k, [, w]] of Object.entries(THEMES)) { const n = w.reduce((a, x) => a + (t.includes(x.toLowerCase()) ? 1 : 0), 0); if (n > bs) { bs = n; best = k; } } return best; };
const POOLQ = {
  israel: ["Jerusalem Old City", "Tel Aviv skyline", "Knesset building", "Haifa bay"],
  world: ["United Nations General Assembly hall", "city street crowd", "airport terminal travelers", "European Parliament"],
  markets: ["stock exchange trading floor", "Tel Aviv Stock Exchange", "banknotes money", "shopping supermarket"],
  politics: ["Knesset plenum", "parliament chamber", "press conference microphones", "ballot box election"],
  tech: ["data center servers", "circuit board macro", "smartphone in hand", "programmer laptop"],
  science: ["laboratory scientist", "telescope observatory night", "microscope laboratory", "space shuttle launch"],
  sports: ["football stadium crowd", "basketball game arena", "soccer match players", "tennis match"],
};
async function buildPool(state) {
  if (state.pool && state.poolV === 2 && Date.now() - (state.poolTs || 0) < 7 * 864e5) return;
  const pool = {};
  const all = { ...POOLQ, ...Object.fromEntries(Object.entries(THEMES).map(([k, [q]]) => ["th_" + k, q])) };
  for (const [tp, qs] of Object.entries(all)) {
    pool[tp] = [];
    for (const q of qs) {
      const j = await wjson(`https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=20&gsrsearch=${encodeURIComponent(q + " filetype:bitmap")}&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1000`);
      for (const pg of Object.values(j?.query?.pages || {})) { const ii = pg.imageinfo?.[0]; if (ii?.thumburl && ii.mime === "image/jpeg" && ii.width >= 900 && ii.height < ii.width * 1.1 && !BADPAGE.test(pg.title)) pool[tp].push(ii.thumburl); }
    }
    pool[tp] = [...new Set(pool[tp])].slice(0, 30);
    log("pool", tp, pool[tp].length);
  }
  if (Object.values(pool).some((a) => a.length)) { state.pool = pool; state.poolTs = Date.now(); state.poolV = 2; }
}
const poolPick = (state, topic, key, theme) => { const a = theme && state.pool?.["th_" + theme]?.length >= 3 ? state.pool["th_" + theme] : state.pool?.[topic]?.length ? state.pool[topic] : state.pool?.world || []; if (!a.length) return null; let h = 0; for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) | 0; return a[Math.abs(h) % a.length]; };

async function resolveImages(clusters, state) {
  state.badImg = state.badImg || {};
  // a photo reused by 3+ different stories is a logo/placeholder
  const cnt = {}; clusters.forEach((c) => c.image && (cnt[c.image] = (cnt[c.image] || 0) + 1));
  for (const [u, n] of Object.entries(cnt)) if (n >= 3) state.badImg[u] = 1;
  clusters.forEach((c) => { if ((c.imgSrc === "wiki" || c.imgSrc === "pool") && c.imgV !== 6) { c.wikiTried = 0; c.redo = 1; } });
  const need = clusters.filter((c) => isBadImg(c.image, state) || c.redo || (c.imgSrc === "pool" && !c.wikiTried)).sort((a, b) => b.ts - a.ts);
  const work = need.slice(0, 260); let og = 0, alt = 0, wiki = 0, pool = 0;
  await pmap(work, 5, async (c) => {
    const old = c.image; let img = null, src = null;
    if (!c.ogTried) { c.ogTried = 1; const o = await ogImage(c.url); if (o && !isBadImg(o, state) && !(cnt[o] >= 2)) { img = o; src = "og"; og++; } }
    if (!img) for (const a of c.alt || []) { const o = await ogImage(a.url); if (o && !isBadImg(o, state)) { img = o; src = "alt"; alt++; break; } }
    if (!img && !c.wikiTried) { const w = await wikiImage(c.title, c.lang); if (w !== undefined) { c.wikiTried = 1; c.imgV = 6; } if (w) { img = w; src = "wiki"; wiki++; } }
    if (!img && (isBadImg(old, state) || c.redo || old === undefined || c.imgSrc === "pool")) { img = poolPick(state, c.topic, c.id, themeOf(c)); src = "pool"; if (img) pool++; }
    delete c.redo;
    if (img && img !== old) { c.image = img; c.imgSrc = src; c._dirty = true; }
  });
  // every item also carries a backup photo in case its own image fails to load in the browser
  for (const c of clusters) { const fb = poolPick(state, c.topic, c.id + "fb", themeOf(c)); if (fb && c.fb !== fb) { c.fb = fb; c._dirty = true; } }
  log("images", { need: need.length, og, alt, wiki, pool });
}

async function ogImage(url) {
  try {
    const r = await get(url, 8000); if (!r.ok) return null;
    const h = (await r.text()).slice(0, 120000);
    const m = h.match(/<meta[^>]+property=["']og:image(?::url)?["'][^>]+content=["']([^"']+)["']/i) || h.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) || h.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);
    return m ? m[1].replace(/&amp;/g, "&") : null;
  } catch { return null; }
}

async function readRss(s) {
  const r = await get(s.url); if (!r.ok) throw new Error("HTTP " + r.status);
  const j = xml.parse(await r.text());
  const items = arr(j?.rss?.channel?.item).concat(arr(j?.feed?.entry)).slice(0, 25);
  return items.map((it) => {
    const link = typeof it.link === "object" ? (arr(it.link).find((l) => l["@_rel"] !== "self")?.["@_href"] ?? "") : txt(it.link);
    const title = strip(it.title);
    const date = new Date(txt(it.pubDate) || txt(it.published) || txt(it.updated) || Date.now());
    const o = { title, url: decode(link.trim()), summary: strip(it.description || it.summary || it["content:encoded"]).slice(0, 300), image: (pickImage(it) || "").replace(/&amp;/g, "&") || null, ts: isNaN(date) ? Date.now() : date.getTime(), source: s.name, lang: s.lang, topic: s.topic }; o.topic = classify(o, s); return o;
  }).filter((x) => x.title && x.url);
}

// ---- YouTube Shorts (vertical) ----
async function channelId(handle) {
  const r = await get(`https://www.youtube.com/@${handle}`); if (!r.ok) return null;
  const h = await r.text();
  return (h.match(/"externalId":"(UC[\w-]{22})"/) || h.match(/"channelId":"(UC[\w-]{22})"/) || h.match(/channel\/(UC[\w-]{22})/) || h.match(/channel_id=(UC[\w-]{22})/) || [])[1] || null;
}
async function isShort(vid) {
  try { const r = await get(`https://www.youtube.com/shorts/${vid}`, 8000, { redirect: "manual" }); return r.status === 200; } catch { return false; }
}
async function readShorts(s, cache = {}) {
  const cid = s.channelId || await channelId(s.handle); if (!cid) throw new Error("no channel id");
  const r = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`); if (!r.ok) throw new Error("HTTP " + r.status);
  const entries = arr(xml.parse(await r.text())?.feed?.entry).slice(0, 15);
  const out = [];
  for (const e of entries) {
    const vid = e["yt:videoId"]; if (!vid) continue;
    if (cache[vid] === undefined) cache[vid] = (await isShort(vid)) ? 1 : 0; else continue; // already handled earlier
    if (!cache[vid]) continue;
    out.push({ cid, videoId: vid, title: strip(e.title), summary: strip(e["media:group"]?.["media:description"]).slice(0, 200), thumb: `https://i.ytimg.com/vi/${vid}/hq720.jpg`, ts: new Date(e.published).getTime(), source: s.name, lang: s.lang, topic: s.topic, url: `https://www.youtube.com/shorts/${vid}` });
  }
  return out;
}

// caption phrases derived from the headline/summary (changes through the story)
function captions(title, summary) {
  const words = title.split(/\s+/); const chunks = []; let cur = [];
  for (const w of words) { cur.push(w); if (cur.join(" ").length > 22) { chunks.push(cur.join(" ")); cur = []; } }
  if (cur.length) chunks.push(cur.join(" "));
  const sent = summary.split(/(?<=[.!?])\s/)[0];
  if (sent && sent.length < 90 && sent !== title) chunks.push(sent);
  return chunks.slice(0, 5);
}

// ---- dedupe / scoring ----
function classify(f, src) {
  if (!src.general) return src.topic;
  const t = (f.title + " " + (f.summary || "").slice(0, 120)).toLowerCase(); let best = null, bs = 0;
  for (const [tp, words] of Object.entries(SRC.topicWords || {})) { const n = words.reduce((a, w) => a + (t.includes(w.toLowerCase()) ? 1 : 0), 0); if (n > bs) { bs = n; best = tp; } }
  if (best && best !== "israel" && (SRC.topicWords.israel || []).some((w) => t.includes(w)) && src.topic === "israel") return "israel";
  return best || src.topic;
}
const HEPRE = /^[והבלמשכ](?=[\u05D0-\u05EA]{3,})/;
const STOP = new Set("the a an of to in on for and or is are was were at by with from as that this it its את של על עם אל זה זו הוא היא אבל או גם כי לא".split(" "));
const toks = (t) => new Set(t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).map((w) => w.replace(HEPRE, "")).filter((w) => w.length > 2 && !STOP.has(w)));
const jacc = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };
const isBreaking = (t) => SRC.breakingWords.some((w) => t.toLowerCase().includes(w));

const STATE = process.env.STATE_FILE || ".state/state.json";
function loadState() { try { return JSON.parse(fs.readFileSync(STATE, "utf8")); } catch { return null; } }
function saveState(s) { fs.mkdirSync(STATE.replace(/\/[^/]+$/, ""), { recursive: true }); fs.writeFileSync(STATE, JSON.stringify(s)); }
async function commitAll(ops) { for (let i = 0; i < ops.length; i += 400) { const b = db.batch(); ops.slice(i, i + 400).forEach((f) => f(b)); await b.commit(); } }

async function main() {
  const since = Date.now() - 48 * 3600e3;
  let state = loadState();
  if (!state?.clusters) { // cache miss → one-time bootstrap from Firestore
    const snap = await db.collection("items").where("ts", ">", since).get();
    state = { clusters: snap.docs.map((d) => ({ id: d.id, ...d.data() })), yt: state?.yt || {}, run: 0 };
    log("bootstrapped state from Firestore", state.clusters.length);
  }
  state.run = (state.run || 0) + 1;
  const existing = state.clusters.filter((e) => e.ts > since);
  const byUrl = new Set(existing.flatMap((e) => [e.url, ...(e.alt || []).map((a) => a.url)]));
  const clusters = existing.map((e) => ({ ...e, _t: toks(e.title), _new: false, _dirty: false }));

  let fresh = []; const seenSrc = new Map();
  for (const s of SRC.rss) {
    seenSrc.set("rss:" + s.name, { name: s.name, lang: s.lang, type: "rss" });
    try { const it = await readRss(s); log("OK", s.name, s.topic, it.length); fresh.push(...it); } catch (e) { log("FAIL", s.name, s.url, e.message); }
  }
  const dedupUrl = new Set();
  fresh = fresh.filter((x) => !byUrl.has(x.url) && x.ts > since && !dedupUrl.has(x.url) && dedupUrl.add(x.url)).sort((a, b) => b.ts - a.ts);

  const DF = new Map(); const addDF = (set) => { for (const x of set) DF.set(x, (DF.get(x) || 0) + 1); };
  clusters.forEach((c) => addDF(c._t));
  const newBreaking = [];
  for (const f of fresh) {
    const t = toks(f.title);
    // same story = rare words in common (weighted by how uncommon each word is), close in time
    const near = (c) => Math.abs(c.ts - f.ts) < 20 * 3600e3;
    const N = clusters.length + 1, idfScore = (c) => { let s = 0; for (const x of t) if (c._t.has(x)) s += Math.log(N / (DF.get(x) || 1)); return s; };
    const hit = clusters.find((c) => c.lang === f.lang && (jacc(c._t, t) >= 0.5 || (near(c) && idfScore(c) >= 8.5)));
    if (hit) {
      if (hit.source !== f.source && !(hit.alt || []).some((a) => a.source === f.source)) {
        hit.alt = [...(hit.alt || []), { source: f.source, url: f.url }]; hit._dirty = true;
        if (!hit.image && f.image) hit.image = f.image;
      }
    } else { clusters.push({ id: id(f.url), ...f, alt: [], _t: t, _new: true, _dirty: true }); addDF(t); }
  }

  await buildPool(state);
  await resolveImages(clusters, state);

  // "hot" words: rare-ish words that many different stories of the last 18h share (e.g. a name in the news)
  const recentC = clusters.filter((c) => Date.now() - c.ts < 18 * 3600e3);
  const hotDF = new Map(); recentC.forEach((c) => c._t.forEach((x) => x.length >= 4 && hotDF.set(x, (hotDF.get(x) || 0) + 1)));
  const isHot = (x) => { const n = hotDF.get(x) || 0; return n >= 3 && n <= 25; };
  for (const c of clusters) {
    const hot = [...c._t].filter(isHot).length;
    const imp = Math.min(10, 1 + (c.alt?.length || 0) * 2 + (isBreaking(c.title) ? 4 : 0) + Math.min(3, hot));
    if (imp !== c.importance) { c.importance = imp; c._dirty = true; }
  }
  const ops = [];
  for (const c of clusters.filter((c) => c._dirty)) {
    const imp = c.importance;
    const doc = { title: c.title, url: c.url, summary: c.summary || "", image: c.image || null, fb: c.fb || null, ts: c.ts, source: c.source, lang: c.lang, topic: c.topic, alt: c.alt || [], importance: imp, breaking: isBreaking(c.title) };
    Object.assign(c, doc);
    ops.push((b) => b.set(db.collection("items").doc(c.id), doc, { merge: true }));
    if (c._new && doc.breaking && Date.now() - c.ts < 3 * 3600e3) newBreaking.push({ id: c.id, ...doc });
  }
  await commitAll(ops);
  log("items written", ops.length);
  // top stories of the last 30h → one small doc the app always reads, so big stories never get lost below newer ones
  const top = clusters.filter((c) => Date.now() - c.ts < 30 * 3600e3 && (c.image || c.fb)).sort((a, b) => (b.importance - a.importance) || (b.ts - a.ts)).slice(0, 50)
    .map((c) => ({ id: c.id, title: c.title, url: c.url, summary: (c.summary || "").slice(0, 220), image: c.image || null, fb: c.fb || null, ts: c.ts, source: c.source, lang: c.lang, topic: c.topic, alt: c.alt || [], importance: c.importance, breaking: !!c.breaking }));
  await db.collection("meta").doc("top").set({ items: top, updated: Date.now() });

  // stories (only new videos are written; short/not-short results are cached in state)
  const sops = [];
  for (const s of SRC.youtube) {
    seenSrc.set("yt:" + s.name, { name: s.name, lang: s.lang, type: "yt" });
    try {
      const vids = await readShorts(s, state.yt); log("OK shorts", s.name, vids.length);
      for (const v of vids) sops.push((b) => b.set(db.collection("stories").doc(v.videoId), v, { merge: true }));
    } catch (e) { log("FAIL shorts", s.name, e.message); }
  }
  await commitAll(sops);
  log("stories written", sops.length);

  // published source list for the app's "sources" menu
  if (state.run % 12 === 1) await db.collection("meta").doc("sources").set({ list: [...seenSrc.values()], updated: Date.now() });

  // housekeeping, once an hour
  if (state.run % 6 === 1) {
    const okCids = new Set(SRC.youtube.map((y) => y.channelId).filter(Boolean));
    const allS = await db.collection("stories").get();
    const bad = allS.docs.filter((d) => !okCids.has(d.data().cid) || d.data().ts < Date.now() - 7 * 86400e3);
    const old = await db.collection("items").where("ts", "<", Date.now() - 7 * 86400e3).limit(400).get();
    await commitAll([...bad, ...old.docs].map((d) => (b) => b.delete(d.ref)));
    log("housekeeping removed", bad.length + old.size);
  }

  state.clusters = clusters.filter((c) => c.ts > since).map(({ _t, _new, _dirty, ...r }) => r);
  const ytKeys = Object.keys(state.yt); if (ytKeys.length > 4000) ytKeys.slice(0, ytKeys.length - 3000).forEach((k) => delete state.yt[k]);
  saveState(state);
  await push(newBreaking.slice(0, 3));
}

function inQuiet(q) {
  if (!q?.start || !q?.end) return false;
  const now = new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", minute: "2-digit" });
  return q.start <= q.end ? now >= q.start && now < q.end : now >= q.start || now < q.end;
}
async function push(list) {
  if (!list.length) return;
  const toks = await db.collection("tokens").get();
  for (const it of list) {
    const targets = toks.docs.filter((d) => { const v = d.data(); if (v.alerts === false || inQuiet(v.quiet)) return false; const neg = (v.negKeywords || []).some((k) => it.title.toLowerCase().includes(k.toLowerCase())); return !neg; }).map((d) => d.data().token).filter(Boolean);
    if (!targets.length) continue;
    const res = await admin.messaging().sendEachForMulticast({ tokens: targets, data: { title: it.source, body: it.title, url: it.url, image: it.image || "" } });
    log("push", it.title.slice(0, 50), res.successCount, "/", targets.length);
  }
}
main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
