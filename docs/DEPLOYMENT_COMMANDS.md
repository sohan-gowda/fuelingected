# FuelInjector.com Deployment Commands

```powershell
npm install
npm run build
firebase login
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

`npm run build` validates the Phase-X runtime, including the autonomous cognition engine and digital twin assets.

For local preview:

```powershell
npm run local
```

Open:

```text
http://localhost:5500/index.html
```
