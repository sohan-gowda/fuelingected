# JeevanBandh AI Architecture

## Runtime Surfaces

- `index.html`: main G1-AI monitoring cockpit with telemetry, emergency workflow, chatbot, alerts, and shared patient state.
- `doctor/`: G1-Doctor portal for patient management, clinical updates, prescriptions, notes, and emergency follow-up.
- `patient/`: patient-facing portal for personal health status, emergency contacts, medicines, and alerts.
- `electron/`: desktop wrapper for native Windows distribution. This is preserved but excluded from web hosting.

## Shared Data Contract

The ecosystem keeps the existing `localStorage` synchronization keys:

- `g1_patients`
- `g1_last_update`
- `jbh_alerts`

`firebase-cloud-sync.js` bridges those keys to Firestore collections so existing dashboards keep working while cloud synchronization adds cross-device updates.

## Firebase Collections

- `patients`
- `doctor-notes`
- `telemetry`
- `alerts`
- `monitoring-history`
- `medicine-schedules`
- `communication-logs`
- `device-status`
- `chatbot-memory`
- `contact-information`

## Deployment Flow

```text
Developer push
  -> GitHub Actions
  -> npm ci
  -> npm run verify
  -> npm run build:web
  -> dist/
  -> Firebase Hosting live channel
  -> https://jeevanband-ai.web.app
```

GitHub Pages is also configured as a fallback deployment target from the same `dist/` artifact.

## PWA Flow

```text
HTTPS page load
  -> cloud-pwa.js registers service-worker.js
  -> manifest.json exposes icons, shortcuts, standalone mode
  -> browser beforeinstallprompt is captured
  -> install button opens native prompt or install help
```

## Production Notes

This project is configured as a demo/MVP healthcare platform. Firestore rules intentionally allow named demo collections for hackathon-style sharing. Before real patient data is used, add Firebase Auth, role-based rules, audit logging, and field-level validation.
