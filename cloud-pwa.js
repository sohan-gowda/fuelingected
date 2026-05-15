// PWA install and offline shell support for JeevanBandh AI.
(function () {
    let deferredInstallPrompt = null;
    let serviceWorkerReady = false;

    document.addEventListener("DOMContentLoaded", () => {
        injectLoadingBrand();
        if (isElectronDesktop()) {
            injectDesktopRuntimeBadge();
            injectLaunchModeClass();
            return;
        }
        registerServiceWorker();
        injectInstallButton();
        injectLaunchModeClass();
    });

    window.addEventListener("load", () => {
        window.setTimeout(() => {
            document.getElementById("jbh-loading-brand")?.classList.add("is-hidden");
        }, 450);
    });

    window.addEventListener("beforeinstallprompt", event => {
        event.preventDefault();
        deferredInstallPrompt = event;
        document.body.classList.add("jbh-install-ready");
        setInstallStatus("Install Ready");
    });

    window.addEventListener("appinstalled", () => {
        deferredInstallPrompt = null;
        document.body.classList.add("jbh-installed");
        setInstallStatus("Installed");
    });

    async function registerServiceWorker() {
        if (!("serviceWorker" in navigator)) return;
        try {
            await navigator.serviceWorker.register(resolveRootPath("service-worker.js"));
            await navigator.serviceWorker.ready;
            serviceWorkerReady = true;
            setInstallStatus(isStandalone() ? "Installed" : "PWA Ready");
        } catch (error) {
            console.warn("JeevanBandh service worker registration failed:", error);
            setInstallStatus("Offline Setup Pending");
        }
    }

    function injectInstallButton() {
        if (document.getElementById("jbh-install-app")) return;
        const button = document.createElement("button");
        button.className = "jbh-install-app";
        button.id = "jbh-install-app";
        button.type = "button";
        button.innerHTML = `<span>Install JeevanBandh AI</span><small data-install-status>App Ready</small>`;
        button.addEventListener("click", installApp);

        const topControls = document.querySelector(".top-controls, .header-right, .doctor-actions, .patient-actions");
        if (topControls) topControls.prepend(button);
        else document.body.appendChild(button);
    }

    function injectLoadingBrand() {
        if (document.getElementById("jbh-loading-brand")) return;
        const loader = document.createElement("div");
        loader.className = "jbh-loading-brand";
        loader.id = "jbh-loading-brand";
        loader.setAttribute("aria-hidden", "true");
        loader.innerHTML = `
            <div class="jbh-loading-mark">JB</div>
            <div>
                <strong>JeevanBandh AI</strong>
                <span>AI Preventive Healthcare Monitoring System</span>
            </div>`;
        document.body.appendChild(loader);
    }

    function injectDesktopRuntimeBadge() {
        if (document.getElementById("jbh-desktop-runtime")) return;
        const badge = document.createElement("div");
        badge.className = "jbh-desktop-runtime";
        badge.id = "jbh-desktop-runtime";
        badge.innerHTML = `<strong>Desktop App</strong><span>Native runtime active</span>`;
        const topControls = document.querySelector(".top-controls, .header-right, .doctor-actions, .patient-actions");
        if (topControls) topControls.prepend(badge);
        else document.body.appendChild(badge);
    }

    async function installApp() {
        setInstallStatus("Checking Install");
        if (serviceWorkerReady && !deferredInstallPrompt) {
            await new Promise(resolve => setTimeout(resolve, 450));
        }
        if (!deferredInstallPrompt) {
            setInstallStatus(isStandalone() ? "Installed" : "Install Help Open");
            showInstallHelp();
            return;
        }
        deferredInstallPrompt.prompt();
        const choice = await deferredInstallPrompt.userChoice;
        setInstallStatus(choice.outcome === "accepted" ? "Installing" : "Install Paused");
        deferredInstallPrompt = null;
    }

    function showInstallHelp() {
        let modal = document.getElementById("jbh-install-help");
        if (!modal) {
            modal = document.createElement("div");
            modal.className = "jbh-install-help";
            modal.id = "jbh-install-help";
            modal.innerHTML = `
                <div class="jbh-install-card" role="dialog" aria-label="Install JeevanBandh AI">
                    <button class="jbh-install-close" type="button" aria-label="Close install help">x</button>
                    <div class="jbh-install-mark">JBh</div>
                    <h2>Install JeevanBandh AI</h2>
                    <p class="jbh-install-copy">The app is PWA-ready. If the native install prompt does not open, use your browser install option.</p>
                    <div class="jbh-install-steps">
                        <div><strong>Chrome / Edge Desktop</strong><span>Click the install icon in the address bar, or open browser menu and choose Install app.</span></div>
                        <div><strong>Android Chrome</strong><span>Open the menu and tap Add to Home screen or Install app.</span></div>
                        <div><strong>Already installed</strong><span>Launch it from desktop, app launcher, or Android home screen.</span></div>
                    </div>
                    <div class="jbh-install-actions">
                        <button class="jbh-install-retry" type="button">Try Native Install Again</button>
                        <a href="${resolveRootPath("DEPLOYMENT_FIREBASE_PWA.md")}" target="_blank" rel="noopener">Deployment Guide</a>
                    </div>
                    <small class="jbh-install-note">Native installation works on HTTPS deployments and localhost after the service worker is active.</small>
                </div>`;
            document.body.appendChild(modal);
            modal.querySelector(".jbh-install-close").addEventListener("click", () => modal.classList.remove("open"));
            modal.querySelector(".jbh-install-retry").addEventListener("click", () => {
                modal.classList.remove("open");
                installApp();
            });
            modal.addEventListener("click", event => {
                if (event.target === modal) modal.classList.remove("open");
            });
        }
        modal.classList.add("open");
    }

    function setInstallStatus(text) {
        const node = document.querySelector("[data-install-status]");
        if (node) node.textContent = text;
    }

    function injectLaunchModeClass() {
        document.body.classList.toggle("jbh-standalone", isStandalone());
    }

    function isStandalone() {
        return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    }

    function isElectronDesktop() {
        return Boolean(window.JBHDesktop?.isDesktop);
    }

    function resolveRootPath(file) {
        const path = location.pathname;
        if (path.includes("/doctor/") || path.includes("/patient/")) return `../${file}`;
        return file;
    }
})();
