/**
 * FuelInjector.com - Autonomous Vehicle Cognition Agent
 */

window.FuelAgenticCognition = (function() {
    let timer = null;
    let lastSignature = "";
    let active = false;

    function start() {
        if (active) return;
        active = true;
        runCycle("boot");
        timer = window.setInterval(() => runCycle("interval"), 12000);
    }

    function stop() {
        active = false;
        if (timer) window.clearInterval(timer);
        timer = null;
    }

    function runCycle(trigger = "manual") {
        if (!window.JBAdvancedMemory || !window.FuelTelemetryIntelligence) return null;
        const context = window.JBAdvancedMemory.generateContext();
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        const thought = synthesizeThought(context, prediction, trigger);
        const signature = `${thought.priority}:${thought.text}`;
        if (signature !== lastSignature) {
            lastSignature = signature;
            window.JBAdvancedMemory.recordCognitionEvent("autonomous", thought.text, thought.priority, { prediction, trigger });
            if (thought.priority !== "low") window.JBNotifications?.notify?.(thought.text, thought.priority === "critical" ? "critical" : "warning");
        }
        window.JBUIController?.renderCognitionSnapshot?.(prediction, thought);
        window.JBUIController?.refreshContextViews?.();
        return { context, prediction, thought };
    }

    function synthesizeThought(context, prediction, trigger) {
        const vehicle = context.activeVehicle;
        const latest = context.latest || context.telemetry.at(-1) || {};
        const trend = context.telemetryInsights || {};

        if (prediction.batteryDegradation > 45) {
            return {
                priority: "high",
                text: `Battery discharge irregularity detected during idle cycles. Charging system confidence is falling; monitor voltage around ${latest.batteryVoltage || "--"} V.`
            };
        }

        if (prediction.injectorInefficiency > 52 || trend.fuelDelta < -1.2) {
            return {
                priority: "medium",
                text: `Throttle response degradation and fuel drift suggest injector contamination probability is rising on the ${vehicle.model}.`
            };
        }

        if (prediction.brakeWear > 58) {
            return {
                priority: "medium",
                text: `Braking intensity and tire wear pattern point to aggressive front-end load. Brake pad and tire inspection is recommended before performance mode.`
            };
        }

        if (prediction.thermalLoad > 68 || prediction.ecuStability < 70) {
            return {
                priority: "medium",
                text: `ECU stability is ${prediction.ecuStability}/100 under thermal load ${prediction.thermalLoad}/100. Intake temperature and timing correction should be watched.`
            };
        }

        if (prediction.driveAggression > 70) {
            return {
                priority: "low",
                text: `Drive aggression is elevated at ${prediction.driveAggression}/100. Suspension calibration and tire pressures can improve consistency.`
            };
        }

        return {
            priority: "low",
            text: `Autonomous scan complete. ${vehicle.model} remains mechanically confident at ${prediction.mechanicalConfidence}/100 with failure probability ${prediction.failureProbability}%.`
        };
    }

    function getSnapshot() {
        const context = window.JBAdvancedMemory?.generateContext?.();
        if (!context) return null;
        return {
            context,
            prediction: window.FuelTelemetryIntelligence.predictDiagnostics(context),
            stages: window.FuelTelemetryIntelligence.generateCognitionStages(context)
        };
    }

    return {
        start,
        stop,
        runCycle,
        getSnapshot,
        isActive: () => active
    };
})();
