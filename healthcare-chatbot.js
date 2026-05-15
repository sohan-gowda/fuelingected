// JeevanBandh AI Healthcare Chatbot
// Frontend-only assistant using localStorage, Web Speech API, and simulated healthcare intelligence.
(function () {
    const CHAT_KEY = 'jb_chat_history_v1';
    const CONTACT_KEY = 'jb_chat_contacts_v1';
    const VERIFY_KEY = 'jb_chat_verified_patient';
    const UPDATE_KEY = 'g1_last_update';

    const languages = {
        en: { label: 'English', voice: 'en-IN' },
        hi: { label: 'Hindi', voice: 'hi-IN' },
        kn: { label: 'Kannada', voice: 'kn-IN' },
        ta: { label: 'Tamil', voice: 'ta-IN' },
        te: { label: 'Telugu', voice: 'te-IN' }
    };

    const translations = {
        hi: {
            prefix: 'हिंदी सहायता:',
            emergency: 'आपातकाल सक्रिय है। शांत रहें, बैठें या लेटें, और परिवार/अस्पताल को सूचित रखें।',
            safe: 'अभी स्थिति स्थिर दिख रही है। दवाइयां समय पर लेते रहें।',
            verify: 'कृपया Patient ID डालकर सत्यापन करें।'
        },
        kn: {
            prefix: 'ಕನ್ನಡ ಸಹಾಯ:',
            emergency: 'ತುರ್ತು ಸ್ಥಿತಿ ಸಕ್ರಿಯವಾಗಿದೆ. ಶಾಂತವಾಗಿರಿ, ಕುಳಿತುಕೊಳ್ಳಿ ಅಥವಾ ಮಲಗಿ, ಸಹಾಯ ಬರುತ್ತಿದೆ.',
            safe: 'ಈಗ ಆರೋಗ್ಯ ಸ್ಥಿತಿ ಸ್ಥಿರವಾಗಿದೆ. ಔಷಧಿಯನ್ನು ಸಮಯಕ್ಕೆ ತೆಗೆದುಕೊಳ್ಳಿ.',
            verify: 'ದಯವಿಟ್ಟು Patient ID ನೀಡಿ ಪರಿಶೀಲಿಸಿ.'
        },
        ta: {
            prefix: 'தமிழ் உதவி:',
            emergency: 'அவசர நிலை செயல்பாட்டில் உள்ளது. அமைதியாக இருங்கள், உட்காருங்கள் அல்லது படுத்துக்கொள்ளுங்கள்.',
            safe: 'தற்போது நிலைமை நிலையாக உள்ளது. மருந்துகளை நேரத்திற்கு எடுத்துக்கொள்ளவும்.',
            verify: 'Patient ID-ஐ உள்ளிட்டு சரிபார்க்கவும்.'
        },
        te: {
            prefix: 'తెలుగు సహాయం:',
            emergency: 'అత్యవసర పరిస్థితి కొనసాగుతోంది. ప్రశాంతంగా ఉండండి, కూర్చోండి లేదా పడుకోండి.',
            safe: 'ప్రస్తుత ఆరోగ్య స్థితి స్థిరంగా ఉంది. మందులు సమయానికి తీసుకోండి.',
            verify: 'దయచేసి Patient ID నమోదు చేసి ధృవీకరించండి.'
        }
    };

    const knowledge = {
        medicine: {
            aspirin: 'Aspirin is commonly used for heart protection when prescribed. Take it exactly as directed by the doctor.',
            metformin: 'Metformin helps manage blood glucose. Missed doses can increase diabetes instability.',
            amlodipine: 'Amlodipine supports blood pressure control. Monitor dizziness or swelling and inform a doctor.',
            insulin: 'Insulin timing matters. Missed insulin can quickly increase glucose risk.'
        },
        symptoms: {
            chest: 'Chest pain with sweating, breathlessness, or left arm pain can be serious. Use emergency support immediately.',
            breath: 'Breathlessness with oxygen below 92% needs urgent monitoring and medical contact.',
            dizzy: 'Dizziness may relate to BP, oxygen, glucose, or medicines. Sit down and check vitals.'
        },
        faq: {
            bp: 'Blood pressure shows heart workload. High BP increases stroke and cardiac risk.',
            oxygen: 'Oxygen saturation below 95% needs attention; below 90% is urgent.',
            compliance: 'Medicine compliance is the percentage of scheduled medicines taken on time.'
        }
    };

    const state = {
        open: false,
        lang: localStorage.getItem('jb_chat_lang') || 'en',
        verifiedPatientId: localStorage.getItem(VERIFY_KEY) || '',
        lastEmergencyStatus: '',
        recognition: null,
        listening: false
    };

    document.addEventListener('DOMContentLoaded', initChatbot);

    function initChatbot() {
        injectUI();
        bindEvents();
        wrapPortalSelection();
        loadHistory();
        watchEmergencyState();

        if (!getMessages().length) {
            addBotMessage('Hello, I am JeevanBandh AI Assistant. I can explain vitals, medicines, emergency status, doctor updates, and help with voice support.');
        }
    }

    function injectUI() {
        const root = document.createElement('div');
        root.className = 'jb-chatbot';
        root.id = 'jb-chatbot';
        root.innerHTML = `
            <button class="jb-chatbot-toggle" id="jb-chatbot-toggle" aria-label="Open healthcare assistant">AI</button>
            <section class="jb-chatbot-panel" aria-label="JeevanBandh AI Healthcare Assistant">
                <header class="jb-chatbot-header">
                    <div class="jb-bot-brand">
                        <div class="jb-bot-orb">JB</div>
                        <div>
                            <div class="jb-bot-title">JeevanBandh AI Assistant</div>
                            <div class="jb-bot-subtitle" id="jb-bot-subtitle">Live healthcare companion</div>
                        </div>
                    </div>
                    <div class="jb-bot-actions">
                        <button class="jb-icon-btn" id="jb-contact-toggle" title="Emergency contacts">☎</button>
                        <button class="jb-icon-btn" id="jb-minimize" title="Minimize">−</button>
                    </div>
                </header>
                <div class="jb-chatbot-tools">
                    <div class="jb-tool-row">
                        <select class="jb-language" id="jb-language">
                            ${Object.entries(languages).map(([key, item]) => `<option value="${key}">${item.label}</option>`).join('')}
                        </select>
                        <button class="jb-tool-btn" id="jb-verify-btn">Verify</button>
                        <button class="jb-tool-btn danger" id="jb-call-help">Call Help</button>
                    </div>
                    <div class="jb-tool-row">
                        <input class="jb-verify-input" id="jb-verify-input" placeholder="Patient ID / phone / email OTP">
                    </div>
                    <div class="jb-contact-grid" id="jb-contact-grid">
                        <input class="jb-contact-input" id="jb-family-email" placeholder="Family email">
                        <input class="jb-contact-input" id="jb-family-phone" placeholder="Emergency phone">
                        <input class="jb-contact-input" id="jb-caretaker" placeholder="Caretaker">
                        <button class="jb-tool-btn" id="jb-save-contact">Save Contacts</button>
                    </div>
                </div>
                <div class="jb-chatbot-messages" id="jb-chatbot-messages"></div>
                <form class="jb-chatbot-input" id="jb-chat-form">
                    <input class="jb-chat-input" id="jb-chat-input" placeholder="Ask about vitals, medicine, emergency..." autocomplete="off">
                    <button class="jb-mic-btn" id="jb-mic-btn" type="button" title="Voice input">🎙</button>
                    <button class="jb-send-btn" type="submit">➤</button>
                </form>
            </section>
        `;
        document.body.appendChild(root);
        document.getElementById('jb-language').value = state.lang;
        restoreContacts();
        updateSubtitle();
    }

    function bindEvents() {
        byId('jb-chatbot-toggle').addEventListener('click', openChat);
        byId('jb-minimize').addEventListener('click', closeChat);
        byId('jb-contact-toggle').addEventListener('click', () => byId('jb-chatbot').classList.toggle('show-contacts'));
        byId('jb-language').addEventListener('change', event => {
            state.lang = event.target.value;
            localStorage.setItem('jb_chat_lang', state.lang);
            addBotMessage(localize('Language updated. I will respond in your selected language where possible.'));
        });
        byId('jb-chat-form').addEventListener('submit', event => {
            event.preventDefault();
            const input = byId('jb-chat-input');
            const text = input.value.trim();
            if (!text) return;
            input.value = '';
            handleUserText(text);
        });
        byId('jb-mic-btn').addEventListener('click', startVoiceInput);
        byId('jb-verify-btn').addEventListener('click', verifyPatient);
        byId('jb-call-help').addEventListener('click', callHelp);
        byId('jb-save-contact').addEventListener('click', saveContacts);
    }

    function openChat() {
        state.open = true;
        byId('jb-chatbot').classList.add('open');
        updateSubtitle();
        scrollBottom();
    }

    function closeChat() {
        state.open = false;
        byId('jb-chatbot').classList.remove('open');
    }

    function handleUserText(text) {
        addUserMessage(text);
        showTyping();
        setTimeout(() => {
            hideTyping();
            const response = generateResponse(text);
            addBotMessage(response.text, response.emergency);
            if (response.speak) speak(response.text);
        }, 550 + Math.random() * 550);
    }

    function generateResponse(text) {
        const lower = text.toLowerCase();
        const patient = getActivePatient();
        const context = buildHealthContext(patient);

        if (/(emergency|help|call|sos|heart attack|chest pain|breath|ambulance)/i.test(text)) {
            return {
                text: emergencyGuidance(patient, context),
                emergency: true,
                speak: true
            };
        }

        if (/(risk|status|health|condition|safe|critical|warning)/i.test(text)) {
            return { text: localize(`Current status: ${context.statusLabel}. Risk level is ${context.risk}. ${context.recommendation}`), speak: true };
        }

        if (/(oxygen|spo2|o2)/i.test(text)) {
            return { text: localize(`Oxygen level is ${context.oxygen}%. ${context.oxygen < 92 ? 'This is low and needs urgent monitoring.' : 'This is currently acceptable.'}`), speak: false };
        }

        if (/(heart|pulse|bpm)/i.test(text)) {
            return { text: localize(`Heart rate is ${context.heartRate} bpm. ${context.heartRate > 110 ? 'This is elevated and cardiac risk is increasing.' : 'This is within the monitoring range.'}`), speak: false };
        }

        if (/(bp|blood pressure|pressure|stroke)/i.test(text)) {
            return { text: localize(`Blood pressure is ${context.bp}. ${context.bpSys > 150 ? 'BP fluctuation is elevated; stroke risk should be watched.' : 'BP is not showing critical escalation right now.'}`), speak: false };
        }

        if (/(medicine|medication|dose|miss|compliance|tablet)/i.test(text)) {
            return { text: medicineAnswer(patient, context, lower), speak: false };
        }

        if (/(doctor|note|update|treatment|plan)/i.test(text)) {
            return { text: localize(`Doctor update: ${context.notes || 'No new doctor note found.'}`), speak: false };
        }

        if (/(hospital|ambulance|eta|location)/i.test(text)) {
            return { text: localize(`Assigned hospital: ${context.hospital}. Ambulance/response status: ${context.workflowStage}. ETA: ${context.eta}.`), speak: false };
        }

        if (/(critical patients|emergency cases|summarize|summary|doctor assistant|filter)/i.test(text)) {
            return { text: doctorSummary(), speak: false };
        }

        if (/(calm|scared|anxious|support|alone|elderly)/i.test(text)) {
            return { text: localize('I am here with you. Sit comfortably, breathe slowly, keep your phone nearby, and follow medicine and doctor instructions. I will keep watching the vitals.'), speak: true };
        }

        if (/(verify|otp|patient id|secure)/i.test(text)) {
            return { text: localize('Enter your Patient ID in the verification box and press Verify. For demo, phone/email OTP verification is simulated locally.'), speak: false };
        }

        return { text: healthFAQ(lower, context), speak: false };
    }

    function emergencyGuidance(patient, context) {
        simulateAlertSent(patient);
        persistEmergency(patient, 'Chatbot emergency guidance activated.');
        window.JBAlertSystem?.notify({
            type: 'EMERGENCY',
            severity: 'emergency',
            patientId: patient?.id || 'chatbot',
            patientName: patient?.name || 'Patient',
            title: `AI assistant emergency support: ${patient?.name || 'Patient'}`,
            message: `Emergency guidance opened by chatbot. Nearest hospital: ${context.hospital}.`,
            source: 'AI Assistant',
            dedupeKey: `${patient?.id || 'chatbot'}:chatbot-emergency`
        });
        return localize(`Emergency support activated. ${context.risk === 'critical' ? 'Possible cardiac instability detected.' : 'I am preparing the emergency workflow.'} Please remain calm, sit or lie down, avoid walking, keep your phone nearby, and wait for caretaker or hospital support. Nearest hospital: ${context.hospital}. Emergency contact alerted.`);
    }

    function medicineAnswer(patient, context, lower) {
        const medText = context.medicines || 'No medicine schedule found.';
        const known = Object.keys(knowledge.medicine).find(key => lower.includes(key));
        if (known) return localize(knowledge.medicine[known]);
        return localize(`Medicine schedule: ${medText}. Compliance is ${context.compliance}%. ${context.compliance < 80 ? 'Compliance is below safe threshold; missed dose risk is increasing.' : 'Compliance looks acceptable.'}`);
    }

    function healthFAQ(lower, context) {
        const symptomKey = Object.keys(knowledge.symptoms).find(key => lower.includes(key));
        if (symptomKey) return localize(knowledge.symptoms[symptomKey]);
        const faqKey = Object.keys(knowledge.faq).find(key => lower.includes(key));
        if (faqKey) return localize(knowledge.faq[faqKey]);
        return localize(`I can help with vitals, medicines, emergency status, doctor notes, hospital assignment, recovery coaching, or patient summary. Current patient status is ${context.statusLabel}.`);
    }

    function doctorSummary() {
        const patients = loadPatients();
        const critical = patients.filter(patient => patient.riskLevel === 'critical' || patient.status === 'emergency');
        const monitoring = patients.filter(patient => ['monitoring', 'recovering'].includes(patient.status));
        const names = critical.map(patient => `${patient.name} (${patient.id})`).join(', ') || 'None';
        return localize(`Doctor assistant summary: ${patients.length} patients loaded. Critical/emergency: ${critical.length}. Monitoring/recovery: ${monitoring.length}. Priority cases: ${names}.`);
    }

    function buildHealthContext(patient) {
        const vitals = patient?.vitals || {};
        const bpSys = Number(vitals.bpSys || vitals.systolic || 0);
        const bpDia = Number(vitals.bpDia || vitals.diastolic || 0);
        const risk = patient?.riskLevel || inferRisk(vitals, patient);
        const status = patient?.status || 'normal';
        const workflow = patient?.emergencyWorkflow || {};
        return {
            heartRate: Number(vitals.heartRate || 0),
            oxygen: Number(vitals.oxygen || 0),
            bpSys,
            bpDia,
            bp: bpSys && bpDia ? `${bpSys}/${bpDia}` : 'not available',
            diabetes: Number(vitals.diabetes || 0),
            risk,
            status,
            statusLabel: formatStatus(status),
            compliance: Number(patient?.medicineCompliance ?? 90),
            medicines: formatMedicines(patient),
            notes: patient?.doctorNotes || '',
            hospital: patient?.hospital || patient?.assignedHospital || 'Network hospital pending',
            workflowStage: workflow.stage || status,
            eta: workflow.ambulanceEta ? `${workflow.ambulanceEta} min` : 'standby',
            recommendation: recommendationFor(risk, status)
        };
    }

    function getActivePatient() {
        // Prefer current page globals when they exist, then fall back to verified ID/localStorage.
        if (window.currentPatient?.id) return normalizePatient(window.currentPatient);
        if (window.selectedPatientId && Array.isArray(window.patients)) {
            const selected = window.patients.find(patient => patient.id === window.selectedPatientId);
            if (selected) return normalizePatient(selected);
        }
        const patients = loadPatients();
        const activeId = localStorage.getItem('jb_active_patient');
        if (activeId) {
            const active = patients.find(patient => patient.id === activeId);
            if (active) return normalizePatient(active);
        }
        if (state.verifiedPatientId) {
            const verified = patients.find(patient => patient.id === state.verifiedPatientId);
            if (verified) return normalizePatient(verified);
        }
        return normalizePatient(patients[0] || {});
    }

    function wrapPortalSelection() {
        // Existing portals expose patient selection as global functions; this wrapper preserves behavior
        // while storing the active patient ID for chatbot context.
        if (typeof window.selectPatient === 'function' && !window.selectPatient.__jbChatWrapped) {
            const originalSelectPatient = window.selectPatient;
            window.selectPatient = function (patientId, ...rest) {
                if (patientId) localStorage.setItem('jb_active_patient', patientId);
                const result = originalSelectPatient.call(this, patientId, ...rest);
                updateSubtitle();
                return result;
            };
            window.selectPatient.__jbChatWrapped = true;
        }

        if (typeof window.loadPatient === 'function' && !window.loadPatient.__jbChatWrapped) {
            const originalLoadPatient = window.loadPatient;
            window.loadPatient = function (patientData, ...rest) {
                if (patientData?.id) localStorage.setItem('jb_active_patient', patientData.id);
                const result = originalLoadPatient.call(this, patientData, ...rest);
                updateSubtitle();
                return result;
            };
            window.loadPatient.__jbChatWrapped = true;
        }
    }

    function loadPatients() {
        try {
            return JSON.parse(localStorage.getItem('g1_patients') || '[]');
        } catch {
            return [];
        }
    }

    function normalizePatient(patient) {
        return {
            ...patient,
            vitals: patient.vitals || {},
            medicines: patient.medicines || patient.medicinesList || '',
            riskLevel: patient.riskLevel || 'safe',
            status: patient.status || 'normal'
        };
    }

    function inferRisk(vitals, patient) {
        let score = 0;
        if (vitals.heartRate > 120 || vitals.heartRate < 50) score += 35;
        if (vitals.oxygen < 90) score += 35;
        if ((vitals.bpSys || vitals.systolic) > 170) score += 25;
        if (patient?.medicineCompliance < 75) score += 15;
        if (score >= 65) return 'critical';
        if (score >= 30) return 'warning';
        return 'safe';
    }

    function recommendationFor(risk, status) {
        if (status === 'emergency') return 'Emergency workflow is active. Follow hospital guidance immediately.';
        if (['monitoring', 'recovering'].includes(status)) return 'Patient is under observation. Continue monitoring and avoid exertion.';
        if (risk === 'critical') return 'High risk detected. Prepare emergency response and contact doctor.';
        if (risk === 'warning') return 'Risk is elevated. Recheck vitals and medicine compliance.';
        return 'Vitals are stable. Maintain routine medicines and hydration.';
    }

    function formatMedicines(patient) {
        if (Array.isArray(patient?.medicines)) return patient.medicines.map(med => `${med.name || med} ${med.time ? `(${med.time})` : ''}`).join(', ');
        if (Array.isArray(patient?.medicinesList)) return patient.medicinesList.map(med => `${med.name} (${med.time})`).join(', ');
        return patient?.medicines || '';
    }

    function formatStatus(status) {
        return String(status || 'normal').replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    }

    function verifyPatient() {
        const input = byId('jb-verify-input').value.trim();
        const patients = loadPatients();
        const match = patients.find(patient =>
            patient.id?.toLowerCase() === input.toLowerCase() ||
            patient.phone?.includes(input) ||
            input.length === 6
        );

        if (match) {
            state.verifiedPatientId = match.id;
            localStorage.setItem(VERIFY_KEY, match.id);
            addBotMessage(localize(`Verified securely for ${match.name}. OTP/email verification simulated locally.`));
            updateSubtitle();
        } else {
            addBotMessage(localize('Verification failed. Enter a valid Patient ID, phone number, or demo OTP.'));
        }
    }

    function saveContacts() {
        const contacts = {
            email: byId('jb-family-email').value.trim(),
            phone: byId('jb-family-phone').value.trim(),
            caretaker: byId('jb-caretaker').value.trim()
        };
        localStorage.setItem(CONTACT_KEY, JSON.stringify(contacts));
        addBotMessage(localize('Emergency contacts saved. EmailJS placeholders and phone/SMS simulation are ready.'));
    }

    function restoreContacts() {
        try {
            const contacts = JSON.parse(localStorage.getItem(CONTACT_KEY) || '{}');
            byId('jb-family-email').value = contacts.email || '';
            byId('jb-family-phone').value = contacts.phone || '';
            byId('jb-caretaker').value = contacts.caretaker || '';
        } catch {
            // Ignore corrupted optional contact data.
        }
    }

    function callHelp() {
        const patient = getActivePatient();
        simulateAlertSent(patient);
        persistEmergency(patient, 'Chatbot Call Help simulation activated.');
        addBotMessage(localize('Call Help activated. Emergency email, caretaker phone alert, and hospital notification were simulated successfully.'), true);
        speak(localize('Emergency help activated. Please remain calm.'));
        openChat();
    }

    function simulateAlertSent(patient) {
        const contacts = JSON.parse(localStorage.getItem(CONTACT_KEY) || '{}');
        const log = {
            time: new Date().toLocaleString(),
            patientId: patient?.id,
            patientName: patient?.name,
            email: contacts.email || patient?.emergencyContact || 'family contact',
            phone: contacts.phone || 'emergency phone',
            caretaker: contacts.caretaker || 'caretaker',
            status: 'sent'
        };
        localStorage.setItem('jb_last_emergency_alert', JSON.stringify(log));
        // EmailJS placeholder: emailjs.send('SERVICE_ID', 'TEMPLATE_ID', log)
    }

    function persistEmergency(patient, reason) {
        if (!patient?.id) return;
        const patients = loadPatients();
        const index = patients.findIndex(item => item.id === patient.id);
        if (index === -1) return;
        const workflow = patients[index].emergencyWorkflow || { logs: [] };
        const logs = (workflow.logs || []).slice(-7);
        logs.push({ time: new Date().toLocaleTimeString(), text: reason });
        patients[index] = {
            ...patients[index],
            status: 'emergency',
            riskLevel: 'critical',
            emergencyWorkflow: {
                ...workflow,
                stage: 'Chatbot Emergency Support',
                ambulanceEta: workflow.ambulanceEta || 7,
                confidence: Math.max(workflow.confidence || 0, 92),
                logs
            },
            lastUpdated: Date.now()
        };
        localStorage.setItem('g1_patients', JSON.stringify(patients));
        localStorage.setItem(UPDATE_KEY, Date.now().toString());
    }

    function watchEmergencyState() {
        setInterval(() => {
            const patient = getActivePatient();
            const status = patient?.status || '';
            if (status === 'emergency' && state.lastEmergencyStatus !== `${patient.id}:emergency`) {
                state.lastEmergencyStatus = `${patient.id}:emergency`;
                openChat();
                const context = buildHealthContext(patient);
                const message = localize(`Emergency workflow is active for ${patient.name}. ${context.workflowStage}. Keep the patient seated or lying down while hospital response remains linked.`);
                addBotMessage(message, true);
                window.JBAlertSystem?.notify({
                    type: 'EMERGENCY',
                    severity: 'emergency',
                    patientId: patient.id,
                    patientName: patient.name,
                    title: `Chatbot monitoring: ${patient.name}`,
                    message: stripTranslationPrefix(message),
                    source: 'AI Assistant',
                    dedupeKey: `${patient.id}:chatbot-watch`
                });
                speak(message);
            }
        }, 2500);

        window.addEventListener('storage', event => {
            if (event.key === 'g1_patients' || event.key === UPDATE_KEY) updateSubtitle();
        });
    }

    function startVoiceInput() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            addBotMessage(localize('Speech recognition is not supported in this browser. You can still type your question.'));
            return;
        }

        if (!state.recognition) {
            state.recognition = new SpeechRecognition();
            state.recognition.continuous = false;
            state.recognition.interimResults = false;
            state.recognition.lang = languages[state.lang]?.voice || 'en-IN';
            state.recognition.onresult = event => {
                const text = event.results[0][0].transcript;
                byId('jb-chat-input').value = text;
                handleUserText(text);
            };
            state.recognition.onend = () => {
                state.listening = false;
                byId('jb-mic-btn').classList.remove('listening');
            };
        }

        state.recognition.lang = languages[state.lang]?.voice || 'en-IN';
        state.listening = true;
        byId('jb-mic-btn').classList.add('listening');
        state.recognition.start();
    }

    function speak(text) {
        if (!('speechSynthesis' in window)) return;
        const utterance = new SpeechSynthesisUtterance(stripTranslationPrefix(text));
        utterance.lang = languages[state.lang]?.voice || 'en-IN';
        utterance.rate = 0.92;
        speechSynthesis.cancel();
        speechSynthesis.speak(utterance);
    }

    function localize(text) {
        if (state.lang === 'en') return text;
        const pack = translations[state.lang];
        if (!pack) return text;
        if (/emergency|critical|ambulance|help/i.test(text)) return `${pack.prefix} ${pack.emergency} ${text}`;
        if (/verify|patient id|otp/i.test(text)) return `${pack.prefix} ${pack.verify}`;
        if (/stable|safe/i.test(text)) return `${pack.prefix} ${pack.safe} ${text}`;
        return `${pack.prefix} ${text}`;
    }

    function stripTranslationPrefix(text) {
        return text.replace(/^(हिंदी सहायता:|ಕನ್ನಡ ಸಹಾಯ:|தமிழ் உதவி:|తెలుగు సహాయం:)\s*/i, '');
    }

    function addUserMessage(text) {
        addMessage({ role: 'user', text, time: new Date().toLocaleTimeString() });
    }

    function addBotMessage(text, emergency = false) {
        addMessage({ role: 'bot', text, time: new Date().toLocaleTimeString(), emergency });
    }

    function addMessage(message) {
        const messages = getMessages();
        messages.push(message);
        localStorage.setItem(CHAT_KEY, JSON.stringify(messages.slice(-80)));
        renderMessage(message);
        scrollBottom();
    }

    function loadHistory() {
        getMessages().forEach(renderMessage);
        scrollBottom();
    }

    function getMessages() {
        try {
            return JSON.parse(localStorage.getItem(CHAT_KEY) || '[]');
        } catch {
            return [];
        }
    }

    function renderMessage(message) {
        const item = document.createElement('div');
        item.className = `jb-message ${message.role} ${message.emergency ? 'emergency' : ''}`;
        item.innerHTML = `${escapeHtml(message.text)}<span class="jb-message-time">${message.time}</span>`;
        byId('jb-chatbot-messages').appendChild(item);
    }

    function showTyping() {
        const typing = document.createElement('div');
        typing.className = 'jb-typing';
        typing.id = 'jb-typing';
        typing.innerHTML = '<span></span><span></span><span></span>';
        byId('jb-chatbot-messages').appendChild(typing);
        scrollBottom();
    }

    function hideTyping() {
        byId('jb-typing')?.remove();
    }

    function updateSubtitle() {
        const patient = getActivePatient();
        byId('jb-bot-subtitle').textContent = patient?.name
            ? `${patient.name} • ${formatStatus(patient.status)} • ${patient.riskLevel || 'safe'}`
            : 'Live healthcare companion';
    }

    function scrollBottom() {
        const box = byId('jb-chatbot-messages');
        box.scrollTop = box.scrollHeight;
    }

    function byId(id) {
        return document.getElementById(id);
    }

    function escapeHtml(text) {
        return String(text).replace(/[&<>"']/g, char => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        }[char]));
    }
})();

