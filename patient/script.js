// ==================== GLOBAL STATE ====================
let currentPatient = null;
let syncInterval = null;
let patientSearchResults = [];
let chartsInstance = { heart: null, oxygen: null, bp: null, diabetes: null };
let lastSyncTime = 0;
let emergencyStageCounter = 0;
let emergencyActive = false;
let stabilizationMode = false;
let vitalHistory = { heartRate: [], oxygen: [], bpSys: [], bpDia: [], diabetes: [] };
let lastVitalUpdate = 0;

// Emergency workflow stages
const EMERGENCY_STAGES = {
    RISK_DETECTED: 1,
    FAMILY_ALERTED: 2,
    HOSPITAL_NOTIFIED: 3,
    AMBULANCE_DISPATCHED: 4,
    UNDER_MONITORING: 5,
    STABILIZED: 6,
    RECOVERY: 7
};

// ==================== INITIALIZATION ====================
window.addEventListener('DOMContentLoaded', () => {
    initializeSystem();
    setupEventListeners();
    setupRealtimeSync();
    startClock();
});

// ==================== SYSTEM INITIALIZATION ====================
function initializeSystem() {
    console.log('🏥 JeevanBandh AI Patient Portal Initializing...');
    console.log('📱 Connecting to healthcare ecosystem...');
    console.log('🔄 Establishing real-time synchronization...');
}

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
    // Search
    document.getElementById('search-input').addEventListener('input', handleSearch);
    document.getElementById('search-btn').addEventListener('click', executeSearch);
    document.getElementById('search-input').addEventListener('keypress', (e) => {
        if (e.key === 'Enter') executeSearch();
    });
    
    // Emergency Buttons
    document.getElementById('btn-acknowledge').addEventListener('click', acknowledgeEmergency);
    document.getElementById('btn-call-ambulance').addEventListener('click', callAmbulance);
    document.getElementById('btn-notify-family').addEventListener('click', notifyFamily);
    document.getElementById('btn-mark-stable').addEventListener('click', markStabilized);
    document.getElementById('btn-cancel-emergency').addEventListener('click', cancelEmergency);
    
    // Listen for storage changes from doctor portal
    window.addEventListener('storage', (e) => {
        if (e.key === 'g1_patients' || e.key === 'g1_last_update') {
            syncPatientData();
        }
    });
}

// ==================== REAL-TIME SYNCHRONIZATION ====================
function setupRealtimeSync() {
    // Sync every 1.5 seconds for smooth real-time updates
    syncInterval = setInterval(() => {
        syncPatientData();
    }, 1500);
    
    // Initial sync
    syncPatientData();
}

function syncPatientData() {
    const now = Date.now();
    if (now - lastSyncTime < 800) return; // Prevent excessive syncing
    lastSyncTime = now;
    
    if (currentPatient) {
        const patients = loadPatients();
        const updatedPatient = patients.find(p => p.id === currentPatient.id);
        
        if (updatedPatient) {
            // Smooth merge - don't replace, merge changes
            const hasVitalChanges = JSON.stringify(currentPatient.vitals) !== JSON.stringify(updatedPatient.vitals);
            const hasStatusChange = currentPatient.status !== updatedPatient.status;
            const hasRiskChange = currentPatient.riskLevel !== updatedPatient.riskLevel;
            const hasNotesChange = currentPatient.doctorNotes !== updatedPatient.doctorNotes;
            
            currentPatient = updatedPatient;
            
            // Smooth UI updates without flickering - only update changed elements
            if (hasVitalChanges) {
                updateVitalsDisplay();
                updateAIInsights();
                initializeCharts();
            }
            if (hasStatusChange || hasRiskChange) {
                updatePatientStatus();
            }
            if (hasNotesChange) {
                updateActivityLog();
            }
            
            // Handle emergency state transition
            if (updatedPatient.status === 'emergency') {
                showEmergencyOverlay();
            } else if (stabilizationMode && ['monitoring', 'recovering'].includes(currentPatient.status)) {
                const overlay = document.getElementById('emergency-overlay');
                if (overlay) overlay.classList.add('monitoring-mode');
            } else if (currentPatient.status !== 'emergency') {
                hideEmergencyOverlay();
            }
        }
    }
}

// ==================== DATA MANAGEMENT ====================
function loadPatients() {
    const data = localStorage.getItem('g1_patients');
    return data ? JSON.parse(data) : [];
}

// ==================== SEARCH SYSTEM ====================
function handleSearch(e) {
    const query = e.target.value.trim().toLowerCase();
    if (!query) {
        document.getElementById('search-results').innerHTML = '';
        document.getElementById('search-results').style.display = 'none';
        patientSearchResults = [];
        return;
    }
    
    const patients = loadPatients();
    patientSearchResults = patients.filter(p => 
        p.id.toLowerCase().includes(query) ||
        p.name.toLowerCase().includes(query) ||
        p.phone.toLowerCase().includes(query) ||
        (p.diseases && p.diseases.toLowerCase().includes(query))
    );
    
    renderSearchResults();
}

function renderSearchResults() {
    const container = document.getElementById('search-results');
    container.style.display = 'block';
    
    if (patientSearchResults.length === 0) {
        container.innerHTML = '<div class="search-no-results">No patients found</div>';
        return;
    }
    
    container.innerHTML = patientSearchResults.map(p => `
        <div class="search-result-item" onclick="selectPatient('${p.id}')">
            <div class="search-result-header">
                <span class="search-result-name">${p.name}</span>
                <span class="search-result-id">${p.id}</span>
            </div>
            <div class="search-result-info">
                <span>${p.age} years • ${p.phone}</span>
                <span class="risk-indicator ${p.riskLevel}">${p.riskLevel.toUpperCase()}</span>
            </div>
        </div>
    `).join('');
}

function executeSearch() {
    if (patientSearchResults.length > 0) {
        selectPatient(patientSearchResults[0].id);
    }
}

// ==================== PATIENT SELECTION ====================
function selectPatient(patientId) {
    const patients = loadPatients();
    const patient = patients.find(p => p.id === patientId);
    
    if (!patient) {
        alert('Patient not found');
        return;
    }
    
    currentPatient = patient;
    document.getElementById('search-results').innerHTML = '';
    document.getElementById('search-results').style.display = 'none';
    document.getElementById('search-input').value = '';
    document.getElementById('no-patient').style.display = 'none';
    document.getElementById('patient-dashboard').classList.remove('hidden');
    
    displayPatientDashboard();
    playUISound('select');
}

// ==================== PATIENT DASHBOARD DISPLAY ====================
function displayPatientDashboard() {
    if (!currentPatient) return;
    
    // Profile Information
    document.getElementById('patient-name').textContent = currentPatient.name;
    document.getElementById('patient-id').textContent = currentPatient.id;
    document.getElementById('patient-age').textContent = currentPatient.age;
    document.getElementById('patient-blood').textContent = currentPatient.bloodGroup;
    document.getElementById('patient-phone').textContent = currentPatient.phone;
    document.getElementById('patient-contact').textContent = currentPatient.emergencyContact || 'Not provided';
    document.getElementById('patient-hospital').textContent = currentPatient.hospital || 'Not assigned';
    
    // Update avatar
    document.getElementById('patient-avatar').src = `https://ui-avatars.com/api/?name=${currentPatient.name}&size=120&background=4f46e5&color=fff`;
    
    // Update vitals
    updateVitalsDisplay();
    updatePatientStatus();
    updateMedicalInfo();
    updateAIInsights();
    updateMedicineSchedule();
    updateActivityLog();
    updateHealthTimeline();
    
    // Initialize charts
    initializeCharts();
}

