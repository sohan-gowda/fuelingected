/**
 * FuelInjector.com - Automotive Telemetry Intelligence
 */

window.FuelTelemetryIntelligence = (function() {
    function calculateVehicleScore(telemetry) {
        if (!telemetry) return 0;
        let score = 100;
        if (telemetry.engineTemp > 105) score -= 26;
        else if (telemetry.engineTemp > 98) score -= 12;
        if (telemetry.batteryVoltage < 12.4 || telemetry.batteryVoltage > 15) score -= 16;
        if (telemetry.oilPressure < 2.2) score -= 24;
        if (telemetry.vibration > 60) score -= 18;
        if (telemetry.throttleResponse < 58) score -= 12;
        if (telemetry.boost > 1.25) score -= 10;
        return Math.max(0, Math.round(score));
    }

    function classifyStatus(score) {
        if (score >= 86) return { status: "OPTIMAL", color: "#32f58b", icon: "optimal" };
        if (score >= 70) return { status: "STABLE", color: "#00d4ff", icon: "stable" };
        if (score >= 48) return { status: "WATCH", color: "#ffb000", icon: "watch" };
        return { status: "SERVICE", color: "#ff3b4f", icon: "service" };
    }

    function generateInsights(latest, history = []) {
        if (!latest) return [];
        const insights = [];
        const recent = history.slice(-5);
        const avg = key => recent.length ? recent.reduce((sum, item) => sum + Number(item[key] || 0), 0) / recent.length : Number(latest[key] || 0);

        if (latest.engineTemp > avg("engineTemp") + 5) {
            insights.push({ type: "thermal_drift", severity: "medium", message: "Engine temperature is running hotter than its recent baseline. Check coolant level, radiator airflow, and intake heat soak." });
        }
        if (latest.fuelEfficiency < avg("fuelEfficiency") * 0.9) {
            insights.push({ type: "fuel_drop", severity: "medium", message: "Fuel efficiency is materially below baseline. Dirty air filter, injector spray pattern, tire pressure, or aggressive throttle inputs may be contributing." });
        }
        if (latest.vibration > avg("vibration") + 10) {
            insights.push({ type: "vibration_increase", severity: "watch", message: "Vibration is elevated. Inspect mounts, chain/wheel balance, plugs, and misfire indicators." });
        }
        if (latest.throttleResponse < 65) {
            insights.push({ type: "soft_throttle", severity: "low", message: "Throttle response is softer than ideal. A throttle body clean, fresh air filter, or refined ECU map may help." });
        }
        return insights;
    }

    function predictFaultProbability(latest, history = []) {
        const score = calculateVehicleScore(latest);
        const riskFactors = [];
        if (!latest) return { probability: 0.1, riskFactors, nextMonitorTime: Date.now() + 60000 };
        if (latest.engineTemp > 105) riskFactors.push("thermal_overload");
        if (latest.oilPressure < 2.2) riskFactors.push("low_oil_pressure");
        if (latest.batteryVoltage < 12.4) riskFactors.push("charging_system_watch");
        if (latest.vibration > 60) riskFactors.push("vibration_anomaly");
        if (history.length > 2 && latest.fuelEfficiency < history[0].fuelEfficiency * 0.88) riskFactors.push("fuel_efficiency_drop");
        return {
            probability: Math.min(0.95, Math.max(0.08, (100 - score) / 100 + riskFactors.length * 0.08)),
            riskFactors,
            nextMonitorTime: Date.now() + 60000
        };
    }

    function calculateStressIndex(latest, behavior = []) {
        if (!latest) return 0;
        const drive = behavior.at?.(-1) || {};
        const thermal = clamp((latest.engineTemp - 82) * 1.6, 0, 45);
        const load = clamp((latest.rpm - 2500) / 80 + latest.boost * 18, 0, 35);
        const aggression = clamp(Number(drive.aggression || 50) * 0.2, 0, 20);
        return Math.round(clamp(thermal + load + aggression, 0, 100));
    }

    function calculateMechanicalConfidence(latest, history = []) {
        const score = calculateVehicleScore(latest);
        const jitter = calculateVariance(history.slice(-6).map(item => item.vibration));
        const tempJitter = calculateVariance(history.slice(-6).map(item => item.engineTemp));
        return Math.round(clamp(score - jitter * 0.18 - tempJitter * 0.28, 0, 100));
    }

    function calculateEcuStability(latest, history = []) {
        if (!latest) return 0;
        const timingVariance = calculateVariance(history.slice(-8).map(item => item.ignitionTiming));
        const boostVariance = calculateVariance(history.slice(-8).map(item => item.boost * 100));
        return Math.round(clamp(96 - timingVariance * 0.7 - boostVariance * 0.24 - Math.max(0, latest.engineTemp - 95) * 0.9, 0, 100));
    }

    function calculateDriveAggression(behavior = [], telemetry = []) {
        const latestBehavior = behavior.at?.(-1) || {};
        const latestTelemetry = telemetry.at?.(-1) || {};
        const braking = Number(latestBehavior.brakingIntensity || latestTelemetry.brakingG * 100 || 50);
        const rpmLoad = clamp((Number(latestTelemetry.rpm || 3000) - 2500) / 45, 0, 38);
        const cornering = Number(latestBehavior.corneringBias || 45) * 0.32;
        return Math.round(clamp(braking * 0.35 + rpmLoad + cornering, 0, 100));
    }

    function predictDiagnostics(context) {
        const latest = context.latest || context.telemetry?.at?.(-1);
        const history = context.telemetry || [];
        const behavior = context.drivingBehavior || [];
        const tire = context.tireWearTrends?.at?.(-1);
        const fault = predictFaultProbability(latest, history);
        const stressIndex = calculateStressIndex(latest, behavior);
        const mechanicalConfidence = calculateMechanicalConfidence(latest, history);
        const ecuStability = calculateEcuStability(latest, history);
        const driveAggression = calculateDriveAggression(behavior, history);
        const thermalLoad = latest ? Math.round(clamp((latest.engineTemp - 75) / 38 * 100, 0, 100)) : 0;

        const injectorInefficiency = probabilityFrom([
            trendDrop(history, "fuelEfficiency") * 4,
            Math.max(0, 72 - Number(latest?.throttleResponse || 72)) * 1.3,
            Math.max(0, Number(latest?.vibration || 0) - 35) * 0.9
        ]);
        const overheatingRisk = probabilityFrom([
            Math.max(0, Number(latest?.engineTemp || 85) - 92) * 4,
            stressIndex * 0.25,
            Math.max(0, trendRise(history, "engineTemp")) * 5
        ]);
        const batteryDegradation = probabilityFrom([
            Math.max(0, 13.6 - Number(latest?.batteryVoltage || 13.8)) * 28,
            Number(behavior.at?.(-1)?.idleCycles || 0) * 1.2
        ]);
        const brakeWear = probabilityFrom([
            Number(behavior.at?.(-1)?.brakingIntensity || 50) * 0.42,
            Number(latest?.brakingG || 0.6) * 28,
            Number(tire?.frontLeft || 0) * 0.28
        ]);
        const transmissionStress = probabilityFrom([
            Math.max(0, Number(latest?.rpm || 3000) - 4200) * 0.018,
            Number(latest?.boost || 0) * 22,
            driveAggression * 0.28
        ]);

        return {
            failureProbability: Math.round(fault.probability * 100),
            stressIndex,
            mechanicalConfidence,
            ecuStability,
            thermalLoad,
            driveAggression,
            injectorInefficiency,
            overheatingRisk,
            batteryDegradation,
            brakeWear,
            transmissionStress,
            tireWearBias: tire?.pattern || "no abnormal tire wear pattern",
            riskFactors: fault.riskFactors
        };
    }

    function generateCognitionStages(context) {
        const prediction = predictDiagnostics(context);
        const active = context.activeVehicle;
        return [
            `Scanning ${active?.make || "vehicle"} telemetry stream`,
            `Comparing ${context.telemetry?.length || 0} remembered drive samples`,
            `Evaluating thermal load at ${prediction.thermalLoad}/100`,
            `Cross-referencing ECU stability at ${prediction.ecuStability}/100`,
            `Failure probability resolved at ${prediction.failureProbability}%`
        ];
    }

    function probabilityFrom(parts) {
        return Math.round(clamp(parts.reduce((sum, value) => sum + Number(value || 0), 8), 0, 96));
    }

    function trendDrop(items, key) {
        if (!items || items.length < 2) return 0;
        const first = items.slice(0, Math.ceil(items.length / 2));
        const second = items.slice(Math.ceil(items.length / 2));
        return Math.max(0, avg(first, key) - avg(second, key));
    }

    function trendRise(items, key) {
        if (!items || items.length < 2) return 0;
        const first = items.slice(0, Math.ceil(items.length / 2));
        const second = items.slice(Math.ceil(items.length / 2));
        return Math.max(0, avg(second, key) - avg(first, key));
    }

    function avg(items, key) {
        if (!items.length) return 0;
        return items.reduce((sum, item) => sum + Number(item[key] || 0), 0) / items.length;
    }

    function calculateVariance(values) {
        const clean = values.filter(value => Number.isFinite(Number(value))).map(Number);
        if (clean.length < 2) return 0;
        const mean = clean.reduce((sum, value) => sum + value, 0) / clean.length;
        return clean.reduce((sum, value) => sum + Math.pow(value - mean, 2), 0) / clean.length;
    }

    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, Number(value) || 0));
    }

    function compareMetrics(current, previous) {
        if (!current || !previous) return null;
        return {
            rpmChange: current.rpm - previous.rpm,
            tempChange: current.engineTemp - previous.engineTemp,
            fuelChange: current.fuelEfficiency - previous.fuelEfficiency,
            throttleChange: current.throttleResponse - previous.throttleResponse,
            boostChange: current.boost - previous.boost
        };
    }

    function generateReport(period = 30) {
        const context = window.JBAdvancedMemory.generateContext();
        const telemetry = context.telemetry.slice(-period);
        if (!telemetry.length) return { message: "No automotive telemetry is available yet." };
        const avg = key => telemetry.reduce((sum, item) => sum + Number(item[key] || 0), 0) / telemetry.length;
        const latest = telemetry.at(-1);
        const score = calculateVehicleScore(latest);
        return {
            period: `Last ${period} telemetry samples`,
            measurements: telemetry.length,
            avgRpm: Math.round(avg("rpm")),
            avgTemp: Math.round(avg("engineTemp")),
            avgFuelEfficiency: Number(avg("fuelEfficiency").toFixed(1)),
            avgBoost: Number(avg("boost").toFixed(2)),
            avgThrottleResponse: Math.round(avg("throttleResponse")),
            avgVehicleScore: score,
            trend: classifyTrend(telemetry),
            report: generateTextReport(score, telemetry.length)
        };
    }

    function classifyTrend(items) {
        if (items.length < 2) return "insufficient_data";
        const first = items.slice(0, Math.ceil(items.length / 2));
        const second = items.slice(Math.ceil(items.length / 2));
        const avg = (arr, key) => arr.reduce((sum, item) => sum + Number(item[key] || 0), 0) / arr.length;
        const fuelDelta = avg(second, "fuelEfficiency") - avg(first, "fuelEfficiency");
        const tempDelta = avg(second, "engineTemp") - avg(first, "engineTemp");
        if (fuelDelta > 0.8 && tempDelta < 2) return "improving";
        if (fuelDelta < -1 || tempDelta > 4) return "declining";
        return "stable";
    }

    function generateTextReport(score, measurements) {
        if (score >= 86) return `Excellent vehicle condition across ${measurements} telemetry samples. Keep current service rhythm.`;
        if (score >= 70) return `Stable vehicle behavior. Monitor fuel efficiency, temperature, and throttle response for drift.`;
        if (score >= 48) return `Vehicle needs attention soon. Run diagnostics before tuning harder.`;
        return `Service priority is high. Avoid performance pulls until the root cause is checked.`;
    }

    return {
        calculateVehicleScore,
        calculateHealthScore: calculateVehicleScore,
        classifyStatus,
        generateInsights,
        predictFaultProbability,
        predictRisk: predictFaultProbability,
        predictDiagnostics,
        generateCognitionStages,
        calculateStressIndex,
        calculateMechanicalConfidence,
        calculateEcuStability,
        calculateDriveAggression,
        compareMetrics,
        generateReport
    };
})();

window.JBHealthIntelligence = window.FuelTelemetryIntelligence;
