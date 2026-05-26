/**
 * FuelInjector.com - Cinematic Visual System
 * Reused AudioContext, throttled magnetic tilt, GPU-only transforms.
 */

window.FuelVisualSystem = (function() {
    const themes = {
        cyberpunk:   { accent: "#00d4ff", glow: "rgba(0, 212, 255, 0.26)",   bg: "#050509", label: "Cyberpunk Mode" },
        hypercar:    { accent: "#ff2f5f", glow: "rgba(255, 47, 95, 0.28)",   bg: "#080506", label: "Hypercar Mode" },
        formula:     { accent: "#ffb000", glow: "rgba(255, 176, 0, 0.25)",   bg: "#060604", label: "Formula 1 Mode" },
        stealth:     { accent: "#d7dde6", glow: "rgba(215, 221, 230, 0.16)", bg: "#030405", label: "Stealth Mode" },
        holographic: { accent: "#32f58b", glow: "rgba(50, 245, 139, 0.23)",  bg: "#03100d", label: "Holographic Mode" },
        neural:      { accent: "#a855f7", glow: "rgba(168, 85, 247, 0.27)",  bg: "#07040d", label: "AI Neural Mode" }
    };

    // Single shared AudioContext — never recreated
    let audioCtx = null;
    let audioArmed = false;
    let lastTone = 0;

    // Throttle state for magnetic tilt
    let tiltRaf = 0;
    let pendingTilt = null;

    function initialize() {
        bindThemeConsole();
        bindMagneticControls();
        bindAudioArm();
        animateBrand();
        applyVisualTheme(localStorage.getItem("fuelinjector_visual_theme") || "cyberpunk", false);
    }

    function bindThemeConsole() {
        document.querySelectorAll("[data-visual-theme]").forEach(button => {
            button.addEventListener("click", () => applyVisualTheme(button.dataset.visualTheme, true));
        });
    }

    function applyVisualTheme(name, notify = true) {
        const theme = themes[name] || themes.cyberpunk;
        document.body.dataset.visualTheme = name;
        document.documentElement.style.setProperty("--brand-accent", theme.accent);
        document.documentElement.style.setProperty("--brand-glow", theme.glow);
        document.documentElement.style.setProperty("--brand-bg", theme.bg);
        document.querySelectorAll("[data-visual-theme]").forEach(button =>
            button.classList.toggle("active", button.dataset.visualTheme === name)
        );
        localStorage.setItem("fuelinjector_visual_theme", name);
        window.FuelOmegaEcosystem?.applyTheme?.(
            name === "formula" ? "performance" :
            name === "neural" ? "cognition" :
            name === "hypercar" ? "aggressive" : "stable"
        );
        if (notify) {
            playTone("theme");
            window.JBUIController?.appendCognitionStage?.(`${theme.label} engaged.`);
        }
    }

    function bindMagneticControls() {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

        // Throttled via rAF — one DOM write per frame maximum
        document.addEventListener("pointermove", event => {
            if (reduced.matches) return;
            const target = event.target.closest(
                "button, .info-card, .predictive-tile, .omega-panel, .soul-card, .dna-card, .realworld-card, .autonomy-card"
            );
            if (!target) return;
            pendingTilt = { target, clientX: event.clientX, clientY: event.clientY };
            if (!tiltRaf) {
                tiltRaf = requestAnimationFrame(flushTilt);
            }
        }, { passive: true });

        document.addEventListener("pointerleave", event => {
            const target = event.target.closest?.(
                "button, .info-card, .predictive-tile, .omega-panel, .soul-card, .dna-card, .realworld-card, .autonomy-card"
            );
            if (!target) return;
            target.style.removeProperty("--tilt-x");
            target.style.removeProperty("--tilt-y");
        }, true);

        document.addEventListener("pointerover", event => {
            if (event.target.closest("button, .info-card, .predictive-tile")) playTone("hover");
        }, { passive: true });
    }

    function flushTilt() {
        tiltRaf = 0;
        if (!pendingTilt) return;
        const { target, clientX, clientY } = pendingTilt;
        pendingTilt = null;
        const rect = target.getBoundingClientRect();
        const x = (clientX - rect.left) / rect.width - 0.5;
        const y = (clientY - rect.top) / rect.height - 0.5;
        target.style.setProperty("--tilt-x", `${(-y * 4).toFixed(2)}deg`);
        target.style.setProperty("--tilt-y", `${(x * 5).toFixed(2)}deg`);
        target.style.setProperty("--hot-x", `${(clientX - rect.left).toFixed(0)}px`);
        target.style.setProperty("--hot-y", `${(clientY - rect.top).toFixed(0)}px`);
    }

    function bindAudioArm() {
        window.addEventListener("pointerdown", () => { audioArmed = true; }, { once: true, passive: true });
    }

    function animateBrand() {
        if (!window.gsap) return;
        gsap.to(".fuel-logo .logo-ring", { rotate: 360, transformOrigin: "50% 50%", duration: 22, repeat: -1, ease: "none" });
        gsap.to(".fuel-logo", { filter: "drop-shadow(0 0 16px var(--brand-accent))", duration: 2.2, yoyo: true, repeat: -1, ease: "sine.inOut" });
    }

    function playTone(type) {
        const now = Date.now();
        if (!audioArmed || now - lastTone < 100) return;
        lastTone = now;
        try {
            if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            if (audioCtx.state === "suspended") audioCtx.resume();
            const osc = audioCtx.createOscillator();
            const gain = audioCtx.createGain();
            osc.frequency.value = type === "theme" ? 720 : 520;
            osc.type = "sine";
            gain.gain.setValueAtTime(type === "theme" ? 0.04 : 0.016, audioCtx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.11);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start();
            osc.stop(audioCtx.currentTime + 0.11);
        } catch (error) {
            // Audio unavailable — silent fail
        }
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
    else initialize();

    return { initialize, applyVisualTheme };
})();