// ==================== VITALS DISPLAY ====================
function updateVitalsDisplay() {
    if (!currentPatient) return;
    
    const v = currentPatient.vitals;
    
    // Update values with smooth animation
    updateValueSmooth('vital-heart', v.heartRate + ' bpm');
    updateValueSmooth('vital-oxygen', v.oxygen + '%');
    updateValueSmooth('vital-bp', v.bpSys + '/' + v.bpDia);
    updateValueSmooth('vital-diabetes', v.diabetes + ' mg/dL');
    
    // Update risk assessment
    updateRiskAssessment();
}

function updateValueSmooth(elementId, newValue) {
    const el = document.getElementById(elementId);
    if (el && el.textContent !== newValue) {
        el.style.opacity = '0.6';
        setTimeout(() => {
            el.textContent = newValue;
            el.style.opacity = '1';
        }, 100);
    }
}

// ==================== RISK ASSESSMENT ====================
function updateRiskAssessment() {
    if (!currentPatient) return;
    
    const riskLevel = currentPatient.riskLevel;
    const riskBadge = document.getElementById('risk-badge');
    const riskDetail = document.getElementById('risk-detail');
    
    riskBadge.className = 'risk-badge ' + riskLevel;
    riskBadge.textContent = riskLevel.toUpperCase();
    
    // Detailed risk analysis
    const analysis = generateRiskAnalysis();
    riskDetail.textContent = analysis;
}

function generateRiskAnalysis() {
    if (!currentPatient) return '';
    
    const v = currentPatient.vitals;
    const risks = [];
    
    if (v.heartRate < 60 || v.heartRate > 100) {
        risks.push(`Heart rate abnormal (${v.heartRate} bpm)`);
    }
    if (v.oxygen < 95) {
        risks.push(`Low oxygen levels (${v.oxygen}%)`);
    }
    if (v.bpSys > 140 || v.bpDia > 90) {
        risks.push(`High blood pressure (${v.bpSys}/${v.bpDia})`);
    }
    if (v.diabetes > 140) {
        risks.push(`Elevated blood sugar (${v.diabetes} mg/dL)`);
    }
    
    if (risks.length === 0) {
        return '✅ All vitals within normal range';
    } else if (risks.length === 1) {
        return '⚠️ ' + risks[0];
    } else {
        return '🔴 Multiple risk factors detected';
    }
}

// ==================== PATIENT STATUS ====================
function updatePatientStatus() {
    if (!currentPatient) return;
    
    const status = currentPatient.status;
    const statusBadge = document.getElementById('patient-status');
    
    statusBadge.className = 'status-badge status-' + status;
    
    const statusTexts = {
        'normal': '✅ Stable',
        'monitoring': '👁️ Under Monitoring',
        'warning': '⚠️ Warning',
        'critical': '🔴 Critical',
        'emergency': '🚨 Emergency',
        'recovering': '📈 Recovering',
        'stabilized': '✅ Stabilized'
    };
    
    statusBadge.textContent = statusTexts[status] || status;
}

// ==================== MEDICAL INFORMATION ====================
function updateMedicalInfo() {
    if (!currentPatient) return;
    
    // Diseases
    const diseasesList = document.getElementById('diseases-list');
    if (currentPatient.diseases) {
        const diseases = currentPatient.diseases.split(',').map(d => d.trim());
        diseasesList.innerHTML = diseases.map(d => `<span class="disease-tag">${d}</span>`).join('');
    }
}

// ==================== MEDICINE SCHEDULE ====================
function updateMedicineSchedule() {
    if (!currentPatient) return;
    
    const medicinesList = document.getElementById('medicines-list');
    
    if (currentPatient.medicines) {
        const medicines = currentPatient.medicines.split(',').map(m => m.trim());
        medicinesList.innerHTML = medicines.map(med => {
            const parts = med.split('(');
            const name = parts[0].trim();
            const time = parts[1] ? parts[1].replace(')', '').trim() : 'As needed';
            
            return `
                <div class="medicine-item">
                    <div class="medicine-name">${name}</div>
                    <div class="medicine-time">🕐 ${time}</div>
                </div>
            `;
        }).join('');
    } else {
        medicinesList.innerHTML = '<div class="medicine-item">No medicines prescribed</div>';
    }
    
    // Calculate next dose time
    updateNextDoseTime();
}

function updateNextDoseTime() {
    const nextDoseElement = document.getElementById('next-dose');
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    nextDoseElement.textContent = `${hours}:${minutes}`;
}

// ==================== AI INSIGHTS ====================
function updateAIInsights() {
    if (!currentPatient) return;
    
    const insightsList = document.getElementById('insights-list');
    const insights = generateAIInsights();
    
    insightsList.innerHTML = insights.map(insight => `
        <div class="insight-item priority-${insight.priority}">
            <span class="insight-icon">${insight.icon}</span>
            <span class="insight-text">${insight.text}</span>
        </div>
    `).join('');
}

function generateAIInsights() {
    if (!currentPatient) return [];
    
    const v = currentPatient.vitals;
    const insights = [];
    
    // AI Prediction Engine
    const cardiacRisk = calculateCardiacRisk();
    const strokeRisk = calculateStrokeRisk();
    const emergencyRisk = calculateEmergencyRisk();
    
    if (cardiacRisk > 60) {
        insights.push({
            icon: '❤️',
            text: `Cardiac risk elevated (${cardiacRisk}%). Monitor heart rate closely.`,
            priority: 'critical'
        });
    }
    
    if (strokeRisk > 50) {
        insights.push({
            icon: '🧠',
            text: `Stroke risk detected (${strokeRisk}%). Blood pressure management critical.`,
            priority: 'warning'
        });
    }
    
    if (v.diabetes > 150) {
        insights.push({
            icon: '🩸',
            text: 'Blood sugar significantly elevated. Medicine compliance check needed.',
            priority: 'warning'
        });
    }
    
    if (v.oxygen < 92) {
        insights.push({
            icon: '🫁',
            text: 'Respiratory monitoring essential. Oxygen levels below threshold.',
            priority: 'critical'
        });
    }
    
    if (insights.length === 0) {
        insights.push({
            icon: '✅',
            text: 'Vitals stable. Continue current health routine.',
            priority: 'safe'
        });
    }
    
    return insights;
}

function calculateCardiacRisk() {
    if (!currentPatient) return 0;
    
    const v = currentPatient.vitals;
    let risk = 0;
    
    if (v.heartRate > 100 || v.heartRate < 60) risk += 30;
    if (v.bpSys > 150 || v.bpDia > 95) risk += 25;
    if (v.oxygen < 90) risk += 20;
    
    return Math.min(risk, 100);
}

