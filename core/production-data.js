/**
 * FuelInjector.com - Production Data Gateway
 * Firestore, Realtime Database, Storage, local cache, and event queue facade.
 */

window.FuelProductionData = (function() {
    const CACHE_KEY = "fuelinjector_production_queue";
    const EVENT_KEY = "fuelinjector_event_log";
    const MAX_EVENTS = 500;
    let queue = loadJson(CACHE_KEY, []);
    let events = loadJson(EVENT_KEY, []);
    let flushing = false;

    function services() {
        return {
            firestore: window.firebase?.firestore || null,
            database: window.firebase?.database || null,
            storage: window.firebase?.storage || null,
            functions: window.firebase?.functionsService || null,
            uid: window.firebase?.auth?.currentUser?.uid || window.JBAdvancedMemory?.getMemory?.()?.owner?.id || "fuelinjector-local-owner"
        };
    }

    async function write(collection, id, data, options = {}) {
        const entry = {
            id: id || `${collection}-${Date.now()}`,
            collection,
            data: { ...data, updatedAt: Date.now(), product: "FuelInjector.com" },
            merge: options.merge !== false,
            queuedAt: Date.now()
        };
        recordEvent("write:queued", collection, entry.data);
        queue.push(entry);
        saveQueue();
        await flush();
        return entry;
    }

    async function appendRealtime(path, data) {
        const { database, uid } = services();
        const payload = { ...data, uid, timestamp: Date.now() };
        recordEvent("realtime:queued", path, payload);
        if (!database || !navigator.onLine) {
            queue.push({ realtimePath: path, data: payload, queuedAt: Date.now() });
            saveQueue();
            return payload;
        }
        try {
            await database().ref(path).push(payload);
            recordEvent("realtime:synced", path, payload);
        } catch (error) {
            queue.push({ realtimePath: path, data: payload, queuedAt: Date.now() });
            saveQueue();
            recordEvent("realtime:failed", path, { message: error.message });
        }
        return payload;
    }

    async function uploadDocument(file, meta = {}) {
        const { storage, uid } = services();
        const safeName = file.name.replace(/[^a-z0-9._-]/gi, "_");
        const storagePath = `fuelinjector_users/${uid}/vehicles/${meta.vehicleId || "active"}/documents/${Date.now()}-${safeName}`;
        const metadata = {
            contentType: file.type || "application/octet-stream",
            customMetadata: Object.fromEntries(Object.entries(meta).map(([key, value]) => [key, String(value ?? "")]))
        };

        if (!storage || !navigator.onLine) {
            recordEvent("storage:local-only", storagePath, metadata.customMetadata);
            return { storagePath, downloadUrl: "", offline: true };
        }

        try {
            const snapshot = await storage().ref(storagePath).put(file, metadata);
            const downloadUrl = await snapshot.ref.getDownloadURL();
            recordEvent("storage:uploaded", storagePath, metadata.customMetadata);
            return { storagePath, downloadUrl, offline: false };
        } catch (error) {
            recordEvent("storage:failed", storagePath, { message: error.message });
            return { storagePath, downloadUrl: "", offline: true, error: error.message };
        }
    }

    async function callFunction(name, payload = {}) {
        const { functions, uid } = services();
        const eventPayload = { ...payload, uid, calledAt: Date.now() };
        recordEvent("function:queued", name, eventPayload);
        if (!functions || !navigator.onLine) {
            return { ok: false, offline: true, queued: true, data: eventPayload };
        }
        try {
            const callable = functions.httpsCallable(name);
            const result = await callable(eventPayload);
            recordEvent("function:completed", name, result.data || {});
            return { ok: true, data: result.data };
        } catch (error) {
            recordEvent("function:failed", name, { message: error.message });
            return { ok: false, error: error.message, data: eventPayload };
        }
    }

    async function flush() {
        if (flushing || !queue.length || !navigator.onLine) return;
        const { firestore, database, uid } = services();
        if (!firestore && !database) return;
        flushing = true;
        const remaining = [];
        for (const item of queue) {
            try {
                if (item.collection && firestore) {
                    await firestore().collection("fuelinjector_users").doc(uid).collection(item.collection).doc(item.id).set(item.data, { merge: item.merge });
                    recordEvent("write:synced", item.collection, { id: item.id });
                } else if (item.realtimePath && database) {
                    await database().ref(item.realtimePath).push(item.data);
                    recordEvent("realtime:synced", item.realtimePath, {});
                } else {
                    remaining.push(item);
                }
            } catch (error) {
                remaining.push(item);
                recordEvent("sync:failed", item.collection || item.realtimePath || "unknown", { message: error.message });
            }
        }
        queue = remaining;
        saveQueue();
        flushing = false;
        window.FuelInterfaceOrchestrator?.refresh?.();
    }

    function recordEvent(type, target, detail = {}) {
        events.push({ id: `evt-${Date.now()}-${Math.random().toString(16).slice(2)}`, type, target, detail, timestamp: Date.now() });
        events = events.slice(-MAX_EVENTS);
        localStorage.setItem(EVENT_KEY, JSON.stringify(events));
    }

    function loadJson(key, fallback) {
        try {
            return JSON.parse(localStorage.getItem(key) || "null") || fallback;
        } catch {
            return fallback;
        }
    }

    function saveQueue() {
        localStorage.setItem(CACHE_KEY, JSON.stringify(queue));
    }

    window.addEventListener("online", flush);
    window.setInterval(flush, 20000);

    return {
        write,
        appendRealtime,
        uploadDocument,
        callFunction,
        flush,
        recordEvent,
        getQueue: () => queue.slice(),
        getEvents: () => events.slice()
    };
})();
