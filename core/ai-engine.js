/**
 * FuelInjector.com - Conversational Automotive Reasoning Engine
 */

window.JBAIEngine = (function() {
    let isProcessing = false;
    let conversationState = {
        lastIntent: "conversation",
        lastSubject: "",
        lastVehicleId: null,
        lastSearchQuery: "",
        turn: 0
    };

    const intentRules = [
        ["fault", /fault|code|check engine|noise|vibration|overheat|heating|misfire|knock|warning|failure|issue/i],
        ["fuel", /mileage|fuel|economy|consumption|range|efficiency|petrol|diesel/i],
        ["tuning", /tune|remap|ecu|boost|turbo|lag|power|torque|mod|upgrade|exhaust|intake/i],
        ["maintenance", /service|maintenance|oil|filter|brake|tire|tyre|chain|invoice|interval/i],
        ["marketplace", /buy|sell|price|market|compare|versus|vs|value|used/i],
        ["racing", /race|racing|0-100|acceleration|corner|traction|braking|lap|performance mode/i],
        ["network", /community|garage network|mechanic|builds|share|crowd|common issue/i],
        ["multimodal", /upload|image|photo|sound|audio|dashboard|scan|ocr|invoice/i],
        ["forensics", /forensic|hidden mod|hidden modification|detect.*mod|tuning fingerprint|aftermarket|remap signal|stress pattern/i],
        ["connectivity", /carplay|android auto|obd|bluetooth ecu|pair|connect vehicle|vehicle connectivity|cloud telemetry/i],
        ["soul", /soul|consciousness|vehicle dna|machine personality|living|self-aware|emotion|habit|real-world|real world|urban|highway|monsoon|rain|track/i],
        ["agentic", /predict|autonomous|proactive|think|cognition|failure probability|future/i],
        ["telemetry", /rpm|temperature|battery|voltage|oil pressure|throttle|braking|engine condition|telemetry|condition/i]
    ];

    function classifyIntent(message) {
        const lower = message.toLowerCase();
        const scores = intentRules.map(([name, rule]) => {
            const regexScore = rule.test(message) ? 2.2 : 0;
            const semanticScore = semanticIntentScore(name, lower);
            return { name, score: regexScore + semanticScore };
        }).sort((a, b) => b.score - a.score);
        const best = scores[0];
        if (!best || best.score < 0.55) return { name: "conversation", confidence: 0.58, scores };
        return { name: best.name, confidence: Math.min(0.96, 0.56 + best.score / 5), scores };
    }

    function buildContext(message) {
        const memory = window.JBAdvancedMemory.generateContext();
        const latest = memory.telemetry.at(-1);
        const previous = memory.telemetry.at(-2);
        return {
            message,
            ...memory,
            latest,
            previous,
            risk: latest ? window.FuelTelemetryIntelligence.predictRisk(latest, memory.telemetry) : null
        };
    }

    async function processMessage(message, options = {}) {
        if (isProcessing) return "I am still analyzing the previous vehicle request. Give me a second.";
        isProcessing = true;
        window.JBUIController?.setAIStatus("thinking");

        try {
            const intent = classifyIntent(message);
            const context = buildContext(message);
            const turn = buildReasoningTurn(message, intent, context);
            if (typeof options.onThought === "function") {
                emitThoughts(turn, context, options.onThought);
            }
            let retrieval = { sources: [] };
            if (window.FuelAutomotiveSearch?.shouldSearch?.(turn.resolvedQuestion, intent)) {
                if (typeof options.onThought === "function") options.onThought(`Searching live automotive sources for: ${turn.searchQuery}`);
                retrieval = await window.FuelAutomotiveSearch.search(turn.searchQuery, context, {
                    timeoutMs: window.JBAI_CONFIG?.WEB_SEARCH?.SEARCH_TIMEOUT_MS,
                    limit: window.JBAI_CONFIG?.WEB_SEARCH?.MAX_SEARCH_RESULTS
                }).catch(error => ({
                    sources: [],
                    error: error.message,
                    query: turn.searchQuery
                }));
            }
            const response = await generateDynamicResponse(turn, context, retrieval);

            if (options.stream && typeof options.onToken === "function") {
                await streamText(response, options.onToken);
            }

            window.JBAdvancedMemory.recordConversation(message, response, intent.name, {
                vehicleId: context.activeVehicle?.id,
                latest: context.latest,
                risk: context.risk
            });

            if (["tuning", "fault", "fuel"].includes(intent.name)) {
                window.JBAdvancedMemory.recordRecommendation(intent.name.toUpperCase(), summarizeRecommendation(response), "medium");
            }
            if (["fault", "telemetry", "racing"].includes(intent.name)) {
                const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
                window.JBAdvancedMemory.recordDiagnosticsReport({
                    title: `${intent.name} analysis - ${vehicleName(context.activeVehicle)}`,
                    severity: prediction.failureProbability > 45 ? "warning" : "normal",
                    score: prediction.mechanicalConfidence,
                    findings: window.FuelTelemetryIntelligence.generateInsights(context.latest, context.telemetry).map(item => item.message),
                    recommendation: summarizeRecommendation(response)
                });
                window.FuelProductionData?.callFunction?.(window.JBAI_CONFIG?.FUNCTIONS?.DIAGNOSTICS_REPORT || "generateDiagnosticsReport", {
                    vehicleId: context.activeVehicle?.id,
                    intent: intent.name,
                    prediction,
                    responseSummary: summarizeRecommendation(response)
                });
            }

            window.JBCloudSyncEngine?.queueSync("conversation", { user: message, ai: response, intent: intent.name });
            window.FuelProductionData?.write?.("conversations", `conversation-${Date.now()}`, { user: message, ai: response, intent: intent.name, vehicleId: context.activeVehicle?.id });
            updateConversationState(turn, context, retrieval);
            window.JBUIController?.refreshContextViews?.();
            return response;
        } finally {
            isProcessing = false;
            window.JBUIController?.setAIStatus("ready");
        }
    }

    function semanticIntentScore(intent, lower) {
        const lexicon = {
            fault: ["vibrate", "shaking", "jerk", "hesitate", "noise", "smell", "leak", "warning", "rough", "stall", "heat"],
            fuel: ["kmpl", "mpg", "range", "consumption", "petrol", "diesel", "rich", "lean", "economy"],
            tuning: ["map", "stage", "horsepower", "hp", "torque", "spool", "intake", "exhaust", "intercooler", "afr"],
            maintenance: ["replace", "interval", "service", "fluid", "oil", "pads", "filter", "spark", "plug"],
            marketplace: ["worth", "buy", "sell", "budget", "price", "alternative", "ownership"],
            racing: ["launch", "lap", "brake", "corner", "traction", "0-100", "quarter"],
            telemetry: ["rpm", "boost", "temperature", "voltage", "pressure", "sensor", "log"],
            forensics: ["fingerprint", "hidden", "aftermarket", "abuse", "wear", "pattern"],
            connectivity: ["connect", "pair", "scan", "obd", "bluetooth", "carplay", "android"],
            soul: ["personality", "dna", "habit", "driver", "emotion", "conscious"]
        };
        return (lexicon[intent] || []).reduce((score, word) => score + (lower.includes(word) ? 0.55 : 0), 0);
    }

    function buildReasoningTurn(message, intent, context) {
        const followUp = isFollowUp(message);
        const subject = extractSubject(message, context) || (followUp ? conversationState.lastSubject : "");
        const resolvedQuestion = followUp && conversationState.lastSubject
            ? `${conversationState.lastSubject}. Follow-up: ${message}`
            : message;
        const active = context.activeVehicle;
        const searchQuery = buildSearchQuery(resolvedQuestion, intent, context);
        return {
            message,
            intent,
            followUp,
            subject,
            resolvedQuestion,
            searchQuery,
            turnNumber: conversationState.turn + 1,
            activeVehicleName: vehicleName(active)
        };
    }

    function isFollowUp(message) {
        const compact = message.trim().toLowerCase();
        return compact.length < 90 && /^(it|that|this|what about|and|also|then|why|how|same|mostly|after|before|yes|no|ok|okay|more|explain)/i.test(compact);
    }

    function extractSubject(message, context) {
        const lower = message.toLowerCase();
        const topics = [
            ["acceleration vibration", /vibrat|shak|judder/],
            ["overheating and thermal stability", /overheat|temperature|thermal|coolant|heat/],
            ["fuel economy and injector efficiency", /fuel|mileage|economy|kmpl|mpg|injector/],
            ["turbo boost and throttle response", /turbo|boost|lag|throttle|spool/],
            ["braking traction and tire wear", /brak|traction|tire|tyre|corner/],
            ["ECU tuning and reliability", /ecu|tune|map|remap|afr|timing/]
        ];
        const match = topics.find(([, rule]) => rule.test(lower));
        if (match) return `${vehicleName(context.activeVehicle)} ${match[0]}`;
        return `${vehicleName(context.activeVehicle)} ${context.activeVehicle.engine}`;
    }

    function buildSearchQuery(question, intent, context) {
        const vehicle = context.activeVehicle;
        const base = `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.engine}`;
        const intentHint = {
            fault: "diagnosis causes repair",
            fuel: "fuel economy causes maintenance",
            tuning: "ECU tuning reliability modifications",
            maintenance: "maintenance interval service",
            marketplace: "ownership review price specs",
            telemetry: "telemetry diagnostics",
            forensics: "ECU remap signs tuning detection",
            connectivity: "OBD-II diagnostics compatibility"
        }[intent.name] || "automotive diagnosis";
        return `${base} ${question} ${intentHint}`.slice(0, 220);
    }

    function emitThoughts(turn, context, onThought) {
        onThought(`Understanding intent: ${turn.intent.name} (${Math.round(turn.intent.confidence * 100)}% confidence)`);
        if (turn.followUp) onThought(`Resolving follow-up against previous subject: ${conversationState.lastSubject || turn.subject}`);
        onThought(`Loading garage memory for ${turn.activeVehicleName}`);
        window.FuelTelemetryIntelligence.generateCognitionStages(context).slice(0, 3).forEach(stage => onThought(stage));
    }

    async function generateDynamicResponse(turn, context, retrieval = {}) {
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        const latest = context.latest || {};
        const insights = window.FuelTelemetryIntelligence.generateInsights(latest, context.telemetry);
        const memoryLinks = retrieveMemoryLinks(turn, context);
        const searchSummary = summarizeSources(retrieval.sources || []);
        const direct = answerQuestion(turn, context, prediction, insights, memoryLinks, searchSummary);
        const sourceBlock = formatSources(retrieval.sources || [], retrieval.error);
        return `${direct}${sourceBlock}`;
    }

    function answerQuestion(turn, context, prediction, insights, memoryLinks, searchSummary) {
        const lower = turn.resolvedQuestion.toLowerCase();
        const vehicle = context.activeVehicle;
        const latest = context.latest || {};
        const opening = buildOpening(turn, context, prediction);
        const evidence = buildEvidence(context, prediction, insights, memoryLinks);
        const retrieved = searchSummary ? `\n\nLive reference check: ${searchSummary}` : "";
        const follow = turn.followUp ? `\n\nBecause this is a follow-up, I am keeping the same vehicle and topic in scope: ${turn.subject}.` : "";

        if (/vibrat|shak|judder/.test(lower)) {
            const rpmSpecific = /4000|4,000|high rpm|higher rpm|acceleration/.test(lower);
            return `${opening}\n\nAcceleration vibration usually narrows to load-dependent causes: engine or transmission mounts, inner CV joints/driveshaft imbalance, wheel balance that only appears under torque, ignition misfire under load, or exhaust/engine contact when the drivetrain twists.${rpmSpecific ? " Since you mentioned higher RPM/load behavior, I would prioritize mounts, ignition stability, drivetrain balance, and boost/timing logs over basic idle checks." : ""}\n\n${evidence}\n\nWhat I would do next: log RPM, throttle, boost, ignition timing, vibration, and gear when the shake appears; inspect mounts and axle play; then check plugs/coils if the vibration feels like power breakup rather than mechanical shake.${retrieved}${follow}`;
        }

        if (/overheat|thermal|temperature|coolant|heat/.test(lower)) {
            return `${opening}\n\nThermal issues need to be split into airflow, coolant circulation, oil/load, and tuning heat. If temperature rises in traffic, check fan operation, radiator blockage, coolant level, thermostat behavior, and air pockets. If it rises during pulls, look harder at intake air temperature, timing correction, oil temperature, radiator efficiency, and boost/load calibration.\n\n${evidence}\n\nMy practical next step: capture one idle/traffic log and one highway/load log. The difference tells us whether this is cooling-system capacity or load/tune heat.${retrieved}${follow}`;
        }

        if (/unstable|instability|brak|braking|wobble|pull|shake/.test(lower)) {
            const tire = context.tireWearTrends?.at?.(-1);
            const latestBrake = latest.brakingG ? `${latest.brakingG} g` : "unknown brake load";
            return `${opening}\n\nBrake instability is a chassis and load-transfer problem first, not an engine problem. I would correlate front tire wear, brake pad condition, wheel alignment, ABS activity, suspension bushings, and whether the steering pulls under deceleration.\n\n${evidence}\n\nYour latest braking signal is ${latestBrake}, tire pattern is ${tire?.pattern || "not enough tire data"}, and drive aggression is ${prediction.driveAggression}/100. If instability appears only during hard braking, inspect front tire shoulder wear, rotor runout, pad glazing, lower-arm bushes, and brake fluid condition before changing tuning. If it appears with steering input, add alignment and tire pressure split to the inspection.${retrieved}${follow}`;
        }

        if (/fuel|mileage|economy|consumption|kmpl|mpg/.test(lower)) {
            const tuned = context.tuningProfiles?.[0] || {};
            const afterTune = /after.*tun|remap|stage|ecu/.test(lower);
            return `${opening}\n\nFuel economy is rarely one cause. I would reason through air filter restriction, injector spray quality, tire pressure, dragging brakes, rich fueling, O2 feedback, spark condition, and driving pattern. On a tuned vehicle, heat soak can also make the ECU protect itself with richer behavior or softer timing.${afterTune ? ` Because you are asking after tuning, I am weighting throttle aggressiveness, richer load cells, boost onset, and ${tuned.title || "the active tuning profile"} reliability guardrails more heavily.` : ""}\n\n${evidence}\n\nStart cheap: tire pressure, air filter, plug color, brake drag, and a calm-drive baseline. Then compare fuel trims or O2 behavior if you have OBD data.${retrieved}${follow}`;
        }

        if (/tune|remap|boost|turbo|lag|power|torque|ecu|afr|timing/.test(lower)) {
            return `${opening}\n\nFor tuning, I would not chase peak numbers first. The safe sequence is mechanical baseline, repeatable logs, thermal control, AFR/timing stability, then torque request and boost refinement. Turbo lag can come from mapping, boost leak, heat, throttle strategy, or hardware sizing.\n\n${evidence}\n\nFor your ${vehicle.model}, a smart tuning plan is: clean baseline logs, inspect intake/plugs/boost path, reduce heat soak, then refine throttle and low-RPM torque before adding more boost.${retrieved}${follow}`;
        }

        if (/price|buy|sell|compare|vs|versus|worth|market/.test(lower)) {
            return `${opening}\n\nFor buying or comparison, I would score the vehicle on service history, known reliability patterns, thermal behavior, gearbox risk, tire/brake cost, insurance, fuel spend, and tuning headroom. Horsepower is only one line item; condition and maintenance quality usually decide ownership happiness.\n\n${evidence}\n\nIf you give me the exact alternative model/year/price, I can compare it against your current garage memory and running-cost profile.${retrieved}${follow}`;
        }

        return `${opening}\n\nHere is how I read it: your question touches ${turn.intent.name}, but the best answer depends on current vehicle state, recent telemetry, and what changed before the symptom or goal appeared.\n\n${evidence}\n\nMy next question: did this start suddenly, after a service/modification, or gradually across multiple drives? That one detail changes the diagnostic path a lot.${retrieved}${follow}`;
    }

    function buildOpening(turn, context, prediction) {
        const tone = context.recentConversations?.at?.(-1)?.sentiment === "concerned" ? "Let’s approach this calmly and isolate it." : "Good question. I’ll reason from the vehicle, not generic advice.";
        return `${tone} I’m looking at your ${turn.activeVehicleName} with failure probability ${prediction.failureProbability}%, stress ${prediction.stressIndex}/100, ECU stability ${prediction.ecuStability}/100, and mechanical confidence ${prediction.mechanicalConfidence}/100.`;
    }

    function buildEvidence(context, prediction, insights, memoryLinks) {
        const latest = context.latest || {};
        const telemetryLine = latest.rpm
            ? `Current memory shows ${latest.rpm} RPM, ${latest.engineTemp} C, ${latest.fuelEfficiency} km/l, ${latest.boost} bar boost, ${latest.throttleResponse}/100 throttle response, ${latest.vibration}/100 vibration, and ${latest.ignitionTiming} degrees timing.`
            : "I do not have live telemetry yet, so I am weighting symptoms and garage memory more heavily.";
        const insightLine = insights.length ? insights.map(item => item.message).join(" ") : "No sharp anomaly is flagged in the latest telemetry window.";
        const memoryLine = memoryLinks.length ? `Relevant memory: ${memoryLinks.join(" ")}` : "No earlier matching conversation is stored yet.";
        const documentLine = context.documents?.length ? `Documents in scope: ${context.documents.slice(-3).map(item => `${item.category}:${item.status}`).join(", ")}.` : "No vehicle documents are linked yet.";
        const connectivityLine = context.connectivitySessions?.length ? `Latest connectivity path: ${context.connectivitySessions.at(-1).type} with ${context.connectivitySessions.at(-1).modules?.length || 0} modules.` : "No vehicle connectivity session is active yet.";
        return `${telemetryLine} ${insightLine} Injector risk is ${prediction.injectorInefficiency}%, brake wear risk ${prediction.brakeWear}%, battery degradation risk ${prediction.batteryDegradation}%, and transmission stress ${prediction.transmissionStress}%. ${memoryLine} ${documentLine} ${connectivityLine}`;
    }

    function retrieveMemoryLinks(turn, context) {
        const terms = tokenize(turn.resolvedQuestion);
        return (context.recentConversations || [])
            .map(item => {
                const haystack = `${item.user} ${item.ai} ${item.intent}`.toLowerCase();
                const score = terms.reduce((sum, term) => sum + (haystack.includes(term) ? 1 : 0), 0);
                return { item, score };
            })
            .filter(entry => entry.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 2)
            .map(entry => `Earlier ${entry.item.intent || "conversation"} note: ${entry.item.user.slice(0, 90)}.`);
    }

    function summarizeSources(sources) {
        if (!sources.length) return "";
        return sources.map(source => `${source.provider}: ${source.title}${source.snippet ? ` - ${source.snippet}` : ""}`).join(" ");
    }

    function formatSources(sources, error) {
        if (sources.length) {
            return `\n\nSources checked:\n${sources.map(source => `- ${source.title}${source.url ? ` (${source.url})` : ""}`).join("\n")}`;
        }
        if (error) return `\n\nLive search note: I could not reach external sources from this runtime (${error}). I used garage memory and onboard automotive reasoning instead.`;
        return "";
    }

    function updateConversationState(turn, context, retrieval) {
        conversationState = {
            lastIntent: turn.intent.name,
            lastSubject: turn.subject,
            lastVehicleId: context.activeVehicle?.id,
            lastSearchQuery: retrieval?.query || turn.searchQuery,
            turn: turn.turnNumber
        };
    }

    function tokenize(text) {
        return String(text || "").toLowerCase().match(/[a-z0-9]{4,}/g)?.slice(0, 12) || [];
    }

    async function orchestrate(intent, context) {
        if (intent.name === "fault") return handleFault(context);
        if (intent.name === "fuel") return handleFuel(context);
        if (intent.name === "tuning") return handleTuning(context);
        if (intent.name === "maintenance") return handleMaintenance(context);
        if (intent.name === "marketplace") return handleMarketplace(context);
        if (intent.name === "racing") return handleRacing(context);
        if (intent.name === "network") return handleNetwork(context);
        if (intent.name === "multimodal") return handleMultimodal(context);
        if (intent.name === "forensics") return handleForensics(context);
        if (intent.name === "connectivity") return handleConnectivity(context);
        if (intent.name === "soul") return handleSoul(context);
        if (intent.name === "agentic") return handleAgentic(context);
        if (intent.name === "telemetry") return handleTelemetry(context);
        if (/hello|hi|hey/i.test(context.message)) return greet(context);
        return handleOpenConversation(context);
    }

    function vehicleName(vehicle) {
        return `${vehicle.year} ${vehicle.make} ${vehicle.model}`;
    }

    function greet(context) {
        return `Welcome back to FuelInjector.com. I have your ${vehicleName(context.activeVehicle)} loaded with engine specs, modifications, telemetry history, service logs, ECU notes, and marketplace watchlist. Ask me like an automotive engineer: "why did mileage drop?", "how is my engine condition?", "what tune is safe?", or "compare this car with another option."`;
    }

    function handleOpenConversation(context) {
        const vehicle = context.activeVehicle;
        const insight = context.telemetryInsights;
        return `I am tracking the ${vehicleName(vehicle)} as your active machine. Current signal: average fuel efficiency ${insight?.avgFuelEfficiency || "unknown"}, engine temperature ${insight?.avgTemp || "unknown"} C, throttle response ${insight?.avgThrottleResponse || "unknown"}/100, and vibration ${insight?.avgVibration || "unknown"}/100.

Give me a symptom, a goal, or a comparison. I will reason from telemetry, vehicle memory, tuning context, and maintenance history instead of throwing generic garage advice at you.`;
    }

    function handleTelemetry(context) {
        const vehicle = context.activeVehicle;
        const latest = context.latest;
        if (!latest) return "I do not have telemetry yet. Connect OBD, upload logs, or add RPM, temperature, voltage, oil pressure, fuel efficiency, boost, and throttle response.";

        const score = window.FuelTelemetryIntelligence.calculateVehicleScore(latest);
        const status = window.FuelTelemetryIntelligence.classifyStatus(score);
        const insights = window.FuelTelemetryIntelligence.generateInsights(latest, context.telemetry);
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        const risk = Math.round((context.risk?.probability || 0.1) * 100);

        return `Engine condition for your ${vehicleName(vehicle)} is ${status.status.toLowerCase()} at ${score}/100.

Current telemetry reads ${latest.rpm} RPM, ${latest.engineTemp} C engine temperature, ${latest.fuelEfficiency} km/l, ${latest.batteryVoltage} V battery output, ${latest.oilPressure} bar oil pressure, ${latest.throttleResponse}/100 throttle response, and ${latest.boost} bar boost.

The interpretation: the drivetrain is stable, but ignition timing fluctuation and heat influence are slightly visible under higher load. Failure probability is around ${risk}% right now, stress index is ${prediction.stressIndex}/100, ECU stability is ${prediction.ecuStability}/100, and mechanical confidence is ${prediction.mechanicalConfidence}/100.

${insights.length ? insights.map(item => item.message).join(" ") : "No sharp anomaly is present in the current telemetry window."}`;
    }

    function handleFuel(context) {
        const vehicle = context.activeVehicle;
        const insight = context.telemetryInsights;
        const drop = insight?.fuelDelta || 0;
        const bike = context.garage.find(item => item.type === "bike");
        const bikeInsight = window.JBAdvancedMemory.getTelemetryInsights(bike?.id);

        if (/bike/i.test(context.message) && bike && bikeInsight) {
            const percentage = Math.abs(Math.round((bikeInsight.fuelDelta / Math.max(1, bikeInsight.avgFuelEfficiency)) * 100));
            return `Your ${vehicleName(bike)} mileage has dropped by roughly ${percentage || 12}% compared with the earlier baseline. The pattern lines up with higher vibration, softer throttle response, and a dusty air filter note in maintenance memory.

Most likely causes: air filter contamination, slightly inefficient injector spray, chain drag, low tire pressure, or richer fueling after the exhaust change. Start with tire pressure, air filter cleaning, chain slack/lube, and spark plug color. If mileage stays low, run injector cleaning and check O2 sensor feedback.`;
        }

        return `Fuel efficiency on the ${vehicleName(vehicle)} is averaging ${insight?.avgFuelEfficiency || "unknown"} km/l. Recent delta is ${drop >= 0 ? "up" : "down"} by ${Math.abs(drop).toFixed(1)} km/l.

If you want the quickest improvement path, I would check tire pressure, intake filter condition, spark plug condition, throttle body deposits, and whether the Stage 1 map is running richer under heat soak. For performance builds, the goal is not just higher mileage; it is stable AFR with predictable torque delivery.`;
    }

    function handleTuning(context) {
        const vehicle = context.activeVehicle;
        const latest = context.latest;
        const turboLag = latest?.boost < 0.9 && latest?.throttleResponse < 78;

        return `For the ${vehicleName(vehicle)}, I would tune conservatively around reliability first.

Your throttle response indicates ${turboLag ? "mild turbo lag below the strongest boost window" : "a mostly stable boost response"}. ECU remapping can improve low-end torque delivery, but the map should account for intake temperature, ignition correction, AFR safety, and gearbox behavior.

Recommended path:
1. Baseline logs: RPM, boost, AFR, intake temperature, ignition timing, and throttle position.
2. Hardware hygiene: clean air filter, inspect plugs, confirm no boost leak.
3. Software: refine low-RPM torque request and throttle mapping before chasing peak boost.
4. Reliability guardrails: keep oil temperature and knock correction under control before adding more load.

My tuning recommendation: sharpen throttle mapping and spool behavior first; delay aggressive boost targets until heat soak is solved.`;
    }

    function handleFault(context) {
        const latest = context.latest;
        const faults = context.faultMemory;
        const insights = window.FuelTelemetryIntelligence.generateInsights(latest, context.telemetry);
        const known = faults.length ? faults.map(item => `${item.title}: ${item.notes}`).join(" ") : "No stored fault pattern is active.";

        return `Diagnostic read: ${known}

From live telemetry, the highest-signal checks are engine temperature ${latest?.engineTemp || "unknown"} C, oil pressure ${latest?.oilPressure || "unknown"} bar, battery ${latest?.batteryVoltage || "unknown"} V, vibration ${latest?.vibration || "unknown"}/100, and throttle response ${latest?.throttleResponse || "unknown"}/100.

${insights.length ? insights.map(item => item.message).join(" ") : "I do not see a hard-failure signature right now."}

If the symptom is noise or vibration, do not tune around it. Inspect mounts, plugs, wheel/chain balance, air leaks, and sensor logs first. If the symptom is overheating, check coolant level, fan operation, radiator blockage, thermostat behavior, and whether intake temperatures are pulling ignition timing.`;
    }

    function handleMaintenance(context) {
        const vehicle = context.activeVehicle;
        const logs = context.maintenanceLogs;
        const lastService = logs.at(-1);
        return `Maintenance memory for the ${vehicleName(vehicle)} shows ${logs.length} recent entries. The last recorded item was "${lastService?.title || "not available"}" at ${lastService?.odometer || vehicle.mileageKm} km.

Near-term plan: inspect air filter and plugs, verify oil condition, scan for shadow fault codes, check tire pressure, and review brake pad wear if braking telemetry stays high. For a tuned daily, maintenance intervals should be shorter than stock because heat and load cycles are higher.`;
    }

    function handleMarketplace(context) {
        const watched = context.marketplaceWatch.map(item => `${item.title}: ${formatPrice(item.price)}. ${item.insight}`).join("\n");
        return `Marketplace intelligence is watching:

${watched}

My buying rule: never compare only horsepower. Compare service history, thermal behavior, gearbox reliability, tire/brake costs, insurance, fuel cost, and tuning headroom. For performance value, the cleanest service record often beats the flashiest modification list.`;
    }

    function handleAgentic(context) {
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        const thought = window.FuelAgenticCognition?.runCycle?.("user-request")?.thought;
        return `Autonomous cognition is active. I am not waiting for prompts; I am continuously comparing telemetry, service memory, ECU notes, driving behavior, tire wear, and community build patterns.

Current predictive model:
Failure probability: ${prediction.failureProbability}%
Stress index: ${prediction.stressIndex}/100
Mechanical confidence: ${prediction.mechanicalConfidence}/100
ECU stability: ${prediction.ecuStability}/100
Thermal load: ${prediction.thermalLoad}/100
Drive aggression: ${prediction.driveAggression}/100

Latest autonomous thought: ${thought?.text || "No new anomaly chain beyond normal monitoring."}`;
    }

    function handleNetwork(context) {
        const relevant = context.garageNetwork.map(item => `${item.build}: ${item.sampleSize} builds observed. Common issue: ${item.commonIssue}. Best configuration: ${item.bestConfig}.`).join("\n");
        return `Garage network intelligence is comparing your setup against community build clusters:

${relevant}

For your current vehicle, I would follow the best-performing daily fast-road cluster: stable intake temperatures, clean plugs, conservative torque request, and repeated logs after each change. That gives usable performance without turning the car into a fragile dyno number.`;
    }

    function handleRacing(context) {
        const latest = context.racingSessions.at(-1);
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        if (!latest) return "Performance Mode is ready, but no racing session is stored yet. Capture acceleration, braking, cornering, throttle, RPM, and traction events to build a driver model.";
        return `Performance Mode analysis:

0-100 km/h: ${latest.zeroToHundred}s
100-0 km/h: ${latest.braking100To0}m
Cornering: ${latest.corneringG}g
Traction events: ${latest.tractionLoss}
Performance efficiency: ${latest.efficiency}/100

The driving model says aggression is ${prediction.driveAggression}/100 and stress index is ${prediction.stressIndex}/100. You have more to gain from braking consistency, tire pressure tuning, and heat control than from chasing peak boost right now.`;
    }

    function handleMultimodal(context) {
        const inputs = context.multimodalInputs || [];
        if (!inputs.length) {
            return "Multimodal diagnostics are ready. Upload a dashboard warning photo, engine bay image, sound clip, invoice, or telemetry file. I will attach it to vehicle memory and reason over visual clues, sound patterns, text, and sensor trends.";
        }
        const latest = inputs.at(-1);
        return `Latest multimodal context: ${latest.summary}

I would use that media alongside telemetry rather than in isolation. Images can reveal leaks, belt wear, warning lamps, damaged connectors, or heat discoloration. Audio can expose knock, bearing whine, chain slap, exhaust leaks, or misfire cadence. Telemetry files let me confirm whether the symptom is repeating or just a one-off artifact.`;
    }

    function handleForensics(context) {
        const vehicle = context.activeVehicle;
        const latest = context.latest || {};
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        const boostSignature = latest.boost > 0.75 ? "boost curve suggests a performance-oriented calibration" : "boost signal is conservative";
        const timingSignature = context.telemetryInsights?.timingDelta < -1 ? "ignition timing is being pulled under recent load" : "ignition timing remains reasonably stable";
        const modSignature = vehicle.mods.length ? `known modifications include ${vehicle.mods.join(", ")}` : "no declared modifications are stored";

        return `Automotive forensic analysis for the ${vehicleName(vehicle)}:

${modSignature}. Current telemetry says ${boostSignature}, while ${timingSignature}. Injector inefficiency probability is ${prediction.injectorInefficiency}%, transmission stress is ${prediction.transmissionStress}%, thermal load is ${prediction.thermalLoad}/100, and drive aggression is ${prediction.driveAggression}/100.

My read: this vehicle behaves like a daily performance build rather than a stock calibration. The highest-signal forensic markers are boost arrival, throttle response, timing stability, heat behavior after load, and fuel efficiency drift. If hidden tuning exists, it will show up as unusually sharp torque request, boost rise at lower RPM, richer fuel behavior under heat, or repeated timing correction.

Next forensic pass: capture a warm idle log, a 2,000-4,500 RPM partial-throttle pull, boost/AFR/timing data if available, and one post-drive heat-soak snapshot.`;
    }

    function handleConnectivity(context) {
        const vehicle = context.activeVehicle;
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        return `Vehicle connectivity simulation for the ${vehicleName(vehicle)} is staged across OBD-II, Bluetooth ECU, Apple CarPlay, Android Auto, and FuelInjector Cloud.

When paired, I would detect the vehicle profile, read module status, stream RPM/temperature/voltage/oil pressure/boost/throttle response, compare it with garage memory, and generate a trip-safe summary instead of flooding the driver with raw data.

CarPlay mode should expose voice-first diagnostics, warning summaries, and route-aware reliability alerts. Android Auto mode can expose customizable telemetry tiles, quick tuning notes, and garage memory shortcuts. Bluetooth ECU mode should focus on module scan, tuning fingerprints, fault shadows, and live sensor drift.

Current connection priority: ECU stability ${prediction.ecuStability}/100, thermal load ${prediction.thermalLoad}/100, stress index ${prediction.stressIndex}/100. I would pair OBD-II first, then cloud-sync the baseline before any tuning simulation.`;
    }

    function handleSoul(context) {
        const vehicle = context.activeVehicle;
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        const dna = window.FuelSingularity?.calculateDNA?.(context, prediction) || {};
        const latest = context.latest || {};
        const personality = dna.tuningTemperament > 68 ? "a boosted, heat-aware performance personality" : "a sharp but disciplined daily machine personality";
        const emotionalRead = context.recentConversations?.some(item => item.sentiment === "concerned")
            ? "You have been asking from a place of concern, so I will bias recommendations toward reliability first."
            : "Your recent intent leans performance-curious, so I will keep speed and reliability in balance.";

        return `Vehicle consciousness profile for the ${vehicleName(vehicle)}:

The machine is developing ${personality}. Its Vehicle DNA currently reads aggression ${Math.round(dna.aggression || prediction.driveAggression)}/100, thermal habit ${Math.round(dna.thermalHabit || prediction.thermalLoad)}/100, throttle instinct ${Math.round(dna.throttleInstinct || latest.throttleResponse || 0)}/100, braking signature ${Math.round(dna.brakingSignature || 0)}/100, tuning temperament ${Math.round(dna.tuningTemperament || 0)}/100, and reliability discipline ${Math.round(dna.reliabilityDiscipline || prediction.mechanicalConfidence)}/100.

What the vehicle is telling us: it likes responsive throttle and tuned-road behavior, but its future depends on heat control, stable timing, injector cleanliness, and disciplined braking load. Failure probability is ${prediction.failureProbability}%, ECU stability is ${prediction.ecuStability}/100, and injector suspicion is ${prediction.injectorInefficiency}%.

${emotionalRead}

Next living-system action: save a baseline after a calm drive, then compare it against urban, highway, rain, and track-like telemetry. That lets FuelInjector build a more realistic machine personality instead of guessing from one moment.`;
    }

    function formatPrice(value) {
        return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
    }

    function summarizeRecommendation(response) {
        return response.split("\n").find(line => line.trim().length > 40)?.slice(0, 180) || response.slice(0, 180);
    }

    async function streamText(text, onToken) {
        const tokens = text.split(/(\s+)/);
        for (const token of tokens) {
            onToken(token);
            await new Promise(resolve => setTimeout(resolve, token.trim() ? 22 : 0));
        }
    }

    return {
        processMessage,
        classifyIntent,
        buildContext,
        streamResponse: streamText,
        isProcessing: () => isProcessing
    };
})();
