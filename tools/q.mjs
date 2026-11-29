import admin from "firebase-admin";
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const s = await admin.firestore().collection("items").where("ts", ">", Date.now() - 30 * 3600e3).get();
for (const d of s.docs) { const x = d.data(); if (/בן עוז|נדקר/.test(x.title)) console.log("HIT", new Date(x.ts).toISOString(), x.source, x.topic, x.lang, "img:", !!x.image, "|", x.title); }
console.log("total", s.size);
