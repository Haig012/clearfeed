// Clearfeed — Facts: "Did you know?", On this day (Wikipedia), Featured article. Every card has a real photo.
import { FACTS, FTAGS } from "./facts-data.js";

let ctx;
const lang = () => ctx.lang();
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const st = () => ctx.load("facts", { seen: {}, liked: {}, tags: {} });
const put = (v) => ctx.save("facts", v);
const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const HE_M = ["ינואר", "פברואר", "מרץ", "אפריל", "מאי", "יוני", "יולי", "אוגוסט", "ספטמבר", "אוקטובר", "נובמבר", "דצמבר"];
const TX = {
  he: { dyk: "הידעת?", deep: "להעמיק · 2 דק׳", src: "מקור: ויקיפדיה", otdTag: (y) => `היום ב־${y}`, ago: (n) => `לפני ${n} שנים`, tfaSub: "הערך המומלץ של היום", read: "לקריאה המלאה בוויקיפדיה", loading: "טוען עובדות…", saved: "נשמר", copied: "הקישור הועתק" },
  en: { dyk: "Did you know?", deep: "Go deeper · 2 min", src: "Source: Wikipedia", otdTag: (y) => `ON THIS DAY · ${y}`, ago: (n) => `${n} years ago`, tfaSub: "Today's featured article", read: "Read the full article on Wikipedia", loading: "Loading facts…", saved: "Saved", copied: "Link copied" },
};
const t = () => TX[lang()];
const wiki = () => (lang() === "he" ? "he.wikipedia.org" : "en.wikipedia.org");
async function j(url) { try { const r = await fetch(url); return r.ok ? await r.json() : null; } catch { return null; } }
const BAD = /flag|coat[_ ]of[_ ]arms|emblem|logo|לוגו|סמל|seal[_ ]of|map|מפה|locator|\.svg|\.gif/i;

/* ---------- photos for Wikipedia titles (batched, cached) ---------- */
async function pageImages(host, titles) {
  const out = {}; const list = [...new Set(titles.filter(Boolean))];
  for (let i = 0; i < list.length; i += 45) {
    const r = await j(`https://${host}/w/api.php?action=query&format=json&origin=*&redirects=1&prop=pageimages&piprop=thumbnail|name&pithumbsize=1000&titles=${encodeURIComponent(list.slice(i, i + 45).join("|"))}`);
    if (!r?.query) continue;
    const map = {}; for (const n of r.query.normalized || []) map[n.from] = n.to; for (const x of r.query.redirects || []) map[x.from] = x.to;
    const by = {}; for (const p of Object.values(r.query.pages)) by[p.title] = p;
    for (const tt of list.slice(i, i + 45)) { let x = tt; for (let k = 0; k < 3 && map[x]; k++) x = map[x]; const p = by[x]; if (p?.thumbnail?.source && !BAD.test(p.pageimage || "") && !BAD.test(p.thumbnail.source)) out[tt] = p.thumbnail.source; }
  }
  return out;
}

