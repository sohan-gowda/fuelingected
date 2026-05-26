/**
 * FuelInjector.com - Cloud Garage Synchronization
 */

window.JBCloudSyncEngine = (function() {
    let isOnline = navigator.onLine;
    let isSyncing = false;
    let pendingSync = [];
    let unsubscribeCloud = null;
    let currentCloudDocumentId = "";

    window.addEventListener("online", () => {
        isOnline = true;
        console.log("Back online - syncing automotive garage data");
        syncPendingData();
    });

    window.addEventListener("offline", () => {
        isOnline = false;
        console.log("Offline - queueing automotive sync data");
        updateSyncStatus("offline");
    });

    function initializeListeners() {
        if (!window.firebase?.firestore) {
            console.warn("Firebase not available, using local garage sync");
            return;
        }

        try {
            const attach = () => {
                const nextDocumentId = getCloudDocumentId();
                if (unsubscribeCloud && currentCloudDocumentId === nextDocumentId) return;
                if (unsubscribeCloud) unsubscribeCloud();
                currentCloudDocumentId = nextDocumentId;
                unsubscribeCloud = firebase.firestore().collection("fuelinjector_users").doc(nextDocumentId).onSnapshot(doc => {
                    if (doc.exists) mergeCloudData(doc.data());
                });
            };
            attach();
            firebase.auth?.().onAuthStateChanged?.(() => attach());
        } catch (error) {
            console.error("Failed to set up FuelInjector cloud listener:", error);
        }
    }

    async function syncToCloud() {
        if (!isOnline || !window.firebase?.firestore || !window.JBAdvancedMemory) return false;
        isSyncing = true;
        updateSyncStatus("syncing");

        try {
            await firebase.firestore().collection("fuelinjector_users").doc(getCloudDocumentId()).set({
                memory: window.JBAdvancedMemory.getMemory(),
                lastSync: new Date(),
                platform: "web",
                product: "FuelInjector.com",
                ownerId: getCloudDocumentId()
            }, { merge: true });
            updateSyncStatus("synced");
            return true;
        } catch (error) {
            console.error("FuelInjector cloud sync failed:", error);
            updateSyncStatus("error");
            return false;
        } finally {
            isSyncing = false;
        }
    }

    async function syncPendingData() {
        if (!pendingSync.length) return;
        pendingSync = [];
        if (isOnline) await syncToCloud();
    }

    function queueSync(type, data) {
        pendingSync.push({ type, data, timestamp: Date.now() });
    }

    function mergeCloudData(cloudData) {
        if (!cloudData.memory || !window.JBAdvancedMemory) return;
        const localMemory = window.JBAdvancedMemory.getMemory();
        if (cloudData.memory.lastUpdate > localMemory.lastUpdate) {
            window.JBAdvancedMemory.replaceMemory(cloudData.memory);
            window.JBUIController?.refreshContextViews?.();
        }
    }

    function updateSyncStatus(status) {
        const element = document.getElementById("cloud-sync-status");
        if (!element) return;
        const statuses = {
            syncing: { icon: "Cloud", text: "Syncing garage", color: "#00d4ff" },
            synced: { icon: "Cloud", text: "Garage synced", color: "#32f58b" },
            error: { icon: "Cloud", text: "Sync error", color: "#ff2f5f" },
            offline: { icon: "Cloud", text: "Offline garage", color: "#ffb000" }
        };
        const config = statuses[status] || statuses.syncing;
        element.innerHTML = `<span class="icon">${config.icon}</span><span>${config.text}</span>`;
        element.style.color = config.color;
    }

    function startAutoSync() {
        setInterval(async () => {
            if (isOnline && !isSyncing) await syncToCloud();
        }, window.JBAI_CONFIG.CLOUD_SYNC.AUTO_SYNC_INTERVAL_MS);
    }

    function getCloudDocumentId() {
        return window.firebase?.auth?.currentUser?.uid || window.JBAdvancedMemory?.getMemory?.()?.owner?.id || "fuelinjector-local-owner";
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", () => {
            initializeListeners();
            startAutoSync();
        });
    } else {
        initializeListeners();
        startAutoSync();
    }

    updateSyncStatus(isOnline ? "synced" : "offline");

    return {
        syncToCloud,
        syncPendingData,
        queueSync,
        isOnline: () => isOnline,
        isSyncing: () => isSyncing,
        updateSyncStatus,
        getPendingCount: () => pendingSync.length
    };
})();
