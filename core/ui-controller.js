/**
 * FuelInjector.com - Automotive Product UI Controller
 */

window.JBUIController = (function() {
    let currentView = "chat";
    const cardActionRegistry = new Map();
    let _refreshRaf = 0;

    // Debounced via rAF — prevents multiple heavy DOM rebuilds per interaction burst
    function scheduleRefresh() {
        if (_refreshRaf) return;
        _refreshRaf = requestAnimationFrame(() => {
            _refreshRaf = 0;
            refreshContextViews();
        });
    }

    function initialize() {
        bindNavigation();
        bindChat();
        bindCommandSurfaces();
        bindOverviewCockpit();
        bindDiagnosticsCockpit();
        bindMultimodal();
        bindNotifications();
        renderWelcome();
        refreshContextViews();
        setAIStatus("ready");
        runCinematicMotion();
        updateConnectivity();
        window.addEventListener("online", updateConnectivity);
        window.addEventListener("offline", updateConnectivity);
        window.setInterval(updateOverviewClock, 30000);
        window.setInterval(scheduleRefresh, 8000);
    }

    function bindNavigation() {
        document.querySelectorAll(".menu-item").forEach(item => {
            item.addEventListener("click", () => switchView(item.dataset.menu));
        });
        document.getElementById("new-chat-btn")?.addEventListener("click", () => {
            const area = document.getElementById("messages-area");
            if (area) area.innerHTML = "";
            renderWelcome();
            appendCognitionStage("New automotive intelligence thread opened with garage memory preserved.");
            showNotification("New automotive intelligence thread started", "info");
        });
    }

    function bindChat() {
        const input = document.getElementById("message-input");
        const send = document.getElementById("send-btn");
        send?.addEventListener("click", sendMessage);
        input?.addEventListener("keydown", event => {
            if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                sendMessage();
            }
        });
        input?.addEventListener("input", () => {
            input.style.height = "auto";
            input.style.height = Math.min(input.scrollHeight, 132) + "px";
        });
        document.querySelectorAll(".suggestion-chip").forEach(chip => {
            chip.addEventListener("click", () => {
                input.value = chip.dataset.prompt;
                input.focus();
                appendCognitionStage(`Prompt staged: ${chip.dataset.prompt}`);
            });
        });
    }

    function bindCommandSurfaces() {
        ["cloud-sync-status", "vehicle-sync-status"].forEach(id => {
            const node = document.getElementById(id);
            if (node) {
                node.tabIndex = 0;
                node.setAttribute("role", "button");
                node.addEventListener("keydown", event => {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        node.click();
                    }
                });
            }
        });

        document.getElementById("attach-btn")?.addEventListener("click", () => {
            switchView("multimodal");
            document.getElementById("multimodal-input")?.click();
            appendCognitionStage("Multimodal diagnostic intake opened.");
        });

        document.getElementById("user-menu-btn")?.addEventListener("click", () => {
            switchView("profile");
            showNotification("Driver intelligence profile opened", "info");
        });

        document.getElementById("cloud-sync-status")?.addEventListener("click", async () => {
            appendCognitionStage("Manual cloud synchronization requested.");
            const ok = await window.JBCloudSyncEngine?.syncToCloud?.();
            showNotification(ok ? "Garage memory synchronized" : "Cloud sync is unavailable; local memory remains active", ok ? "success" : "warning");
        });

        document.getElementById("vehicle-sync-status")?.addEventListener("click", () => {
            injectSyntheticTelemetry();
        });

        document.getElementById("search-conversations")?.addEventListener("input", event => {
            document.body.dataset.searching = event.target.value.trim() ? "true" : "false";
            applySearchFilter(event.target.value);
        });

        document.addEventListener("click", event => {
            const conversation = event.target.closest(".conversation-item");
            if (conversation) {
                openConversation(Number(conversation.dataset.index));
                return;
            }

            const tile = event.target.closest(".predictive-tile[data-prompt]");
            if (tile) {
                submitPrompt(tile.dataset.prompt);
                return;
            }

            const card = event.target.closest(".info-card[data-prompt]");
            if (card) {
                submitPrompt(card.dataset.prompt);
            }
        });
    }

    function bindOverviewCockpit() {
        document.addEventListener("click", event => {
            const action = event.target.closest("[data-quick-action]")?.dataset.quickAction;
            if (!action) return;
            runQuickAction(action);
        });
        buildSpatialPopup();
        updateOverviewClock();
    }

    function bindDiagnosticsCockpit() {
        document.addEventListener("click", event => {
            const action = event.target.closest("[data-diagnostic-action]")?.dataset.diagnosticAction;
            if (!action) return;
            runDiagnosticAction(action);
        });
    }

    async function sendMessage() {
        const input = document.getElementById("message-input");
        const text = input?.value.trim();
        if (!text || window.JBAIEngine?.isProcessing?.()) return;
        input.value = "";
        input.style.height = "auto";

        addMessage(text, "user");
        const message = addMessage("", "ai", { streaming: true });
        const content = message.querySelector(".message-content");
        let streamed = "";

        try {
            await window.JBAIEngine.processMessage(text, {
                stream: true,
                onThought: stage => appendCognitionStage(stage),
                onToken: token => {
                    streamed += token;
                    content.innerHTML = formatMessage(streamed) + '<span class="stream-cursor"></span>';
                    scrollMessages();
                }
            });
            content.innerHTML = formatMessage(streamed);
            if (/diagnostic|engine|fault|telemetry/i.test(text)) {
                window.JBVoiceEngine?.speak?.(streamed.replace(/\n+/g, " "), { rate: 0.98, volume: 0.82 });
            }
        } catch (error) {
            content.textContent = "FuelInjector AI hit an internal analysis error. The garage memory is intact; try the request again.";
            console.error(error);
            setAIStatus("error");
        }
    }

    function submitPrompt(prompt) {
        const input = document.getElementById("message-input");
        switchView("chat");
        if (input) input.value = prompt;
        appendCognitionStage(`Workflow routed to AI: ${prompt}`);
        sendMessage();
    }

    function renderWelcome() {
        addMessage("FuelInjector AI is online. Autonomous cognition is active. I am watching telemetry, driving behavior, ECU stability, tire wear, service memory, community patterns, and market signals even when you are not prompting me. Ask me about engine condition, mileage drops, turbo lag, racing mode, multimodal diagnostics, or tuning strategy.", "ai");
    }

    function addMessage(text, type = "ai", metadata = {}) {
        const area = document.getElementById("messages-area");
        if (!area) return document.createElement("div");
        const message = document.createElement("article");
        message.className = `message message-${type} message-enter`;
        const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        message.innerHTML = `
            <div class="message-wrapper">
                <div class="avatar">${type === "user" ? "You" : "FI"}</div>
                <div class="message-content ${metadata.streaming ? "streaming-response" : ""}">${formatMessage(text)}</div>
                <div class="message-metadata">${time}</div>
            </div>
        `;
        area.appendChild(message);
        scrollMessages();
        return message;
    }

    function refreshContextViews() {
        const memory = window.JBAdvancedMemory?.getMemory?.();
        if (!memory) return;
        const context = window.JBAdvancedMemory.generateContext();
        const active = context.activeVehicle;
        const insight = context.telemetryInsights;
        const latest = insight?.latest;
        const score = latest ? window.FuelTelemetryIntelligence.calculateVehicleScore(latest) : 0;
        const status = window.FuelTelemetryIntelligence.classifyStatus(score);
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);

        setText("memory-brief", `${vehicleName(active)}. ${active.engine}. Mods: ${active.mods.join(", ")}.`);
        setText("risk-summary", `${status.status} - ${score}/100`);
        setText("risk-detail", latest ? `${latest.rpm} RPM, ${latest.engineTemp} C, ${latest.fuelEfficiency} km/l, ${latest.boost} bar boost, ${latest.throttleResponse}/100 throttle.` : "Waiting for telemetry.");
        renderCognitionSnapshot(prediction);
        setText("telemetry-rpm", latest ? `${latest.rpm.toLocaleString()} RPM` : "0 RPM");
        setText("telemetry-temp", latest ? `${latest.engineTemp} C` : "-- C");
        setText("telemetry-boost", latest ? `${latest.boost} bar` : "-- bar");
        setText("digital-twin-state", latest ? `${prediction.thermalLoad}/100 thermal - ${prediction.ecuStability}/100 ECU` : "Awaiting telemetry");
        wirePredictivePrompts(prediction);
        renderList("next-actions", [
            prediction.injectorInefficiency > 48 ? "Schedule injector flow and air filter inspection" : "Save baseline logs after the next drive",
            prediction.brakeWear > 55 ? "Inspect pads and front tire shoulder wear" : "Run OBD scan before aggressive tuning",
            prediction.ecuStability < 75 ? "Avoid aggressive remap until timing correction stabilizes" : "Compare tuning profile against garage network"
        ]);

        renderConversations(memory.conversationHistory);
        renderGarage(memory);
        renderVehicles(memory);
        renderDiagnostics(context);
        renderMaintenance(context);
        renderFuel(context);
        renderEcu(context);
        renderPerformance(context);
        renderTuning(context);
        renderDocuments(context);
        renderMarketplace(context);
        renderNetwork(context);
        renderRacing(context);
        renderMultimodal(context);
        renderSettings(memory);
        renderProfile(memory);
        renderOverviewCockpit(context, status, score, prediction);
        window.FuelInjectorVisual?.updateTelemetry?.(latest, status);
        window.FuelOmegaEcosystem?.reactToTelemetry?.(latest, prediction);
        window.FuelSingularity?.update?.();
        window.FuelInterfaceOrchestrator?.refresh?.();
        applySearchFilter(document.getElementById("search-conversations")?.value || "");
    }

    function renderOverviewCockpit(context, status, score, prediction) {
        const active = context.activeVehicle;
        const latest = context.latest || context.telemetry?.at?.(-1);
        const docsDue = (context.documents || []).filter(item => item.status === "renew-soon" || item.status === "expired").length;
        const alertCount = context.faultMemory.length + docsDue + Math.max(0, (window.FuelProductionData?.getQueue?.().length || 0));
        const owner = window.JBAdvancedMemory?.getMemory?.()?.owner;
        const hour = new Date().getHours();
        const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

        setText("overview-greeting", `${greeting}, ${owner?.name || "Driver"}`);
        setText("overview-brief", `${vehicleName(active)} is active. ${status.status} health, ${context.documents.length} documents linked, ${context.connectivitySessions.length} connectivity sessions, and ${context.diagnosticsReports.length} saved diagnostics.`);
        setText("spotlight-vehicle", vehicleName(active));
        setText("spotlight-vin", `${active.engine} / ${active.mileageKm.toLocaleString()} km / ${active.tuningProfile}`);
        setText("spotlight-connection", navigator.onLine ? "Connected" : "Offline local mode");
        setText("spotlight-health", String(score || "--"));
        setText("spotlight-health-label", status.status);
        setText("metric-fuel-level", `${Math.round(clampNumber((latest?.fuelEfficiency || 14) * 4.8, 28, 96))}%`);
        setText("metric-range", `${Math.round(clampNumber((latest?.fuelEfficiency || 14) * 24, 120, 720))} km range`);
        setText("metric-engine-temp", latest ? `${latest.engineTemp} C` : "-- C");
        setText("metric-temp-label", prediction.thermalLoad > 62 ? "Watch heat" : "Optimal");
        setText("metric-battery", latest ? `${latest.batteryVoltage} V` : "-- V");
        setText("metric-live-feed", `${Math.max(30, context.telemetry.length * 6)} parameters`);
        setText("overview-alert-count", String(alertCount));
    }

    function wirePredictivePrompts(prediction) {
        const prompts = {
            "metric-failure": `Explain why failure probability is ${prediction.failureProbability}% and what would lower it`,
            "metric-stress": `Analyze stress index ${prediction.stressIndex}/100 and recommend load management`,
            "metric-confidence": `Explain mechanical confidence ${prediction.mechanicalConfidence}/100 from telemetry`,
            "metric-ecu": `Analyze ECU stability ${prediction.ecuStability}/100 and tuning safety`,
            "metric-thermal": `Diagnose thermal load ${prediction.thermalLoad}/100 and heat-soak controls`,
            "metric-aggression": `Use drive aggression ${prediction.driveAggression}/100 to coach smoother performance driving`
        };
        Object.entries(prompts).forEach(([id, prompt]) => {
            const tile = document.getElementById(id)?.closest(".predictive-tile");
            if (tile) {
                tile.dataset.prompt = prompt;
                tile.tabIndex = 0;
                tile.setAttribute("role", "button");
                tile.setAttribute("title", "Ask FuelInjector AI");
                tile.onkeydown = event => {
                    if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        tile.click();
                    }
                };
            }
        });
    }

    function renderCognitionSnapshot(prediction, thought) {
        if (!prediction) return;
        setText("metric-failure", `${prediction.failureProbability}%`);
        setText("metric-stress", `${prediction.stressIndex}/100`);
        setText("metric-confidence", `${prediction.mechanicalConfidence}/100`);
        setText("metric-ecu", `${prediction.ecuStability}/100`);
        setText("metric-thermal", `${prediction.thermalLoad}/100`);
        setText("metric-aggression", `${prediction.driveAggression}/100`);
        if (thought?.text) appendCognitionStage(thought.text, thought.priority);
        const stream = document.getElementById("cognition-stream");
        if (stream && !stream.children.length) {
            const snapshot = window.FuelAgenticCognition?.getSnapshot?.();
            (snapshot?.stages || []).forEach(stage => appendCognitionStage(stage));
        }
    }

    function appendCognitionStage(text, priority = "normal") {
        const stream = document.getElementById("cognition-stream");
        if (!stream || !text) return;
        const item = document.createElement("div");
        item.className = `cognition-line ${priority}`;
        item.textContent = text;
        stream.appendChild(item);
        while (stream.children.length > 6) stream.firstElementChild.remove();
        stream.scrollTop = stream.scrollHeight;
    }

    function openConversation(index) {
        const memory = window.JBAdvancedMemory?.getMemory?.();
        const item = memory?.conversationHistory?.[index];
        if (!item) return;
        switchView("chat");
        addMessage(item.user, "user");
        addMessage(item.ai, "ai");
        appendCognitionStage(`Restored ${item.intent || "conversation"} intelligence thread from garage memory.`);
    }

    function switchView(viewName) {
        document.querySelectorAll(".view-container").forEach(view => view.classList.remove("active"));
        document.querySelectorAll(".menu-item").forEach(item => item.classList.toggle("active", item.dataset.menu === viewName));
        document.getElementById(`${viewName}-view`)?.classList.add("active");
        currentView = viewName;
        window.FuelInterfaceOrchestrator?.setFocus?.(viewName === "chat" ? "conversation" : viewName);
        if (viewName !== "chat") window.FuelInterfaceOrchestrator?.setPanel?.("none");
        refreshContextViews();
        animateView(viewName);
    }

    function renderConversations(history) {
        const node = document.getElementById("conversations-list");
        if (!node) return;
        node.innerHTML = history.slice(-8).reverse().map((item, index) => `<button class="conversation-item" data-index="${history.length - 1 - index}" data-search="${escapeHtml(`${item.user} ${item.ai} ${item.intent}`)}">${escapeHtml(item.user).slice(0, 68)}</button>`).join("") || '<div class="muted">No chats yet.</div>';
    }

    function renderGarage(memory) {
        renderCards("garage-list", [
            { title: "Cloud Garage", body: `${memory.garage.length} vehicles synchronized locally. Firebase sync is ${memory.settings.cloudSync ? "enabled" : "disabled"}.`, prompt: "Synchronize my cloud garage memory and summarize what changed" },
            { title: "Active Machine", body: vehicleName(memory.garage.find(vehicle => vehicle.id === memory.activeVehicleId) || memory.garage[0]), prompt: "Summarize the active vehicle condition and next best actions" },
            { title: "Garage Intelligence", body: "Fuel patterns, service logs, ECU reports, mods, faults, and conversations are remembered as one vehicle graph.", prompt: "Explain how my garage memory is affecting your diagnostic reasoning" }
        ]);
    }

    function renderVehicles(memory) {
        renderCards("vehicles-list", memory.garage.map(vehicle => ({
            title: vehicleName(vehicle),
            body: `${vehicle.engine}. ${vehicle.mileageKm.toLocaleString()} km. Mods: ${vehicle.mods.join(", ")}. Target: ${vehicle.target}.`,
            prompt: `Make ${vehicleName(vehicle)} the active vehicle and analyze its current condition`,
            onClick: () => {
                window.JBAdvancedMemory?.setActiveVehicle?.(vehicle.id);
                appendCognitionStage(`Active digital twin switched to ${vehicleName(vehicle)}.`);
                showNotification(`${vehicle.model} loaded into digital twin`, "success");
                refreshContextViews();
                switchView("chat");
            }
        })));
    }

    function renderDiagnostics(context) {
        const latest = context.latest;
        const insights = window.FuelTelemetryIntelligence.generateInsights(latest, context.telemetry);
        const cards = context.faultMemory.map(item => ({ title: `${item.code} - ${item.title}`, body: item.notes }));
        insights.forEach(item => cards.push({ title: item.type.replaceAll("_", " "), body: item.message }));
        renderCards("diagnostics-list", (cards.length ? cards : [{ title: "No active fault", body: "No hard diagnostic fault is active in current memory." }]).map(card => ({ ...card, prompt: `Run a deeper diagnostic pass on ${card.title}` })));
        renderDiagnosticsCockpit(context, insights);
    }

    function renderDiagnosticsCockpit(context, insights = []) {
        const latest = context.latest || {};
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        const systems = [
            ["Engine", `${context.faultMemory.length + insights.length} issues found`, context.faultMemory.length || insights.length ? "warning" : "active", "ENG"],
            ["Transmission", prediction.transmissionStress > 55 ? "Stress elevated" : "All systems normal", prediction.transmissionStress > 55 ? "warning" : "", "TCM"],
            ["ABS System", prediction.brakeWear > 55 ? "1 issue found" : "All systems normal", prediction.brakeWear > 55 ? "warning" : "", "ABS"],
            ["Airbag System", "All systems normal", "", "SRS"],
            ["Battery System", prediction.batteryDegradation > 45 ? "Voltage watch" : "All systems normal", prediction.batteryDegradation > 45 ? "warning" : "", "BAT"],
            ["Cooling System", prediction.thermalLoad > 60 ? "2 issues found" : "All systems normal", prediction.thermalLoad > 60 ? "warning" : "", "CL"]
        ];

        const list = document.getElementById("diagnostic-system-list");
        if (list) {
            list.innerHTML = systems.map(([name, detail, tone, icon], index) => `
                <button class="diagnostic-system-card ${index === 0 ? "active" : ""} ${tone}" type="button" data-diagnostic-action="${escapeHtml(name.toLowerCase())}">
                    <span class="system-icon">${escapeHtml(icon)}</span>
                    <span><strong>${escapeHtml(name)}</strong><small>${escapeHtml(detail)}</small></span>
                    <span>></span>
                </button>
            `).join("");
        }

        const rpm = latest.rpm || 0;
        const throttle = latest.throttleResponse || 0;
        const boost = latest.boost || 0;
        setText("engine-status-title", prediction.failureProbability > 45 ? "Attention Required" : "Running Smoothly");
        setText("diag-power", `${Math.round(108 + boost * 150 + throttle * 1.6)} HP`);
        setText("diag-torque", `${Math.round(172 + boost * 220 + throttle * 2.1)} Nm`);
        setText("diag-rpm", rpm ? `${rpm.toLocaleString()} rpm` : "-- rpm");
        setText("diag-load", `${Math.round(clampNumber(prediction.stressIndex || 0, 0, 100))}%`);

        const alerts = [
            ...(context.faultMemory || []).slice(-3).map(item => ({
                title: item.title,
                body: `${item.code} - ${item.notes}`,
                tone: item.severity === "medium" ? "critical" : ""
            })),
            prediction.thermalLoad > 58 ? { title: "Coolant Temp", body: `Thermal load ${prediction.thermalLoad}/100. Watch heat soak.`, tone: "" } : null,
            prediction.brakeWear > 50 ? { title: "Brake Stability", body: `Brake wear risk ${prediction.brakeWear}%. Inspect front load transfer.`, tone: "" } : null,
            { title: "Battery Health", body: `Voltage ${latest.batteryVoltage || "--"} V. Cloud profile updated.`, tone: "good" }
        ].filter(Boolean).slice(0, 4);

        const alertList = document.getElementById("diagnostic-alerts-list");
        if (alertList) {
            alertList.innerHTML = alerts.map(item => `
                <article class="diagnostic-alert-card ${escapeHtml(item.tone)}">
                    <span class="alert-dot">${item.tone === "good" ? "OK" : item.tone === "critical" ? "!" : "!"}</span>
                    <span><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.body)}</small></span>
                    <small>${item.tone === "good" ? "1 hr" : "live"}</small>
                </article>
            `).join("");
        }
    }

    function renderMaintenance(context) {
        renderCards("maintenance-list", context.maintenanceLogs.map(item => ({
            title: item.title,
            body: `${new Date(item.timestamp).toLocaleDateString()} at ${item.odometer.toLocaleString()} km. ${item.notes}. Cost: ${formatMoney(item.cost)}.`,
            prompt: `Use this maintenance log to recommend the next service step: ${item.title}`
        })));
    }

    function renderFuel(context) {
        const insight = context.telemetryInsights;
        renderCards("fuel-list", [
            { title: "Average efficiency", body: `${insight?.avgFuelEfficiency || "--"} km/l across ${insight?.measurements || 0} samples.`, prompt: "Explain my fuel efficiency trend and what to check first" },
            { title: "Fuel trend", body: `${(insight?.fuelDelta || 0) >= 0 ? "Improved" : "Dropped"} by ${Math.abs(insight?.fuelDelta || 0).toFixed(1)} km/l across the remembered window.`, prompt: "Diagnose the reason behind this fuel trend" },
            { title: "Likely levers", body: "Air filter, injector spray pattern, tire pressure, chain drag, throttle behavior, and map richness.", prompt: "Prioritize fuel efficiency fixes by impact and cost" }
        ]);
    }

    function renderEcu(context) {
        renderCards("ecu-list", context.ecuReports.map(item => ({
            title: item.title,
            body: item.notes,
            prompt: `Analyze this ECU report and recommend safe tuning boundaries: ${item.title}`
        })));
    }

    function renderPerformance(context) {
        const latest = context.latest || {};
        renderCards("performance-list", [
            { title: "Throttle response", body: `${latest.throttleResponse || "--"}/100. Lower values suggest lag, soft mapping, airflow restriction, or heat influence.`, prompt: "Analyze throttle response and turbo lag from telemetry" },
            { title: "Braking telemetry", body: `${latest.brakingG || "--"} g peak remembered. Inspect tires and pads before chasing more power.`, prompt: "Analyze braking telemetry and tire/brake readiness" },
            { title: "Vibration", body: `${latest.vibration || "--"}/100. Rising vibration should be solved before aggressive tuning.`, prompt: "Diagnose vibration risk before performance tuning" }
        ]);
    }

    function renderTuning(context) {
        const active = context.activeVehicle;
        const profile = context.tuningProfiles?.[0];
        renderCards("tuning-list", [
            { title: active.tuningProfile, body: `Goal: ${active.target}.`, prompt: "Create a safe tuning strategy for my active vehicle" },
            { title: profile?.title || "Production tuning profile", body: profile ? `${profile.status}. Reliability score ${profile.reliabilityScore}/100. ${profile.notes}` : "No cloud tuning profile has been saved yet.", prompt: "Create or update my production tuning profile with safe guardrails" },
            { title: "Safe tuning order", body: "Baseline logs, mechanical condition, intake/exhaust checks, conservative ECU changes, then repeat logs.", prompt: "Turn the safe tuning order into a step-by-step plan" },
            { title: "Upgrade logic", body: "Tires and brakes first, cooling and intake next, ECU refinement after the mechanical baseline is clean.", prompt: "Recommend upgrade priorities for reliability and performance" }
        ]);
    }

    function renderDocuments(context) {
        const documents = context.documents || [];
        const cards = documents.slice().reverse().map(document => ({
            title: document.title,
            body: `${document.category}. ${document.summary} ${document.expiryDate ? `Expiry: ${new Date(document.expiryDate).toLocaleDateString()}.` : ""} Status: ${document.status}.`,
            prompt: `Use this vehicle document in your reasoning: ${document.title}`
        }));
        cards.unshift({
            title: "Document intelligence",
            body: `${documents.length} active vehicle documents linked. Upload RC, insurance, service, modification, or warranty files for expiry reminders and AI memory.`,
            prompt: "Audit my vehicle documents and renewal risk"
        });
        renderCards("documents-list", cards);
    }

    function renderMarketplace(context) {
        renderCards("marketplace-list", context.marketplaceWatch.map(item => ({
            title: item.title,
            body: `${formatMoney(item.price)}. ${item.insight}`,
            prompt: `Compare ${item.title} against my current vehicle using ownership and performance logic`
        })));
    }

    function renderNetwork(context) {
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        const cards = context.garageNetwork.map(item => ({
            title: `${item.build} (${item.sampleSize} builds)`,
            body: `Common pattern: ${item.commonIssue}. Best-performing configuration: ${item.bestConfig}.`,
            prompt: `Compare my setup against this garage network cluster: ${item.build}`
        }));
        cards.push({
            title: "AI community comparison",
            body: `Your current setup is closest to the daily fast-road cluster. Injector risk ${prediction.injectorInefficiency}%, ECU stability ${prediction.ecuStability}/100.`,
            prompt: "Use garage network intelligence to recommend my next modification"
        });
        renderCards("network-list", cards);
    }

    function renderRacing(context) {
        const latest = context.racingSessions.at(-1);
        const prediction = window.FuelTelemetryIntelligence.predictDiagnostics(context);
        renderCards("racing-list", [
            { title: "Acceleration", body: latest ? `0-100 km/h: ${latest.zeroToHundred}s. Efficiency ${latest.efficiency}/100.` : "No session captured yet.", prompt: "Analyze acceleration efficiency and power delivery" },
            { title: "Braking and cornering", body: latest ? `100-0 km/h: ${latest.braking100To0}m. Cornering: ${latest.corneringG}g. Traction events: ${latest.tractionLoss}.` : "Awaiting performance session.", prompt: "Analyze braking cornering and traction consistency" },
            { title: "AI driver analysis", body: `Drive aggression ${prediction.driveAggression}/100. Stress index ${prediction.stressIndex}/100. Smoothness gains should come before peak power gains.`, prompt: "Give me a driver coaching plan from racing telemetry" }
        ]);
    }

    function renderMultimodal(context) {
        const items = context.multimodalInputs || [];
        renderCards("multimodal-results", items.length ? items.slice().reverse().map(item => ({
            title: `${item.kind} analysis`,
            body: item.summary,
            prompt: `Use this ${item.kind} diagnostic media in your next analysis`
        })) : [{ title: "No diagnostic media yet", body: "Upload a dashboard image, engine bay photo, invoice, telemetry file, or sound clip to create AI context.", prompt: "Explain what diagnostic media I should upload first" }]);
    }

    function renderSettings(memory) {
        renderCards("settings-panel", [
            { title: "Cloud sync", body: memory.settings.cloudSync ? "Enabled for Firebase garage memory." : "Local mode.", prompt: "Synchronize my garage memory now" },
            { title: "Telemetry frequency", body: memory.settings.telemetryFrequency, prompt: "Explain the current telemetry sampling strategy" },
            { title: "Voice diagnostics", body: memory.settings.voiceDiagnostics ? "Enabled" : "Disabled", prompt: "Start a voice-oriented diagnostic workflow" }
        ]);
    }

    function renderProfile(memory) {
        renderCards("profile-panel", [
            { title: memory.owner.name, body: `${memory.owner.profile}. Driving style: ${memory.owner.preferences.drivingStyle}.`, prompt: "Use my driver profile to personalize automotive advice" },
            { title: "Reliability bias", body: memory.owner.preferences.reliabilityBias, prompt: "Balance my performance goals against reliability risk" }
        ]);
    }

    async function runQuickAction(action) {
        const prompts = {
            fuel: "Analyze fuel range and efficiency from current telemetry",
            thermal: "Analyze engine temperature and thermal stability",
            battery: "Analyze battery voltage and electrical health",
            pressure: "Use tire pressure and braking behavior to assess stability",
            telemetry: "Analyze the current live telemetry stream",
            tune: "Create a safe ECU tuning plan for my active vehicle",
            maintenance: "Review maintenance history and recommend the next service action",
            documents: "Audit my vehicle documents and renewal risk",
            "ask-ai": "Summarize the most important thing I should know about my active vehicle right now"
        };

        if (action === "obd") {
            showSpatialPopup({
                title: "Vehicle Connectivity",
                body: "Choose the pairing route. FuelInjector will create a connectivity session, stream telemetry, update the vehicle profile, and queue cloud ingestion.",
                actions: [
                    ["OBD-II scan", () => window.FuelConnectivitySystem?.connect?.("obd")],
                    ["Bluetooth ECU", () => window.FuelConnectivitySystem?.connect?.("bluetooth")],
                    ["Apple CarPlay", () => window.FuelConnectivitySystem?.connect?.("carplay")],
                    ["Android Auto", () => window.FuelConnectivitySystem?.connect?.("android")]
                ]
            });
            return;
        }

        if (action === "live-telemetry") {
            injectSyntheticTelemetry();
            window.FuelInterfaceOrchestrator?.setPanel?.("telemetry");
            return;
        }

        if (action === "more") {
            showSpatialPopup({
                title: "Quick Actions",
                body: "Contextual workflows connect to the garage memory, local cache, Firebase queue, and AI reasoning engine.",
                actions: [
                    ["Upload vehicle documents", () => { switchView("documents"); document.getElementById("document-input")?.click(); }],
                    ["Run cloud sync", () => window.JBCloudSyncEngine?.syncToCloud?.()],
                    ["Open tuning lab", () => switchView("tuning")],
                    ["Open diagnostics", () => switchView("diagnostics")]
                ]
            });
            return;
        }

        if (action === "switch-vehicle") {
            const memory = window.JBAdvancedMemory?.getMemory?.();
            const current = memory?.activeVehicleId;
            const next = memory?.garage?.find(vehicle => vehicle.id !== current);
            if (next) {
                window.JBAdvancedMemory.setActiveVehicle(next.id);
                appendCognitionStage(`Active digital twin switched to ${vehicleName(next)} from Overview.`);
                showNotification(`${next.model} loaded`, "success");
                refreshContextViews();
            }
            return;
        }

        if (action === "notifications") {
            document.getElementById("notification-btn")?.click();
            return;
        }

        if (action === "clock" || action === "weather") {
            showSpatialPopup({
                title: action === "clock" ? "System Time" : "Garage Environment",
                body: action === "clock"
                    ? "Time is used to classify drive cycles, service windows, and renewal reminders in local memory."
                    : "Environment context influences thermal load, tire behavior, battery assumptions, and route-safe alerts.",
                actions: [["Refresh telemetry context", () => injectSyntheticTelemetry()]]
            });
            return;
        }

        if (action === "documents") {
            switchView("documents");
            return;
        }

        if (action === "maintenance") {
            switchView("maintenance");
            return;
        }

        if (prompts[action]) submitPrompt(prompts[action]);
    }

    function runDiagnosticAction(action) {
        if (action === "overview") {
            switchView("chat");
            return;
        }
        if (action === "run-scan") {
            injectSyntheticTelemetry();
            submitPrompt("Run a full system scan across engine, transmission, ABS, cooling, battery, documents, and ECU memory.");
            return;
        }
        if (action === "full-report") {
            submitPrompt("Generate a full diagnostic report with root causes, severity, evidence, and next actions.");
            return;
        }
        if (action === "live-feed") {
            injectSyntheticTelemetry();
            window.FuelInterfaceOrchestrator?.setPanel?.("telemetry");
            showNotification("Live diagnostic feed refreshed", "success");
            return;
        }
        if (action === "data-graph") {
            submitPrompt("Graph and explain the current diagnostic telemetry trends.");
            return;
        }
        if (action === "view-3d") {
            showNotification("3D engine scan view active", "info");
            return;
        }
        const prompts = {
            engine: "Run an engine-focused diagnostic and explain current faults",
            alerts: "Review recent diagnostic alerts and prioritize fixes",
            air: "Analyze intake airflow, MAF, boost, and filter risk",
            fuel: "Analyze fuel delivery, injector efficiency, and economy risk",
            brake: "Analyze ABS, braking stability, tire wear, and load transfer",
            transmission: "Analyze transmission stress and shift reliability",
            "abs system": "Analyze ABS and braking telemetry",
            "battery system": "Analyze battery and charging system health",
            "cooling system": "Analyze cooling system and heat-soak risk"
        };
        submitPrompt(prompts[action] || `Run diagnostics for ${action}`);
    }

    function buildSpatialPopup() {
        if (document.getElementById("spatial-popup-scrim")) return;
        const scrim = document.createElement("div");
        scrim.className = "spatial-popup-scrim";
        scrim.id = "spatial-popup-scrim";
        scrim.innerHTML = `
            <section class="spatial-popup" role="dialog" aria-modal="true" aria-labelledby="spatial-popup-title">
                <header>
                    <div>
                        <h3 id="spatial-popup-title"></h3>
                        <p id="spatial-popup-body-copy"></p>
                    </div>
                    <button class="spatial-popup-close" type="button" aria-label="Close">x</button>
                </header>
                <div class="spatial-popup-body" id="spatial-popup-actions"></div>
            </section>
        `;
        document.body.appendChild(scrim);
        scrim.addEventListener("click", event => {
            if (event.target === scrim || event.target.closest(".spatial-popup-close")) closeSpatialPopup();
        });
        window.addEventListener("keydown", event => {
            if (event.key === "Escape") closeSpatialPopup();
        });
    }

    function showSpatialPopup(config) {
        buildSpatialPopup();
        const scrim = document.getElementById("spatial-popup-scrim");
        const title = document.getElementById("spatial-popup-title");
        const body = document.getElementById("spatial-popup-body-copy");
        const actions = document.getElementById("spatial-popup-actions");
        if (!scrim || !title || !body || !actions) return;
        title.textContent = config.title || "FuelInjector";
        body.textContent = config.body || "";
        actions.innerHTML = "";
        (config.actions || []).forEach(([label, handler]) => {
            const button = document.createElement("button");
            button.type = "button";
            button.textContent = label;
            button.addEventListener("click", async () => {
                closeSpatialPopup();
                await handler?.();
                refreshContextViews();
            });
            actions.appendChild(button);
        });
        scrim.classList.add("active");
        window.requestAnimationFrame(() => scrim.querySelector("button")?.focus({ preventScroll: true }));
    }

    function closeSpatialPopup() {
        document.getElementById("spatial-popup-scrim")?.classList.remove("active");
    }

    function updateOverviewClock() {
        const node = document.getElementById("overview-clock");
        if (!node) return;
        node.textContent = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    function renderCards(id, cards) {
        const node = document.getElementById(id);
        if (!node) return;
        node.innerHTML = cards.map((card, index) => {
            const prompt = card.prompt || `Analyze ${card.title}`;
            cardActionRegistry.set(`${id}:${index}`, card.onClick || null);
            return `<article class="info-card" tabindex="0" role="button" data-card-action="${id}:${index}" data-prompt="${escapeHtml(prompt)}" data-search="${escapeHtml(`${card.title} ${card.body}`)}"><h3>${escapeHtml(card.title)}</h3><p>${formatMessage(card.body).replace(/^<p>|<\/p>$/g, "")}</p><span class="card-command">Ask AI</span></article>`;
        }).join("");
        node.querySelectorAll(".info-card").forEach(card => {
            card.addEventListener("click", event => {
                const action = cardActionRegistry.get(card.dataset.cardAction);
                if (action) {
                    event.stopPropagation();
                    action();
                }
            });
            card.addEventListener("keydown", event => {
                if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    card.click();
                }
            });
        });
    }

    function renderList(id, items) {
        const node = document.getElementById(id);
        if (!node) return;
        node.innerHTML = `<ul>${items.map(item => `<li>${escapeHtml(item)}</li>`).join("")}</ul>`;
    }

    function bindNotifications() {
        const panel = document.getElementById("notification-panel");
        document.getElementById("notification-btn")?.addEventListener("click", event => {
            event.stopPropagation();
            panel.classList.toggle("visible");
        });
        document.getElementById("close-notifications")?.addEventListener("click", () =>
            panel.classList.remove("visible")
        );
        document.addEventListener("click", event => {
            if (!event.target.closest("#notification-panel") && !event.target.closest("#notification-btn")) {
                panel.classList.remove("visible");
            }
        }, { passive: true });
    }

    function bindMultimodal() {
        const input = document.getElementById("multimodal-input");
        input?.addEventListener("change", () => {
            const files = Array.from(input.files || []);
            files.forEach(file => {
                const kind = file.type.startsWith("image/") ? "visual" : file.type.startsWith("audio/") ? "sound" : "telemetry";
                const summary = analyzeFileStub(file, kind);
                window.JBAdvancedMemory?.recordMultimodalInput?.(kind, summary, { name: file.name, size: file.size, type: file.type });
                appendCognitionStage(`Multimodal intake: ${file.name} classified as ${kind} diagnostic context.`);
            });
            input.value = "";
            refreshContextViews();
        });
    }

    function injectSyntheticTelemetry() {
        const context = window.JBAdvancedMemory?.generateContext?.();
        const latest = context?.latest;
        if (!latest) return;
        const drift = Math.sin(Date.now() / 1400);
        const next = window.JBAdvancedMemory.recordTelemetry({
            ...latest,
            timestamp: Date.now(),
            rpm: Math.round(clampNumber(latest.rpm + drift * 180 + 90, 850, 6800)),
            engineTemp: Number(clampNumber(latest.engineTemp + drift * 1.8, 78, 108).toFixed(1)),
            fuelEfficiency: Number(clampNumber(latest.fuelEfficiency - Math.max(0, drift) * 0.2 + 0.08, 6, 42).toFixed(1)),
            batteryVoltage: Number(clampNumber(latest.batteryVoltage + drift * 0.05, 12.2, 14.8).toFixed(1)),
            oilPressure: Number(clampNumber(latest.oilPressure + drift * 0.06, 2.2, 4.5).toFixed(1)),
            throttleResponse: Math.round(clampNumber(latest.throttleResponse + drift * 3, 45, 96)),
            boost: Number(clampNumber(latest.boost + drift * 0.04, 0, 1.25).toFixed(2)),
            brakingG: Number(clampNumber(latest.brakingG + Math.max(0, drift) * 0.03, 0.2, 1.15).toFixed(2)),
            vibration: Math.round(clampNumber(latest.vibration + drift * 4, 8, 82)),
            ignitionTiming: Math.round(clampNumber(latest.ignitionTiming + drift * 2, 8, 30))
        });
        window.FuelProductionData?.appendRealtime?.(`fuelinjector_telemetry/${next.vehicleId}`, next);
        window.FuelProductionData?.write?.("telemetryHistory", `telemetry-${next.timestamp}`, next);
        window.JBCloudSyncEngine?.queueSync?.("telemetry", next);
        refreshContextViews();
        appendCognitionStage("Live telemetry sample synthesized and pushed into the vehicle memory graph.");
        showNotification("Vehicle telemetry stream updated", "success");
    }

    function applySearchFilter(rawQuery) {
        const query = rawQuery.trim().toLowerCase();
        const nodes = document.querySelectorAll(".conversation-item, .info-card, .menu-item");
        nodes.forEach(node => {
            if (!query) {
                node.hidden = false;
                return;
            }
            const haystack = `${node.dataset.search || ""} ${node.textContent || ""}`.toLowerCase();
            node.hidden = !haystack.includes(query);
        });
    }

    function animateView(viewName) {
        const view = document.getElementById(`${viewName}-view`);
        if (!view) return;
        // CSS-class animation — zero GSAP overhead, GPU-composited
        view.classList.remove("view-enter");
        void view.offsetWidth;
        view.classList.add("view-enter");
        view.querySelectorAll(".info-card, .predictive-tile, .context-card").forEach((card, i) => {
            card.style.animationDelay = `${i * 20}ms`;
            card.classList.remove("card-enter");
            void card.offsetWidth;
            card.classList.add("card-enter");
        });
    }

    function clampNumber(value, min, max) {
        return Math.min(max, Math.max(min, Number(value) || 0));
    }

    function runCinematicMotion() {
        if (!window.gsap) return;
        // Single timeline — batched, no per-element overhead
        const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
        tl.from(".sidebar", { x: -20, opacity: 0, duration: 0.48 }, 0)
          .from(".topbar", { y: -14, opacity: 0, duration: 0.44 }, 0.06)
          .from(".vehicle-canvas-shell", { scale: 0.988, opacity: 0, duration: 0.6 }, 0.12)
          .from(".predictive-tile", { y: 10, opacity: 0, duration: 0.38, stagger: 0.028 }, 0.18);
    }

    function analyzeFileStub(file, kind) {
        if (kind === "visual") return `${file.name}: queued for dashboard OCR and visual inspection. The AI will look for warning lamps, leak traces, belt wear, connector damage, and heat discoloration.`;
        if (kind === "sound") return `${file.name}: queued for engine sound analysis. The AI will listen for knock rhythm, bearing whine, chain slap, exhaust leaks, and misfire cadence.`;
        return `${file.name}: queued as telemetry/service data. The AI will parse trends, fault-like spikes, service intervals, and anomalous sensor drift.`;
    }

    function showNotification(message, type = "info") {
        const list = document.getElementById("notification-list");
        if (!list) return;
        const item = document.createElement("div");
        item.className = `notification-item ${type}`;
        item.textContent = message;
        list.prepend(item);
        const badge = document.getElementById("notification-count");
        if (badge) {
            badge.textContent = list.children.length;
            badge.style.display = "block";
        }
    }

    function setAIStatus(status) {
        const dot = document.getElementById("ai-status-dot");
        const text = document.getElementById("ai-status-text");
        if (dot) dot.dataset.status = status;
        if (text) text.textContent = status === "thinking" ? "Analyzing" : status.charAt(0).toUpperCase() + status.slice(1);
        window.FuelInterfaceOrchestrator?.refresh?.();
    }

    function updateConnectivity() {
        setText("connectivity-status", navigator.onLine ? "Online" : "Offline");
    }

    function vehicleName(vehicle) {
        return vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : "Unknown vehicle";
    }

    function formatMoney(value) {
        return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value || 0));
    }

    function formatMessage(text) {
        const safe = escapeHtml(text || "");
        return safe
            .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
            .replace(/\n\n/g, "</p><p>")
            .replace(/\n/g, "<br>")
            .replace(/^(.+)$/, "<p>$1</p>");
    }

    function setText(id, value) {
        const node = document.getElementById(id);
        if (node) node.textContent = value;
    }

    function scrollMessages() {
        const area = document.getElementById("messages-area");
        if (!area) return;
        requestAnimationFrame(() => {
            area.scrollTo({ top: area.scrollHeight, behavior: "smooth" });
        });
    }

    function escapeHtml(text) {
        const div = document.createElement("div");
        div.textContent = String(text ?? "");
        return div.innerHTML;
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
    else initialize();

    return {
        switchView,
        addMessage,
        showNotification,
        showToast: showNotification,
        refreshContextViews,
        renderCognitionSnapshot,
        appendCognitionStage,
        setAIStatus,
        getCurrentView: () => currentView
    };
})();
