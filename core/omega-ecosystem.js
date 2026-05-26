/**
 * FuelInjector.com - Omega Automotive Ecosystem Layer
 * Chat-centered command universe for connectivity, tuning, forensics, themes, and feedback.
 */

window.FuelOmegaEcosystem = (function() {
    const themeMap = {
        stable: { label: "Telemetry Blue", accent: "#00d4ff", glow: "rgba(0, 212, 255, 0.22)", mode: "stable" },
        aggressive: { label: "Aggressive Red", accent: "#ff2f5f", glow: "rgba(255, 47, 95, 0.24)", mode: "aggressive" },
        cognition: { label: "AI Cognition Violet", accent: "#a855f7", glow: "rgba(168, 85, 247, 0.24)", mode: "cognition" },
        performance: { label: "Performance Gold", accent: "#ffb000", glow: "rgba(255, 176, 0, 0.22)", mode: "performance" }
    };

    let audioEnabled = false;
    let initialized = false;

    function initialize() {
        if (initialized) return;
        initialized = true;
        buildParticleField();
        bindCommands();
        bindPointerGlow();
        applyTheme("stable");
        pulseDiscoveryFeed();
    }

    function bindCommands() {
        document.querySelectorAll("[data-omega-action]").forEach(button => {
            button.addEventListener("click", () => runAction(button.dataset.omegaAction));
        });

        document.querySelectorAll(".theme-swatch").forEach(button => {
            button.addEventListener("click", () => applyTheme(button.dataset.theme, true));
        });

        document.getElementById("omega-audio-toggle")?.addEventListener("change", event => {
            audioEnabled = event.target.checked;
            if (audioEnabled) {
                playTone("success");
                window.JBUIController?.appendCognitionStage?.("Immersive audio-visual feedback armed.");
            }
        });
    }

    async function runAction(action) {
        const context = window.JBAdvancedMemory?.generateContext?.();
        const prediction = context ? window.FuelTelemetryIntelligence?.predictDiagnostics?.(context) : null;
        const prompt = promptForAction(action, context, prediction);
        const connection = document.getElementById("omega-connection-state");

        if (action === "carplay") connection && (connection.textContent = "Apple CarPlay simulation linked");
        if (action === "android-auto") connection && (connection.textContent = "Android Auto simulation linked");
        if (action === "bluetooth-ecu") connection && (connection.textContent = "Bluetooth ECU stream paired");
        if (action === "connectivity") connection && (connection.textContent = "Scanning vehicle buses");

        if (action === "connectivity") await window.FuelConnectivitySystem?.connect?.("obd");
        if (action === "carplay") await window.FuelConnectivitySystem?.connect?.("carplay");
        if (action === "android-auto") await window.FuelConnectivitySystem?.connect?.("android");
        if (action === "bluetooth-ecu") await window.FuelConnectivitySystem?.connect?.("bluetooth");

        if (["forensics", "connectivity", "bluetooth-ecu"].includes(action)) applyTheme("cognition", true);
        if (["tuning-lab", "performance"].includes(action)) applyTheme("performance", true);
        if (action === "carplay" || action === "android-auto") applyTheme("stable", true);

        window.JBUIController?.appendCognitionStage?.(stageForAction(action, prediction), action === "forensics" ? "medium" : "normal");
        window.JBUIController?.showNotification?.(labelForAction(action), "info");
        window.JBUIController?.switchView?.("chat");
        submitToChat(prompt);
        playTone(action === "forensics" ? "warning" : "default");
        animateNexus();
    }

    function submitToChat(prompt) {
        const input = document.getElementById("message-input");
        if (!input) return;
        input.value = prompt;
        document.getElementById("send-btn")?.click();
    }

    function applyTheme(themeName, userInitiated = false) {
        const theme = themeMap[themeName] || themeMap.stable;
        document.documentElement.style.setProperty("--omega-accent", theme.accent);
        document.documentElement.style.setProperty("--omega-glow", theme.glow);
        document.body.dataset.omegaMode = theme.mode;
        document.getElementById("omega-theme-state") && (document.getElementById("omega-theme-state").textContent = theme.label);
        document.getElementById("omega-mode-label") && (document.getElementById("omega-mode-label").textContent = theme.label);
        document.querySelectorAll(".theme-swatch").forEach(button => button.classList.toggle("active", button.dataset.theme === themeName));
        if (userInitiated) {
            playTone("success");
            window.JBUIController?.appendCognitionStage?.(`Adaptive RGB engine shifted to ${theme.label}.`);
        }
    }

    function reactToTelemetry(latest, prediction = {}) {
        if (!latest) return;
        if (prediction.thermalLoad > 66 || prediction.driveAggression > 72) applyTheme("aggressive");
        else if (window.JBAIEngine?.isProcessing?.()) applyTheme("cognition");
        else if (prediction.driveAggression > 62 || Number(latest.boost || 0) > 0.9) applyTheme("performance");
        else applyTheme("stable");
    }

    function buildParticleField() {
        const field = document.createElement("div");
        field.className = "omega-particle-field";
        field.setAttribute("aria-hidden", "true");
        for (let i = 0; i < 24; i += 1) {
            const particle = document.createElement("span");
            particle.style.setProperty("--x", `${Math.random() * 100}%`);
            particle.style.setProperty("--delay", `${Math.random() * 6}s`);
            particle.style.setProperty("--duration", `${5 + Math.random() * 8}s`);
            field.appendChild(particle);
        }
        document.body.prepend(field);
    }

    function bindPointerGlow() {
        let ticking = false;
        window.addEventListener("pointermove", event => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                document.documentElement.style.setProperty("--pointer-x", `${event.clientX}px`);
                document.documentElement.style.setProperty("--pointer-y", `${event.clientY}px`);
                ticking = false;
            });
        }, { passive: true });
    }

    function pulseDiscoveryFeed() {
        window.setInterval(() => {
            const context = window.JBAdvancedMemory?.generateContext?.();
            if (!context) return;
            const prediction = window.FuelTelemetryIntelligence?.predictDiagnostics?.(context);
            const discoveries = [
                `Discovery layer refreshed: ${context.activeVehicle.model} tuning memory compared against ${context.garageNetwork.length} build clusters.`,
                `Forensic model watching injector risk ${prediction.injectorInefficiency}% and transmission stress ${prediction.transmissionStress}%.`,
                `Digital twin overlay recalibrated around thermal load ${prediction.thermalLoad}/100.`
            ];
            window.JBUIController?.appendCognitionStage?.(discoveries[Math.floor(Math.random() * discoveries.length)]);
        }, 26000);
    }

    function animateNexus() {
        if (!window.gsap) return;
        gsap.fromTo(".omega-panel", { y: 8, scale: 0.992 }, { y: 0, scale: 1, duration: 0.34, stagger: 0.025, ease: "power2.out" });
    }

    function promptForAction(action, context, prediction) {
        const vehicle = context?.activeVehicle;
        const name = vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : "my active vehicle";
        const prompts = {
            forensics: `Run an automotive forensic analysis on ${name}. Detect hidden modifications, ECU remap signals, abnormal stress patterns, injector efficiency, driving aggression, thermal behavior, and component wear from current memory.`,
            "tuning-lab": `Open a smart tuning lab analysis for ${name}. Simulate safe upgrades, estimate horsepower and torque behavior qualitatively, compare throttle maps, fuel curves, suspension tuning, and reliability tradeoffs.`,
            connectivity: `Simulate full vehicle connectivity for ${name}: OBD-II telemetry, Bluetooth ECU sync, Apple CarPlay, Android Auto, cloud streaming, detected modules, live diagnostics, and AI summary.`,
            ecosystem: `Generate the next exploration layer for my automotive ecosystem: new recommendations, hidden insights, tuning competitions, garage network comparisons, dashboard customization, and predictive diagnostics.`,
            carplay: `Simulate Apple CarPlay integration for ${name}. Show what FuelInjector AI would monitor, summarize, and control from a vehicle-safe interface.`,
            "android-auto": `Simulate Android Auto integration for ${name}. Include customizable telemetry tiles, AI assistant shortcuts, route-aware diagnostics, and voice workflows.`,
            "bluetooth-ecu": `Simulate Bluetooth ECU pairing for ${name}. Scan modules, identify tuning fingerprints, summarize live telemetry, and recommend the first diagnostic action.`
        };
        return prompts[action] || `Analyze ${name} with the Omega automotive intelligence layer. Current prediction: failure ${prediction?.failureProbability || "--"}%, stress ${prediction?.stressIndex || "--"}/100.`;
    }

    function stageForAction(action, prediction = {}) {
        const stages = {
            forensics: `Forensic scan armed: boost curve, timing drift, injector risk ${prediction.injectorInefficiency || "--"}%, and wear signatures entering cognition.`,
            "tuning-lab": "Smart tuning lab opened: upgrade simulation, torque behavior, fuel curve, and reliability guardrails routed to AI.",
            connectivity: "Vehicle connectivity simulation scanning OBD-II, CarPlay, Android Auto, Bluetooth ECU, and cloud telemetry paths.",
            ecosystem: "Exploration engine generating new automotive universe layers.",
            carplay: "CarPlay simulation linked to AI-safe vehicle controls.",
            "android-auto": "Android Auto simulation linked to customizable telemetry surfaces.",
            "bluetooth-ecu": "Bluetooth ECU pairing simulation active."
        };
        return stages[action] || "Omega ecosystem action routed to AI.";
    }

    function labelForAction(action) {
        return {
            forensics: "Automotive forensic analysis started",
            "tuning-lab": "Smart tuning lab simulation started",
            connectivity: "Vehicle connectivity scan started",
            ecosystem: "Exploration engine expanded",
            carplay: "CarPlay simulation connected",
            "android-auto": "Android Auto simulation connected",
            "bluetooth-ecu": "Bluetooth ECU simulation connected"
        }[action] || "Omega workflow started";
    }

    function playTone(type = "default") {
        if (!audioEnabled) return;
        try {
            const audio = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audio.createOscillator();
            const gain = audio.createGain();
            const frequencies = { default: 520, success: 660, warning: 880 };
            oscillator.frequency.value = frequencies[type] || 520;
            oscillator.type = "triangle";
            gain.gain.setValueAtTime(0.06, audio.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.18);
            oscillator.connect(gain);
            gain.connect(audio.destination);
            oscillator.start();
            oscillator.stop(audio.currentTime + 0.18);
        } catch (error) {
            console.warn("Omega audio feedback unavailable:", error);
        }
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
    else initialize();

    return { initialize, applyTheme, reactToTelemetry, runAction };
})();