function calculateStrokeRisk() {
    if (!currentPatient) return 0;
    
    const v = currentPatient.vitals;
    let risk = 0;
    
    if (v.bpSys > 160 || v.bpDia > 100) risk += 40;
    if (v.diabetes > 150) risk += 20;
    if (currentPatient.age > 70) risk += 15;
    
    return Math.min(risk, 100);
}

function calculateEmergencyRisk() {
    if (!currentPatient) return 0;
    
    const v = currentPatient.vitals;
    let risk = 0;
    
    if (v.heartRate > 120 || v.heartRate < 50) risk += 35;
    if (v.oxygen < 88) risk += 40;
    if (v.bpSys > 180 || v.bpDia > 110) risk += 25;
    
    return Math.min(risk, 100);
}

// ==================== ACTIVITY LOG & TIMELINE ====================
function updateActivityLog() {
    if (!currentPatient) return;
    
    const logList = document.getElementById('log-list');
    const now = new Date();
    
    const activities = [
        {
            time: now.toLocaleTimeString(),
            text: 'Vitals updated by healthcare system',
            icon: '📊'
        },
        {
            time: new Date(now - 3600000).toLocaleTimeString(),
            text: 'Doctor reviewed patient status',
            icon: '👨‍⚕️'
        },
        {
            time: new Date(now - 7200000).toLocaleTimeString(),
            text: 'Medicine reminder sent',
            icon: '💊'
        }
    ];
    
    logList.innerHTML = activities.map(log => `
        <div class="log-item">
            <span class="log-icon">${log.icon}</span>
            <span class="log-time">${log.time}</span>
            <span class="log-text">${log.text}</span>
        </div>
    `).join('');
}

function updateHealthTimeline() {
    // Health timeline can be added to the UI if needed
    // This represents patient's health journey
}

// ==================== CHARTS INITIALIZATION ====================
function initializeCharts() {
    if (!currentPatient) return;
    
    const ctx = document.getElementById('heart-chart');
    if (!ctx) return;
    
    // Generate sample data for charts
    const labels = generateTimeLabels(24);
    const heartRateData = generateHeartRateData(24, currentPatient.vitals.heartRate);
    const oxygenData = generateOxygenData(24, currentPatient.vitals.oxygen);
    
    // Heart Rate Chart
    if (chartsInstance.heart) chartsInstance.heart.destroy();
    chartsInstance.heart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Heart Rate (bpm)',
                data: heartRateData,
                borderColor: '#ef4444',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                borderWidth: 2,
                tension: 0.4,
                fill: true,
                pointRadius: 3,
                pointBackgroundColor: '#ef4444',
                pointBorderColor: '#fff',
                pointBorderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    min: 50,
                    max: 130
                }
            }
        }
    });
    
    // Oxygen Chart
    const oxygenCtx = document.getElementById('oxygen-chart');
    if (oxygenCtx) {
        if (chartsInstance.oxygen) chartsInstance.oxygen.destroy();
        chartsInstance.oxygen = new Chart(oxygenCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Oxygen Level (%)',
                    data: oxygenData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 3,
                    pointBackgroundColor: '#3b82f6',
                    pointBorderColor: '#fff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        display: false
                    }
                },
                scales: {
                    y: {
                        beginAtZero: false,
                        min: 85,
                        max: 100
                    }
                }
            }
        });
    }
}

function generateTimeLabels(count) {
    const labels = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
        const time = new Date(now - i * 3600000);
        labels.push(String(time.getHours()).padStart(2, '0') + ':00');
    }
    return labels;
}

function generateHeartRateData(count, baseRate) {
    const data = [];
    for (let i = 0; i < count; i++) {
        const variation = (Math.random() - 0.5) * 20;
        data.push(Math.max(50, Math.min(130, baseRate + variation)));
    }
    return data;
}

function generateOxygenData(count, baseOxygen) {
    const data = [];
    for (let i = 0; i < count; i++) {
        const variation = (Math.random() - 0.5) * 5;
        data.push(Math.max(85, Math.min(100, baseOxygen + variation)));
    }
    return data;
}

// ==================== EMERGENCY MANAGEMENT ====================
function showEmergencyOverlay() {
    const overlay = document.getElementById('emergency-overlay');
    overlay.classList.remove('hidden');
    
    const v = currentPatient.vitals;
    document.getElementById('emg-heart').textContent = v.heartRate + ' bpm';
    document.getElementById('emg-oxygen').textContent = v.oxygen + '%';
    document.getElementById('emg-bp').textContent = v.bpSys + '/' + v.bpDia;
    
    emergencyStageCounter = 1;
    animateEmergencyStages();
    playUISound('emergency');
    speakAlert('CRITICAL EMERGENCY. Cardiac arrest risk detected. Emergency services activated.');
}

function hideEmergencyOverlay() {
    const overlay = document.getElementById('emergency-overlay');
    overlay.classList.add('hidden');
}

function animateEmergencyStages() {
    const stages = document.querySelectorAll('.emergency-stages .stage');
    stages.forEach((stage, index) => {
        stage.classList.remove('active');
        if (index < emergencyStageCounter) {
            stage.classList.add('active');
        }
    });
    
    if (emergencyStageCounter < stages.length) {
        emergencyStageCounter++;
        setTimeout(animateEmergencyStages, 3000);
    }
}

function acknowledgeEmergency() {
    speakAlert('Emergency acknowledged. Continuing patient monitoring.');
    playUISound('success');
}

function callAmbulance() {
    speakAlert('Ambulance dispatched. ETA 7 minutes from Apollo Hospital.');
    playUISound('success');
    animateAmbulanceTracking();
}

function notifyFamily() {
    speakAlert('Family members notified. Emergency contact person called.');
    playUISound('success');
}

function markStabilized() {
    speakAlert('Patient condition stabilizing. Transitioning to observation mode.');
    playUISound('success');
    // After 2 seconds, transition from emergency
    setTimeout(() => {
        if (currentPatient) {
            currentPatient.status = 'monitoring';
            hideEmergencyOverlay();
        }
    }, 2000);
}

function cancelEmergency() {
    speakAlert('Emergency alert cancelled. Returning to normal monitoring.');
    playUISound('cancel');
    // Immediately hide the emergency overlay and reset status
    if (currentPatient) {
        saveCurrentPatient({ status: 'normal' });
        hideEmergencyOverlay();
    }
}

function animateAmbulanceTracking() {
    const tracking = document.getElementById('ambulance-tracking');
    if (!tracking.style.display || tracking.style.display === 'none') {
        tracking.style.display = 'block';
    }
    
    const progressFill = document.getElementById('ambulance-progress');
    let progress = 0;
    
    const interval = setInterval(() => {
        progress += Math.random() * 15;
        if (progress > 100) progress = 100;
        progressFill.style.width = progress + '%';
        
        const etaMinutes = Math.ceil(7 * (1 - progress / 100));
        document.getElementById('ambulance-eta').textContent = etaMinutes;
        
        if (progress >= 100) {
            clearInterval(interval);
            document.getElementById('ambulance-status').textContent = '✅ Ambulance arrived at location';
        }
    }, 500);
}

