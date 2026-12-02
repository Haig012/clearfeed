import admin from "firebase-admin";
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const s = await admin.firestore().collection("items").where("ts", ">", Date.now() - 48 * 3600e3).get();
const items = s.docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => b.ts - a.ts);
items.forEach((x, k) => { if (/באפט|Buffett/i.test(x.title + " " + x.summary)) console.log("HIT rank", k, new Date(x.ts).toISOString(), x.source, x.topic, x.lang, "imp", x.importance, "alt", (x.alt || []).map((a) => a.source).join("+"), "img", !!(x.image || x.fb), "|", x.title.slice(0, 90)); });
const he = items.filter((x) => x.lang === "he" || x.topic === "world");
console.log("total", items.length, "visible-in-hebrew", he.length, "rank of first buffett among hebrew-visible:", he.findIndex((x) => /באפט|Buffett/i.test(x.title)));
