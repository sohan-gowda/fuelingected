/**
 * FuelInjector.com - Automotive OS Boot
 */

(function() {
    if (window.JBAI_INITIALIZED) return;

    class FuelInjectorBoot {
        constructor() {
            this.config = window.JBAI_CONFIG;
            this.steps = ["firebase", "garage", "ai", "telemetry", "voice", "complete"];
            this.done = new Set();
            this.bootPhrases = [
                "Initializing FuelInjector AI...",
                "Connecting telemetry cloud lattice...",
                "Loading vehicle memory graph...",
                "Calibrating digital twin shaders...",
                "Synchronizing autonomous cognition...",
                "Neural diagnostics online."
            ];
        }

        async initialize() {
            try {
                this.setStatus(this.bootPhrases[0]);
                await this.initFirebase();
                this.mark("firebase");

                if (!window.JBAdvancedMemory) throw new Error("Garage memory was not loaded");
                this.mark("garage");

                if (!window.JBAIEngine) throw new Error("Automotive AI engine was not loaded");
                this.mark("ai");

                window.FuelInjectorVisual?.start?.();
                this.mark("telemetry");

                window.FuelAgenticCognition?.start?.();

                if (this.config.FEATURES.VOICE_ASSISTANT && window.JBVoiceEngine) this.mark("voice");

                this.mark("complete");
                this.finalize();
            } catch (error) {
                console.error("FuelInjector boot failed:", error);
                this.setStatus(`Startup issue: ${error.message}`);
            }
        }

        async initFirebase() {
            if (!window.firebase?.initializeApp) {
                console.warn("Firebase SDK unavailable; running local garage mode.");
                return;
            }

            try {
                if (!firebase.apps?.length) firebase.initializeApp(this.config.FIREBASE);
                window.firebase.auth = firebase.auth?.();
                window.firebase.firestore = firebase.firestore?.();
                window.firebase.database = firebase.database?.();
                window.firebase.storage = firebase.storage?.();
                window.firebase.functionsService = firebase.functions?.(this.config.FUNCTIONS?.REGION || "asia-south1");
                if (window.firebase.auth && !firebase.auth().currentUser) {
                    try {
                        await firebase.auth().signInAnonymously();
                    } catch (error) {
                        console.warn("Anonymous Firebase auth unavailable; cloud sync will remain local until auth is configured.", error.code || error.message);
                    }
                }
                try {
                    await firebase.firestore?.().enablePersistence?.();
                } catch (error) {
                    console.warn("Firestore persistence unavailable:", error.code || error.message);
                }
            } catch (error) {
                console.warn("Firebase initialization skipped; local automotive mode remains active.", error);
            }
        }

        mark(step) {
            this.done.add(step);
            const percent = Math.round((this.done.size / this.steps.length) * 100);
            const bar = document.querySelector(".progress-bar");
            if (bar) bar.style.width = `${percent}%`;
            this.setStatus(statusFor(step));
            this.addBootLine(statusFor(step));
        }

        setStatus(text) {
            const node = document.getElementById("init-status");
            if (node) node.textContent = text;
        }

        finalize() {
            this.setStatus("Automotive intelligence online.");
            setTimeout(() => {
                const initScreen = document.getElementById("init-screen");
                const appRoot = document.getElementById("app-root");
                if (window.gsap && initScreen && appRoot) {
                    appRoot.style.display = "";
                    gsap.to(initScreen, { opacity: 0, scale: 1.01, duration: 0.42, ease: "power2.inOut", onComplete: () => { initScreen.style.display = "none"; } });
                    gsap.fromTo(appRoot, { opacity: 0 }, { opacity: 1, duration: 0.55, ease: "power2.out" });
                } else {
                    if (initScreen) initScreen.style.display = "none";
                    if (appRoot) appRoot.style.display = "";
                }
                window.JBUIController?.refreshContextViews?.();
                window.FuelInjectorVisual?.resize?.();
            }, 580);
        }

        addBootLine(text) {
            const node = document.getElementById("init-status");
            if (!node?.parentElement) return;
            const line = document.createElement("div");
            line.className = "init-boot-line";
            line.textContent = text;
            node.parentElement.appendChild(line);
            while (node.parentElement.querySelectorAll(".init-boot-line").length > 4) {
                node.parentElement.querySelector(".init-boot-line")?.remove();
            }
        }
    }

    function statusFor(step) {
        return {
            firebase: "Connecting to telemetry cloud...",
            garage: "Loading garage ecosystem...",
            ai: "AI diagnostics engine active...",
            telemetry: "Vehicle visualization initialized...",
            voice: "Voice diagnostics prepared...",
            complete: "FuelInjector AI ready..."
        }[step] || "Starting...";
    }

    const start = () => {
        window.JBAI_INITIALIZED = true;
        new FuelInjectorBoot().initialize();
    };

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
    else start();
})();
