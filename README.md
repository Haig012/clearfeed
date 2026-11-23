# Clearfeed
Personal ad-free news feed. `fetcher/` runs on GitHub Actions every 10 min and writes to Firestore; `web/` is the PWA.
Required secret: `FIREBASE_SERVICE_ACCOUNT` (service-account JSON of Firebase project clearfeed-hai).
