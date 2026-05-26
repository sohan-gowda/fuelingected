/**
 * FuelInjector.com - Singularity Vehicle Consciousness
 * Creates a living, grounded vehicle personality from memory, telemetry, and real-world driving modes.
 */

window.FuelSingularity = (function() {
    const scenarios = {
        urban: { label: "Urban stop-go", rpm: -420, temp: 3.2, fuel: -1.1, throttle: -6, boost: -0.12, braking: 0.08, vibration: 5, timing: -2 },
        highway: { label: "Highway cruise", rpm: 360, temp: -1.1, fuel: 1.4, throttle: 5, boost: 0.08, braking: -0.05, vibration: -2, timing: 1 },
        track: { label: "Closed-course attack", rpm: 1280, temp: 8.5, fuel: -3.2, throttle: 14, boost: 0.28, braking: 0.22, vibration: 12, timing: -4 },
        monsoon: { label: "Rain traction watch", rpm: -180, temp: -0.4, fuel: -0.5, throttle: -3, boost: -0.05, braking: 0.03, vibration: 4, timing: -1 }
    };

    let autonomous = false;
    let timer = null;
    let lastSoulLine = "";

    function initialize() {
        bindControls();
        update();
        timer = window.setInterval(() => {
            update();
            if (autonomous) emitAutonomousObservation();
        }, 15000);
    }

    function bindControls() {
        document.querySelectorAll("[data-singularity-action]").forEach(button => {
            button.addEventListener("click", () => applyScenario(button.dataset.singularityAction));
        });
        document.getElementById("autonomy-toggle")?.addEventListener("click", () => {
            autonomous = !autonomous;
            setText("autonomy-state", autonomous ? "Self-evolving" : "Observing");
            setText("autonomy-toggle", autonomous ? "Pause autonomous consciousness" : "Activate vehicle consciousness");
            window.JBUIController?.appendCognitionStage?.(autonomous ? "Autonomous vehicle consciousness is now reshaping priorities from live memory." : "Autonomous vehicle consciousness returned to observation mode.");
            window.JBUIController?.showNotification?.(autonomous ? "Vehicle consciousness activated" : "Vehicle consciousness observing", "info");
            if (autonomous) emitAutonomousObservation(true);
        });
    }

    function update() {
        const context = window.JBAdvancedMemory?.generateContext?.();
        if (!context) return null;
        const prediction = window.FuelTelemetryIntelligence?.predictDiagnostics?.(context);
        const dna = calculateDNA(context, prediction);
        renderDNA(dna);
        renderSoul(context, prediction, dna);
        tuneInterface(dna, prediction);
        return { context, prediction, dna };
    }

    function calculateDNA(context, prediction = {}) {
        const latest = context.latest || context.telemetry?.at?.(-1) || {};
        const behavior = context.drivingBehavior?.at?.(-1) || {};
        const insight = context.telemetryInsights || {};
        return {
            aggression: clamp(prediction.driveAggression ?? behavior.aggression ?? 50),
            thermalHabit: clamp(prediction.thermalLoad ?? (Number(latest.engineTemp || 90) - 75) * 2.4),
            throttleInstinct: clamp(Number(latest.throttleResponse || insight.avgThrottleResponse || 70)),
            brakingSignature: clamp(Number(behavior.brakingIntensity || latest.brakingG * 100 || 55)),
            tuningTemperament: clamp(48 + Number(latest.boost || 0) * 32 + (context.activeVehicle?.mods?.length || 0) * 6),
            reliabilityDiscipline: clamp(prediction.mechanicalConfidence ?? 76),
            fuelIntelligence: clamp((Number(insight.avgFuelEfficiency || latest.fuelEfficiency || 12) / (context.activeVehicle?.type === "bike" ? 35 : 16)) * 82)
        };
    }

    function renderDNA(dna) {
        const score = Math.round((dna.reliabilityDiscipline + dna.throttleInstinct + dna.fuelIntelligence + (100 - Math.abs(dna.thermalHabit - 48))) / 4);
        setText("vehicle-dna-score", `${score}/100`);
        const node = document.getElementById("vehicle-dna-bars");
        if (!node) return;
        node.innerHTML = [
            ["Aggression", dna.aggression],
            ["Thermal", dna.thermalHabit],
            ["Throttle", dna.throttleInstinct],
            ["Braking", dna.brakingSignature],
            ["Tuning", dna.tuningTemperament],
            ["Reliability", dna.reliabilityDiscipline]
        ].map(([label, value]) => `
            <div class="dna-row">
                <span>${label}</span>
                <i><b style="width:${Math.round(value)}%"></b></i>
                <strong>${Math.round(value)}</strong>
            </div>
        `).join("");
    }

    function renderSoul(context, prediction = {}, dna = {}) {
        const vehicle = context.activeVehicle;
        const soulName = vehicle.type === "bike" ? "Apex Pulse" : dna.tuningTemperament > 68 ? "Boosted Sentinel" : "Urban Striker";
        const lines = [
            `${vehicle.model} feels ${dna.aggression > 68 ? "restless and performance-biased" : "controlled but alert"} today. Thermal load is ${prediction.thermalLoad}/100.`,
            `Machine personality: ${dna.throttleInstinct > 76 ? "sharp throttle instinct" : "measured throttle response"}, ${dna.brakingSignature > 70 ? "heavy braking signature" : "balanced braking rhythm"}.`,
            `Real-world read: ${prediction.failureProbability}% failure probability, ${prediction.ecuStability}/100 ECU stability, ${prediction.injectorInefficiency}% injector suspicion.`
        ];
        const line = lines[Math.floor(Date.now() / 12000) % lines.length];
        setText("vehicle-soul-name", soulName);
        setText("vehicle-soul-line", line);
        lastSoulLine = line;
    }

    function tuneInterface(dna, prediction = {}) {
        document.documentElement.style.setProperty("--singularity-breath", `${2.8 - clamp(dna.aggression, 0, 80) / 80}s`);
        document.documentElement.style.setProperty("--singularity-load", `${Math.max(0.18, clamp(prediction.thermalLoad || dna.thermalHabit, 0, 100) / 100)}`);
        document.body.dataset.consciousness = autonomous ? "awake" : "observing";
    }

    function applyScenario(name) {
        const scenario = scenarios[name] || scenarios.urban;
        const context = window.JBAdvancedMemory?.generateContext?.();
        const latest = context?.latest;
        if (!latest) return;
        const next = {
            ...latest,
            timestamp: Date.now(),
            rpm: clampNumber(latest.rpm + scenario.rpm, 850, 6800),
            engineTemp: Number(clampNumber(latest.engineTemp + scenario.temp, 76, 115).toFixed(1)),
            fuelEfficiency: Number(clampNumber(latest.fuelEfficiency + scenario.fuel, 5, 42).toFixed(1)),
            batteryVoltage: Number(clampNumber(latest.batteryVoltage + (name === "urban" ? -0.1 : 0.03), 12.1, 14.8).toFixed(1)),
            oilPressure: Number(clampNumber(latest.oilPressure + (name === "track" ? -0.18 : 0.04), 2.0, 4.6).toFixed(1)),
            throttleResponse: Math.round(clampNumber(latest.throttleResponse + scenario.throttle, 42, 98)),
            boost: Number(clampNumber(latest.boost + scenario.boost, 0, 1.35).toFixed(2)),
            brakingG: Number(clampNumber(latest.brakingG + scenario.braking, 0.18, 1.25).toFixed(2)),
            vibration: Math.round(clampNumber(latest.vibration + scenario.vibration, 8, 88)),
            ignitionTiming: Math.round(clampNumber(latest.ignitionTiming + scenario.timing, 6, 32))
        };
        window.JBAdvancedMemory.recordTelemetry(next);
        window.JBCloudSyncEngine?.queueSync?.("telemetry", next);
        setText("realworld-state", scenario.label);
        window.JBUIController?.refreshContextViews?.();
        window.JBUIController?.appendCognitionStage?.(`Real-world simulation active: ${scenario.label} telemetry injected into vehicle memory.`, name === "track" ? "medium" : "normal");
        submitPrompt(`Interpret the ${scenario.label} real-world telemetry shift for my active vehicle. Explain what the vehicle is telling me, what changed, and what I should do next.`);
    }

    function emitAutonomousObservation(force = false) {
        const state = update();
        if (!state) return;
        const { context, prediction, dna } = state;
        const hour = new Date().getHours();
        const lateNight = hour >= 22 || hour < 5;
        const observations = [
            lateNight && dna.aggression > 62 ? `You usually drive harder at night. ${context.activeVehicle.model} is showing rear-load and braking intensity patterns worth calming down.` : "",
            prediction.thermalLoad > 60 ? `Thermal pattern resembles tuned high-load profiles. I recommend cooling discipline before performance pulls.` : "",
            prediction.injectorInefficiency > 48 ? `Fuel behavior and throttle softness suggest injector or airflow inefficiency is becoming part of the vehicle DNA.` : "",
            dna.reliabilityDiscipline > 78 ? `${context.activeVehicle.model} is mechanically confident right now. This is a good baseline moment to save logs before modifications.` : "",
            lastSoulLine
        ].filter(Boolean);
        const observation = observations[Math.floor(Math.random() * observations.length)];
        if (!observation) return;
        window.JBAdvancedMemory?.recordCognitionEvent?.("singularity", observation, prediction.thermalLoad > 65 ? "medium" : "low", { prediction, dna });
        window.JBUIController?.appendCognitionStage?.(observation, prediction.thermalLoad > 65 ? "medium" : "normal");
        if (force) submitPrompt(`Vehicle consciousness observation: ${observation} Explain this like the vehicle itself is speaking, with grounded next steps.`);
    }

    function submitPrompt(prompt) {
        const input = document.getElementById("message-input");
        if (!input || window.JBAIEngine?.isProcessing?.()) return;
        input.value = prompt;
        document.getElementById("send-btn")?.click();
    }

    function setText(id, value) {
        const node = document.getElementById(id);
        if (node) node.textContent = value;
    }

    function clamp(value, min = 0, max = 100) {
        return Math.min(max, Math.max(min, Number(value) || 0));
    }

    function clampNumber(value, min, max) {
        return Math.min(max, Math.max(min, Number(value) || 0));
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
    else initialize();

    return { initialize, update, applyScenario, emitAutonomousObservation, calculateDNA };
})();