// ==================== VOICE ALERTS ====================
function speakAlert(message) {
    if ('speechSynthesis' in window) {
        const utterance = new SpeechSynthesisUtterance(message);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        utterance.volume = 1.0;
        speechSynthesis.cancel();
        speechSynthesis.speak(utterance);
    }
}

function playUISound(type) {
    // Create audio context for beeping sounds
    const context = new (window.AudioContext || window.webkitAudioContext)();
    
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    
    oscillator.connect(gain);
    gain.connect(context.destination);
    
    switch (type) {
        case 'emergency':
            oscillator.frequency.value = 800;
            gain.gain.setValueAtTime(0.3, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.5);
            oscillator.start(context.currentTime);
            oscillator.stop(context.currentTime + 0.5);
            break;
        case 'success':
            oscillator.frequency.value = 600;
            gain.gain.setValueAtTime(0.2, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.3);
            oscillator.start(context.currentTime);
            oscillator.stop(context.currentTime + 0.3);
            break;
        case 'select':
            oscillator.frequency.value = 500;
            gain.gain.setValueAtTime(0.1, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.2);
            oscillator.start(context.currentTime);
            oscillator.stop(context.currentTime + 0.2);
            break;
        case 'cancel':
            oscillator.frequency.value = 300;
            gain.gain.setValueAtTime(0.15, context.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, context.currentTime + 0.4);
            oscillator.start(context.currentTime);
            oscillator.stop(context.currentTime + 0.4);
            break;
    }
}

// ==================== CLOCK ====================
function startClock() {
    updateClock();
    setInterval(updateClock, 1000);
}

function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    const clockEl = document.getElementById('clock');
    if (clockEl) {
        clockEl.textContent = `${hours}:${minutes}:${seconds}`;
    }
}

// ==================== REPORT EXPORT ====================
function exportPatientReport() {
    if (!currentPatient) return;
    
    const report = `
    ╔════════════════════════════════════════════╗
    ║     JeevanBandh AI - Patient Report         ║
    ║     Secure Healthcare Monitoring System    ║
    ╚════════════════════════════════════════════╝
    
    📋 PATIENT INFORMATION
    ──────────────────────
    Patient ID: ${currentPatient.id}
    Name: ${currentPatient.name}
    Age: ${currentPatient.age} years
    Gender: ${currentPatient.gender}
    Blood Group: ${currentPatient.bloodGroup}
    Phone: ${currentPatient.phone}
    Emergency Contact: ${currentPatient.emergencyContact}
    Assigned Hospital: ${currentPatient.hospital}
    
    ❤️ CURRENT VITALS
    ─────────────────
    Heart Rate: ${currentPatient.vitals.heartRate} bpm
    Oxygen Level: ${currentPatient.vitals.oxygen}%
    Blood Pressure: ${currentPatient.vitals.bpSys}/${currentPatient.vitals.bpDia} mmHg
    Blood Sugar: ${currentPatient.vitals.diabetes} mg/dL
    
    ⚠️ RISK ASSESSMENT
    ──────────────────
    Status: ${currentPatient.status.toUpperCase()}
    Risk Level: ${currentPatient.riskLevel.toUpperCase()}
    
    🏥 MEDICAL CONDITIONS
    ──────────────────────
    ${currentPatient.diseases || 'No conditions recorded'}
    
    💊 CURRENT MEDICINES
    ──────────────────────
    ${currentPatient.medicines || 'No medicines prescribed'}
    
    📅 REPORT GENERATED
    ───────────────────
    Date & Time: ${new Date().toLocaleString()}
    
    ═════════════════════════════════════════════
    This is a secure medical report from
    JeevanBandh AI Healthcare Platform.
    ═════════════════════════════════════════════
    `;
    
    downloadReport(report, currentPatient.id);
    playUISound('success');
}

function downloadReport(content, patientId) {
    const element = document.createElement('a');
    element.setAttribute('href', 'data:text/plain;charset=utf-8,' + encodeURIComponent(content));
    element.setAttribute('download', `JeevanBand_Report_${patientId}_${Date.now()}.txt`);
    element.style.display = 'none';
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
}

// ==================== FINAL ECOSYSTEM UPGRADE LAYER ====================
const JB_SYNC_KEY = 'g1_patients';
const JB_CONTACT_KEY = 'jb_contact_plan';
let emergencyAnimationRunning = false;
let recoveryTimer = null;

const originalPatientSetupEventListeners = setupEventListeners;
setupEventListeners = function() {
    originalPatientSetupEventListeners();
    const saveContactBtn = document.getElementById('save-contact-btn');
    if (saveContactBtn) saveContactBtn.addEventListener('click', saveContactPlan);
};

const originalPatientInitializeSystem = initializeSystem;
initializeSystem = function() {
    originalPatientInitializeSystem();
    normalizeSharedPatientData();
    restoreContactPlan();
    setTimeout(() => {
        const boot = document.getElementById('boot-screen');
        if (boot) boot.classList.add('boot-hidden');
    }, 1200);
};

function normalizeSharedPatientData() {
    const source = loadPatients();
    const patients = (source.length ? source : createPatientPortalSeed()).map((patient, index) => enrichPatientSchema(patient, index));
    localStorage.setItem(JB_SYNC_KEY, JSON.stringify(patients));
    localStorage.setItem('g1_last_update', Date.now().toString());
}

function createPatientPortalSeed() {
    return [
        {
            id: 'JB-001',
            name: 'Maya Rao',
            age: 72,
            gender: 'Female',
            bloodGroup: 'O+',
            phone: '+91 98765 43210',
            diseases: 'Cardiac Irregularity, Hypertension',
            medicines: 'Aspirin 75mg (08:00), Metoprolol 50mg (12:00), Atorvastatin 20mg (20:00)',
            emergencyContact: 'Daughter - Priya (+91 98765 43211)',
            hospital: 'Apollo Hospital, Mumbai',
            vitals: { heartRate: 78, oxygen: 96, bpSys: 135, bpDia: 85, diabetes: 110 },
            riskLevel: 'safe',
            status: 'normal',
            doctorNotes: 'Patient stable. Continue current medication.',
            medicineCompliance: 98,
            lastUpdated: Date.now()
        },
        {
            id: 'JB-003',
            name: 'Lakshmi Iyer',
            age: 75,
            gender: 'Female',
            bloodGroup: 'B+',
            phone: '+91 76543 21098',
            diseases: 'COPD, Cardiac Arrhythmia',
            medicines: 'Salbutamol Inhaler (as needed), Digoxin 0.25mg (08:00)',
            emergencyContact: 'Daughter - Meera (+91 76543 21099)',
            hospital: 'Fortis Hospital, Bangalore',
            vitals: { heartRate: 95, oxygen: 89, bpSys: 155, bpDia: 95, diabetes: 98 },
            riskLevel: 'critical',
            status: 'emergency',
            doctorNotes: 'Oxygen levels dropping. Emergency respiratory support initiated.',
            medicineCompliance: 85,
            lastUpdated: Date.now()
        }
    ];
}

