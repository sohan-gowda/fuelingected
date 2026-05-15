# JeevanBandh AI

AI Preventive Healthcare Monitoring System

JeevanBandh AI is a Firebase-connected healthcare MVP with a live monitoring cockpit, doctor portal, patient portal, chatbot support, clinical alerts, emergency workflows, telemetry updates, and installable PWA support.

## Live Demo

Primary Firebase Hosting URL:

```text
https://jeevanband-ai.web.app
```

GitHub Pages URL:

```text
https://sohan-gowda.github.io/JeevanBandh-AI/
```

Portals:

```text
https://jeevanband-ai.web.app/doctor/
https://jeevanband-ai.web.app/patient/
https://sohan-gowda.github.io/JeevanBandh-AI/doctor/
https://sohan-gowda.github.io/JeevanBandh-AI/patient/
```

## Features

- G1-AI real-time monitoring dashboard
- G1-Doctor clinical management portal
- Patient self-service portal
- Firebase Firestore synchronization
- Emergency alerts and escalation workflow
- Healthcare chatbot with patient context
- Telemetry and vitals visualization
- Installable mobile and desktop PWA
- Offline app shell through service worker caching
- Windows desktop package support through Electron

## Architecture

```text
index.html
  -> patients.js / engine.js / script.js
  -> healthcare-alerts.js
  -> healthcare-chatbot.js
  -> firebase-cloud-sync.js
  -> cloud-pwa.js

doctor/
  -> doctor dashboard and patient updates

patient/
  -> patient dashboard and emergency contact workflow

Firebase
  -> patients, telemetry, alerts, doctor notes, chatbot memory, communication logs
```

More detail: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)

## Local Development

```powershell
npm install
npm run local
```

Open:

```text
http://localhost:5500/index.html
```

## Production Build

```powershell
npm run build
```

This validates required files and creates the deployable PWA bundle in `dist/`.

## Firebase Deployment

```powershell
firebase login
firebase use jeevanband-ai
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

Full beginner-friendly commands: [docs/DEPLOYMENT_COMMANDS.md](docs/DEPLOYMENT_COMMANDS.md)

## GitHub Actions

`.github/workflows/deploy.yml` validates the project, builds `dist/`, deploys Firebase Hosting when `FIREBASE_SERVICE_ACCOUNT_JEEVANBAND_AI` is configured, and publishes a GitHub Pages fallback artifact.

## Firebase Configuration

Update [firebase-config.js](firebase-config.js) with the Firebase web app values from Firebase Console.

The current project id is:

```text
jeevanband-ai
```

Firestore collections are defined in `firebase-config.js` and protected by `firestore.rules` for MVP/demo sharing. Add Firebase Auth and role-based rules before using real patient data.

## PWA Installation

The PWA uses:

- [manifest.json](manifest.json)
- [service-worker.js](service-worker.js)
- [cloud-pwa.js](cloud-pwa.js)
- `assets/icons/icon-192.png`
- `assets/icons/icon-512.png`

On HTTPS hosting, Chrome and Edge can install the app on desktop. Android Chrome can install it to the home screen. iOS users can use Safari's Add to Home Screen flow.

## Desktop Build

```powershell
npm run dist:win
```

Electron output is generated in `release/` and is intentionally excluded from Firebase Hosting.

## Deployment Checklist

- `npm run build` passes.
- `firebase-config.js` contains real Firebase web app values.
- Firestore rules and indexes are deployed.
- `https://jeevanband-ai.web.app` opens on desktop and mobile.
- `/doctor/` and `/patient/` load from shared hosting.
- PWA install prompt appears on HTTPS.
- Patient creation, doctor updates, alerts, and telemetry synchronize across devices.
