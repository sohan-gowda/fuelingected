/**
 * FuelInjector.com - Automotive Memory Graph
 * Local-first garage memory designed for Firebase cloud sync.
 */

window.JBAdvancedMemory = (function() {
    const MEMORY_VERSION = 10;
    const STORAGE_KEY = "fuelinjector_automotive_os_memory";
    const MAX_ENTRIES = 1400;
    const now = Date.now();
    const day = 24 * 60 * 60 * 1000;

    const seedMemory = {
        version: MEMORY_VERSION,
        owner: {
            id: "fuelinjector-local-owner",
            name: "Sohan",
            profile: "performance-focused driver",
            preferences: {
                tone: "expert, direct, cinematic",
                drivingStyle: "spirited city and highway driving",
                reliabilityBias: "balanced performance with daily usability",
                units: "metric"
            }
        },
        garage: [
            {
                id: "garage-gti",
                type: "car",
                make: "Volkswagen",
                model: "Polo GT TSI",
                year: 2021,
                engine: "1.0 TSI turbo petrol",
                transmission: "6-speed torque converter",
                mileageKm: 38240,
                fuelType: "petrol",
                mods: ["performance air filter", "Stage 1 ECU map", "iridium spark plugs"],
                tuningProfile: "daily fast road",
                target: "sharper throttle response without heat soak"
            },
            {
                id: "garage-rr310",
                type: "bike",
                make: "TVS",
                model: "Apache RR 310",
                year: 2022,
                engine: "312 cc single-cylinder liquid-cooled",
                transmission: "6-speed manual",
                mileageKm: 18450,
                fuelType: "petrol",
                mods: ["slip-on exhaust", "sport brake pads"],
                tuningProfile: "weekend canyon and commute",
                target: "recover mileage while keeping throttle crisp"
            }
        ],
        activeVehicleId: "garage-gti",
        telemetryHistory: [
            { timestamp: now - 30 * day, vehicleId: "garage-rr310", rpm: 5200, engineTemp: 89, fuelEfficiency: 32.2, batteryVoltage: 13.8, oilPressure: 3.4, throttleResponse: 72, boost: 0, brakingG: 0.62, vibration: 34, ignitionTiming: 24 },
            { timestamp: now - 21 * day, vehicleId: "garage-rr310", rpm: 5600, engineTemp: 91, fuelEfficiency: 31.7, batteryVoltage: 13.7, oilPressure: 3.2, throttleResponse: 70, boost: 0, brakingG: 0.64, vibration: 38, ignitionTiming: 23 },
            { timestamp: now - 14 * day, vehicleId: "garage-rr310", rpm: 6100, engineTemp: 94, fuelEfficiency: 29.5, batteryVoltage: 13.6, oilPressure: 3.1, throttleResponse: 66, boost: 0, brakingG: 0.67, vibration: 45, ignitionTiming: 21 },
            { timestamp: now - 7 * day, vehicleId: "garage-rr310", rpm: 5900, engineTemp: 96, fuelEfficiency: 28.3, batteryVoltage: 13.5, oilPressure: 3.0, throttleResponse: 64, boost: 0, brakingG: 0.66, vibration: 52, ignitionTiming: 20 },
            { timestamp: now - 4 * day, vehicleId: "garage-gti", rpm: 3800, engineTemp: 90, fuelEfficiency: 15.1, batteryVoltage: 14.1, oilPressure: 3.8, throttleResponse: 77, boost: 0.72, brakingG: 0.74, vibration: 22, ignitionTiming: 17 },
            { timestamp: now - 2 * day, vehicleId: "garage-gti", rpm: 4300, engineTemp: 94, fuelEfficiency: 14.3, batteryVoltage: 14.0, oilPressure: 3.7, throttleResponse: 73, boost: 0.82, brakingG: 0.76, vibration: 28, ignitionTiming: 15 },
            { timestamp: now - 2 * 60 * 60 * 1000, vehicleId: "garage-gti", rpm: 4200, engineTemp: 92, fuelEfficiency: 14.8, batteryVoltage: 14.0, oilPressure: 3.7, throttleResponse: 75, boost: 0.8, brakingG: 0.75, vibration: 25, ignitionTiming: 16 }
        ],
        drivingBehavior: [
            { timestamp: now - 12 * day, vehicleId: "garage-gti", aggression: 58, corneringBias: 42, brakingIntensity: 64, idleCycles: 12, tractionEvents: 1 },
            { timestamp: now - 6 * day, vehicleId: "garage-gti", aggression: 66, corneringBias: 54, brakingIntensity: 72, idleCycles: 16, tractionEvents: 2 },
            { timestamp: now - day, vehicleId: "garage-gti", aggression: 69, corneringBias: 57, brakingIntensity: 75, idleCycles: 18, tractionEvents: 2 },
            { timestamp: now - 10 * day, vehicleId: "garage-rr310", aggression: 71, corneringBias: 68, brakingIntensity: 70, idleCycles: 8, tractionEvents: 1 },
            { timestamp: now - 3 * day, vehicleId: "garage-rr310", aggression: 76, corneringBias: 73, brakingIntensity: 78, idleCycles: 9, tractionEvents: 2 }
        ],
        tireWearTrends: [
            { timestamp: now - 15 * day, vehicleId: "garage-gti", frontLeft: 38, frontRight: 36, rearLeft: 28, rearRight: 29, pattern: "front-biased braking wear" },
            { timestamp: now - 2 * day, vehicleId: "garage-gti", frontLeft: 43, frontRight: 41, rearLeft: 31, rearRight: 32, pattern: "front outer edge increasing" },
            { timestamp: now - 9 * day, vehicleId: "garage-rr310", frontLeft: 0, frontRight: 0, rearLeft: 48, rearRight: 48, pattern: "rear center flattening with right-edge heat" }
        ],
        maintenanceLogs: [
            { timestamp: now - 70 * day, vehicleId: "garage-gti", title: "Oil and filter service", odometer: 35200, cost: 6200, notes: "Synthetic 5W-40, OEM filter" },
            { timestamp: now - 36 * day, vehicleId: "garage-gti", title: "Spark plug inspection", odometer: 37100, cost: 1800, notes: "Iridium plugs clean, mild carbon trace" },
            { timestamp: now - 25 * day, vehicleId: "garage-rr310", title: "Chain clean and lube", odometer: 17980, cost: 450, notes: "Slack adjusted" },
            { timestamp: now - 12 * day, vehicleId: "garage-rr310", title: "Air filter inspection", odometer: 18250, cost: 0, notes: "Filter looked dusty after highway run" }
        ],
        faultMemory: [
            { timestamp: now - 10 * day, vehicleId: "garage-gti", code: "P0299-shadow", severity: "watch", title: "Mild turbo lag window", notes: "Boost arrives slightly late below 2200 RPM during hot intake conditions." },
            { timestamp: now - 6 * day, vehicleId: "garage-rr310", code: "FI-ECO-12", severity: "medium", title: "Mileage drop", notes: "Fuel efficiency reduced about 12% versus last month." }
        ],
        ecuReports: [
            { timestamp: now - 3 * day, vehicleId: "garage-gti", title: "Stage 1 map review", notes: "Timing correction is mild under high intake temperatures. AFR stable at wide-open throttle." },
            { timestamp: now - 5 * day, vehicleId: "garage-rr310", title: "Throttle map behavior", notes: "Response feels softer in mid-range; injector spray consistency should be inspected if mileage continues dropping." }
        ],
        marketplaceWatch: [
            { id: "mk-1", title: "Used Octavia vRS", price: 2450000, insight: "Strong value if DSG service history is clean." },
            { id: "mk-2", title: "KTM RC 390 Gen 3", price: 285000, insight: "Sharper track platform than RR 310, higher heat and service intensity." }
        ],
        garageNetwork: [
            { id: "net-1", build: "Polo GT TSI Stage 1 daily", sampleSize: 118, commonIssue: "heat-soak timing correction after repeated pulls", bestConfig: "closed intake, fresh plugs, conservative low-RPM torque request" },
            { id: "net-2", build: "RR 310 sport commute", sampleSize: 86, commonIssue: "mileage drop after freer exhaust without filter maintenance", bestConfig: "clean filter, chain alignment, injector service every 12k km" }
        ],
        marketIntelligence: [
            { timestamp: now - day, segment: "used hot hatch", demand: 74, priceTrend: "firm", insight: "Clean turbo-petrol automatics are holding value when service records are complete." },
            { timestamp: now - day, segment: "sport bike 300-400cc", demand: 69, priceTrend: "selective", insight: "Buyers discount heavily for track abuse, tire neglect, and heat-related service gaps." }
        ],
        racingSessions: [
            { timestamp: now - 20 * day, vehicleId: "garage-gti", zeroToHundred: 9.1, braking100To0: 39.4, corneringG: 0.82, tractionLoss: 1, efficiency: 78 },
            { timestamp: now - 5 * day, vehicleId: "garage-gti", zeroToHundred: 8.8, braking100To0: 38.7, corneringG: 0.86, tractionLoss: 2, efficiency: 81 }
        ],
        cognitionEvents: [
            { timestamp: now - 3 * 60 * 60 * 1000, type: "autonomous", priority: "medium", text: "Ignition timing correction rose under higher load; intake temperature should be watched during repeat pulls." },
            { timestamp: now - 90 * 60 * 1000, type: "autonomous", priority: "low", text: "Fuel efficiency recovered slightly after the last stable drive cycle, but throttle response is still below ideal." }
        ],
        multimodalInputs: [],
        documents: [
            {
                id: "doc-insurance-gti",
                vehicleId: "garage-gti",
                title: "Comprehensive insurance policy",
                category: "insurance",
                fileName: "polo-gti-insurance.pdf",
                size: 284000,
                contentType: "application/pdf",
                storagePath: "",
                uploadedAt: now - 18 * day,
                expiryDate: new Date(now + 72 * day).toISOString(),
                metadata: { provider: "Demo insurer", confidence: 0.82 },
                status: "active",
                summary: "Insurance document classified with renewal window approaching in roughly 10 weeks."
            },
            {
                id: "doc-service-gti",
                vehicleId: "garage-gti",
                title: "Oil and filter invoice",
                category: "service",
                fileName: "oil-service-invoice.pdf",
                size: 92000,
                contentType: "application/pdf",
                storagePath: "",
                uploadedAt: now - 70 * day,
                expiryDate: "",
                metadata: { odometer: 35200, confidence: 0.88 },
                status: "archived",
                summary: "Service invoice linked to maintenance history and oil interval intelligence."
            }
        ],
        connectivitySessions: [],
        diagnosticsReports: [],
        tuningProfiles: [
            { id: "tune-gti-daily", vehicleId: "garage-gti", title: "Daily Fast Road", status: "active", torqueBias: "moderate low-rpm torque", reliabilityScore: 82, notes: "Stable Stage 1 map with heat-soak guardrails." }
        ],
        conversationHistory: [],
        recommendations: [],
        settings: { cloudSync: true, telemetryFrequency: "realtime", voiceDiagnostics: true, marketplaceRegion: "India" },
        lastUpdate: now
    };

    let memory = load();

    function clone(value) {
        if (typeof structuredClone === "function") return structuredClone(value);
        return JSON.parse(JSON.stringify(value));
    }

    function load() {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (!stored) return clone(seedMemory);
            const parsed = JSON.parse(stored);
            return mergeMemory(clone(seedMemory), parsed);
        } catch (error) {
            console.warn("FuelInjector memory load failed; using seed garage", error);
            return clone(seedMemory);
        }
    }

    function mergeMemory(base, incoming) {
        return {
            ...base,
            ...incoming,
            owner: { ...base.owner, ...(incoming.owner || {}) },
            settings: { ...base.settings, ...(incoming.settings || {}) },
            garage: incoming.garage?.length ? incoming.garage : base.garage,
            telemetryHistory: incoming.telemetryHistory?.length ? incoming.telemetryHistory : base.telemetryHistory,
            maintenanceLogs: incoming.maintenanceLogs?.length ? incoming.maintenanceLogs : base.maintenanceLogs,
            drivingBehavior: incoming.drivingBehavior?.length ? incoming.drivingBehavior : base.drivingBehavior,
            tireWearTrends: incoming.tireWearTrends?.length ? incoming.tireWearTrends : base.tireWearTrends,
            faultMemory: incoming.faultMemory?.length ? incoming.faultMemory : base.faultMemory,
            ecuReports: incoming.ecuReports?.length ? incoming.ecuReports : base.ecuReports,
            marketplaceWatch: incoming.marketplaceWatch?.length ? incoming.marketplaceWatch : base.marketplaceWatch,
            garageNetwork: incoming.garageNetwork?.length ? incoming.garageNetwork : base.garageNetwork,
            marketIntelligence: incoming.marketIntelligence?.length ? incoming.marketIntelligence : base.marketIntelligence,
            racingSessions: incoming.racingSessions?.length ? incoming.racingSessions : base.racingSessions,
            cognitionEvents: incoming.cognitionEvents || base.cognitionEvents,
            multimodalInputs: incoming.multimodalInputs || base.multimodalInputs,
            documents: incoming.documents || base.documents,
            connectivitySessions: incoming.connectivitySessions || base.connectivitySessions,
            diagnosticsReports: incoming.diagnosticsReports || base.diagnosticsReports,
            tuningProfiles: incoming.tuningProfiles || base.tuningProfiles,
            conversationHistory: incoming.conversationHistory || base.conversationHistory,
            recommendations: incoming.recommendations || base.recommendations,
            version: MEMORY_VERSION
        };
    }

    function saveMemory() {
        memory.lastUpdate = Date.now();
        localStorage.setItem(STORAGE_KEY, JSON.stringify(memory));
    }

    function pushCapped(collection, entry) {
        memory[collection].push(entry);
        if (memory[collection].length > MAX_ENTRIES) memory[collection].shift();
        saveMemory();
        return entry;
    }

    function getActiveVehicle() {
        return memory.garage.find(vehicle => vehicle.id === memory.activeVehicleId) || memory.garage[0];
    }

    function getVehicleTelemetry(vehicleId = memory.activeVehicleId, days = 45) {
        const cutoff = Date.now() - days * day;
        return memory.telemetryHistory.filter(item => item.vehicleId === vehicleId && item.timestamp >= cutoff);
    }

    function recordTelemetry(data) {
        return pushCapped("telemetryHistory", {
            timestamp: data.timestamp || Date.now(),
            vehicleId: data.vehicleId || memory.activeVehicleId,
            rpm: Number(data.rpm || 0),
            engineTemp: Number(data.engineTemp || 0),
            fuelEfficiency: Number(data.fuelEfficiency || 0),
            batteryVoltage: Number(data.batteryVoltage || 0),
            oilPressure: Number(data.oilPressure || 0),
            throttleResponse: Number(data.throttleResponse || 0),
            boost: Number(data.boost || 0),
            brakingG: Number(data.brakingG || 0),
            vibration: Number(data.vibration || 0),
            ignitionTiming: Number(data.ignitionTiming || 0)
        });
    }

    function recordConversation(userMessage, aiResponse, intent, context = {}) {
        return pushCapped("conversationHistory", {
            timestamp: Date.now(),
            user: userMessage,
            ai: aiResponse,
            intent,
            sentiment: detectSentiment(userMessage),
            context
        });
    }

    function recordRecommendation(title, body, priority = "medium") {
        return pushCapped("recommendations", { timestamp: Date.now(), title, body, priority });
    }

    function recordCognitionEvent(type, text, priority = "medium", meta = {}) {
        return pushCapped("cognitionEvents", { timestamp: Date.now(), type, text, priority, meta });
    }

    function recordMultimodalInput(kind, summary, meta = {}) {
        return pushCapped("multimodalInputs", { timestamp: Date.now(), kind, summary, meta });
    }

    function recordDocument(document) {
        const entry = {
            id: document.id || `doc-${Date.now()}`,
            vehicleId: document.vehicleId || memory.activeVehicleId,
            title: document.title || document.fileName || "Vehicle document",
            category: document.category || "document",
            fileName: document.fileName || "document",
            size: Number(document.size || 0),
            contentType: document.contentType || "",
            storagePath: document.storagePath || "",
            downloadUrl: document.downloadUrl || "",
            uploadedAt: document.uploadedAt || Date.now(),
            expiryDate: document.expiryDate || "",
            metadata: document.metadata || {},
            status: document.status || "active",
            summary: document.summary || "Document stored in vehicle memory."
        };
        return pushCapped("documents", entry);
    }

    function recordConnectivitySession(session) {
        return pushCapped("connectivitySessions", {
            id: session.id || `link-${Date.now()}`,
            vehicleId: session.vehicleId || memory.activeVehicleId,
            type: session.type || "obd",
            status: session.status || "connected",
            startedAt: session.startedAt || Date.now(),
            endedAt: session.endedAt || null,
            modules: session.modules || [],
            telemetrySample: session.telemetrySample || null,
            summary: session.summary || "Vehicle connection session recorded."
        });
    }

    function recordDiagnosticsReport(report) {
        return pushCapped("diagnosticsReports", {
            id: report.id || `report-${Date.now()}`,
            vehicleId: report.vehicleId || memory.activeVehicleId,
            createdAt: report.createdAt || Date.now(),
            title: report.title || "AI diagnostics report",
            severity: report.severity || "normal",
            score: Number(report.score || 0),
            findings: report.findings || [],
            recommendation: report.recommendation || ""
        });
    }

    function detectSentiment(text) {
        if (/stuck|worried|noise|overheat|failure|broke|danger/i.test(text)) return "concerned";
        if (/faster|tune|upgrade|boost|power|performance/i.test(text)) return "performance";
        if (/mileage|fuel|economy|cost/i.test(text)) return "efficiency";
        return "neutral";
    }

    function getTelemetryInsights(vehicleId = memory.activeVehicleId) {
        const telemetry = getVehicleTelemetry(vehicleId);
        if (!telemetry.length) return null;
        const avg = key => telemetry.reduce((sum, item) => sum + Number(item[key] || 0), 0) / telemetry.length;
        const latest = telemetry.at(-1);
        const firstHalf = telemetry.slice(0, Math.ceil(telemetry.length / 2));
        const secondHalf = telemetry.slice(Math.ceil(telemetry.length / 2));
        const delta = key => avgFor(secondHalf, key) - avgFor(firstHalf, key);

        return {
            latest,
            measurements: telemetry.length,
            avgRpm: Math.round(avg("rpm")),
            avgTemp: Math.round(avg("engineTemp")),
            avgFuelEfficiency: Number(avg("fuelEfficiency").toFixed(1)),
            avgVoltage: Number(avg("batteryVoltage").toFixed(1)),
            avgOilPressure: Number(avg("oilPressure").toFixed(1)),
            avgThrottleResponse: Math.round(avg("throttleResponse")),
            avgBoost: Number(avg("boost").toFixed(2)),
            avgVibration: Math.round(avg("vibration")),
            fuelDelta: Number(delta("fuelEfficiency").toFixed(1)),
            tempDelta: Number(delta("engineTemp").toFixed(1)),
            vibrationDelta: Number(delta("vibration").toFixed(1)),
            timingDelta: Number(delta("ignitionTiming").toFixed(1))
        };
    }

    function avgFor(items, key) {
        if (!items.length) return 0;
        return items.reduce((sum, item) => sum + Number(item[key] || 0), 0) / items.length;
    }

    function generateContext() {
        const activeVehicle = getActiveVehicle();
        return {
            owner: memory.owner,
            garage: memory.garage,
            activeVehicle,
            telemetry: getVehicleTelemetry(activeVehicle.id),
            telemetryInsights: getTelemetryInsights(activeVehicle.id),
            maintenanceLogs: memory.maintenanceLogs.filter(item => item.vehicleId === activeVehicle.id).slice(-8),
            drivingBehavior: memory.drivingBehavior.filter(item => item.vehicleId === activeVehicle.id).slice(-8),
            tireWearTrends: memory.tireWearTrends.filter(item => item.vehicleId === activeVehicle.id).slice(-8),
            faultMemory: memory.faultMemory.filter(item => item.vehicleId === activeVehicle.id).slice(-8),
            ecuReports: memory.ecuReports.filter(item => item.vehicleId === activeVehicle.id).slice(-6),
            marketplaceWatch: memory.marketplaceWatch,
            garageNetwork: memory.garageNetwork,
            marketIntelligence: memory.marketIntelligence,
            racingSessions: memory.racingSessions.filter(item => item.vehicleId === activeVehicle.id).slice(-6),
            cognitionEvents: memory.cognitionEvents.slice(-12),
            multimodalInputs: memory.multimodalInputs.slice(-8),
            documents: memory.documents.filter(item => item.vehicleId === activeVehicle.id).slice(-16),
            connectivitySessions: memory.connectivitySessions.filter(item => item.vehicleId === activeVehicle.id).slice(-12),
            diagnosticsReports: memory.diagnosticsReports.filter(item => item.vehicleId === activeVehicle.id).slice(-10),
            tuningProfiles: memory.tuningProfiles.filter(item => item.vehicleId === activeVehicle.id).slice(-8),
            recentConversations: memory.conversationHistory.slice(-8),
            recommendations: memory.recommendations.slice(-8),
            settings: memory.settings
        };
    }

    function replaceMemory(nextMemory) {
        memory = mergeMemory(clone(seedMemory), nextMemory || {});
        saveMemory();
    }

    function setActiveVehicle(vehicleId) {
        if (memory.garage.some(vehicle => vehicle.id === vehicleId)) {
            memory.activeVehicleId = vehicleId;
            saveMemory();
        }
    }

    function setOwnerInfo(info) {
        memory.owner = { ...memory.owner, ...info };
        saveMemory();
    }

    saveMemory();

    return {
        getMemory: () => memory,
        saveMemory,
        replaceMemory,
        generateContext,
        getActiveVehicle,
        getTelemetryInsights,
        getVehicleTelemetry,
        recordTelemetry,
        recordConversation,
        recordRecommendation,
        recordCognitionEvent,
        recordMultimodalInput,
        recordDocument,
        recordConnectivitySession,
        recordDiagnosticsReport,
        setActiveVehicle,
        setOwnerInfo,
        setPatientInfo: setOwnerInfo,
        rememberPreference: (key, value) => {
            memory.settings[key] = value;
            saveMemory();
        },
        getPreference: (key, fallback = null) => memory.settings[key] ?? fallback
    };
})();
