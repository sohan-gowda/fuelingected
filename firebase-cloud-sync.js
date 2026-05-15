// JeevanBandh AI cloud synchronization bridge.
// This file preserves the existing localStorage contract and mirrors it to
// Firestore. Existing dashboards keep reading g1_patients/g1_last_update while
// Firebase adds cross-device realtime sync.
(function () {
    const PATIENT_KEY = "g1_patients";
    const UPDATE_KEY = "g1_last_update";
    const ALERT_KEY = "jbh_alert_events_v2";
    const CHAT_KEY = "jb_chat_history_v1";
    const COMMS_KEY = "jbh_last_communication_alert_v1";
    const CONTACT_KEYS = ["jbh_emergency_contacts_v1", "jb_chat_contacts_v1"];
    const DEVICE_ID_KEY = "jbh_cloud_device_id";
    const FIREBASE_SDK = "https://www.gstatic.com/firebasejs/10.12.5";

    const state = {
        app: null,
        db: null,
        online: false,
        connected: false,
        applyingCloud: false,
        lastPatientHash: "",
        lastAlertHash: "",
        lastChatHash: "",
        listeners: [],
        statusNode: null,
        installReady: false,
        deviceId: getDeviceId()
    };

    patchLocalStorageWrites();
    document.addEventListener("DOMContentLoaded", initCloudSync);

    async function initCloudSync() {
        injectCloudStatus();
        updateStatus("boot", "Cloud Sync Starting");

        if (!hasUsableConfig()) {
            updateStatus("offline", "Add Firebase Config");
            exposePublicApi();
            return;
        }

        try {
            const [{ initializeApp }, firestore] = await Promise.all([
                import(`${FIREBASE_SDK}/firebase-app.js`),
                import(`${FIREBASE_SDK}/firebase-firestore.js`)
            ]);

            state.app = initializeApp(window.JBH_FIREBASE_CONFIG);
            state.db = firestore.getFirestore(state.app);
            state.firestore = firestore;
            state.online = true;

            await seedCloudFromLocal();
            startRealtimeListeners();
            startDeviceHeartbeat();
            updateStatus("online", "Firebase Connected");
            exposePublicApi();
        } catch (error) {
            console.warn("JeevanBandh Firebase sync unavailable:", error);
            updateStatus("offline", "Local Mode Active");
            exposePublicApi();
        }
    }

    function patchLocalStorageWrites() {
        if (window.__JBH_CLOUD_STORAGE_PATCHED__) return;
        window.__JBH_CLOUD_STORAGE_PATCHED__ = true;
        const originalSetItem = Storage.prototype.setItem;
        Storage.prototype.setItem = function (key, value) {
            const result = originalSetItem.apply(this, arguments);
            if (this === localStorage && !state.applyingCloud) {
                handleLocalMutation(String(key), value);
            }
            return result;
        };
    }

    function handleLocalMutation(key, rawValue) {
        if (!state.db) return;
        if (key === PATIENT_KEY) debounce("patients", () => publishPatients(readJson(PATIENT_KEY, [])), 350);
        if (key === ALERT_KEY) debounce("alerts", () => publishAlerts(readJson(ALERT_KEY, [])), 350);
        if (key === CHAT_KEY) debounce("chat", () => publishChatMemory(readJson(CHAT_KEY, [])), 450);
        if (key === COMMS_KEY) debounce("communication", () => publishCommunicationLog(readJson(COMMS_KEY, {})), 350);
        if (CONTACT_KEYS.includes(key)) debounce("contacts", () => publishContacts(), 450);
        if (key === UPDATE_KEY) updateStatus("online", "Cloud Sync Active");
    }

    async function seedCloudFromLocal() {
        const patients = readJson(PATIENT_KEY, []);
        if (patients.length) await publishPatients(patients, true);
        await publishAlerts(readJson(ALERT_KEY, []), true);
        await publishChatMemory(readJson(CHAT_KEY, []), true);
        await publishCommunicationLog(readJson(COMMS_KEY, null), true);
        await publishContacts(true);
        await publishDeviceStatus("online");
    }

    function startRealtimeListeners() {
        const { collection, onSnapshot, query, orderBy, limit } = state.firestore;
        const c = cloudCollections();

        state.listeners.push(onSnapshot(collection(state.db, c.patients), snapshot => {
            const patients = snapshot.docs.map(doc => stripCloudMeta({ id: doc.id, ...doc.data() }));
            if (!patients.length) return;
            applyPatientsFromCloud(patients);
        }, handleSnapshotError));

        state.listeners.push(onSnapshot(query(collection(state.db, c.alerts), orderBy("updatedAt", "desc"), limit(80)), snapshot => {
            const alerts = snapshot.docs.map(doc => stripCloudMeta({ id: doc.id, ...doc.data() }));
            applyJsonFromCloud(ALERT_KEY, alerts, "alerts");
        }, handleSnapshotError));

        state.listeners.push(onSnapshot(query(collection(state.db, c.chatbotMemory), orderBy("createdAt", "desc"), limit(80)), snapshot => {
            const messages = snapshot.docs.map(doc => stripCloudMeta(doc.data())).reverse();
            applyJsonFromCloud(CHAT_KEY, messages, "chat");
        }, handleSnapshotError));
    }

    async function publishPatients(patients, seed = false) {
        const normalized = Array.isArray(patients) ? patients : [];
        const hash = stableHash(normalized);
        if (!seed && hash === state.lastPatientHash) return;
        state.lastPatientHash = hash;

        const { doc, writeBatch, serverTimestamp } = state.firestore;
        const batch = writeBatch(state.db);
        const c = cloudCollections();
        normalized.forEach(patient => {
            const patientId = patient.id || cryptoId("patient");
            const vitals = normalizeVitals(patient.vitals || {});
            const base = withMeta({ ...patient, id: patientId, vitals });
            batch.set(doc(state.db, c.patients, patientId), base, { merge: true });
            batch.set(doc(state.db, c.telemetry, patientId), withMeta({
                patientId,
                vitals,
                status: patient.status || "normal",
                riskLevel: patient.riskLevel || "safe",
                streamState: "live",
                updatedAt: serverTimestamp()
            }), { merge: true });
            batch.set(doc(state.db, c.doctorNotes, patientId), withMeta({
                patientId,
                patientName: patient.name || "",
                note: patient.doctorNotes || "",
                assignedDoctor: patient.assignedDoctor || "JeevanBandh Care Team"
            }), { merge: true });
            batch.set(doc(state.db, c.medicineSchedules, patientId), withMeta({
                patientId,
                medicines: patient.medicinesList || patient.medicines || [],
                compliance: Number(patient.medicineCompliance ?? 90)
            }), { merge: true });
            batch.set(doc(state.db, c.monitoringHistory, patientId), withMeta({
                patientId,
                riskHistory: patient.riskHistory || [],
                emergencyWorkflow: patient.emergencyWorkflow || null,
                lastUpdated: patient.lastUpdated || Date.now()
            }), { merge: true });
        });
        await batch.commit();
        updateStatus("online", "Cloud Sync Active");
    }

    async function publishAlerts(alerts, seed = false) {
        const normalized = Array.isArray(alerts) ? alerts.slice(0, 80) : [];
        const hash = stableHash(normalized);
        if (!seed && hash === state.lastAlertHash) return;
        state.lastAlertHash = hash;

        const { doc, writeBatch } = state.firestore;
        const batch = writeBatch(state.db);
        const c = cloudCollections();
        normalized.forEach(alert => {
            const id = alert.id || cryptoId("alert");
            batch.set(doc(state.db, c.alerts, id), withMeta({ ...alert, id }), { merge: true });
        });
        await batch.commit();
    }

    async function publishChatMemory(messages, seed = false) {
        const normalized = Array.isArray(messages) ? messages.slice(-80) : [];
        const hash = stableHash(normalized);
        if (!seed && hash === state.lastChatHash) return;
        state.lastChatHash = hash;

        const { doc, writeBatch } = state.firestore;
        const batch = writeBatch(state.db);
        const c = cloudCollections();
        normalized.forEach((message, index) => {
            const id = `${state.deviceId}-${index}-${stableHash(message).slice(0, 12)}`;
            batch.set(doc(state.db, c.chatbotMemory, id), withMeta({
                ...message,
                deviceId: state.deviceId,
                createdAt: Date.now() - (normalized.length - index)
            }), { merge: true });
        });
        await batch.commit();
    }

    async function publishContacts(seed = false) {
        if (!state.db) return;
        const contacts = CONTACT_KEYS.reduce((acc, key) => ({ ...acc, [key]: readJson(key, {}) }), {});
        const { doc } = state.firestore;
        await state.firestore.setDoc(doc(state.db, cloudCollections().contacts, state.deviceId), withMeta({
            deviceId: state.deviceId,
            contacts
        }), { merge: true });
    }

    async function publishCommunicationLog(log, seed = false) {
        if (!state.db || !log || !Object.keys(log).length) return;
        const { doc } = state.firestore;
        const id = log.id || `${log.patientId || "communication"}-${stableHash(log).replace("-", "n")}`;
        await state.firestore.setDoc(doc(state.db, cloudCollections().communicationLogs, id), withMeta({
            ...log,
            id,
            channel: "emergency-communication",
            status: log.status || "recorded"
        }), { merge: true });
    }

    async function publishDeviceStatus(status) {
        if (!state.db) return;
        const { doc } = state.firestore;
        await state.firestore.setDoc(doc(state.db, cloudCollections().deviceStatus, state.deviceId), withMeta({
            deviceId: state.deviceId,
            status,
            portal: detectPortal(),
            userAgent: navigator.userAgent,
            standalone: isStandalone()
        }), { merge: true });
    }

    function startDeviceHeartbeat() {
        publishDeviceStatus("online");
        setInterval(() => publishDeviceStatus(document.visibilityState === "visible" ? "online" : "background"), 30000);
        window.addEventListener("beforeunload", () => publishDeviceStatus("offline"));
    }

    function applyPatientsFromCloud(patients) {
        const hash = stableHash(patients);
        if (hash === state.lastPatientHash) return;
        state.lastPatientHash = hash;
        state.applyingCloud = true;
        localStorage.setItem(PATIENT_KEY, JSON.stringify(patients));
        localStorage.setItem(UPDATE_KEY, Date.now().toString());
        state.applyingCloud = false;
        window.dispatchEvent(new StorageEvent("storage", { key: PATIENT_KEY, newValue: JSON.stringify(patients) }));
        updateStatus("online", "Live Cloud Update");
    }

    function applyJsonFromCloud(key, value, bucket) {
        const hash = stableHash(value);
        const lastKey = bucket === "alerts" ? "lastAlertHash" : "lastChatHash";
        if (hash === state[lastKey]) return;
        state[lastKey] = hash;
        state.applyingCloud = true;
        localStorage.setItem(key, JSON.stringify(value));
        state.applyingCloud = false;
        window.dispatchEvent(new StorageEvent("storage", { key, newValue: JSON.stringify(value) }));
    }

    function injectCloudStatus() {
        if (document.getElementById("jbh-cloud-status")) {
            state.statusNode = document.getElementById("jbh-cloud-status");
            return;
        }
        const panel = document.createElement("section");
        panel.className = "jbh-cloud-status";
        panel.id = "jbh-cloud-status";
        panel.innerHTML = `
            <div class="jbh-cloud-led"></div>
            <div>
                <strong data-cloud-label>Cloud Sync Starting</strong>
                <span>Firebase sync | Telemetry online | Emergency ready</span>
            </div>`;
        document.body.appendChild(panel);
        state.statusNode = panel;
    }

    function updateStatus(mode, label) {
        state.connected = mode === "online";
        const node = state.statusNode || document.getElementById("jbh-cloud-status");
        if (!node) return;
        node.dataset.mode = mode;
        const labelNode = node.querySelector("[data-cloud-label]");
        if (labelNode) labelNode.textContent = label;
        window.dispatchEvent(new CustomEvent("jbh:cloud-status", { detail: { mode, label, connected: state.connected } }));
    }

    function exposePublicApi() {
        window.JBCloudSync = {
            isConnected: () => state.connected,
            publishNow: () => seedCloudFromLocal(),
            status: () => ({ connected: state.connected, online: state.online, deviceId: state.deviceId, portal: detectPortal() }),
            collections: cloudCollections
        };
    }

    function handleSnapshotError(error) {
        console.warn("JeevanBandh cloud listener error:", error);
        updateStatus("offline", "Cloud Permission Needed");
    }

    function hasUsableConfig() {
        const config = window.JBH_FIREBASE_CONFIG || {};
        return Boolean(config.apiKey && !String(config.apiKey).includes("PASTE_") && config.projectId);
    }

    function cloudCollections() {
        return (window.JBH_FIREBASE_OPTIONS && window.JBH_FIREBASE_OPTIONS.collections) || {};
    }

    function withMeta(data) {
        return {
            ...data,
            cloudUpdatedAt: Date.now(),
            sourceDevice: state.deviceId,
            sourcePortal: detectPortal()
        };
    }

    function stripCloudMeta(data) {
        const clone = { ...data };
        delete clone.cloudUpdatedAt;
        delete clone.sourceDevice;
        delete clone.sourcePortal;
        return clone;
    }

    function normalizeVitals(vitals) {
        return {
            heartRate: Number(vitals.heartRate || 78),
            oxygen: Number(vitals.oxygen || 97),
            bpSys: Number(vitals.bpSys || vitals.systolic || 120),
            bpDia: Number(vitals.bpDia || vitals.diastolic || 80),
            systolic: Number(vitals.systolic || vitals.bpSys || 120),
            diastolic: Number(vitals.diastolic || vitals.bpDia || 80),
            diabetes: Number(vitals.diabetes || 110)
        };
    }

    function readJson(key, fallback) {
        try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); }
        catch { return fallback; }
    }

    const timers = new Map();
    function debounce(key, fn, wait) {
        clearTimeout(timers.get(key));
        timers.set(key, setTimeout(() => fn().catch(handleSnapshotError), wait));
    }

    function stableHash(value) {
        const json = JSON.stringify(value || "");
        let hash = 0;
        for (let index = 0; index < json.length; index += 1) {
            hash = ((hash << 5) - hash + json.charCodeAt(index)) | 0;
        }
        return String(hash);
    }

    function cryptoId(prefix) {
        const random = crypto && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`;
        return `${prefix}-${String(random).replace(/[^a-zA-Z0-9-]/g, "")}`;
    }

    function getDeviceId() {
        let id = localStorage.getItem(DEVICE_ID_KEY);
        if (!id) {
            id = cryptoId("device");
            localStorage.setItem(DEVICE_ID_KEY, id);
        }
        return id;
    }

    function detectPortal() {
        const path = location.pathname.toLowerCase();
        if (path.includes("/doctor")) return "G1-Doctor";
        if (path.includes("/patient")) return "Patient Portal";
        return "G1-AI";
    }

    function isStandalone() {
        return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
    }
})();
