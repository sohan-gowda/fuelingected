/**
 * FuelInjector.com - Fault Cognition Engine
 */

window.FuelFaultCognition = (function() {
    const SEVERITY = { INFO: 0, WATCH: 1, SERVICE: 2, CRITICAL: 3 };
    let currentFaultState = null;
    let monitoringActive = false;

    function analyzeTelemetry(telemetry) {
        const issues = [];
        if (!telemetry) return issues;
        if (telemetry.engineTemp > 112) issues.push({ type: "thermal_overload", severity: SEVERITY.CRITICAL });
        else if (telemetry.engineTemp > 102) issues.push({ type: "heat_soak_watch", severity: SEVERITY.SERVICE });
        if (telemetry.oilPressure < 2.0) issues.push({ type: "low_oil_pressure", severity: SEVERITY.CRITICAL });
        if (telemetry.batteryVoltage < 12.2) issues.push({ type: "charging_system_low", severity: SEVERITY.SERVICE });
        if (telemetry.vibration > 70) issues.push({ type: "vibration_anomaly", severity: SEVERITY.SERVICE });
        if (telemetry.fuelEfficiency < 10) issues.push({ type: "fuel_efficiency_collapse", severity: SEVERITY.WATCH });
        return issues;
    }

    function detectFault(telemetry, context = {}) {
        const issues = analyzeTelemetry(telemetry);
        if (!issues.length) return null;
        const maxSeverity = Math.max(...issues.map(issue => issue.severity));
        return {
            id: `fault-${Date.now()}`,
            type: issues[0].type,
            severity: maxSeverity,
            timestamp: Date.now(),
            telemetry,
            issues,
            status: "detected",
            context
        };
    }

    async function escalateResponse(fault) {
        currentFaultState = fault;
        console.log("Vehicle fault cognition detected:", fault.type);
        window.JBAdvancedMemory.recordRecommendation(formatFaultType(fault.type), faultGuidance(fault.type), fault.severity >= SEVERITY.CRITICAL ? "high" : "medium");
        window.JBUIController?.showNotification?.(`${formatFaultType(fault.type)} detected`, fault.severity >= SEVERITY.CRITICAL ? "critical" : "warning");
        return fault;
    }

    function faultGuidance(type) {
        const guidance = {
            thermal_overload: "Reduce load, avoid boost pulls, check coolant level, fan operation, radiator flow, and intake temperatures.",
            heat_soak_watch: "Let intake temperatures settle, inspect airflow, and avoid aggressive timing/boost changes until logs stabilize.",
            low_oil_pressure: "Stop hard driving immediately. Verify oil level, grade, pressure sensor, and pump behavior before restarting performance use.",
            charging_system_low: "Inspect battery state, alternator output, ground straps, and accessory load.",
            vibration_anomaly: "Inspect mounts, wheel balance, chain/sprocket condition, plugs, and misfire counters.",
            fuel_efficiency_collapse: "Check tire pressure, air filter, injector spray quality, O2 feedback, and dragging brakes."
        };
        return guidance[type] || "Run a structured diagnostic pass before adding load or tuning changes.";
    }

    function formatFaultType(type) {
        return String(type || "vehicle_fault").split("_").map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
    }

    function startMonitoring() {
        monitoringActive = true;
        console.log("Automotive fault monitoring started");
    }

    function stopMonitoring() {
        monitoringActive = false;
        console.log("Automotive fault monitoring stopped");
    }

    return {
        detectFault,
        detectEmergency: detectFault,
        escalateResponse,
        startMonitoring,
        stopMonitoring,
        getFaultState: () => currentFaultState,
        getEmergencyState: () => currentFaultState,
        analyzeTelemetry,
        analyzeVitals: analyzeTelemetry,
        isMonitoring: () => monitoringActive
    };
})();

window.JBEmergencyCognition = window.FuelFaultCognition;
