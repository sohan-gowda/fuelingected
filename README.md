# FuelInjector.com

FuelInjector.com is a Firebase-connected AI automotive operating system for diagnostics, telemetry intelligence, tuning recommendations, smart garage memory, and vehicle marketplace workflows.

Phase-X evolves it into an AI-native automotive operating system with autonomous vehicle cognition, predictive failure modeling, a live digital twin, multimodal diagnostic intake, garage network intelligence, market intelligence, and racing mode.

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

The build validates the FuelInjector runtime and creates the deployable PWA bundle in `dist/`.

## Product Surface

- Conversational automotive AI copilot
- Vehicle memory for cars, bikes, engines, mods, mileage, and service history
- Real-time telemetry intelligence for RPM, temperature, fuel efficiency, voltage, oil pressure, boost, braking, vibration, and throttle response
- Three.js cinematic vehicle visualization
- Autonomous AI cognition loop with proactive insights
- Predictive diagnostics for failure probability, stress index, mechanical confidence, ECU stability, thermal load, and drive aggression
- Digital twin overlays for engine thermal state, fuel-flow behavior, suspension motion, and telemetry-reactive lighting
- Multimodal intake for dashboard scans, engine bay photos, sound clips, invoices, and telemetry files
- Garage network, social build intelligence, and racing performance mode
- Smart garage views for diagnostics, maintenance, ECU reports, tuning, fuel analytics, and marketplace intelligence
- Firebase-ready cloud garage synchronization
- Installable PWA and Electron desktop app

## Deployment

```powershell
firebase login
firebase deploy --only hosting,firestore:rules,firestore:indexes
```

## Desktop Build

```powershell
npm run dist:win
```

Electron output is generated in `release/`.
