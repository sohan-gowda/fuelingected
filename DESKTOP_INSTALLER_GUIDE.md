# JeevanBandh AI Desktop Installer

This project now has a real Electron desktop application workflow. The desktop build is separate from PWA install because a ZIP file is not a software installer.

## What This Produces

- `release/JeevanBandh-AI-Setup-1.0.0.exe`
- Windows setup wizard
- Program Files installation
- Desktop shortcut
- Start Menu shortcut
- Uninstaller entry
- Standalone app window with no browser address bar
- Firebase, chatbot, alerts, telemetry, doctor portal, and patient portal preserved

## Requirements

Install Node.js LTS first, then restart the terminal:

```powershell
node -v
npm -v
```

## Build Commands

From this folder:

```powershell
npm install
npm run build
npm run dev
npm run dist:win
```

## Development Launch

```powershell
npm run dev
```

This opens JeevanBandh AI inside the native Electron desktop shell.

## Windows Installer

```powershell
npm run dist:win
```

The installer is created in:

```text
release/JeevanBandh-AI-Setup-1.0.0.exe
```

Run that `.exe` to install the application like desktop software. The installer creates a desktop shortcut and Start Menu entry.

## Electron Runtime Note

If any Electron app opens and immediately closes, make sure this environment variable is not set:

```powershell
[Environment]::SetEnvironmentVariable('ELECTRON_RUN_AS_NODE', $null, 'User')
[Environment]::SetEnvironmentVariable('ELECTRON_RUN_AS_NODE', $null, 'Machine')
```

That variable forces Electron to behave like Node.js and prevents native app windows from opening.

## Firebase

Before production distribution, replace the placeholder values in `firebase-config.js` with your Firebase web app config. The same Firebase bridge runs in:

- Electron desktop app
- Deployed website
- Installed PWA
- Android home-screen PWA

## Why Not ZIP

Opening extracted HTML files breaks service workers, browser install prompts, routing, and parts of Firebase behavior. Use:

- Electron Setup.exe for desktop
- Firebase Hosting/HTTPS for web and mobile PWA
- Local server only for development testing
