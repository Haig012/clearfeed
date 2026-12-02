import admin from "firebase-admin";
admin.initializeApp({ credential: admin.credential.cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT)) });
const s = await admin.firestore().collection("items").orderBy("ts", "desc").limit(5).get();
s.docs.forEach((d) => console.log("NEW", new Date(d.data().ts).toISOString(), d.data().source));
