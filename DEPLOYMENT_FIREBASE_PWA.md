# JeevanBandh AI Firebase + PWA Deployment

## Firebase Setup

1. Install the Firebase CLI:
   ```powershell
   npm install -g firebase-tools
   ```

2. Login:
   ```powershell
   firebase login
   ```

3. Create/select a Firebase project in the Firebase console.

4. Enable Firestore Database in production or test mode.

5. Copy your web app config into `firebase-config.js`.

6. Set the project alias:
   ```powershell
   firebase use --add
   ```

7. Deploy hosting:
   ```powershell
   firebase deploy --only hosting
   ```

Or use the generated npm scripts:

```powershell
npm install
npm run deploy
npm run deploy:hosting
npm run deploy:firestore
```

## Firestore Collections

The cloud bridge writes these production-style collections:

- `patients/`
- `doctor-notes/`
- `telemetry/`
- `alerts/`
- `monitoring-history/`
- `medicine-schedules/`
- `communication-logs/`
- `device-status/`
- `chatbot-memory/`
- `contact-information/`

## Local Test

Use any static server from this folder:

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\local-server.ps1 -Port 5500
```

Then open `http://localhost:5500/index.html`.

## PWA Install Test

1. Open the deployed HTTPS URL.
2. Wait for the browser install icon or click `Install JeevanBandh AI`.
3. Launch from desktop, Android home screen, or app launcher.
4. Confirm the cloud badge shows Firebase connected after config is added.

## Desktop App / Windows Installer

The real desktop application is built with Electron. Do not distribute a ZIP as the installer.

```powershell
npm install
npm run build
npm run dev
npm run dist:win
```

The Windows installer is generated at:

```text
release/JeevanBandh-AI-Setup-1.0.0.exe
```

Run the setup file to install JeevanBandh AI with a desktop shortcut, Start Menu entry, standalone window, and uninstall support.

## Notes

The existing `g1_patients` and `g1_last_update` local sync contract is preserved. Firebase mirrors the same data so G1-AI, G1-Doctor, alerts, chatbot memory, telemetry, and medicine schedules continue to work locally and gain cloud sync when Firebase config is active.