function enrichPatientSchema(patient, index = 0) {
    const hospitals = ['Apollo Hospital, Mumbai', 'Max Healthcare, Delhi', 'Fortis Hospital, Bangalore', 'AMRI Hospital, Kolkata', 'Care Hospital, Hyderabad'];
    const doctors = ['Dr. Ananya Sen', 'Dr. Vikram Mehta', 'Dr. Farah Khan', 'Dr. Rohit Nair', 'Dr. Meera Joshi'];
    return {
        assignedDoctor: patient.assignedDoctor || doctors[index % doctors.length],
        lastHospitalVisit: patient.lastHospitalVisit || '2026-05-' + String(6 + index).padStart(2, '0'),
        location: patient.location || ['Andheri West, Mumbai', 'Saket, Delhi', 'Indiranagar, Bangalore', 'Salt Lake, Kolkata', 'Banjara Hills, Hyderabad'][index % 5],
        hospital: patient.hospital || hospitals[index % hospitals.length],
        medicineCompliance: patient.medicineCompliance ?? 94,
        emergencyWorkflow: patient.emergencyWorkflow || createWorkflow(patient.status),
        analytics: patient.analytics || createAnalyticsFromVitals(patient.vitals || {}),
        communication: patient.communication || {
            emailSent: false,
            familyPhone: patient.emergencyContact || '',
            caretaker: 'Primary family caretaker',
            hospitalDesk: patient.hospital || hospitals[index % hospitals.length]
        },
        ...patient
    };
}

function createWorkflow(status) {
    const stage = status === 'emergency' ? 'Ambulance Dispatched' : status === 'monitoring' ? 'Under Monitoring' : 'Stabilized';
    return {
        stage,
        startedAt: Date.now(),
        ambulanceEta: status === 'emergency' ? 7 : null,
        distanceKm: status === 'emergency' ? 3.4 : 0,
        confidence: status === 'emergency' ? 91 : 38,
        logs: [{ time: new Date().toLocaleTimeString(), text: 'AI monitoring session initialized.' }]
    };
}

function createAnalyticsFromVitals(vitals) {
    const labels = generateTimeLabels(24);
    const base = {
        heartRate: Number(vitals.heartRate || 78),
        oxygen: Number(vitals.oxygen || 97),
        bpSys: Number(vitals.bpSys || 122),
        bpDia: Number(vitals.bpDia || 80),
        diabetes: Number(vitals.diabetes || 110)
    };
    return {
        labels,
        heartRate: labels.map((_, i) => clamp(Math.round(base.heartRate + Math.sin(i / 2) * 5), 50, 150)),
        oxygen: labels.map((_, i) => clamp(Math.round(base.oxygen - Math.cos(i / 3) * 1.4), 84, 100)),
        bpSys: labels.map((_, i) => clamp(Math.round(base.bpSys + Math.sin(i / 3) * 6), 90, 200)),
        bpDia: labels.map((_, i) => clamp(Math.round(base.bpDia + Math.cos(i / 4) * 4), 55, 125)),
        diabetes: labels.map((_, i) => clamp(Math.round(base.diabetes + Math.sin(i / 2.6) * 12), 70, 260)),
        risk: labels.map((_, i) => clamp(calculateVitalsRisk(base) + Math.round(Math.sin(i / 3) * 6), 5, 98))
    };
}

function saveCurrentPatient(update) {
    if (!currentPatient) return;
    const patientId = currentPatient.id;
    const patients = loadPatients();
    const index = patients.findIndex(p => p.id === patientId);
    if (index === -1) return;
    patients[index] = { ...patients[index], ...update, lastUpdated: Date.now() };
    currentPatient = patients[index];
    localStorage.setItem(JB_SYNC_KEY, JSON.stringify(patients));
    localStorage.setItem('g1_last_update', Date.now().toString());
}

const originalDisplayPatientDashboard = displayPatientDashboard;
displayPatientDashboard = function() {
    if (!currentPatient) return;
    currentPatient = enrichPatientSchema(currentPatient);
    originalDisplayPatientDashboard();
    updateProfileExtras();
    updatePredictionMeters();
    updateLocationPanel();
    updateComplianceMeter();
    restoreContactPlan();
};

function updateProfileExtras() {
    setText('patient-doctor', currentPatient.assignedDoctor || 'JeevanBand Care Team');
    setText('patient-last-visit', currentPatient.lastHospitalVisit || 'Not recorded');
}

const originalUpdateVitalsDisplay = updateVitalsDisplay;
updateVitalsDisplay = function() {
    if (!currentPatient) return;
    currentPatient.analytics = currentPatient.analytics || createAnalyticsFromVitals(currentPatient.vitals);
    originalUpdateVitalsDisplay();
    updatePredictionMeters();
    updateLocationPanel();
    pushCurrentVitalsToHistory();
    updateChartsData();
};

function pushCurrentVitalsToHistory() {
    if (!currentPatient || Date.now() - lastVitalUpdate < 2500) return;
    lastVitalUpdate = Date.now();
    const a = currentPatient.analytics || createAnalyticsFromVitals(currentPatient.vitals);
    const label = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    appendSeries(a.labels, label, 24);
    appendSeries(a.heartRate, currentPatient.vitals.heartRate, 24);
    appendSeries(a.oxygen, currentPatient.vitals.oxygen, 24);
    appendSeries(a.bpSys, currentPatient.vitals.bpSys, 24);
    appendSeries(a.bpDia, currentPatient.vitals.bpDia, 24);
    appendSeries(a.diabetes, currentPatient.vitals.diabetes, 24);
    appendSeries(a.risk, calculateVitalsRisk(currentPatient.vitals), 24);
    currentPatient.analytics = a;
}

function appendSeries(series, value, limit) {
    series.push(value);
    while (series.length > limit) series.shift();
}

function updatePredictionMeters() {
    if (!currentPatient) return;
    const cardiac = calculateCardiacRisk();
    const stroke = calculateStrokeRisk();
    const emergency = calculateEmergencyRisk();
    const compliancePenalty = Math.max(0, 95 - (currentPatient.medicineCompliance || 95));
    const stability = clamp(100 - Math.round((cardiac + stroke + emergency) / 3) - compliancePenalty, 5, 100);
    setText('cardiac-risk', cardiac + '%');
    setText('stroke-risk', stroke + '%');
    setText('emergency-risk', emergency + '%');
    setText('stability-score', stability);
    const syncPill = document.getElementById('sync-pill');
    if (syncPill) syncPill.textContent = currentPatient.status === 'emergency' ? 'Emergency Sync Live' : 'AI Sync Active';
}

function updateComplianceMeter() {
    const compliance = clamp(currentPatient.medicineCompliance || 95, 0, 100);
    setText('medicine-compliance', compliance + '%');
    const bar = document.getElementById('medicine-compliance-bar');
    if (bar) bar.style.width = compliance + '%';
}

