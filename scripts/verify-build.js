const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const required = [
    "index.html",
    "manifest.json",
    "service-worker.js",
    "storage.rules",
    "core/config.js",
    "core/memory-system.js",
    "core/telemetry-intelligence.js",
    "core/fault-cognition.js",
    "core/agentic-cognition.js",
    "core/automotive-search.js",
    "core/ai-engine.js",
    "core/ui-controller.js",
    "core/vehicle-visualization.js",
    "core/omega-ecosystem.js",
    "core/singularity-consciousness.js",
    "core/visual-system.js",
    "core/production-data.js",
    "core/document-system.js",
    "core/connectivity-system.js",
    "core/interface-orchestrator.js",
    "electron/main.js",
    "electron/preload.js",
    "electron/splash.html",
    "build/icon.ico",
    "assets/icons/icon-192.png",
    "assets/icons/icon-512.png"
];

const missing = required.filter(file => !fs.existsSync(path.join(root, file)));
if (missing.length) {
    console.error("Missing required FuelInjector.com production files:");
    missing.forEach(file => console.error(`- ${file}`));
    process.exit(1);
}

const packageJson = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
if (!packageJson.build || !packageJson.build.nsis) {
    console.error("electron-builder NSIS configuration is missing.");
    process.exit(1);
}

const htmlTargets = ["index.html"];
const assetPattern = /(?:src|href)="([^"]+)"/g;
const externalPattern = /^(https?:|mailto:|tel:|#|javascript:)/i;

for (const htmlFile of htmlTargets) {
    const html = fs.readFileSync(path.join(root, htmlFile), "utf8");
    const base = path.dirname(path.join(root, htmlFile));
    const failures = [];
    let match;

    while ((match = assetPattern.exec(html)) !== null) {
        const asset = match[1];
        if (externalPattern.test(asset)) continue;

        const cleanAsset = asset.split("?")[0].split("#")[0];
        if (!cleanAsset || cleanAsset.startsWith("data:")) continue;

        const resolved = path.resolve(base, cleanAsset);
        if (!fs.existsSync(resolved)) failures.push(asset);
    }

    if (failures.length) {
        console.error(`Broken local asset references in ${htmlFile}:`);
        failures.forEach(asset => console.error(`- ${asset}`));
        process.exit(1);
    }
}

const firebaseJson = JSON.parse(fs.readFileSync(path.join(root, "firebase.json"), "utf8"));
if (firebaseJson.hosting?.public !== "dist") {
    console.error("Firebase Hosting must deploy the production web bundle from dist.");
    process.exit(1);
}

console.log("FuelInjector.com production build configuration is ready.");
