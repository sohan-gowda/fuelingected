// ==================== JeevanBandh Final Auth + Emergency Communication Layer ====================
// Frontend-only security simulation for hackathon realism. It stores only demo session/contact data in localStorage.
(function () {
    const SESSION_KEY = 'jbh_secure_session_v1';
    const CONTACT_KEY = 'jbh_emergency_contacts_v1';
    const ALERT_KEY = 'jbh_last_communication_alert_v1';
    const UPDATE_KEY = 'g1_last_update';
    const PATIENT_KEY = 'g1_patients';
    const isDoctorPortal = /doctor/i.test(location.pathname);
    const isPatientPortal = /patient/i.test(location.pathname) || /JeevanBandh-AI/i.test(location.pathname);
    const expectedRole = isDoctorPortal ? 'doctor' : 'patient';
    const state = { activeRole: expectedRole, lastAlertSignature: '', alertOpen: false };

    document.addEventListener('DOMContentLoaded', initJbhSecurityLayer);

    function initJbhSecurityLayer() {
        injectAuthOverlay();
        injectSessionUi();
        injectContactPanel();
        injectSideNav();
        bindAuthEvents();
        restoreSession();
        restoreContacts();
        watchClinicalAlerts();
    }

    function injectAuthOverlay() {
        if (document.getElementById('jbh-auth-overlay')) return;
        const overlay = document.createElement('div');
        overlay.className = 'jbh-auth-overlay';
        overlay.id = 'jbh-auth-overlay';
        overlay.innerHTML = `
            <div class="jbh-auth-shell" role="dialog" aria-label="JeevanBandh secure access">
                <aside class="jbh-auth-hero">
                    <div class="jbh-auth-brand"><div class="jbh-auth-mark">JBh</div><div><strong>JeevanBandh AI</strong><span>Protected Medical Access</span></div></div>
                    <h1 class="jbh-auth-title">AI healthcare access gateway</h1>
                    <p class="jbh-auth-copy">A hospital-grade login simulation for patient monitoring, doctor command review, emergency contacts, and encrypted local demo access.</p>
                    <ul class="jbh-security-list">
                        <li>AI secure access scanner active</li>
                        <li>OTP, phone, and email verification simulated locally</li>
                        <li>Protected medical dashboard with emergency communication workflow</li>
                    </ul>
                    <div class="jbh-scan-orb"><span class="jbh-scan-line"></span><strong>BIOMETRIC SCAN</strong></div>
                </aside>
                <section class="jbh-auth-panel">
                    <div class="jbh-auth-tabs">
                        <button class="jbh-auth-tab ${state.activeRole === 'patient' ? 'active' : ''}" data-role="patient">Patient Login</button>
                        <button class="jbh-auth-tab ${state.activeRole === 'doctor' ? 'active' : ''}" data-role="doctor">Doctor/Admin Login</button>
                    </div>
                    <form class="jbh-auth-form ${state.activeRole === 'patient' ? 'active' : ''}" data-form="patient" novalidate>
                        <label>Email<input id="jbh-patient-email" type="email" value="maya.rao@example.com" autocomplete="email"></label>
                        <div class="jbh-form-row"><label>Patient ID<input id="jbh-patient-id" value="JB-001"></label><label>Phone<input id="jbh-patient-phone" value="+91 98765 43210"></label></div>
                        <label>Password<input id="jbh-patient-password" type="password" value="demo1234"></label>
                        <div class="jbh-auth-options"><label><input id="jbh-patient-remember" type="checkbox" checked> Remember secure session</label><a href="#" data-forgot>Forgot password?</a></div>
                        <div class="jbh-auth-progress"><span></span></div>
                                                <div class="jbh-auth-status" data-auth-status="patient">Ready for secure identity verification.</div>
                        <p class="jbh-form-note">Healthcare security badge: Patient identity, phone, and email OTP checks are simulated for local demo use.</p>
                        <div class="jbh-form-actions"><button class="jbh-auth-button" type="submit">Secure Patient Login</button><button class="jbh-secondary-button" type="button" data-demo-login="patient">Presentation Demo Access</button></div>
                    </form>
                    <form class="jbh-auth-form ${state.activeRole === 'doctor' ? 'active' : ''}" data-form="doctor" novalidate>
                        <div class="jbh-form-row"><label>Doctor ID<input id="jbh-doctor-id" value="DR-JBH-108"></label><label>Hospital ID<input id="jbh-hospital-id" value="HOSP-MUM-22"></label></div>
                        <label>Hospital Email<input id="jbh-doctor-email" type="email" value="doctor@hospital.example"></label>
                        <label>Password<input id="jbh-doctor-password" type="password" value="admin1234"></label>
                        <div class="jbh-auth-options"><label><input id="jbh-doctor-remember" type="checkbox" checked> Remember admin session</label><a href="#" data-forgot>Reset medical access</a></div>
                        <div class="jbh-auth-progress"><span></span></div>
                                                <div class="jbh-auth-status" data-auth-status="doctor">Ready for medical access verification.</div>
                        <p class="jbh-form-note">Admin security warning: Doctor controls can trigger emergency workflows and patient synchronization.</p>
                        <div class="jbh-form-actions"><button class="jbh-auth-button" type="submit">Verify Medical Access</button><button class="jbh-secondary-button" type="button" data-demo-login="doctor">Doctor Demo Access</button></div>
                    </form>
                    <p class="jbh-auth-footnote">HIPAA-style notice: this prototype runs locally and simulates encrypted healthcare access. Do not use for real diagnosis.</p>
                </section>
            </div>`;
        document.body.appendChild(overlay);

        const otp = document.createElement('div');
        otp.className = 'jbh-otp-modal jbh-hidden';
        otp.id = 'jbh-otp-modal';
        otp.innerHTML = `<div class="jbh-otp-card"><h2>AI Verification</h2><p class="jbh-form-note">OTP sent simulation: email and phone channels verified locally.</p><div class="jbh-otp-code">${[1,2,3,4,5,6].map((n)=>`<input maxlength="1" inputmode="numeric" pattern="[0-9]" value="${n}">`).join('')}</div><div class="jbh-otp-status" id="jbh-otp-status">Enter demo OTP 123456 to continue.</div><button class="jbh-auth-button" id="jbh-otp-confirm">Confirm Secure Access</button></div>`;
        document.body.appendChild(otp);
    }

    function bindAuthEvents() {
        document.querySelectorAll('.jbh-auth-tab').forEach(tab => tab.addEventListener('click', () => setRole(tab.dataset.role)));
        document.querySelectorAll('.jbh-auth-form').forEach(form => form.addEventListener('submit', event => { event.preventDefault(); startOtp(form.dataset.form); }));
        document.querySelectorAll('[data-demo-login]').forEach(button => button.addEventListener('click', () => completeLogin(button.dataset.demoLogin)));
        document.getElementById('jbh-otp-confirm')?.addEventListener('click', verifyOtp);
        bindOtpInputs();
        document.querySelectorAll('[data-forgot]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); showOtp('Password reset verification simulated.'); }));
    }

    function validateCredentials(role) {
        const email = valueOf(role === 'doctor' ? 'jbh-doctor-email' : 'jbh-patient-email');
        const password = valueOf(role === 'doctor' ? 'jbh-doctor-password' : 'jbh-patient-password');
        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
        if (!emailOk) return { ok: false, message: 'Please enter a valid email address before OTP verification.' };
        if (password.length < 6) return { ok: false, message: 'Password must be at least 6 characters for this secure demo login.' };

        if (role === 'doctor') {
            if (!valueOf('jbh-doctor-id')) return { ok: false, message: 'Doctor ID is required for medical access verification.' };
            if (!valueOf('jbh-hospital-id')) return { ok: false, message: 'Hospital ID is required before admin login.' };
            return { ok: true, message: 'Doctor email and password verified. OTP verification is now active.' };
        }

        const phoneDigits = valueOf('jbh-patient-phone').replace(/\D/g, '');
        if (!valueOf('jbh-patient-id')) return { ok: false, message: 'Patient ID is required for secure patient login.' };
        if (phoneDigits.length < 10) return { ok: false, message: 'Please enter a valid phone number for OTP verification.' };
        return { ok: true, message: 'Patient email, password, and phone verified. OTP verification is now active.' };
    }

    function setAuthStatus(role, message, type = '') {
        const status = document.querySelector(`[data-auth-status="${role}"]`);
        if (!status) return;
        status.textContent = message;
        status.className = `jbh-auth-status ${type}`.trim();
    }

    function verifyOtp() {
        const code = [...document.querySelectorAll('.jbh-otp-code input')].map(input => input.value.trim()).join('');
        const status = document.getElementById('jbh-otp-status');
        if (code !== '123456') {
            if (status) {
                status.textContent = 'Incorrect OTP. Use demo code 123456 for local verification.';
                status.className = 'jbh-otp-status error';
            }
            return;
        }
        if (status) {
            status.textContent = 'OTP verified. Secure session opening...';
            status.className = 'jbh-otp-status ok';
        }
        setTimeout(() => completeLogin(state.activeRole), 260);
    }

    function bindOtpInputs() {
        document.querySelectorAll('.jbh-otp-code input').forEach((input, index, inputs) => {
            input.addEventListener('input', () => {
                input.value = input.value.replace(/\D/g, '').slice(0, 1);
                if (input.value && inputs[index + 1]) inputs[index + 1].focus();
            });
            input.addEventListener('keydown', event => {
                if (event.key === 'Backspace' && !input.value && inputs[index - 1]) inputs[index - 1].focus();
                if (event.key === 'Enter') verifyOtp();
            });
        });
    }
    function setRole(role) {
        state.activeRole = role;
        document.querySelectorAll('.jbh-auth-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.role === role));
        document.querySelectorAll('.jbh-auth-form').forEach(form => form.classList.toggle('active', form.dataset.form === role));
    }

    function startOtp(role) {
        state.activeRole = role;
        const result = validateCredentials(role);
        if (!result.ok) {
            setAuthStatus(role, result.message, 'error');
            return;
        }
        setAuthStatus(role, result.message, 'ok');
        showOtp(role === 'doctor' ? 'Doctor ID, hospital ID, admin email, and password verified.' : 'Patient ID, phone, email, and password verified.');
    }

    function showOtp(message) {
        const modal = document.getElementById('jbh-otp-modal');
        const text = modal?.querySelector('p');
        const status = document.getElementById('jbh-otp-status');
        if (text) text.textContent = `${message} Enter demo OTP 123456 to continue.`;
        if (status) {
            status.textContent = 'Secure OTP channel ready. Demo code: 123456.';
            status.className = 'jbh-otp-status';
        }
        modal?.classList.remove('jbh-hidden');
        modal?.querySelector('.jbh-otp-code input')?.focus();
    }

    function completeLogin(role) {
        const session = { role, user: role === 'doctor' ? valueOf('jbh-doctor-id') || 'Doctor Admin' : valueOf('jbh-patient-id') || 'Patient', at: new Date().toLocaleString(), secure: true };
        localStorage.setItem(SESSION_KEY, JSON.stringify(session));
        document.getElementById('jbh-auth-overlay')?.classList.add('jbh-hidden');
        document.getElementById('jbh-otp-modal')?.classList.add('jbh-hidden');
        document.body.classList.add('jbh-secure-transition');
        setTimeout(() => document.body.classList.remove('jbh-secure-transition'), 750);
        updateSessionPill(session);
        speak(`Secure ${role} access granted. JeevanBandh AI monitoring is active.`);
    }

    function restoreSession() {
        try {
            const session = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null');
            if (session?.secure && session.role === expectedRole) {
                document.getElementById('jbh-auth-overlay')?.classList.add('jbh-hidden');
                updateSessionPill(session);
            } else if (session?.secure) {
                setRole(expectedRole);
            }
        } catch { /* optional demo session can be ignored */ }
    }

    function injectSessionUi() {
        if (document.getElementById('jbh-session-pill')) return;
        const pill = document.createElement('div');
        pill.className = 'jbh-session-pill';
        pill.id = 'jbh-session-pill';
        pill.textContent = 'Protected session pending';
        pill.title = 'Click to switch account or test login verification';
        pill.addEventListener('click', () => { localStorage.removeItem(SESSION_KEY); setRole(expectedRole); document.getElementById('jbh-auth-overlay')?.classList.remove('jbh-hidden'); });
        document.body.appendChild(pill);
    }

    function updateSessionPill(session) {
        const pill = document.getElementById('jbh-session-pill');
        if (!pill) return;
        pill.textContent = `${session.role === 'doctor' ? 'Doctor/Admin' : 'Patient'} secure session | Local encrypted demo | ${session.user}`;
    }

    function injectContactPanel() {
        if (document.getElementById('jbh-contact-panel')) return;
        const toggle = document.createElement('button');
        toggle.className = 'jbh-contact-toggle';
        toggle.id = 'jbh-contact-toggle';
        toggle.textContent = 'Emergency Contacts';
        const panel = document.createElement('section');
        panel.className = 'jbh-contact-panel';
        panel.id = 'jbh-contact-panel';
        panel.innerHTML = `<h3>Emergency Communication Plan</h3><label>Family Email<input id="jbh-family-email" value="family@example.com"></label><label>Emergency Phone<input id="jbh-family-phone" value="+91 99999 88888"></label><label>Caretaker<input id="jbh-caretaker" value="Primary caretaker"></label><label>Hospital Desk<input id="jbh-hospital-desk" value="Emergency command desk"></label><button class="jbh-auth-button" id="jbh-save-contacts">Save Contact Plan</button><p class="jbh-form-note" id="jbh-contact-status">Alerts will simulate EmailJS, SMS, caretaker, doctor, and hospital notification.</p>`;
        document.body.append(toggle, panel);
        toggle.addEventListener('click', () => panel.classList.toggle('open'));
        document.getElementById('jbh-save-contacts')?.addEventListener('click', saveContacts);
    }

    function saveContacts() {
        const contacts = getContactsFromFields();
        localStorage.setItem(CONTACT_KEY, JSON.stringify(contacts));
        setText('jbh-contact-status', 'Contact plan saved. Emergency simulations will use these channels.');
    }

    function restoreContacts() {
        try {
            const contacts = JSON.parse(localStorage.getItem(CONTACT_KEY) || '{}');
            setValue('jbh-family-email', contacts.email || 'family@example.com');
            setValue('jbh-family-phone', contacts.phone || '+91 99999 88888');
            setValue('jbh-caretaker', contacts.caretaker || 'Primary caretaker');
            setValue('jbh-hospital-desk', contacts.hospital || 'Emergency command desk');
        } catch { /* ignore optional contact data */ }
    }

    function getContactsFromFields() {
        return { email: valueOf('jbh-family-email'), phone: valueOf('jbh-family-phone'), caretaker: valueOf('jbh-caretaker'), hospital: valueOf('jbh-hospital-desk') };
    }

    function injectSideNav() {
        if (document.getElementById('jbh-side-nav')) return;
        const nav = document.createElement('nav');
        nav.className = 'jbh-side-nav';
        nav.id = 'jbh-side-nav';
        const items = isDoctorPortal
            ? [['PM','patient-table'], ['ER','emergency-list'], ['AI','ai-insights-content'], ['HL','hospital-list']]
            : [['OV','app-shell'], ['AI','advanced-analytics'], ['ER','emergency-card'], ['RS','healthcare-resources']];
        nav.innerHTML = items.map(([label, target]) => `<button title="${target}" data-target="${target}">${label}</button>`).join('');
        document.body.appendChild(nav);
        nav.querySelectorAll('button').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.target)?.scrollIntoView({ behavior: 'smooth', block: 'center' })));
    }

    function watchClinicalAlerts() {
        setInterval(() => {
            const event = detectClinicalAlert();
            if (!event) return;
            const signature = `${event.patientId}:${event.reason}:${Math.floor(Date.now() / 45000)}`;
            if (signature === state.lastAlertSignature || state.alertOpen) return;
            state.lastAlertSignature = signature;
            showEmergencyCommunication(event);
        }, 1800);
        window.addEventListener('storage', event => {
            if (event.key === PATIENT_KEY || event.key === UPDATE_KEY) state.lastAlertSignature = '';
        });
    }

    function detectClinicalAlert() {
        const active = getActivePatient();
        if (!active) return null;
        const v = active.vitals || {};
        const reasons = [];
        if ((v.oxygen || 100) < 90) reasons.push('oxygen critically low');
        if ((v.heartRate || 75) > 125 || (v.heartRate || 75) < 50) reasons.push('abnormal heart rate');
        if ((v.bpSys || v.systolic || 120) > 180 || (v.bpDia || v.diastolic || 80) > 110) reasons.push('blood pressure instability');
        if ((v.diabetes || 110) > 260 || (v.diabetes || 110) < 70) reasons.push('diabetes instability');
        if ((active.medicineCompliance || 100) < 58) reasons.push('repeated medicine negligence');
        if (active.status === 'emergency' || active.riskLevel === 'critical') reasons.push('AI emergency threshold exceeded');
        if (!reasons.length) return null;
        return { patientId: active.id, patientName: active.name, reason: reasons[0], allReasons: reasons, patient: active };
    }

    function getActivePatient() {
        if (window.currentPatient?.id) return normalizePatient(window.currentPatient);
        try {
            const patients = JSON.parse(localStorage.getItem(PATIENT_KEY) || '[]');
            if (!patients.length) return null;
            const selectedId = window.selectedPatientId || localStorage.getItem('jb_active_patient');
            return normalizePatient(patients.find(p => p.id === selectedId) || patients.find(p => p.status === 'emergency' || p.riskLevel === 'critical') || patients[0]);
        } catch { return null; }
    }

    function normalizePatient(patient) {
        const vitals = patient?.vitals || {};
        return { ...patient, vitals: { heartRate: Number(vitals.heartRate || 78), oxygen: Number(vitals.oxygen || 97), bpSys: Number(vitals.bpSys || vitals.systolic || 120), bpDia: Number(vitals.bpDia || vitals.diastolic || 80), diabetes: Number(vitals.diabetes || 110) } };
    }

    function showEmergencyCommunication(event) {
        if (window.JBAlertSystem?.notify) {
            const contacts = getContactsFromFields();
            localStorage.setItem(ALERT_KEY, JSON.stringify({ ...event, contacts, time: new Date().toLocaleString(), status: 'routed-to-alert-center' }));
            window.JBAlertSystem.notify({
                type: 'EMERGENCY',
                severity: 'emergency',
                patientId: event.patientId,
                patientName: event.patientName,
                title: `Emergency communication: ${event.patientName || 'Patient'}`,
                message: `${event.allReasons.join(', ')}. Family, caretaker, doctor, and hospital notification workflow is active.`,
                source: 'Secure Comms',
                dedupeKey: `${event.patientId}:secure-comms`
            });
            state.alertOpen = false;
            return;
        }
        state.alertOpen = true;
        const contacts = getContactsFromFields();
        localStorage.setItem(ALERT_KEY, JSON.stringify({ ...event, contacts, time: new Date().toLocaleString(), status: 'simulated-sent' }));
        document.body.classList.add('jbh-emergency-vibrate');
        setTimeout(() => document.body.classList.remove('jbh-emergency-vibrate'), 1500);
        speak(`Emergency alert activated for ${event.patientName}. ${event.reason}. Family, caretaker, doctor, and hospital are being notified.`);
        if (window.emailjs?.send) {
            // Optional EmailJS hook for presentations with configured credentials.
            window.emailjs.send('SERVICE_ID', 'TEMPLATE_ID', { patient_name: event.patientName, reason: event.reason, family_email: contacts.email });
        }
        let modal = document.getElementById('jbh-emergency-comms');
        if (!modal) {
            modal = document.createElement('div');
            modal.className = 'jbh-emergency-comms';
            modal.id = 'jbh-emergency-comms';
            document.body.appendChild(modal);
        }
        modal.classList.remove('jbh-hidden');
        modal.innerHTML = `<div class="jbh-emergency-card"><h2>Emergency Communication Activated</h2><p class="jbh-form-note">${event.patientName || 'Patient'}: ${event.allReasons.join(', ')}.</p><div class="jbh-alert-stage"><span>EmailJS email simulation sent to ${contacts.email || 'family contact'}</span><span>SMS/phone alert simulation sent to ${contacts.phone || 'emergency phone'}</span><span>Caretaker notified: ${contacts.caretaker || 'caretaker'}</span><span>Nearby hospital activated: ${contacts.hospital || event.patient?.hospital || event.patient?.assignedHospital || 'network hospital'}</span><span>Doctor dashboard synchronization remains live</span></div><div class="jbh-emergency-actions"><button class="jbh-auth-button" id="jbh-ack-comms">Acknowledge Workflow</button><button class="jbh-secondary-button" id="jbh-open-chat">Open AI Assistant</button></div></div>`;
        document.getElementById('jbh-ack-comms')?.addEventListener('click', () => { modal.classList.add('jbh-hidden'); state.alertOpen = false; });
        document.getElementById('jbh-open-chat')?.addEventListener('click', () => { document.getElementById('jb-chatbot-toggle')?.click(); modal.classList.add('jbh-hidden'); state.alertOpen = false; });
    }

    function valueOf(id) { return document.getElementById(id)?.value?.trim() || ''; }
    function setValue(id, value) { const el = document.getElementById(id); if (el) el.value = value; }
    function setText(id, value) { const el = document.getElementById(id); if (el) el.textContent = value; }
    function speak(message) { if (!('speechSynthesis' in window)) return; const utterance = new SpeechSynthesisUtterance(message); utterance.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(utterance); }
})();