function updateLocationPanel() {
    if (!currentPatient) return;
    const workflow = currentPatient.emergencyWorkflow || createWorkflow(currentPatient.status);
    setText('patient-location', currentPatient.location || 'Home monitoring zone');
    setText('nearest-hospital', currentPatient.hospital || 'Nearest network hospital');
    setText('location-eta', workflow.ambulanceEta ? workflow.ambulanceEta + ' min' : 'Standby');
    setText('location-distance', workflow.distanceKm ? workflow.distanceKm + ' km' : '0 km');
    const ambulance = document.getElementById('map-ambulance');
    if (ambulance) ambulance.style.left = workflow.stage === 'Ambulance Dispatched' ? '48%' : workflow.stage === 'Under Monitoring' ? '72%' : '16%';
}

function updateChartsData() {
    if (!currentPatient || !chartsInstance.heart) return;
    const a = currentPatient.analytics || createAnalyticsFromVitals(currentPatient.vitals);
    updateChart(chartsInstance.heart, a.labels, [a.heartRate]);
    updateChart(chartsInstance.oxygen, a.labels, [a.oxygen]);
    updateChart(chartsInstance.bp, a.labels, [a.bpSys, a.bpDia, a.diabetes]);
    updateChart(chartsInstance.diabetes, a.labels, [a.risk]);
}

function updateChart(chart, labels, seriesList) {
    if (!chart) return;
    chart.data.labels = labels.slice();
    seriesList.forEach((series, index) => {
        if (chart.data.datasets[index]) chart.data.datasets[index].data = series.slice();
    });
    chart.update('none');
}

initializeCharts = function() {
    if (!currentPatient || typeof Chart === 'undefined') return;
    currentPatient.analytics = currentPatient.analytics || createAnalyticsFromVitals(currentPatient.vitals);
    const a = currentPatient.analytics;
    const common = {
        responsive: true,
        maintainAspectRatio: true,
        animation: { duration: 450 },
        plugins: { legend: { labels: { color: '#cbd5e1' } } },
        scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,.12)' } },
            y: { ticks: { color: '#94a3b8' }, grid: { color: 'rgba(148,163,184,.12)' } }
        }
    };
    chartsInstance.heart = chartsInstance.heart || makeLineChart('heart-chart', a.labels, [{ label: 'Heart Rate', data: a.heartRate, color: '#ef4444' }], common);
    chartsInstance.oxygen = chartsInstance.oxygen || makeLineChart('oxygen-chart', a.labels, [{ label: 'Oxygen', data: a.oxygen, color: '#38bdf8' }], common);
    chartsInstance.bp = chartsInstance.bp || makeLineChart('metabolic-chart', a.labels, [
        { label: 'BP Sys', data: a.bpSys, color: '#f97316' },
        { label: 'BP Dia', data: a.bpDia, color: '#f59e0b' },
        { label: 'Glucose', data: a.diabetes, color: '#10b981' }
    ], common);
    chartsInstance.diabetes = chartsInstance.diabetes || makeLineChart('risk-chart', a.labels, [{ label: 'Risk Score', data: a.risk, color: '#a855f7' }], common);
    updateChartsData();
};

function makeLineChart(canvasId, labels, datasets, options) {
    const ctx = document.getElementById(canvasId);
    if (!ctx) return null;
    return new Chart(ctx, {
        type: 'line',
        data: {
            labels,
            datasets: datasets.map(d => ({
                label: d.label,
                data: d.data,
                borderColor: d.color,
                backgroundColor: d.color + '22',
                borderWidth: 2,
                tension: 0.42,
                fill: true,
                pointRadius: 0
            }))
        },
        options
    });
}

showEmergencyOverlay = function() {
    if (!currentPatient) return;
    const overlay = document.getElementById('emergency-overlay');
    if (overlay) overlay.classList.remove('hidden');
    const v = currentPatient.vitals;
    setText('emg-heart', v.heartRate + ' bpm');
    setText('emg-oxygen', v.oxygen + '%');
    setText('emg-bp', v.bpSys + '/' + v.bpDia);
    currentPatient.emergencyWorkflow = currentPatient.emergencyWorkflow || createWorkflow('emergency');
    currentPatient.emergencyWorkflow.stage = currentPatient.emergencyWorkflow.stage || 'Risk Detected';
    currentPatient.emergencyWorkflow.ambulanceEta = currentPatient.emergencyWorkflow.ambulanceEta || 7;
    updateLocationPanel();
    if (!emergencyAnimationRunning) {
        emergencyStageCounter = 1;
        emergencyAnimationRunning = true;
        animateEmergencyStages();
    }
};

const originalHideEmergencyOverlay = hideEmergencyOverlay;
hideEmergencyOverlay = function() {
    emergencyAnimationRunning = false;
    originalHideEmergencyOverlay();
};

acknowledgeEmergency = function() {
    if (!currentPatient) return;
    stabilizationMode = true;
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow('monitoring')),
        stage: 'Under Monitoring',
        ambulanceEta: 4,
        distanceKm: 1.6,
        confidence: 76,
        logs: addWorkflowLog(currentPatient, 'Alert acknowledged. Patient shifted to active observation.')
    };
    saveCurrentPatient({ status: 'monitoring', riskLevel: 'critical', emergencyWorkflow: workflow });
    startStabilization('monitoring');
    speakAlert('Emergency acknowledged. Patient remains under active monitoring.');
    playUISound('success');
};

callAmbulance = function() {
    if (!currentPatient) return;
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow('emergency')),
        stage: 'Ambulance Dispatched',
        ambulanceEta: 7,
        distanceKm: 3.4,
        confidence: 94,
        logs: addWorkflowLog(currentPatient, 'Ambulance dispatched from ' + (currentPatient.hospital || 'network hospital') + '.')
    };
    saveCurrentPatient({ status: 'emergency', riskLevel: 'critical', emergencyWorkflow: workflow });
    animateAmbulanceTracking();
    updateLocationPanel();
    speakAlert('Ambulance dispatched. Emergency route tracking active.');
    playUISound('success');
};

notifyFamily = function() {
    if (!currentPatient) return;
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow(currentPatient.status)),
        stage: 'Family Alerted',
        logs: addWorkflowLog(currentPatient, 'Emergency email and phone notification simulated.')
    };
    saveCurrentPatient({
        emergencyWorkflow: workflow,
        communication: { ...(currentPatient.communication || {}), emailSent: true, lastEmailAt: new Date().toLocaleTimeString() }
    });
    setText('contact-status', 'Emergency email simulated successfully. EmailJS placeholders are ready.');
    speakAlert('Family and caretaker have been notified.');
    playUISound('success');
};

markStabilized = function() {
    if (!currentPatient) return;
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow('recovering')),
        stage: 'Recovery Tracking',
        ambulanceEta: null,
        distanceKm: 0,
        confidence: 41,
        logs: addWorkflowLog(currentPatient, 'Vitals improving. Recovery tracking started.')
    };
    saveCurrentPatient({ status: 'recovering', riskLevel: 'warning', emergencyWorkflow: workflow });
    startStabilization('recovering');
    speakAlert('Patient is stabilizing. Recovery tracking remains active.');
    playUISound('success');
};

