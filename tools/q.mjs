import admin from "firebase-admin";
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const d = await admin.firestore().collection("meta").doc("top").get();
if (!d.exists) console.log("TOP missing"); else { const it = d.data().items; console.log("TOP updated", new Date(d.data().updated).toISOString(), "count", it.length);
  it.forEach((x, k) => { if (k < 12 || /באפט|Buffett/i.test(x.title)) console.log("TOP", k, x.importance, x.lang, x.source, "|", x.title.slice(0, 70)); }); }
