// Centralized healthcare alert manager for JeevanBandh portals.
(function () {
    const PATIENT_KEY = 'g1_patients';
    const UPDATE_KEY = 'g1_last_update';
    const ALERT_KEY = 'jbh_alert_events_v2';
    const SETTINGS_KEY = 'jbh_alert_settings_v2';
    const SUPPRESS_KEY = 'jbh_alert_suppressed_until_v2';
    const PRIORITY = { info: 1, system: 2, medicine: 3, monitoring: 4, warning: 5, critical: 7, emergency: 10 };
    const TYPE_CLASS = {
        INFO: 'info',
        WARNING: 'warning',
        CRITICAL: 'critical',
        EMERGENCY: 'emergency',
        SYSTEM: 'system',
        MEDICINE_REMINDER: 'medicine',
        MONITORING_ALERT: 'monitoring'
    };

    const state = {
        alerts: [],
        toastTimers: new Map(),
        cooldowns: new Map(),
        activeFilter: 'active',
        centerOpen: false,
        lastEmergencyVoice: '',
        scanTimer: null
    };

    document.addEventListener('DOMContentLoaded', initAlertSystem);

    function initAlertSystem() {
        injectShell();
        loadAlerts();
        bindEvents();
        scanPatients('boot');
        state.scanTimer = setInterval(() => scanPatients('interval'), 2500);
        window.addEventListener('storage', event => {
            if (event.key === PATIENT_KEY || event.key === UPDATE_KEY) scanPatients('storage');
            if (event.key === ALERT_KEY) {
                loadAlerts();
                renderAll();
            }
        });
        notify({
            type: 'SYSTEM',
            severity: 'system',
            title: 'Alert engine online',
            message: 'Centralized triage, escalation, and emergency logging are active.',
            patientId: 'system',
            source: 'JeevanBandh Monitor',
            dedupeKey: 'system-online',
            ttl: 4200,
            display: 'silent'
        });
    }

    function injectShell() {
        if (document.getElementById('jb-alert-layer')) return;
        const layer = document.createElement('section');
        layer.className = 'jb-alert-layer';
        layer.id = 'jb-alert-layer';
        layer.innerHTML = `
            <div class="jb-alert-emergency-banner" id="jb-alert-emergency-banner" aria-live="assertive">
                <span class="jb-alert-wave"></span>
                <div><h2 class="jb-alert-banner-title">Emergency Monitoring Active</h2><p class="jb-alert-banner-message">Hospital escalation workflow is standing by.</p></div>
                <button class="jb-alert-action primary" data-alert-open-center>Open Center</button>
            </div>
            <div class="jb-alert-toast-stack" id="jb-alert-toast-stack" aria-live="polite"></div>
            <button class="jb-alert-center-toggle" id="jb-alert-center-toggle" type="button">Alert & Emergency Center</button>
            <aside class="jb-alert-center" id="jb-alert-center" aria-label="Alert and Emergency Center">
                <div class="jb-alert-center-head">
                    <div><h2>Alert & Emergency Center</h2><p id="jb-alert-center-summary">No active clinical alerts.</p></div>
                    <button class="jb-alert-close" id="jb-alert-center-close" type="button">x</button>
                </div>
                <div class="jb-alert-filters">
                    <button class="jb-alert-filter active" data-alert-filter="active">Active</button>
                    <button class="jb-alert-filter" data-alert-filter="emergency">Emergency</button>
                    <button class="jb-alert-filter" data-alert-filter="resolved">Resolved</button>
                    <button class="jb-alert-filter" data-alert-filter="all">All</button>
                </div>
                <div class="jb-alert-list" id="jb-alert-list"></div>
            </aside>`;
        document.body.appendChild(layer);
    }

    function bindEvents() {
        document.getElementById('jb-alert-center-toggle')?.addEventListener('click', toggleCenter);
        document.getElementById('jb-alert-center-close')?.addEventListener('click', () => setCenter(false));
        document.querySelector('[data-alert-open-center]')?.addEventListener('click', () => setCenter(true));
        document.querySelectorAll('[data-alert-filter]').forEach(button => {
            button.addEventListener('click', () => {
                state.activeFilter = button.dataset.alertFilter;
                document.querySelectorAll('[data-alert-filter]').forEach(item => item.classList.toggle('active', item === button));
                renderCenter();
            });
        });
    }

    function notify(input) {
        const alert = normalizeAlert(input);
        if (alert.severity !== 'system' && isSuppressed(alert.patientId)) {
            alert.status = 'resolved';
            alert.resolvedAt = Date.now();
            state.alerts = mergeAlert(alert, state.alerts);
            persistAlerts();
            renderAll();
            return alert;
        }
        const activeEmergency = getActiveEmergencyForPatient(alert.patientId);
        if (activeEmergency && alert.severity === 'emergency' && activeEmergency.id !== alert.id) {
            activeEmergency.updatedAt = Date.now();
            activeEmergency.occurrences = (activeEmergency.occurrences || 1) + 1;
            activeEmergency.message = alert.message || activeEmergency.message;
            activeEmergency.source = alert.source || activeEmergency.source;
            activeEmergency.display = alert.display || activeEmergency.display;
            persistAlerts();
            if (activeEmergency.display !== 'silent') updateEmergencyBanner(activeEmergency);
            renderAll();
            return activeEmergency;
        }
        if (activeEmergency && PRIORITY[alert.severity] < PRIORITY.emergency && alert.patientId !== 'system') {
            alert.status = 'suppressed';
            alert.resolvedAt = Date.now();
        }
        if (!canEmit(alert)) return null;

        state.alerts = mergeAlert(alert, state.alerts);
        persistAlerts();
        if (alert.status === 'active' && alert.display !== 'silent') showToast(alert);
        if (PRIORITY[alert.severity] >= PRIORITY.emergency) {
            if (alert.display !== 'silent') {
                updateEmergencyBanner(alert);
                playTone('emergency');
                speakEmergency(alert);
                vibrate();
            }
        } else if (PRIORITY[alert.severity] >= PRIORITY.warning) {
            playTone('monitoring');
        }
        renderAll();
        return alert;
    }

    function normalizeAlert(input) {
        const type = input.type || 'INFO';
        const severity = (input.severity || TYPE_CLASS[type] || 'info').toLowerCase();
        const now = Date.now();
        const id = input.id || `${input.patientId || 'global'}:${type}:${input.dedupeKey || input.title}`.toLowerCase().replace(/[^a-z0-9:.-]/g, '-');
        return {
            id,
            type,
            severity,
            priority: PRIORITY[severity] || 1,
            title: input.title || type.replace(/_/g, ' '),
            message: input.message || '',
            patientId: input.patientId || 'global',
            patientName: input.patientName || '',
            source: input.source || 'AI Monitor',
            status: input.status || 'active',
            pinned: Boolean(input.pinned),
            createdAt: input.createdAt || now,
            updatedAt: input.updatedAt || now,
            ttl: Number(input.ttl || defaultTtl(severity)),
            dedupeKey: input.dedupeKey || id,
            action: input.action || '',
            display: input.display || 'normal'
        };
    }

    function canEmit(alert) {
        const cooldownMs = alert.priority >= PRIORITY.emergency ? 28000 : alert.priority >= PRIORITY.critical ? 22000 : 14000;
        const signature = `${alert.patientId}:${alert.dedupeKey}:${alert.severity}`;
        const last = state.cooldowns.get(signature) || 0;
        if (Date.now() - last < cooldownMs) return false;
        const existing = state.alerts.find(item => item.id === alert.id && item.status === 'active');
        if (existing && Date.now() - existing.updatedAt < cooldownMs) return false;
        state.cooldowns.set(signature, Date.now());
        return true;
    }

    function mergeAlert(alert, alerts) {
        const withoutSame = alerts.filter(item => item.id !== alert.id);
        const merged = [{ ...alert, occurrences: ((alerts.find(item => item.id === alert.id)?.occurrences || 0) + 1) }, ...withoutSame];
        return merged
            .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.priority - a.priority || b.updatedAt - a.updatedAt)
            .slice(0, 80);
    }

    function scanPatients(reason) {
        const patients = loadPatients();
        if (!patients.length) return;
        patients.forEach(patient => deriveClinicalAlerts(normalizePatient(patient), reason));
        autoResolveRecoveredPatients(patients);
        renderAll();
    }

    function deriveClinicalAlerts(patient, reason) {
        const v = patient.vitals || {};
        const display = reason === 'boot' || reason === 'interval' || !isActivePatient(patient.id) ? 'silent' : 'normal';
        if (patient.status === 'emergency') {
            notify({
                type: 'EMERGENCY',
                severity: 'emergency',
                patientId: patient.id,
                patientName: patient.name,
                title: `Emergency escalation: ${patient.name}`,
                message: workflowMessage(patient, 'Risk Detected -> Alert Triggered -> Family Alerted -> Hospital Alerted -> Monitoring Active'),
                source: 'Emergency Engine',
                dedupeKey: `${patient.id}:active-emergency`,
                action: 'acknowledge',
                display
            });
            return;
        }
        if (patient.status === 'monitoring' || patient.status === 'recovering') {
            notify({
                type: 'MONITORING_ALERT',
                severity: 'monitoring',
                patientId: patient.id,
                patientName: patient.name,
                title: `Doctor monitoring active: ${patient.name}`,
                message: workflowMessage(patient, 'Emergency intensity reduced; live monitoring continues.'),
                source: 'Clinical Workflow',
                dedupeKey: `${patient.id}:monitoring`,
                display
            });
        }
        if (v.oxygen < 90) emitVital(patient, 'CRITICAL', 'critical', 'Oxygen instability', `SpO2 ${v.oxygen}% is below the critical threshold. Hospital response should remain ready.`, 'oxygen-critical', display);
        else if (v.oxygen < 94) emitVital(patient, 'WARNING', 'warning', 'Oxygen watch', `SpO2 ${v.oxygen}% requires respiratory monitoring.`, 'oxygen-warning', display);

        if (v.heartRate > 125 || v.heartRate < 50) emitVital(patient, 'EMERGENCY', 'emergency', 'Abnormal heartbeat detected', `Heart rate ${v.heartRate} bpm indicates possible cardiac instability.`, 'cardiac-anomaly', display);
        else if (v.heartRate > 105 || v.heartRate < 58) emitVital(patient, 'WARNING', 'warning', 'Heartbeat variation', `Heart rate ${v.heartRate} bpm is outside the usual comfort range.`, 'heartbeat-warning', display);

        if (v.bpSys > 180 || v.bpDia > 110) emitVital(patient, 'CRITICAL', 'critical', 'BP spike warning', `Blood pressure ${v.bpSys}/${v.bpDia} suggests hypertensive instability.`, 'bp-critical', display);
        else if (v.bpSys > 145 || v.bpDia > 92) emitVital(patient, 'WARNING', 'warning', 'BP instability', `Blood pressure ${v.bpSys}/${v.bpDia} should be watched closely.`, 'bp-warning', display);

        if (v.diabetes > 240 || v.diabetes < 70) emitVital(patient, 'CRITICAL', 'critical', 'Glucose instability', `Glucose ${v.diabetes} mg/dL requires clinical attention.`, 'glucose-critical', display);
        if ((patient.medicineCompliance || 100) < 82) {
            notify({
                type: 'MEDICINE_REMINDER',
                severity: 'medicine',
                patientId: patient.id,
                patientName: patient.name,
                title: `Medicine adherence alert: ${patient.name}`,
                message: `Compliance is ${patient.medicineCompliance}%. Care team should verify the next scheduled dose.`,
                source: 'Medicine Intelligence',
                dedupeKey: `${patient.id}:medicine-compliance`,
                display
            });
        }
    }

    function emitVital(patient, type, severity, title, message, key, display = 'normal') {
        notify({
            type,
            severity,
            patientId: patient.id,
            patientName: patient.name,
            title: `${title}: ${patient.name}`,
            message,
            source: 'AI Vitals Monitor',
            dedupeKey: `${patient.id}:${key}`,
            action: severity === 'emergency' ? 'acknowledge' : '',
            display
        });
    }

    function acknowledge(alertId) {
        const alert = state.alerts.find(item => item.id === alertId);
        if (!alert) return;
        alert.status = alert.severity === 'emergency' ? 'monitoring' : 'acknowledged';
        alert.updatedAt = Date.now();
        alert.message = alert.severity === 'emergency'
            ? `${alert.message} Acknowledged by user; monitoring mode remains active until vitals stabilize.`
            : `${alert.message} Acknowledged.`;
        if (alert.severity === 'emergency') transitionPatientToMonitoring(alert.patientId);
        persistAlerts();
        hideToast(alertId);
        notify({
            type: 'MONITORING_ALERT',
            severity: 'monitoring',
            patientId: alert.patientId,
            patientName: alert.patientName,
            title: `Monitoring active: ${alert.patientName || alert.patientId}`,
            message: 'Emergency alert acknowledged. Doctor observation, hospital readiness, and live vitals tracking continue.',
            source: 'Alert Center',
            dedupeKey: `${alert.patientId}:ack-monitoring`,
            ttl: 6200
        });
        renderAll();
    }

    function archive(alertId) {
        const alert = state.alerts.find(item => item.id === alertId);
        if (!alert) return;
        if (alert.severity === 'emergency') transitionPatientToMonitoring(alert.patientId);
        alert.status = 'resolved';
        alert.resolvedAt = Date.now();
        alert.updatedAt = Date.now();
        persistAlerts();
        hideToast(alertId);
        renderAll();
    }

    function cancel(alertId) {
        const alert = state.alerts.find(item => item.id === alertId);
        if (!alert) return;
        suppressPatient(alert.patientId, 10 * 60 * 1000);
        normalizePatientInStorage(alert.patientId);
        state.alerts.forEach(item => {
            if (item.patientId === alert.patientId && item.status !== 'resolved') {
                item.status = 'resolved';
                item.resolvedAt = Date.now();
                item.updatedAt = Date.now();
            }
        });
        persistAlerts();
        hideToast(alertId);
        renderAll();
        notify({
            type: 'SYSTEM',
            severity: 'system',
            patientId: alert.patientId,
            patientName: alert.patientName,
            title: `Alert cancelled: ${alert.patientName || alert.patientId}`,
            message: 'Emergency alert cancelled. Patient vitals were reset to normal monitoring range.',
            source: 'Alert Center',
            dedupeKey: `${alert.patientId}:cancelled-normalized`,
            ttl: 6200
        });
    }

    function pin(alertId) {
        const alert = state.alerts.find(item => item.id === alertId);
        if (!alert) return;
        alert.pinned = !alert.pinned;
        alert.updatedAt = Date.now();
        persistAlerts();
        renderAll();
    }

    function transitionPatientToMonitoring(patientId) {
        const patients = loadPatients();
        const index = patients.findIndex(patient => patient.id === patientId);
        if (index === -1) return;
        const patient = patients[index];
        const logs = ((patient.emergencyWorkflow && patient.emergencyWorkflow.logs) || []).slice(-8);
        logs.push({ time: new Date().toLocaleTimeString(), text: 'Alert Center acknowledged emergency; monitoring mode continues.' });
        patients[index] = {
            ...patient,
            status: patient.status === 'emergency' ? 'monitoring' : patient.status,
            riskLevel: patient.riskLevel === 'safe' ? 'warning' : patient.riskLevel,
            emergencyWorkflow: {
                ...(patient.emergencyWorkflow || {}),
                stage: 'Under Monitoring',
                ambulanceEta: patient.emergencyWorkflow?.ambulanceEta || 4,
                confidence: Math.max(patient.emergencyWorkflow?.confidence || 0, 78),
                logs
            },
            lastUpdated: Date.now()
        };
        localStorage.setItem(PATIENT_KEY, JSON.stringify(patients));
        localStorage.setItem(UPDATE_KEY, Date.now().toString());
        window.dispatchEvent(new CustomEvent('jbh:alert-normalized', { detail: { patientId } }));
    }

    function normalizePatientInStorage(patientId) {
        const patients = loadPatients();
        const index = patients.findIndex(patient => patient.id === patientId);
        if (index === -1) return;
        const patient = patients[index];
        const logs = ((patient.emergencyWorkflow && patient.emergencyWorkflow.logs) || []).slice(-8);
        logs.push({ time: new Date().toLocaleTimeString(), text: 'Alert cancelled; vitals normalized and emergency archived.' });
        patients[index] = {
            ...patient,
            status: 'normal',
            riskLevel: 'safe',
            vitals: { heartRate: 78, oxygen: 98, bpSys: 120, bpDia: 80, systolic: 120, diastolic: 80, diabetes: 110 },
            emergencyReason: '',
            emergencyWorkflow: {
                ...(patient.emergencyWorkflow || {}),
                stage: 'Alert Archived',
                ambulanceEta: null,
                distanceKm: 0,
                confidence: 24,
                logs
            },
            lastUpdated: Date.now()
        };
        localStorage.setItem(PATIENT_KEY, JSON.stringify(patients));
        localStorage.setItem(UPDATE_KEY, Date.now().toString());
    }

    function autoResolveRecoveredPatients(patients) {
        let changed = false;
        state.alerts.forEach(alert => {
            if (alert.status !== 'active' && alert.status !== 'monitoring') return;
            const patient = patients.find(item => item.id === alert.patientId);
            if (!patient) return;
            if (['stabilized', 'normal'].includes(patient.status) && alert.severity !== 'system') {
                alert.status = 'resolved';
                alert.resolvedAt = Date.now();
                alert.updatedAt = Date.now();
                changed = true;
            }
        });
        if (changed) persistAlerts();
    }

    function showToast(alert) {
        const stack = document.getElementById('jb-alert-toast-stack');
        if (!stack || alert.status !== 'active') return;
        if (document.querySelector(`[data-alert-toast="${cssEscape(alert.id)}"]`)) return;
        const toast = document.createElement('article');
        toast.className = `jb-alert-toast ${alert.severity}`;
        toast.dataset.alertToast = alert.id;
        toast.innerHTML = `
            <span class="jb-alert-stripe"></span>
            <div>
                <div class="jb-alert-kicker"><span>${labelFor(alert)}</span><span>${formatTime(alert.createdAt)}</span></div>
                <h3 class="jb-alert-title">${escapeHtml(alert.title)}</h3>
                <p class="jb-alert-message">${escapeHtml(alert.message)}</p>
                <div class="jb-alert-actions">
                    <button class="jb-alert-action primary" data-alert-ack="${escapeHtml(alert.id)}">Acknowledge</button>
                    <button class="jb-alert-action" data-alert-cancel="${escapeHtml(alert.id)}">Cancel & Normalize</button>
                    <button class="jb-alert-action" data-alert-pin="${escapeHtml(alert.id)}">${alert.pinned ? 'Unpin' : 'Pin'}</button>
                    <button class="jb-alert-action" data-alert-archive="${escapeHtml(alert.id)}">Archive</button>
                </div>
            </div>
            <button class="jb-alert-close" data-alert-dismiss="${escapeHtml(alert.id)}">x</button>`;
        stack.prepend(toast);
        bindAlertButtons(toast);
        const timer = setTimeout(() => hideToast(alert.id), alert.ttl);
        state.toastTimers.set(alert.id, timer);
    }

    function hideToast(alertId) {
        const toast = document.querySelector(`[data-alert-toast="${cssEscape(alertId)}"]`);
        if (!toast) return;
        clearTimeout(state.toastTimers.get(alertId));
        state.toastTimers.delete(alertId);
        toast.classList.add('closing');
        setTimeout(() => toast.remove(), 240);
    }

    function bindAlertButtons(root) {
        root.querySelectorAll('[data-alert-ack]').forEach(button => button.addEventListener('click', () => acknowledge(button.dataset.alertAck)));
        root.querySelectorAll('[data-alert-cancel]').forEach(button => button.addEventListener('click', () => cancel(button.dataset.alertCancel)));
        root.querySelectorAll('[data-alert-archive]').forEach(button => button.addEventListener('click', () => archive(button.dataset.alertArchive)));
        root.querySelectorAll('[data-alert-pin]').forEach(button => button.addEventListener('click', () => pin(button.dataset.alertPin)));
        root.querySelectorAll('[data-alert-dismiss]').forEach(button => button.addEventListener('click', () => hideToast(button.dataset.alertDismiss)));
    }

    function updateEmergencyBanner(alert) {
        const banner = document.getElementById('jb-alert-emergency-banner');
        if (!banner) return;
        banner.querySelector('.jb-alert-banner-title').textContent = alert.title;
        banner.querySelector('.jb-alert-banner-message').textContent = alert.message;
        banner.classList.add('active');
    }

    function renderAll() {
        renderBannerState();
        renderCenter();
    }

    function renderBannerState() {
        const banner = document.getElementById('jb-alert-emergency-banner');
        if (!banner) return;
        const activeEmergency = state.alerts.find(alert => alert.status === 'active' && alert.severity === 'emergency' && alert.display !== 'silent');
        if (!activeEmergency) {
            banner.classList.remove('active');
            return;
        }
        banner.querySelector('.jb-alert-banner-title').textContent = activeEmergency.title;
        banner.querySelector('.jb-alert-banner-message').textContent = activeEmergency.message;
        banner.classList.add('active');
    }

    function renderCenter() {
        const list = document.getElementById('jb-alert-list');
        if (!list) return;
        const alerts = filteredAlerts();
        const activeCount = state.alerts.filter(alert => alert.status === 'active' || alert.status === 'monitoring').length;
        const emergencyCount = state.alerts.filter(alert => alert.status === 'active' && alert.severity === 'emergency').length;
        const summary = document.getElementById('jb-alert-center-summary');
        if (summary) summary.textContent = emergencyCount
            ? `${emergencyCount} emergency workflow active; ${activeCount} total active alerts.`
            : `${activeCount} active monitoring alerts; emergency workflow stable.`;
        if (!alerts.length) {
            list.innerHTML = '<div class="jb-alert-row resolved"><h3>No alerts in this view</h3><p>Resolved and archived events remain available in history.</p></div>';
            return;
        }
        list.innerHTML = alerts.map(alert => `
            <article class="jb-alert-row ${alert.severity} ${alert.status === 'resolved' ? 'resolved' : ''}">
                <div class="jb-alert-row-top"><span>${labelFor(alert)}</span><span>${formatTime(alert.updatedAt)}</span></div>
                <h3>${escapeHtml(alert.title)}</h3>
                <p>${escapeHtml(alert.message)}</p>
                <div class="jb-alert-actions">
                    <button class="jb-alert-action primary" data-alert-ack="${escapeHtml(alert.id)}">Acknowledge</button>
                    <button class="jb-alert-action" data-alert-cancel="${escapeHtml(alert.id)}">Cancel & Normalize</button>
                    <button class="jb-alert-action" data-alert-pin="${escapeHtml(alert.id)}">${alert.pinned ? 'Unpin' : 'Pin'}</button>
                    <button class="jb-alert-action" data-alert-archive="${escapeHtml(alert.id)}">Archive</button>
                </div>
            </article>`).join('');
        bindAlertButtons(list);
    }

    function filteredAlerts() {
        if (state.activeFilter === 'all') return state.alerts;
        if (state.activeFilter === 'resolved') return state.alerts.filter(alert => alert.status === 'resolved' || alert.status === 'suppressed');
        if (state.activeFilter === 'emergency') return state.alerts.filter(alert => alert.severity === 'emergency' || alert.severity === 'critical');
        return state.alerts.filter(alert => alert.status === 'active' || alert.status === 'monitoring' || alert.pinned);
    }

    function setCenter(open) {
        state.centerOpen = open;
        document.getElementById('jb-alert-center')?.classList.toggle('open', open);
    }

    function toggleCenter() {
        setCenter(!state.centerOpen);
    }

    function loadPatients() {
        try { return JSON.parse(localStorage.getItem(PATIENT_KEY) || '[]'); } catch { return []; }
    }

    function loadAlerts() {
        try { state.alerts = JSON.parse(localStorage.getItem(ALERT_KEY) || '[]'); } catch { state.alerts = []; }
        const now = Date.now();
        state.alerts = state.alerts.map(normalizeAlert).map(alert => {
            if ((alert.status === 'active' || alert.status === 'monitoring') && !alert.pinned && now - alert.updatedAt > 120000) {
                return { ...alert, status: 'resolved', resolvedAt: now, updatedAt: now };
            }
            if (alert.status === 'active') return { ...alert, display: 'silent' };
            return alert;
        }).slice(0, 80);
    }

    function persistAlerts() {
        localStorage.setItem(ALERT_KEY, JSON.stringify(state.alerts.slice(0, 80)));
    }

    function normalizePatient(patient) {
        const v = patient.vitals || {};
        return {
            ...patient,
            vitals: {
                heartRate: Number(v.heartRate || 78),
                oxygen: Number(v.oxygen || 97),
                bpSys: Number(v.bpSys || v.systolic || 120),
                bpDia: Number(v.bpDia || v.diastolic || 80),
                diabetes: Number(v.diabetes || 110)
            }
        };
    }

    function getActiveEmergencyForPatient(patientId) {
        return state.alerts.find(alert => alert.patientId === patientId && alert.status === 'active' && alert.severity === 'emergency');
    }

    function isActivePatient(patientId) {
        return patientId === localStorage.getItem('jb_active_patient') || patientId === window.currentPatient?.id || patientId === window.selectedPatientId;
    }

    function suppressPatient(patientId, duration) {
        if (!patientId || patientId === 'system') return;
        const map = readSuppressions();
        map[patientId] = Date.now() + duration;
        localStorage.setItem(SUPPRESS_KEY, JSON.stringify(map));
    }

    function isSuppressed(patientId) {
        if (!patientId || patientId === 'system') return false;
        const map = readSuppressions();
        return Number(map[patientId] || 0) > Date.now();
    }

    function readSuppressions() {
        try { return JSON.parse(localStorage.getItem(SUPPRESS_KEY) || '{}'); } catch { return {}; }
    }

    function workflowMessage(patient, fallback) {
        const workflow = patient.emergencyWorkflow || {};
        const stage = workflow.stage || fallback;
        const eta = workflow.ambulanceEta ? ` ETA ${workflow.ambulanceEta} min.` : '';
        return `${stage}.${eta} ${patient.hospital || 'Network hospital'} remains linked.`;
    }

    function playTone(type) {
        const settings = getSettings();
        if (settings.muted) return;
        try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.frequency.value = type === 'emergency' ? 740 : 520;
            gain.gain.setValueAtTime(type === 'emergency' ? 0.12 : 0.055, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + (type === 'emergency' ? 0.42 : 0.22));
            osc.start(ctx.currentTime);
            osc.stop(ctx.currentTime + (type === 'emergency' ? 0.42 : 0.22));
        } catch { /* Browser may block audio before user gesture. */ }
    }

    function speakEmergency(alert) {
        const signature = `${alert.patientId}:${alert.dedupeKey}`;
        if (state.lastEmergencyVoice === signature) return;
        state.lastEmergencyVoice = signature;
        if (!('speechSynthesis' in window)) return;
        const utterance = new SpeechSynthesisUtterance(`${alert.title}. Monitoring workflow active. Please acknowledge and continue observation.`);
        utterance.rate = 0.9;
        utterance.volume = 0.85;
        speechSynthesis.cancel();
        speechSynthesis.speak(utterance);
    }

    function vibrate() {
        document.body.classList.add('jb-alert-vibrate');
        setTimeout(() => document.body.classList.remove('jb-alert-vibrate'), 900);
        if (navigator.vibrate) navigator.vibrate([90, 40, 90]);
    }

    function getSettings() {
        try { return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'); } catch { return {}; }
    }

    function defaultTtl(severity) {
        if (severity === 'emergency') return 14000;
        if (severity === 'critical') return 10500;
        if (severity === 'warning') return 7600;
        return 5400;
    }

    function labelFor(alert) {
        return `${alert.type.replace(/_/g, ' ')} · ${alert.source}`;
    }

    function formatTime(value) {
        return new Date(value || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }

    function escapeHtml(value) {
        return String(value || '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;' }[char]));
    }

    function cssEscape(value) {
        if (window.CSS && CSS.escape) return CSS.escape(value);
        return String(value).replace(/"/g, '\\"');
    }

    window.JBAlertSystem = {
        notify,
        acknowledge,
        archive,
        cancel,
        pin,
        scan: scanPatients,
        openCenter: () => setCenter(true),
        getAlerts: () => state.alerts.slice()
    };
})();