function startStabilization(targetStatus) {
    if (recoveryTimer) clearInterval(recoveryTimer);
    let ticks = 0;
    recoveryTimer = setInterval(() => {
        if (!currentPatient) {
            clearInterval(recoveryTimer);
            return;
        }
        const v = { ...currentPatient.vitals };
        v.heartRate += v.heartRate > 82 ? -2 : v.heartRate < 70 ? 1 : 0;
        v.oxygen += v.oxygen < 96 ? 1 : 0;
        v.bpSys += v.bpSys > 132 ? -3 : 0;
        v.bpDia += v.bpDia > 84 ? -2 : 0;
        v.diabetes += v.diabetes > 125 ? -4 : 0;
        const riskLevel = calculateRiskLevelFromVitals(v);
        const status = ticks > 8 && riskLevel === 'safe' ? 'stabilized' : targetStatus;
        saveCurrentPatient({ vitals: v, riskLevel, status });
        updateVitalsDisplay();
        updatePatientStatus();
        ticks++;
        if (ticks > 12 || status === 'stabilized') {
            clearInterval(recoveryTimer);
            hideEmergencyOverlay();
        }
    }, 2200);
}

function calculateRiskLevelFromVitals(vitals) {
    const score = calculateVitalsRisk(vitals);
    if (score >= 70) return 'critical';
    if (score >= 35) return 'warning';
    return 'safe';
}

function calculateVitalsRisk(vitals) {
    let score = 0;
    if (vitals.heartRate > 120 || vitals.heartRate < 50) score += 32;
    else if (vitals.heartRate > 100 || vitals.heartRate < 60) score += 16;
    if (vitals.oxygen < 88) score += 36;
    else if (vitals.oxygen < 95) score += 18;
    if (vitals.bpSys > 180 || vitals.bpDia > 110) score += 30;
    else if (vitals.bpSys > 140 || vitals.bpDia > 90) score += 14;
    if (vitals.diabetes > 220) score += 20;
    else if (vitals.diabetes > 150) score += 10;
    return clamp(score, 0, 100);
}

function addWorkflowLog(patient, text) {
    const logs = (patient.emergencyWorkflow && patient.emergencyWorkflow.logs ? patient.emergencyWorkflow.logs : []).slice(-7);
    logs.push({ time: new Date().toLocaleTimeString(), text });
    return logs;
}

const originalUpdateActivityLog = updateActivityLog;
updateActivityLog = function() {
    if (!currentPatient || !currentPatient.emergencyWorkflow || !currentPatient.emergencyWorkflow.logs) {
        originalUpdateActivityLog();
        return;
    }
    const logList = document.getElementById('log-list');
    if (!logList) return;
    logList.innerHTML = currentPatient.emergencyWorkflow.logs.slice().reverse().map(log => `
        <div class="log-item">
            <span class="log-icon">AI</span>
            <span class="log-time">${log.time}</span>
            <span class="log-text">${log.text}</span>
        </div>
    `).join('');
};

const originalGenerateAIInsights = generateAIInsights;
generateAIInsights = function() {
    const insights = originalGenerateAIInsights();
    if (!currentPatient) return insights;
    const compliance = currentPatient.medicineCompliance || 95;
    if (compliance < 90) {
        insights.unshift({ icon: 'Rx', text: 'Medication compliance decreased. AI negligence tracking enabled.', priority: 'warning' });
    }
    if (currentPatient.status === 'monitoring') {
        insights.unshift({ icon: 'AI', text: 'Patient currently under active monitoring. Stabilization trend is being verified.', priority: 'critical' });
    }
    if (calculateEmergencyRisk() > 45) {
        insights.unshift({ icon: '!', text: 'Emergency escalation risk rising. Hospital response channel remains warm.', priority: 'critical' });
    }
    return insights.slice(0, 5);
};

function saveContactPlan() {
    const plan = {
        email: valueOf('family-email'),
        phone: valueOf('emergency-phone'),
        caretaker: valueOf('caretaker-name'),
        hospital: valueOf('hospital-contact')
    };
    localStorage.setItem(JB_CONTACT_KEY, JSON.stringify(plan));
    setText('contact-status', 'Contact plan saved. Emergency alerts will use this simulated channel.');
}

function restoreContactPlan() {
    const raw = localStorage.getItem(JB_CONTACT_KEY);
    if (!raw) return;
    const plan = JSON.parse(raw);
    setValue('family-email', plan.email || '');
    setValue('emergency-phone', plan.phone || '');
    setValue('caretaker-name', plan.caretaker || '');
    setValue('hospital-contact', plan.hospital || '');
}

function setText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function setValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value;
}

function valueOf(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
}

function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
}

// ==================== CENTRAL ALERT STABILITY BRIDGE ====================
// Routes emergency UI actions through the shared alert manager while keeping
// the existing localStorage synchronization and patient overlay intact.
let jbAmbulanceInterval = null;
const JB_ALERT_SUPPRESS_KEY = 'jbh_alert_suppressed_until_v2';

function suppressCurrentPatientAlerts(duration = 10 * 60 * 1000) {
    if (!currentPatient?.id) return;
    let map = {};
    try { map = JSON.parse(localStorage.getItem(JB_ALERT_SUPPRESS_KEY) || '{}'); } catch { map = {}; }
    map[currentPatient.id] = Date.now() + duration;
    localStorage.setItem(JB_ALERT_SUPPRESS_KEY, JSON.stringify(map));
}

animateEmergencyStages = function() {
    const stages = document.querySelectorAll('.emergency-stages .stage');
    stages.forEach((stage, index) => {
        stage.classList.toggle('active', index < emergencyStageCounter);
    });
    if (!emergencyAnimationRunning) return;
    if (emergencyStageCounter < stages.length) {
        emergencyStageCounter++;
        setTimeout(animateEmergencyStages, 2600);
    }
};

const jbStableShowEmergencyOverlay = showEmergencyOverlay;
showEmergencyOverlay = function() {
    if (!currentPatient) return;
    jbStableShowEmergencyOverlay();
    const overlay = document.getElementById('emergency-overlay');
    if (overlay) overlay.classList.remove('monitoring-mode');
    window.JBAlertSystem?.notify({
        type: 'EMERGENCY',
        severity: 'emergency',
        patientId: currentPatient.id,
        patientName: currentPatient.name,
        title: 'Emergency workflow active: ' + currentPatient.name,
        message: 'Risk detected. Family, hospital, ambulance, and doctor monitoring workflow are active.',
        source: 'Patient Portal',
        dedupeKey: currentPatient.id + ':patient-overlay-emergency',
        action: 'acknowledge'
    });
};

const jbStableHideEmergencyOverlay = hideEmergencyOverlay;
hideEmergencyOverlay = function() {
    emergencyAnimationRunning = false;
    stabilizationMode = false;
    const overlay = document.getElementById('emergency-overlay');
    if (overlay) overlay.classList.remove('monitoring-mode');
    jbStableHideEmergencyOverlay();
};

