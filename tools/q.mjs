import admin from "firebase-admin";
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const s = await admin.firestore().collection("items").where("ts", ">", Date.now() - 36 * 3600e3).get();
const items = s.docs.map((d) => d.data()).sort((a, b) => b.ts - a.ts);
for (const x of items) if (/באפט|Buffett/i.test(x.title + x.summary)) console.log("HIT", new Date(x.ts).toISOString(), x.source, x.topic, x.lang, "img:", !!x.image, "alt:", (x.alt||[]).length, "|", x.title);
console.log("total36h", items.length, "newest", new Date(items[0]?.ts).toISOString());
const byHour = {}; items.forEach((x) => { const h = new Date(x.ts).toISOString().slice(0, 13); byHour[h] = (byHour[h] || 0) + 1; }); console.log(JSON.stringify(byHour));
