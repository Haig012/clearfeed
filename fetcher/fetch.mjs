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

async function ogImage(url) {
  try {
    const r = await get(url, 8000); if (!r.ok) return null;
    const h = (await r.text()).slice(0, 120000);
    const m = h.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) || h.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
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
    return { title, url: decode(link.trim()), summary: strip(it.description || it.summary || it["content:encoded"]).slice(0, 300), image: (pickImage(it) || "").replace(/&amp;/g, "&") || null, ts: isNaN(date) ? Date.now() : date.getTime(), source: s.name, lang: s.lang, topic: s.topic };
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
async function readShorts(s) {
  const cid = s.channelId || await channelId(s.handle); if (!cid) throw new Error("no channel id");
  const r = await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${cid}`); if (!r.ok) throw new Error("HTTP " + r.status);
  const entries = arr(xml.parse(await r.text())?.feed?.entry).slice(0, 15);
  const out = [];
  for (const e of entries) {
    const vid = e["yt:videoId"]; if (!vid || !(await isShort(vid))) continue;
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
const STOP = new Set("the a an of to in on for and or is are was were at by with from as that this it its את של על עם אל זה זו הוא היא אבל או גם כי לא".split(" "));
const toks = (t) => new Set(t.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)));
const jacc = (a, b) => { let i = 0; for (const x of a) if (b.has(x)) i++; return i / (a.size + b.size - i || 1); };
const isBreaking = (t) => SRC.breakingWords.some((w) => t.toLowerCase().includes(w));

async function main() {
  const since = Date.now() - 48 * 3600e3;
  const existingSnap = await db.collection("items").where("ts", ">", since).get();
  const existing = existingSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const byUrl = new Set(existing.flatMap((e) => [e.url, ...(e.alt || []).map((a) => a.url)]));
  const clusters = existing.map((e) => ({ ...e, _t: toks(e.title), _new: false, _dirty: !!e.breaking !== isBreaking(e.title) }));

  let fresh = [];
  for (const s of SRC.rss) {
    try { const it = await readRss(s); log("OK", s.name, it.length); fresh.push(...it); } catch (e) { log("FAIL", s.name, e.message); }
  }
  fresh = fresh.filter((x) => !byUrl.has(x.url) && x.ts > since).sort((a, b) => b.ts - a.ts);

  const newBreaking = [];
  for (const f of fresh) {
    const t = toks(f.title);
    const hit = clusters.find((c) => c.lang === f.lang && jacc(c._t, t) >= 0.55);
    if (hit) {
      if (hit.source !== f.source && !(hit.alt || []).some((a) => a.source === f.source)) {
        hit.alt = [...(hit.alt || []), { source: f.source, url: f.url }]; hit._dirty = true;
        if (!hit.image && f.image) hit.image = f.image;
      }
    } else clusters.push({ id: id(f.url), ...f, alt: [], _t: t, _new: true, _dirty: true });
  }

  let ogBudget = 25;
  for (const c of clusters.filter((c) => c._new && !c.image && ogBudget-- > 0)) c.image = await ogImage(c.url);

  const batch = db.batch(); let n = 0;
  for (const c of clusters.filter((c) => c._dirty)) {
    const imp = Math.min(10, 1 + (c.alt?.length || 0) * 2 + (isBreaking(c.title) ? 4 : 0));
    const doc = { title: c.title, url: c.url, summary: c.summary || "", image: c.image || null, ts: c.ts, source: c.source, lang: c.lang, topic: c.topic, alt: c.alt || [], importance: imp, breaking: isBreaking(c.title) };
    batch.set(db.collection("items").doc(c.id), doc, { merge: true }); n++;
    if (c._new && doc.breaking && Date.now() - c.ts < 3 * 3600e3) newBreaking.push({ id: c.id, ...doc });
    if (n >= 450) break;
  }
  if (n) await batch.commit();
  log("items written", n);

  // stories
  const sb = db.batch(); let sn = 0;
  for (const s of SRC.youtube) {
    try {
      const vids = await readShorts(s); log("OK shorts", s.name, vids.length);
      for (const v of vids) { sb.set(db.collection("stories").doc(v.videoId), { ...v, captions: captions(v.title, v.summary) }, { merge: true }); sn++; }
    } catch (e) { log("FAIL shorts", s.name, e.message); }
  }
  if (sn) await sb.commit();
  // drop stories from channels not in the configured list (e.g. mis-resolved handles)
  const okCids = new Set(SRC.youtube.map((y) => y.channelId).filter(Boolean));
  const allS = await db.collection("stories").get();
  const bad = allS.docs.filter((d) => !okCids.has(d.data().cid));
  if (bad.length) { const db2 = db.batch(); bad.slice(0, 400).forEach((d) => db2.delete(d.ref)); await db2.commit(); log("removed stray stories", bad.length); }

  // cleanup > 7 days
  const old = await db.collection("items").where("ts", "<", Date.now() - 7 * 86400e3).limit(200).get();
  const oldS = await db.collection("stories").where("ts", "<", Date.now() - 7 * 86400e3).limit(100).get();
  const cb = db.batch(); old.docs.concat(oldS.docs).forEach((d) => cb.delete(d.ref)); await cb.commit();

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