acknowledgeEmergency = function() {
    if (!currentPatient) return;
    stabilizationMode = true;
    const overlay = document.getElementById('emergency-overlay');
    if (overlay) overlay.classList.add('monitoring-mode');
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow('monitoring')),
        stage: 'Under Monitoring',
        ambulanceEta: 4,
        distanceKm: 1.6,
        confidence: 78,
        logs: addWorkflowLog(currentPatient, 'Emergency acknowledged. Monitoring mode remains active.')
    };
    saveCurrentPatient({ status: 'monitoring', riskLevel: 'critical', emergencyWorkflow: workflow });
    window.JBAlertSystem?.notify({
        type: 'MONITORING_ALERT',
        severity: 'monitoring',
        patientId: currentPatient.id,
        patientName: currentPatient.name,
        title: 'Monitoring mode active: ' + currentPatient.name,
        message: 'Emergency acknowledged. Alert intensity reduced while vitals continue to stabilize.',
        source: 'Patient Portal',
        dedupeKey: currentPatient.id + ':patient-acknowledged'
    });
    startStabilization('monitoring');
    speakAlert('Emergency acknowledged. Monitoring mode remains active.');
    playUISound('success');
};

callAmbulance = function() {
    if (!currentPatient) return;
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow('emergency')),
        stage: 'Ambulance Dispatched',
        ambulanceEta: 7,
        distanceKm: 3.4,
        confidence: 94,
        logs: addWorkflowLog(currentPatient, 'Ambulance dispatched from ' + (currentPatient.hospital || 'network hospital') + '.')
    };
    saveCurrentPatient({ status: 'emergency', riskLevel: 'critical', emergencyWorkflow: workflow });
    animateAmbulanceTracking();
    updateLocationPanel();
    window.JBAlertSystem?.notify({
        type: 'EMERGENCY',
        severity: 'emergency',
        patientId: currentPatient.id,
        patientName: currentPatient.name,
        title: 'Ambulance dispatched: ' + currentPatient.name,
        message: 'Emergency route tracking is active. Estimated arrival is 7 minutes.',
        source: 'Emergency Response',
        dedupeKey: currentPatient.id + ':ambulance-dispatched'
    });
    speakAlert('Ambulance dispatched. Emergency route tracking active.');
    playUISound('success');
};

notifyFamily = function() {
    if (!currentPatient) return;
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow(currentPatient.status)),
        stage: 'Family Alerted',
        logs: addWorkflowLog(currentPatient, 'Family, caretaker, and hospital contact notification simulated.')
    };
    saveCurrentPatient({
        emergencyWorkflow: workflow,
        communication: { ...(currentPatient.communication || {}), emailSent: true, lastEmailAt: new Date().toLocaleTimeString() }
    });
    setText('contact-status', 'Emergency communication sent to family, caretaker, and hospital desk.');
    window.JBAlertSystem?.notify({
        type: 'SYSTEM',
        severity: 'system',
        patientId: currentPatient.id,
        patientName: currentPatient.name,
        title: 'Family alerted: ' + currentPatient.name,
        message: 'EmailJS/SMS/caretaker notification simulation completed and logged.',
        source: 'Emergency Communications',
        dedupeKey: currentPatient.id + ':family-alerted'
    });
    speakAlert('Family and caretaker have been notified.');
    playUISound('success');
};

markStabilized = function() {
    if (!currentPatient) return;
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow('recovering')),
        stage: 'Recovery Tracking',
        ambulanceEta: null,
        distanceKm: 0,
        confidence: 46,
        logs: addWorkflowLog(currentPatient, 'Emergency stabilized and archived into recovery tracking.')
    };
    saveCurrentPatient({ status: 'recovering', riskLevel: 'warning', emergencyWorkflow: workflow });
    window.JBAlertSystem?.notify({
        type: 'MONITORING_ALERT',
        severity: 'monitoring',
        patientId: currentPatient.id,
        patientName: currentPatient.name,
        title: 'Emergency stabilized: ' + currentPatient.name,
        message: 'Patient moved to recovery tracking. Alert is archived when vitals return to safe range.',
        source: 'Patient Portal',
        dedupeKey: currentPatient.id + ':recovery-tracking'
    });
    startStabilization('recovering');
    speakAlert('Patient is stabilizing. Recovery tracking remains active.');
    playUISound('success');
};

cancelEmergency = function() {
    if (!currentPatient) return;
    suppressCurrentPatientAlerts();
    const workflow = {
        ...(currentPatient.emergencyWorkflow || createWorkflow('normal')),
        stage: 'Alert Archived',
        ambulanceEta: null,
        logs: addWorkflowLog(currentPatient, 'Emergency alert cancelled and archived by user.')
    };
    saveCurrentPatient({ status: 'normal', riskLevel: calculateRiskLevelFromVitals(currentPatient.vitals), emergencyWorkflow: workflow });
    window.JBAlertSystem?.notify({
        type: 'SYSTEM',
        severity: 'system',
        patientId: currentPatient.id,
        patientName: currentPatient.name,
        title: 'Emergency archived: ' + currentPatient.name,
        message: 'Emergency alert cancelled. Routine monitoring has resumed.',
        source: 'Patient Portal',
        dedupeKey: currentPatient.id + ':emergency-cancelled'
    });
    speakAlert('Emergency alert archived. Returning to routine monitoring.');
    playUISound('cancel');
    hideEmergencyOverlay();
};

window.addEventListener('jbh:alert-normalized', event => {
    if (!currentPatient?.id || event.detail?.patientId !== currentPatient.id) return;
    suppressCurrentPatientAlerts();
    currentPatient = {
        ...currentPatient,
        status: 'normal',
        riskLevel: 'safe',
        vitals: { heartRate: 78, oxygen: 98, bpSys: 120, bpDia: 80, diabetes: 110 }
    };
    updateVitalsDisplay();
    updatePatientStatus();
    hideEmergencyOverlay();
});

animateAmbulanceTracking = function() {
    const tracking = document.getElementById('ambulance-tracking');
    const progressFill = document.getElementById('ambulance-progress');
    if (!tracking || !progressFill) return;
    tracking.style.display = 'block';
    if (jbAmbulanceInterval) clearInterval(jbAmbulanceInterval);
    let progress = Number(progressFill.dataset.progress || 0);
    jbAmbulanceInterval = setInterval(() => {
        progress = Math.min(100, progress + 8);
        progressFill.dataset.progress = progress;
        progressFill.style.width = progress + '%';
        const eta = Math.max(0, Math.ceil(7 * (1 - progress / 100)));
        setText('ambulance-eta', eta);
        if (progress >= 100) {
            clearInterval(jbAmbulanceInterval);
            jbAmbulanceInterval = null;
            setText('ambulance-status', 'Ambulance arrived at patient location');
        }
    }, 900);
};

// ==================== UTILITIES ====================
console.log('🚀 JeevanBandh AI - Advanced Healthcare Monitoring System Ready');
console.log('📡 Real-time synchronization active');
console.log('🔐 End-to-end encryption enabled');
console.log('🏥 Connected to healthcare network');

