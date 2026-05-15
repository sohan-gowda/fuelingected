const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const outDir = path.join(root, "dist");

const files = [
    "index.html",
    "style.css",
    "patients.js",
    "engine.js",
    "script.js",
    "healthcare-alerts.css",
    "healthcare-alerts.js",
    "healthcare-chatbot.css",
    "healthcare-chatbot.js",
    "auth-system.css",
    "auth-system.js",
    "firebase-config.js",
    "firebase-cloud-sync.js",
    "cloud-pwa.js",
    "pwa.css",
    "manifest.json",
    "service-worker.js",
    "favicon.png",
    "DEPLOYMENT_FIREBASE_PWA.md"
];

const directories = [
    "assets",
    "doctor",
    "patient"
];

function cleanOutput() {
    fs.rmSync(outDir, { recursive: true, force: true });
    fs.mkdirSync(outDir, { recursive: true });
}

function copyFile(relativePath) {
    const source = path.join(root, relativePath);
    const destination = path.join(outDir, relativePath);

    if (!fs.existsSync(source)) {
        throw new Error(`Missing web build file: ${relativePath}`);
    }

    fs.mkdirSync(path.dirname(destination), { recursive: true });
    fs.copyFileSync(source, destination);
}

function copyDirectory(relativePath) {
    const source = path.join(root, relativePath);
    const destination = path.join(outDir, relativePath);

    if (!fs.existsSync(source)) {
        throw new Error(`Missing web build directory: ${relativePath}`);
    }

    fs.cpSync(source, destination, {
        recursive: true,
        filter: sourcePath => {
            const normalized = sourcePath.replace(/\\/g, "/");
            return !normalized.includes("/node_modules/")
                && !normalized.endsWith(".map")
                && !normalized.endsWith(".code-workspace");
        }
    });
}

function writeBuildStamp() {
    const stamp = {
        app: "JeevanBandh AI",
        buildTarget: "firebase-hosting-and-github-pages-pwa",
        builtAt: new Date().toISOString()
    };
    fs.writeFileSync(path.join(outDir, "build-info.json"), `${JSON.stringify(stamp, null, 2)}\n`);
    fs.writeFileSync(path.join(outDir, ".nojekyll"), "");
}

cleanOutput();
files.forEach(copyFile);
directories.forEach(copyDirectory);
writeBuildStamp();

console.log(`JeevanBandh AI web bundle created at ${path.relative(root, outDir)}`);
