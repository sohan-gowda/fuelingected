/**
 * FuelInjector.com - Contextual Automotive OS Orchestrator
 * Owns adaptive reveal, floating action bubbles, interaction rhythm, and render pacing.
 */

window.FuelInterfaceOrchestrator = (function() {
    const state = {
        panel: "none",
        focus: "conversation",
        pointer: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
        lastInput: Date.now(),
        raf: 0
    };

    const bubbles = [
        { id: "chat", label: "AI", title: "AI Copilot", icon: "AI", prompt: "Summarize the most important thing I should know right now" },
        { id: "telemetry", label: "Telemetry", title: "Telemetry", icon: "T", panel: "telemetry", prompt: "Analyze current telemetry priority" },
        { id: "diagnostics", label: "Diagnostics", title: "Diagnostics", icon: "D", view: "diagnostics", prompt: "Run a deeper diagnostic pass" },
        { id: "garage", label: "Garage", title: "Garage", icon: "G", view: "garage", prompt: "Summarize my garage memory" },
        { id: "documents", label: "Docs", title: "Documents", icon: "Doc", view: "documents", prompt: "Audit my vehicle documents and renewal risk" },
        { id: "nexus", label: "Nexus", title: "AI Nexus", icon: "N", panel: "nexus", prompt: "Explain the active AI workflow" },
        { id: "voice", label: "Voice", title: "Voice", icon: "V", action: "voice", prompt: "Start voice diagnostics" }
    ];

    function initialize() {
        document.body.classList.add("fuel-os");
        buildAmbientLayer();
        buildAccessZones();
        buildBrandCommandBar();
        buildBubbleDock();
        buildCommandLens();
        bindActivityModel();
        bindContextReveal();
        bindKeyboard();
        startRenderLoop();
        setPanel("none");
        setFocus("conversation");
    }

    function buildAmbientLayer() {
        if (document.querySelector(".os-ambient-field")) return;
        const field = document.createElement("div");
        field.className = "os-ambient-field";
        field.setAttribute("aria-hidden", "true");
        for (let index = 0; index < 18; index += 1) {
            const node = document.createElement("span");
            node.style.setProperty("--x", `${Math.round(Math.random() * 100)}%`);
            node.style.setProperty("--y", `${Math.round(Math.random() * 100)}%`);
            node.style.setProperty("--delay", `${(Math.random() * -8).toFixed(2)}s`);
            node.style.setProperty("--scale", `${(0.45 + Math.random() * 1.4).toFixed(2)}`);
            field.appendChild(node);
        }
        document.body.prepend(field);
    }

    function buildAccessZones() {
        if (document.querySelector(".nav-access-zone")) return;
        const appRoot = document.getElementById("app-root");
        const zones = [
            ["nav-access-zone", "Navigation access edge"],
            ["top-access-zone", "System status access edge"],
            ["quick-access-zone", "Quick actions access edge"]
        ].map(([className, label]) => {
            const zone = document.createElement("div");
            zone.className = className;
            zone.setAttribute("aria-hidden", "true");
            zone.setAttribute("title", label);
            return zone;
        });
        zones.forEach(zone => appRoot?.parentElement?.insertBefore(zone, appRoot));
    }

    function buildBrandCommandBar() {
        if (document.getElementById("brand-command-bar")) return;
        const bar = document.createElement("section");
        bar.className = "brand-command-bar";
        bar.id = "brand-command-bar";
        bar.setAttribute("aria-label", "FuelInjector command bar");
        bar.innerHTML = `
            <button class="brand-chip" type="button" data-command-action="home" aria-label="FuelInjector home">
                <span class="brand-dot">FI</span>
                <strong>FuelInjector.com</strong>
            </button>
            <label class="command-select">
                <span>Vehicle</span>
                <select id="command-vehicle-select"></select>
            </label>
            <label class="command-select">
                <span>Mode</span>
                <select id="command-mode-select">
                    <option value="chat">AI Copilot</option>
                    <option value="telemetry">Telemetry</option>
                    <option value="diagnostics">Diagnostics</option>
                    <option value="documents">Documents</option>
                    <option value="tuning">Tuning</option>
                    <option value="connectivity">Connectivity</option>
                </select>
            </label>
            <button class="more-command" type="button" data-command-action="more" aria-expanded="false">More</button>
            <div class="more-command-menu" id="more-command-menu">
                <button type="button" data-command-action="garage">Garage</button>
                <button type="button" data-command-action="marketplace">Marketplace</button>
                <button type="button" data-command-action="documents">Upload docs</button>
                <button type="button" data-command-action="obd">Pair OBD-II</button>
                <button type="button" data-command-action="quick-diagnostic">Quick diagnostic</button>
            </div>
        `;
        document.body.appendChild(bar);
        refreshCommandBar();

        bar.addEventListener("click", event => {
            const action = event.target.closest("[data-command-action]")?.dataset.commandAction;
            if (!action) return;
            runCommandAction(action);
        });

        document.getElementById("command-vehicle-select")?.addEventListener("change", event => {
            window.JBAdvancedMemory?.setActiveVehicle?.(event.target.value);
            window.JBUIController?.refreshContextViews?.();
            window.JBUIController?.appendCognitionStage?.("Active vehicle switched from command bar.");
        });

        document.getElementById("command-mode-select")?.addEventListener("change", event => {
            runMode(event.target.value);
        });

        document.addEventListener("click", event => {
            if (!event.target.closest("#brand-command-bar")) closeMoreMenu();
        });
    }

    function refreshCommandBar() {
        const select = document.getElementById("command-vehicle-select");
        const memory = window.JBAdvancedMemory?.getMemory?.();
        if (!select || !memory) return;
        const current = select.value || memory.activeVehicleId;
        select.innerHTML = memory.garage.map(vehicle => `<option value="${escapeHtml(vehicle.id)}">${escapeHtml(`${vehicle.year} ${vehicle.make} ${vehicle.model}`)}</option>`).join("");
        select.value = memory.garage.some(vehicle => vehicle.id === current) ? current : memory.activeVehicleId;
    }

    function runMode(mode) {
        const viewModes = ["chat", "diagnostics", "documents", "tuning", "garage", "marketplace"];
        if (viewModes.includes(mode)) {
            window.JBUIController?.switchView?.(mode);
            setPanel("none");
            return;
        }
        if (mode === "telemetry") setPanel("telemetry");
        if (mode === "connectivity") {
            setPanel("nexus");
            window.FuelConnectivitySystem?.connect?.("obd");
        }
    }

    function runCommandAction(action) {
        if (action === "home") {
            window.JBUIController?.switchView?.("chat");
            setPanel("none");
        }
        if (action === "more") {
            const bar = document.getElementById("brand-command-bar");
            const open = bar?.classList.toggle("more-open");
            document.querySelector(".more-command")?.setAttribute("aria-expanded", open ? "true" : "false");
        }
        if (action === "garage") window.JBUIController?.switchView?.("garage");
        if (action === "marketplace") window.JBUIController?.switchView?.("marketplace");
        if (action === "documents") {
            window.JBUIController?.switchView?.("documents");
            document.getElementById("document-input")?.click();
        }
        if (action === "obd") window.FuelConnectivitySystem?.connect?.("obd");
        if (action === "quick-diagnostic") {
            window.JBUIController?.switchView?.("chat");
            const input = document.getElementById("message-input");
            if (input) input.value = "Run a quick production diagnostic on my active vehicle using telemetry, documents, maintenance, and tuning memory.";
            document.getElementById("send-btn")?.click();
        }
        if (action !== "more") closeMoreMenu();
    }

    function closeMoreMenu() {
        document.getElementById("brand-command-bar")?.classList.remove("more-open");
        document.querySelector(".more-command")?.setAttribute("aria-expanded", "false");
    }

    function buildBubbleDock() {
        if (document.getElementById("floating-action-bubbles")) return;
        const dock = document.createElement("nav");
        dock.className = "floating-action-bubbles";
        dock.id = "floating-action-bubbles";
        dock.setAttribute("aria-label", "Contextual automotive actions");
        dock.innerHTML = bubbles.map(item => `
            <button class="action-bubble" type="button" data-bubble="${item.id}" title="${item.title}" aria-label="${item.title}">
                <span>${item.icon}</span>
                <em>${item.label}</em>
            </button>
        `).join("");
        document.body.appendChild(dock);

        dock.addEventListener("click", event => {
            const button = event.target.closest(".action-bubble");
            if (!button) return;
            const item = bubbles.find(entry => entry.id === button.dataset.bubble);
            if (!item) return;
            activateBubble(item);
        });
    }

    function buildCommandLens() {
        if (document.getElementById("context-lens")) return;
        const lens = document.createElement("aside");
        lens.className = "context-lens";
        lens.id = "context-lens";
        lens.setAttribute("aria-live", "polite");
        lens.innerHTML = `
            <div class="lens-header">
                <span>Context Lens</span>
                <button type="button" class="lens-close" aria-label="Close context lens">x</button>
            </div>
            <div class="lens-body" id="context-lens-body"></div>
        `;
        document.body.appendChild(lens);
        lens.querySelector(".lens-close")?.addEventListener("click", () => setPanel("none"));
    }

    function activateBubble(item) {
        pulseBubble(item.id);
        if (item.view) {
            window.JBUIController?.switchView?.(item.view);
            setFocus(item.view);
        }
        if (item.panel) setPanel(state.panel === item.panel ? "none" : item.panel);
        if (item.id === "chat") {
            window.JBUIController?.switchView?.("chat");
            setFocus("conversation");
            stagePrompt(item.prompt);
        }
        if (item.action === "voice") document.getElementById("voice-btn")?.click();
        if (item.prompt && item.id !== "chat") stagePrompt(item.prompt);
    }

    function stagePrompt(prompt) {
        const input = document.getElementById("message-input");
        if (!input || input.value.trim()) return;
        input.value = prompt;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus({ preventScroll: true });
    }

    function bindActivityModel() {
        const activityEvents = ["pointerdown", "pointermove", "keydown", "wheel", "touchstart"];
        activityEvents.forEach(type => {
            window.addEventListener(type, event => {
                state.lastInput = Date.now();
                document.body.dataset.idle = "false";
                if ("clientX" in event) {
                    state.pointer.x = event.clientX;
                    state.pointer.y = event.clientY;
                    updateAccessState(event.clientX, event.clientY);
                }
            }, { passive: true });
        });

        document.addEventListener("focusin", event => {
            const zone = resolveFocusZone(event.target);
            if (zone) setFocus(zone);
        });

        document.addEventListener("pointerover", event => {
            const zone = resolveFocusZone(event.target);
            if (zone) setFocus(zone);
        }, { passive: true });
    }

    function updateAccessState(x, y) {
        const width = window.innerWidth || 1;
        const height = window.innerHeight || 1;
        const navOpen = x < 34 || document.querySelector(".sidebar:hover, .sidebar:focus-within");
        const topOpen = y < 26 || document.querySelector(".topbar:hover, .topbar:focus-within");
        const quickOpen = x > width - 42 || document.querySelector(".floating-action-bubbles:hover, .floating-action-bubbles:focus-within");
        document.body.dataset.navOpen = navOpen ? "true" : "false";
        document.body.dataset.topOpen = topOpen ? "true" : "false";
        document.body.dataset.quickOpen = quickOpen ? "true" : "false";
        if (height < 780 && y > height - 70) document.body.dataset.quickOpen = "true";
    }

    function bindContextReveal() {
        const selectors = [
            [".vehicle-canvas-shell", "digital-twin"],
            [".predictive-tile", "telemetry"],
            [".omega-panel, .omega-command, .omega-chip", "nexus"],
            [".context-card, .consciousness-ribbon", "context"],
            [".messages-area, .input-area", "conversation"]
        ];

        selectors.forEach(([selector, panel]) => {
            document.addEventListener("pointerover", event => {
                if (!event.target.closest(selector)) return;
                setPanel(panel, { soft: true });
            }, { passive: true });
        });

        const observer = new IntersectionObserver(entries => {
            const visible = entries
                .filter(entry => entry.isIntersecting)
                .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
            if (visible?.target?.dataset?.osZone) setFocus(visible.target.dataset.osZone);
        }, { threshold: [0.24, 0.48, 0.72] });

        [
            ["chat-view", "conversation"],
            ["predictive-strip", "telemetry"],
            ["omega-nexus", "nexus"],
            ["consciousness-ribbon", "context"]
        ].forEach(([id, zone]) => {
            const node = document.getElementById(id);
            if (!node) return;
            node.dataset.osZone = zone;
            observer.observe(node);
        });
    }

    function bindKeyboard() {
        window.addEventListener("keydown", event => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                document.getElementById("message-input")?.focus();
                setFocus("conversation");
            }
            if (event.key === "Escape") setPanel("none");
        });
    }

    function setPanel(panel, options = {}) {
        if (options.soft && state.panel !== "none") return;
        state.panel = panel;
        document.body.dataset.osPanel = panel;
        updateBubbleStates();
        renderLens();
    }

    function setFocus(focus) {
        state.focus = focus;
        document.body.dataset.osFocus = focus;
        renderLens();
    }

    function resolveFocusZone(target) {
        if (!target?.closest) return "";
        if (target.closest(".input-area, .messages-area")) return "conversation";
        if (target.closest(".vehicle-canvas-shell")) return "digital-twin";
        if (target.closest(".predictive-strip, .predictive-tile")) return "telemetry";
        if (target.closest(".omega-nexus, .omega-panel")) return "nexus";
        if (target.closest(".context-rail, .consciousness-ribbon")) return "context";
        if (target.closest(".sidebar")) return "navigation";
        return "";
    }

    function renderLens() {
        refreshCommandBar();
        const body = document.getElementById("context-lens-body");
        if (!body) return;
        if (state.panel === "none") {
            body.innerHTML = getCompactStatus();
            return;
        }
        const context = window.JBAdvancedMemory?.generateContext?.();
        const prediction = context ? window.FuelTelemetryIntelligence?.predictDiagnostics?.(context) : null;
        const latest = context?.latest || context?.telemetry?.at?.(-1);
        const copy = {
            telemetry: [
                ["RPM", latest ? latest.rpm.toLocaleString() : "--"],
                ["Thermal", prediction ? `${prediction.thermalLoad}/100` : "--"],
                ["ECU", prediction ? `${prediction.ecuStability}/100` : "--"],
                ["Failure", prediction ? `${prediction.failureProbability}%` : "--"]
            ],
            nexus: [
                ["Focus", state.focus],
                ["Cloud", window.JBCloudSyncEngine?.isOnline?.() ? "online" : "offline"],
                ["Pending", (window.JBCloudSyncEngine?.getPendingCount?.() || 0) + (window.FuelProductionData?.getQueue?.().length || 0)],
                ["AI", window.JBAIEngine?.isProcessing?.() ? "thinking" : "ready"]
            ],
            context: [
                ["Vehicle", context?.activeVehicle ? `${context.activeVehicle.make} ${context.activeVehicle.model}` : "--"],
                ["Memory", `${context?.recentConversations?.length || 0} recent chats`],
                ["Documents", `${context?.documents?.length || 0} linked`],
                ["Reports", `${context?.diagnosticsReports?.length || 0} saved`]
            ],
            "digital-twin": [
                ["Twin", latest ? "synchronized" : "standby"],
                ["Boost", latest ? `${latest.boost} bar` : "--"],
                ["Vibration", latest ? `${latest.vibration}/100` : "--"],
                ["Throttle", latest ? `${latest.throttleResponse}/100` : "--"]
            ]
        }[state.panel] || [];

        body.innerHTML = copy.map(([label, value]) => `
            <div class="lens-metric">
                <span>${escapeHtml(label)}</span>
                <strong>${escapeHtml(value)}</strong>
            </div>
        `).join("");
    }

    function getCompactStatus() {
        const context = window.JBAdvancedMemory?.generateContext?.();
        const active = context?.activeVehicle;
        return `
            <p class="lens-brief">${escapeHtml(active ? `${active.year} ${active.make} ${active.model}` : "FuelInjector OS")} is in ${escapeHtml(state.focus)} focus.</p>
            <p class="lens-hint">Hover telemetry, the digital twin, or the Nexus to unfold deeper controls.</p>
        `;
    }

    function updateBubbleStates() {
        document.querySelectorAll(".action-bubble").forEach(button => {
            const item = bubbles.find(entry => entry.id === button.dataset.bubble);
            const active = item?.panel ? state.panel === item.panel : state.focus === item?.id;
            button.classList.toggle("active", Boolean(active));
        });
    }

    function pulseBubble(id) {
        const button = document.querySelector(`[data-bubble="${id}"]`);
        if (!button) return;
        button.classList.remove("bubble-pulse");
        void button.offsetWidth;
        button.classList.add("bubble-pulse");
    }

    function startRenderLoop() {
        let lastX = -1;
        let lastY = -1;
        const tick = () => {
            state.raf = requestAnimationFrame(tick);
            // Only write CSS vars when pointer actually moved — avoids style recalc every frame
            if (state.pointer.x !== lastX || state.pointer.y !== lastY) {
                lastX = state.pointer.x;
                lastY = state.pointer.y;
                document.documentElement.style.setProperty("--pointer-x", `${lastX}px`);
                document.documentElement.style.setProperty("--pointer-y", `${lastY}px`);
            }
            const idle = Date.now() - state.lastInput > 14000;
            if (document.body.dataset.idle !== String(idle)) {
                document.body.dataset.idle = idle ? "true" : "false";
            }
        };
        if (!state.raf) tick();
    }

    function escapeHtml(value) {
        const div = document.createElement("div");
        div.textContent = String(value ?? "");
        return div.innerHTML;
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
    else initialize();

    return {
        setPanel,
        setFocus,
        refresh: renderLens,
        getState: () => ({ ...state })
    };
})();