/* ---------- sources ---------- */
async function curatedDeck() {
  const L = lang(), key = "factimg_" + L;
  let imgs = ctx.load(key, null);
  if (!imgs || Object.keys(imgs).length < FACTS.length * 0.6) {
    const he = L === "he" ? await pageImages("he.wikipedia.org", FACTS.map((f) => f[3])) : {};
    const en = await pageImages("en.wikipedia.org", FACTS.map((f) => f[4]));
    imgs = {}; FACTS.forEach((f, k) => { const im = he[f[3]] || en[f[4]]; if (im) imgs[k] = im; });
    ctx.save(key, imgs);
  }
  return FACTS.map((f, k) => ({ key: "f" + k, kind: "fact", tag: f[0], text: L === "he" ? f[1] : f[2], wiki: L === "he" ? f[3] : f[4], wikiHost: L === "he" ? "he.wikipedia.org" : "en.wikipedia.org", img: imgs[k] })).filter((x) => x.img);
}
function stripWiki(s) {
  return s.replace(/<ref[^>]*\/>/g, "").replace(/<ref[\s\S]*?<\/ref>/g, "").replace(/\{\{[^{}]*\}\}/g, "").replace(/\[\[(?:קובץ|File|תמונה|Image):[^\]]*\]\]/gi, "")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/'''?/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}
async function onThisDay() {
  const d = new Date(), L = lang(), year = d.getFullYear();
  if (L === "en") {
    const r = await j(`https://api.wikimedia.org/feed/v1/wikipedia/en/onthisday/selected/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`);
    return (r?.selected || []).map((e, k) => { const p = (e.pages || []).find((x) => x.thumbnail?.source && !BAD.test(x.thumbnail.source)); return p ? { key: `o${e.year}${k}`, kind: "otd", tag: "otd", year: e.year, ago: year - e.year, text: e.text, wiki: p.titles?.normalized || p.title, wikiHost: "en.wikipedia.org", img: p.originalimage?.source && !/\.(tiff?|svg)$/i.test(p.originalimage.source) ? p.thumbnail.source.replace(/\/\d+px-/, "/1000px-") : p.thumbnail.source } : null; }).filter(Boolean);
  }
  const page = `${d.getDate()} ב${HE_M[d.getMonth()]}`;
  const r = await j(`https://he.wikipedia.org/w/api.php?action=parse&format=json&formatversion=2&origin=*&prop=wikitext&page=${encodeURIComponent(page)}`);
  const wt = r?.parse?.wikitext || ""; const sec = (wt.split(/==\s*אירועים[^=\n]*==/)[1] || "").split(/\n==[^=]/)[0];
  const evs = [];
  for (const line of sec.split("\n")) {
    if (!/^\*[^*]/.test(line)) continue;
    const links = [...line.matchAll(/\[\[([^\]|#]+)(?:\|[^\]]+)?\]\]/g)].map((m) => m[1].trim());
    const y = parseInt((links.find((x) => /^\d{3,4}$/.test(x)) || line.match(/\d{3,4}/)?.[0] || ""), 10); if (!y) continue;
    const subj = links.filter((x) => !/^\d{1,4}$/.test(x) && !/^\d{1,2} ב/.test(x) && !/^(קובץ|File):/i.test(x));
    let text = stripWiki(line.replace(/^\*\s*/, "")).replace(/^\d{3,4}\s*[-–—:]\s*/, "");
    if (text.length < 20 || text.length > 260) continue;
    evs.push({ y, text, subj });
  }
  const imgs = await pageImages("he.wikipedia.org", evs.flatMap((e) => e.subj.slice(0, 3)));
  return evs.map((e, k) => { const s = e.subj.find((x) => imgs[x]); return s ? { key: `o${e.y}${k}`, kind: "otd", tag: "otd", year: e.y, ago: year - e.y, text: e.text, wiki: s, wikiHost: "he.wikipedia.org", img: imgs[s] } : null; }).filter(Boolean);
}
async function featured() {
  const d = new Date(), L = lang();
  const r = await j(`https://api.wikimedia.org/feed/v1/wikipedia/${L}/featured/${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, "0")}/${String(d.getDate()).padStart(2, "0")}`);
  const a = r?.tfa; if (!a?.thumbnail?.source) return null;
  return { key: "t" + today(), kind: "tfa", tag: "tfa", text: a.titles?.normalized || a.title, sub: a.extract, wiki: a.titles?.canonical || a.title, wikiHost: wiki(), img: a.originalimage?.source && a.originalimage.width < 2600 ? a.originalimage.source : a.thumbnail.source };
}

/* ---------- deck: today first, then endless ---------- */
let deck = [], pos = 0, building = null, obs = null, root = null;
const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
async function build() {
  const cacheKey = "factsday2_" + today() + "_" + lang();
  let day = ctx.load(cacheKey, null);
  if (!day) {
    const [cur, otd, tfa] = await Promise.all([curatedDeck(), onThisDay(), featured()]);
    day = { cur, otd, tfa }; ctx.save(cacheKey, day);
    // forget older days
    try { Object.keys(localStorage).filter((k) => k.startsWith("cf_factsday") && !k.endsWith(today() + "_" + lang())).forEach((k) => localStorage.removeItem(k)); } catch {}
  }
  const s = st(), seed = hash(today());
  const w = (f) => (s.tags[f.tag] || 0);
  const cur = [...day.cur].sort((a, b) => (!!s.seen[a.key] - !!s.seen[b.key]) || (w(b) - w(a)) || ((hash(a.key) ^ seed) % 97) - ((hash(b.key) ^ seed) % 97));
  const otd = [...day.otd].sort((a, b) => ((hash(a.key) ^ seed) % 89) - ((hash(b.key) ^ seed) % 89));
  const out = []; if (day.tfa) out.push(day.tfa);
  // interleave: 2 facts, 1 on-this-day …
  let ci = 0, oi = 0;
  while (ci < cur.length || oi < otd.length) { if (ci < cur.length) out.push(cur[ci++]); if (ci < cur.length) out.push(cur[ci++]); if (oi < otd.length) out.push(otd[oi++]); }
  return out;
}

/* ---------- render ---------- */
function size(text) { const n = text.length; return n < 55 ? 40 : n < 85 ? 33 : n < 120 ? 28 : n < 170 ? 24 : 21; }
function card(f) {
  const T = t(), tg = FTAGS[f.tag] || FTAGS.science, s = st();
  const tagLabel = f.kind === "otd" ? T.otdTag(f.year) : tg[lang()];
  const sub = f.kind === "otd" ? T.ago(f.ago) : f.kind === "tfa" ? T.tfaSub : T.dyk;
  const bg = f.kind === "otd" ? "#FFFFFF" : tg.bg;
  return `<article class="fcard" data-k="${esc(f.key)}" style="--fbg:${bg}">
    <div class="ftop"><span class="ftag">${esc(tagLabel)}</span><span class="fdyk">${esc(sub)}</span></div>
    <div class="ftext" dir="auto" style="font-size:${size(f.text)}px">${esc(f.text)}</div>
    ${f.sub ? `<div class="fsub" dir="auto">${esc(f.sub)}</div>` : ""}
    <div class="fimg"><img src="${esc(f.img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.closest('.fcard').remove()"></div>
    <div class="fsrc" dir="auto">${esc(T.src)} · ${esc(f.wiki)}</div>
    <div class="frow"><button class="fdeep" data-deep>${esc(T.deep)}</button>
      <button class="fbtn ${s.liked[f.key] ? "on" : ""}" data-like aria-label="like">${ctx.icon("heart", !!s.liked[f.key])}</button>
      <button class="fbtn" data-save aria-label="save">${ctx.icon("saved")}</button>
      <button class="fbtn" data-share aria-label="share">${ctx.icon("share")}</button></div>
    <div class="heart">${ctx.icon("heart", true, 96)}</div></article>`;
}
function append(n) {
  if (!root) return;
  if (pos >= deck.length) { // endless: start another round, least-seen first
    const s = st(); const again = [...deck].sort((a, b) => (s.seen[a.key] || 0) - (s.seen[b.key] || 0) || Math.random() - 0.5);
    deck = deck.concat(again);
  }
  const chunk = deck.slice(pos, pos + n); pos += n;
  root.insertAdjacentHTML("beforeend", chunk.map(card).join(""));
  root.querySelectorAll(".fcard:not([data-o])").forEach((el) => { el.dataset.o = 1; seenObs.observe(el); });
}
const seenObs = new IntersectionObserver((en) => { for (const e of en) if (e.isIntersecting) { const s = st(); const k = e.target.dataset.k; s.seen[k] = (s.seen[k] || 0) + 1; put(s); seenObs.unobserve(e.target); } }, { threshold: 0.7 });
const find = (k) => deck.find((f) => f.key === k);

export async function renderFacts(el, c) {
  ctx = c; root = el;
  el.innerHTML = `<div class="flist"></div><div class="fmore"></div>`;
  const list = el.querySelector(".flist");
  list.innerHTML = `<div class="empty">${esc(t().loading)}</div>`;
  building = build(); deck = await building; pos = 0;
  if (root !== el || !ctx.isActive()) return;
  list.innerHTML = ""; root = list; append(6);
  obs?.disconnect(); obs = new IntersectionObserver((en) => { if (en[0].isIntersecting) append(5); }, { rootMargin: "1600px" }); obs.observe(el.querySelector(".fmore"));
  let lastTap = 0, lastK = "";
  el.onclick = async (e) => {
    const cardEl = e.target.closest(".fcard"); if (!cardEl) return; const f = find(cardEl.dataset.k); if (!f) return;
    const s = st();
    if (e.target.closest("[data-like]")) return like(cardEl, f, e.target.closest("[data-like]"));
    if (e.target.closest("[data-save]")) { ctx.saveItem({ id: "fact_" + f.key, title: f.text, summary: f.sub || "", url: `https://${f.wikiHost}/wiki/${encodeURIComponent(f.wiki)}`, image: f.img, ts: Date.now(), topic: "science", source: "Wikipedia", lang: lang() }); ctx.toast(t().saved); return; }
    if (e.target.closest("[data-share]")) { const url = `https://${f.wikiHost}/wiki/${encodeURIComponent(f.wiki)}`; try { if (navigator.share) await navigator.share({ title: f.text, url }); else { await navigator.clipboard.writeText(url); ctx.toast(t().copied); } } catch {} return; }
    if (e.target.closest("[data-deep]")) return deep(f);
    const now = Date.now(); if (lastK === f.key && now - lastTap < 320) { lastTap = 0; return like(cardEl, f, cardEl.querySelector("[data-like]"), true); } lastTap = now; lastK = f.key;
  };
}
function like(cardEl, f, btn, force) {
  const s = st(); const on = force ? true : !s.liked[f.key];
  if (on) { s.liked[f.key] = 1; s.tags[f.tag] = (s.tags[f.tag] || 0) + 1; } else { delete s.liked[f.key]; s.tags[f.tag] = (s.tags[f.tag] || 0) - 1; }
  put(s); if (btn) { btn.classList.toggle("on", on); btn.innerHTML = ctx.icon("heart", on); }
  if (on) { const h = cardEl.querySelector(".heart"); h.classList.remove("go"); void h.offsetWidth; h.classList.add("go"); navigator.vibrate?.(12); }
}
async function deep(f) {
  const url = `https://${f.wikiHost}/wiki/${encodeURIComponent(f.wiki)}`;
  ctx.openSheet(`<div class="sh" dir="auto">${esc(f.wiki)}</div><div class="ssub">${esc(t().loading)}</div>`);
  const r = await j(`https://${f.wikiHost}/api/rest_v1/page/summary/${encodeURIComponent(f.wiki)}`);
  const img = r?.originalimage?.source && r.originalimage.width < 2600 ? r.originalimage.source : r?.thumbnail?.source || f.img;
  ctx.openSheet(`<div class="fdeepimg"><img src="${esc(img)}" alt="" referrerpolicy="no-referrer"></div>
    <div class="sh" dir="auto" style="margin-top:14px">${esc(r?.title || f.wiki)}</div>${r?.description ? `<div class="ssub" dir="auto" style="margin-bottom:8px">${esc(r.description)}</div>` : ""}
    <div class="fextract" dir="auto">${esc(r?.extract || f.text)}</div>
    <div class="pbtns" style="margin-top:18px"><a class="pri fread" href="${esc(url)}" target="_blank" rel="noopener">${esc(t().read)}</a></div>`);
}
