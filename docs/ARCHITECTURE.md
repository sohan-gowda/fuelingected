# FuelInjector.com Architecture

## Runtime

- `index.html`: AI-first automotive cockpit with chat, smart garage views, telemetry context, and Three.js visualization.
- `core/memory-system.js`: local-first vehicle memory graph for garage, telemetry, maintenance, ECU reports, faults, recommendations, and conversations.
- `core/ai-engine.js`: conversational automotive reasoning layer for diagnostics, fuel economy, tuning, maintenance, and marketplace workflows.
- `core/telemetry-intelligence.js`: vehicle telemetry scoring, anomaly detection, and trend reporting.
- `core/fault-cognition.js`: fault severity classification and service guidance.
- `core/agentic-cognition.js`: autonomous loop that proactively evaluates telemetry, records cognition events, updates predictive metrics, and notifies when risk rises.
- `core/vehicle-visualization.js`: Three.js digital twin with thermal, fuel-flow, suspension, wheel, exhaust, and telemetry-reactive lighting.
- `core/cloud-sync.js`: Firebase-backed cross-device garage memory synchronization.
- `ui/*.css`: cinematic dark automotive UI and motion system.

## Phase-X Systems

- Predictive diagnostics: failure probability, stress index, mechanical confidence, ECU stability, thermal load, drive aggression, injector risk, brake wear, transmission stress, and battery degradation.
- AI thought stream: staged cognition output for telemetry analysis and autonomous agent decisions.
- Multimodal intake: diagnostic media is attached to vehicle memory and summarized for later reasoning.
- Garage network: community build patterns, common issues, and best-performing tuning configurations.
- Racing mode: acceleration, braking, traction events, cornering, and performance efficiency.

## Cloud

Firebase Hosting serves `dist/`. Firestore stores cloud garage state under FuelInjector-oriented collections.

## Deployment

`npm run build` validates the app and copies the production runtime into `dist/`.
