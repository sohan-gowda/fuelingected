// ==================== PROFESSIONAL HEALTHCARE MONITORING UI ====================
// Stable, flicker-free dashboard with realistic emergency workflows

// ==================== CACHED DOM ELEMENTS ====================
// Cache elements to prevent repeated DOM queries and reduce flickering

const DOM = {
    // Vitals
    heartRate: null,
    oxygenLevel: null,
    bloodPressure: null,
    stressScore: null,
    complianceRate: null,
    riskState: null,
    riskDetail: null,
    
    // Patient profile
    patientName: null,
    patientId: null,
    patientAge: null,
    patientBlood: null,
    patientCondition: null,
    patientChronic: null,
    patientHistory: null,
    patientContact: null,
    patientVisit: null,
    profileRiskBadge: null,
    
    // Emergency
    criticalPopup: null,
    emergencyCard: null,
    connectivityCard: null,
    emergencyWarning: null,
    familyAlert: null,
    ambulanceStatus: null,
    hospitalHistory: null,
    hospitalName: null,
    hospitalEta: null,
    
    // Medicine
    medList: null,
    medNextDose: null,
    medProgress: null,
    
    // ECG
    ecgDisplay: null,
    ecgStatus: null,
    
    // AI Insights
    insightStream: null,
    
    // Risk meters
    cardiacRiskMeter: null,
    strokeRiskMeter: null,
    diabetesRiskMeter: null
};

// Previous values to detect changes
const previousValues = {
    heartRate: null,
    oxygen: null,
    systolic: null,
    diastolic: null,
    compliance: null,
    riskState: null,
    patientStatus: null,
    emergencyStage: null,
    ambulanceETA: null
};

// ==================== INITIALIZATION ====================

window.addEventListener('DOMContentLoaded', () => {
    cacheDOMElements();
    loadStartupScreen();
    initializeSystem();
    listenForDoctorUpdates();
});

// Listen for doctor portal updates via localStorage
function listenForDoctorUpdates() {
    window.addEventListener('storage', (e) => {
        if (e.key === 'g1_patients' || e.key === 'g1_last_update') {
            console.log('Doctor portal updated patient data');
            loadPatientsFromLocalStorage();
            if (currentPatient) {
                const updatedPatient = getPatientById(currentPatient.id);
                if (updatedPatient) {
                    loadPatient(updatedPatient);
                }
            }
        }
    });
    
    // Poll for updates every 2 seconds (for same-tab updates)
    setInterval(() => {
        const lastUpdate = localStorage.getItem('g1_last_update');
        if (lastUpdate && lastUpdate !== previousValues.lastUpdate) {
            previousValues.lastUpdate = lastUpdate;
            loadPatientsFromLocalStorage();
            if (currentPatient) {
                const updatedPatient = getPatientById(currentPatient.id);
                if (updatedPatient) {
                    syncPatientState(updatedPatient);
                }
            }
        }
    }, 2000);
}

function loadPatientsFromLocalStorage() {
    const data = localStorage.getItem('g1_patients');
    if (data) {
        const patients = JSON.parse(data);
        // Update global patient database
        window.patientDatabase = patients;
        console.log('🔄 Synced patient database:', patients.length, 'patients');
    }
}

function syncPatientState(updatedPatient) {
    console.log('🔄 Syncing patient state for:', updatedPatient.name);
    
    // Sync vitals from doctor updates
    if (updatedPatient.vitals) {
        currentPatientState.heartRate = updatedPatient.vitals.heartRate || updatedPatient.vitals.heartRate;
        currentPatientState.oxygen = updatedPatient.vitals.oxygen || updatedPatient.vitals.oxygen;
        currentPatientState.systolic = updatedPatient.vitals.bpSys || updatedPatient.vitals.systolic;
        currentPatientState.diastolic = updatedPatient.vitals.bpDia || updatedPatient.vitals.diastolic;
        currentPatientState.diabetes = updatedPatient.vitals.diabetes || updatedPatient.vitals.diabetes;
        
        console.log('✅ Vitals synced - HR:', currentPatientState.heartRate, 'O2:', currentPatientState.oxygen);
    }
    
    // Sync emergency status
    if (updatedPatient.status === 'emergency' && !currentPatientState.emergencyActive) {
        console.log('🚨 Emergency triggered by doctor');
        triggerEmergencyFromDoctor();
    } else if (updatedPatient.status === 'normal' && currentPatientState.emergencyActive) {
        console.log('✅ Emergency cleared by doctor');
        clearEmergencyFromDoctor();
    }
    
    // Update patient object
    currentPatient = updatedPatient;
    updatePatientProfile();
}

function cacheDOMElements() {
    // Cache all frequently accessed elements
    DOM.heartRate = document.getElementById('heart-rate');
    DOM.oxygenLevel = document.getElementById('oxygen-level');
    DOM.bloodPressure = document.getElementById('blood-pressure');
    DOM.stressScore = document.getElementById('stress-score');
    DOM.complianceRate = document.getElementById('compliance-rate');
    DOM.riskState = document.getElementById('risk-state');
    DOM.riskDetail = document.getElementById('risk-detail');
    
    DOM.patientName = document.getElementById('patient-name');
    DOM.patientId = document.getElementById('patient-id');
    DOM.patientAge = document.getElementById('patient-age');
    DOM.patientBlood = document.getElementById('patient-blood');
    DOM.patientCondition = document.getElementById('patient-condition');
    DOM.patientChronic = document.getElementById('patient-chronic');
    DOM.patientHistory = document.getElementById('patient-history');
    DOM.patientContact = document.getElementById('patient-contact');
    DOM.patientVisit = document.getElementById('patient-visit');
    DOM.profileRiskBadge = document.getElementById('profile-risk-badge');
    
    DOM.criticalPopup = document.getElementById('critical-popup');
    DOM.emergencyCard = document.getElementById('emergency-card');
    DOM.connectivityCard = document.getElementById('connectivity-card');
    DOM.emergencyWarning = document.getElementById('emergency-warning');
    DOM.familyAlert = document.getElementById('family-alert');
    DOM.ambulanceStatus = document.getElementById('ambulance-status');
    DOM.hospitalHistory = document.getElementById('hospital-history');
    DOM.hospitalName = document.getElementById('hospital-name');
    DOM.hospitalEta = document.getElementById('hospital-eta');
    
    DOM.medList = document.getElementById('med-list');
    DOM.medNextDose = document.getElementById('med-next-dose');
    DOM.medProgress = document.getElementById('med-progress');
    
    DOM.ecgDisplay = document.getElementById('ecg-display');
    DOM.ecgStatus = document.getElementById('ecg-status');
    
    DOM.insightStream = document.getElementById('insight-stream');
    
    DOM.cardiacRiskMeter = document.getElementById('cardiac-risk-meter');
    DOM.strokeRiskMeter = document.getElementById('stroke-risk-meter');
    DOM.diabetesRiskMeter = document.getElementById('diabetes-risk-meter');
}

function loadStartupScreen() {
    const startupScreen = document.getElementById('startup-screen');
    setTimeout(() => {
        startupScreen.style.opacity = '0';
        startupScreen.style.pointerEvents = 'none';
        document.body.classList.remove('loading');
    }, 3000);
}

function initializeSystem() {
    // Load patients from localStorage first
    loadPatientsFromLocalStorage();
    
    const defaultPatient = getPatientById('JB-001');
    if (defaultPatient) {
        loadPatient(defaultPatient);
    }
    
    setupEventListeners();
    updateClock();
    setInterval(updateClock, 1000);
    initCharts();
    startHealthSimulation();
    
    const savedTheme = localStorage.getItem('jb-theme') || 'dark';
    setTheme(savedTheme);
    
    setupPatientSearch();
    
    // Start smooth update loop
    startUpdateLoop();
    
    console.log('G1-AI Patient Portal Ready');
    console.log('Connected to Doctor Portal via localStorage');
}

// ==================== PATIENT MANAGEMENT ====================

function loadPatient(patientData) {
    initializePatientState(patientData);
    updatePatientProfile();
    resetDashboard();
    stopHealthSimulation();
    startHealthSimulation();
    console.log(`Patient loaded: ${patientData.name} (${patientData.id})`);
}

function updatePatientProfile() {
    if (!currentPatient) return;
    
    DOM.patientName.textContent = currentPatient.name;
    DOM.patientId.textContent = currentPatient.id;
    DOM.patientAge.textContent = currentPatient.age;
    DOM.patientBlood.textContent = currentPatient.bloodGroup || 'N/A';
    DOM.patientCondition.textContent = currentPatient.chronicDiseases.join(', ');
    DOM.patientChronic.textContent = currentPatient.chronicDiseases.join(', ');
    DOM.patientHistory.textContent = currentPatient.medicalHistory;
    
    const emergencyContact = currentPatient.emergencyContact || 'N/A';
    const phone = currentPatient.phone || 'N/A';
    DOM.patientContact.textContent = `${emergencyContact} • ${phone}`;
    
    DOM.patientVisit.textContent = currentPatient.lastVisit;
    
    updateMedicineList();
    updateHospitalInfo();
}

function updateMedicineList() {
    if (!currentPatient || !currentPatient.medicines) return;
    
    DOM.medList.innerHTML = '';
    
    currentPatient.medicines.forEach((med) => {
        const medItem = document.createElement('div');
        medItem.className = 'med-item';
        medItem.innerHTML = `
            <div><strong>${med.name}</strong></div>
            <div>${med.time} • ${med.dosage}</div>
        `;
        DOM.medList.appendChild(medItem);
    });
}

function updateHospitalInfo() {
    const hospital = currentPatientState.hospitalAssigned;
    if (hospital) {
        DOM.hospitalName.textContent = `${hospital.name}, ${hospital.distance} km`;
        DOM.ambulanceStatus.textContent = currentPatientState.ambulanceStatus || 'Ready to dispatch';
        DOM.hospitalEta.textContent = `${Math.ceil(currentPatientState.ambulanceETA || hospital.ambulanceETA)} min`;
    }
}

// ==================== PATIENT SEARCH ====================

function setupPatientSearch() {
    const searchBox = document.getElementById('patient-search');
    const searchResults = document.getElementById('search-results');
    
    if (!searchBox || !searchResults) {
        console.error('❌ Search elements not found');
        return;
    }
    
    console.log('✅ Patient search initialized');
    
    searchBox.addEventListener('input', (e) => {
        const query = e.target.value.trim();
        
        if (query.length === 0) {
            searchResults.classList.add('hidden');
            return;
        }
        
        console.log('🔍 Searching for:', query);
        
        // Search using the global function
        const results = searchPatients(query);
        
        if (results && results.length > 0) {
            console.log('✅ Found', results.length, 'patients');
            displaySearchResults(results, searchResults);
        } else {
            console.log('⚠️ No patients found for:', query);
            searchResults.innerHTML = '<div class="search-no-results">No patients found</div>';
            searchResults.classList.remove('hidden');
        }
    });
    
    // Close search results when clicking outside
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.patient-search-panel')) {
            searchResults.classList.add('hidden');
        }
    });
}

function displaySearchResults(patients, container) {
    container.innerHTML = '';
    
    if (patients.length === 0) {
        container.innerHTML = '<div class="search-no-results">No patients found</div>';
        container.classList.remove('hidden');
        return;
    }
    
    console.log('📊 Displaying', patients.length, 'search results');
    
    patients.forEach(patient => {
        const resultItem = document.createElement('div');
        resultItem.className = 'search-result-item';
        resultItem.innerHTML = `
            <div class="result-id">${patient.id}</div>
            <div>
                <div class="result-name">${patient.name}</div>
                <div class="result-detail">${patient.age}y • ${patient.phone}</div>
            </div>
        `;
        resultItem.addEventListener('click', () => {
            console.log('👤 Loading patient:', patient.name, '(' + patient.id + ')');
            loadPatient(patient);
            container.classList.add('hidden');
            document.getElementById('patient-search').value = '';
        });
        container.appendChild(resultItem);
    });
    
    container.classList.remove('hidden');
}

// ==================== SMOOTH UPDATE LOOP (ANTI-FLICKERING) ====================

function startUpdateLoop() {
    // Use requestAnimationFrame for smooth updates
    function updateFrame() {
        if (currentPatient) {
            updateDashboardSmooth();
        }
        requestAnimationFrame(updateFrame);
    }
    requestAnimationFrame(updateFrame);
}

function updateDashboardSmooth() {
    if (!currentPatient) return;
    
    // Only update changed values to prevent flickering
    updateVitalsIfChanged();
    updateRiskStateIfChanged();
    updateECGIfChanged();
    updateChartsIfChanged();
    updateInsightsIfChanged();
    updateRiskMetersIfChanged();
    updateEmergencyDisplayIfChanged();
    updateMedicineProgress();
    updatePatientStatusDisplay();
    updateEmergencyStageDisplay();
    updateAmbulanceTracking();
}

function updateVitalsIfChanged() {
    const newHeartRate = Math.round(currentPatientState.heartRate);
    const newOxygen = Math.round(currentPatientState.oxygen);
    const newSystolic = Math.round(currentPatientState.systolic);
    const newDiastolic = Math.round(currentPatientState.diastolic);
    const newCompliance = Math.round(currentPatientState.medicineCompliance);
    
    if (previousValues.heartRate !== newHeartRate) {
        DOM.heartRate.textContent = newHeartRate;
        previousValues.heartRate = newHeartRate;
    }
    
    if (previousValues.oxygen !== newOxygen) {
        DOM.oxygenLevel.textContent = newOxygen;
        previousValues.oxygen = newOxygen;
    }
    
    if (previousValues.systolic !== newSystolic || previousValues.diastolic !== newDiastolic) {
        DOM.bloodPressure.textContent = `${newSystolic}/${newDiastolic}`;
        previousValues.systolic = newSystolic;
        previousValues.diastolic = newDiastolic;
    }
    
    if (previousValues.compliance !== newCompliance) {
        DOM.complianceRate.textContent = newCompliance;
        previousValues.compliance = newCompliance;
    }
    
    // Stress score (derived from oxygen)
    DOM.stressScore.textContent = Math.round((100 - newOxygen) * 3);
}

function updateRiskStateIfChanged() {
    if (previousValues.riskState !== currentPatientState.riskState) {
        DOM.riskState.textContent = currentPatientState.riskState;
        DOM.riskDetail.textContent = currentPatientState.riskDetail;
        
        DOM.profileRiskBadge.textContent = currentPatientState.riskState;
        DOM.profileRiskBadge.className = `badge status ${currentPatientState.riskState.toLowerCase()}`;
        
        previousValues.riskState = currentPatientState.riskState;
    }
}

function updateECGIfChanged() {
    if (previousValues.riskState !== currentPatientState.riskState) {
        if (currentPatientState.riskState === 'CRITICAL') {
            DOM.ecgDisplay.className = 'ecg-display ecg-critical';
            DOM.ecgStatus.textContent = 'CRITICAL';
            DOM.ecgStatus.style.color = 'var(--danger)';
        } else if (currentPatientState.riskState === 'WARNING') {
            DOM.ecgDisplay.className = 'ecg-display ecg-warning';
            DOM.ecgStatus.textContent = 'WARNING';
            DOM.ecgStatus.style.color = 'var(--warning)';
        } else {
            DOM.ecgDisplay.className = 'ecg-display ecg-normal';
            DOM.ecgStatus.textContent = 'NORMAL';
            DOM.ecgStatus.style.color = 'var(--success)';
        }
    }
}

function updateChartsIfChanged() {
    // Charts update automatically via engine's chart history updates
    if (window.heartChart) {
        window.heartChart.data.datasets[0].data = currentPatientState.chartHistory.heart;
        window.heartChart.update('none');
    }
    
    if (window.oxygenChart) {
        window.oxygenChart.data.datasets[0].data = currentPatientState.chartHistory.oxygen;
        window.oxygenChart.update('none');
    }
    
    if (window.complianceChart) {
        window.complianceChart.data.datasets[0].data = currentPatientState.chartHistory.compliance;
        window.complianceChart.update('none');
    }
    
    if (window.riskChart) {
        window.riskChart.data.datasets[0].data = currentPatientState.chartHistory.heart;
        window.riskChart.update('none');
    }
}

function updateInsightsIfChanged() {
    // Only update if insights array changed
    const currentInsights = currentPatientState.aiInsights.join('|');
    if (previousValues.insights !== currentInsights) {
        DOM.insightStream.innerHTML = '';
        
        currentPatientState.aiInsights.forEach((insight, idx) => {
            const insightItem = document.createElement('div');
            insightItem.className = 'insight-item';
            insightItem.style.animationDelay = `${idx * 0.1}s`;
            insightItem.textContent = insight;
            DOM.insightStream.appendChild(insightItem);
        });
        
        previousValues.insights = currentInsights;
    }
}

function updateRiskMetersIfChanged() {
    const cardiacRatio = (currentPatientState.heartRate / 160) * 100;
    const strokeRatio = (currentPatientState.systolic / 200) * 100;
    const diabetesRatio = (currentPatientState.diabetes / 350) * 100;
    
    DOM.cardiacRiskMeter.style.setProperty('--percent', Math.min(100, cardiacRatio));
    DOM.strokeRiskMeter.style.setProperty('--percent', Math.min(100, strokeRatio));
    DOM.diabetesRiskMeter.style.setProperty('--percent', Math.min(100, diabetesRatio));
}

function updateEmergencyDisplayIfChanged() {
    const emergencyActive = currentPatientState.emergencyActive;
    const emergencyAcknowledged = currentPatientState.emergencyAcknowledged;
    
    if (emergencyActive && !emergencyAcknowledged) {
        // Full emergency mode - show popup
        DOM.criticalPopup.classList.remove('hidden');
        DOM.emergencyCard.classList.add('emergency-active');
        DOM.connectivityCard.classList.add('emergency-active');
        DOM.emergencyWarning.textContent = '⚠ EMERGENCY ACTIVE';
        DOM.emergencyWarning.style.color = 'var(--danger)';
        DOM.familyAlert.textContent = `🚨 Emergency Alert Sent to ${currentPatient.emergencyContact}`;
        DOM.familyAlert.classList.add('active');
    } else if (emergencyActive && emergencyAcknowledged) {
        // Monitoring mode - popup hidden, emergency tracking visible
        DOM.criticalPopup.classList.add('hidden');
        DOM.emergencyCard.classList.add('emergency-active');
        DOM.connectivityCard.classList.add('emergency-active');
        DOM.emergencyWarning.textContent = '👁 MONITORING MODE';
        DOM.emergencyWarning.style.color = 'var(--warning)';
        DOM.familyAlert.textContent = `📊 Patient Under Observation - ${currentPatientState.patientStatus}`;
        DOM.familyAlert.classList.add('active');
    } else {
        // Normal mode
        DOM.criticalPopup.classList.add('hidden');
        DOM.emergencyCard.classList.remove('emergency-active');
        DOM.connectivityCard.classList.remove('emergency-active');
        DOM.emergencyWarning.textContent = 'All systems nominal';
        DOM.emergencyWarning.style.color = 'var(--success)';
        DOM.familyAlert.textContent = 'No alerts sent yet.';
        DOM.familyAlert.classList.remove('active');
    }
}

function updatePatientStatusDisplay() {
    if (previousValues.patientStatus !== currentPatientState.patientStatus) {
        // Update patient status badge if you have one
        previousValues.patientStatus = currentPatientState.patientStatus;
    }
}

function updateEmergencyStageDisplay() {
    if (previousValues.emergencyStage !== currentPatientState.emergencyStage) {
        // Update emergency stage timeline if visible
        previousValues.emergencyStage = currentPatientState.emergencyStage;
    }
}

function updateAmbulanceTracking() {
    if (currentPatientState.ambulanceDispatched) {
        const eta = Math.ceil(currentPatientState.ambulanceETA);
        if (previousValues.ambulanceETA !== eta) {
            DOM.ambulanceStatus.textContent = currentPatientState.ambulanceStatus;
            DOM.hospitalEta.textContent = `${eta} min`;
            DOM.hospitalHistory.textContent = currentPatientState.emergencyCaseId || 'Emergency in progress';
            previousValues.ambulanceETA = eta;
        }
    }
}

function updateMedicineProgress() {
    const now = new Date();
    const nextDoseTime = calculateNextDoseTime(now);
    DOM.medNextDose.textContent = nextDoseTime;
    
    const progress = calculateMedicineProgress();
    DOM.medProgress.style.width = progress + '%';
}

function calculateNextDoseTime(now) {
    if (!currentPatient || !currentPatient.medicines) return '00:00:00';
    
    const medicines = currentPatient.medicines;
    const times = medicines.map(m => {
        const [h, min] = m.time.split(':');
        return new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min);
    });
    
    let nextMedicine = times.find(t => t > now);
    if (!nextMedicine) {
        nextMedicine = times[0];
        nextMedicine.setDate(nextMedicine.getDate() + 1);
    }
    
    const diff = nextMedicine - now;
    const hours = Math.floor(diff / 3600000);
    const mins = Math.floor((diff % 3600000) / 60000);
    const secs = Math.floor((diff % 60000) / 1000);
    
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function calculateMedicineProgress() {
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const dayElapsed = now - dayStart;
    const dayTotal = dayEnd - dayStart;
    return (dayElapsed / dayTotal) * 100;
}

// ==================== CHART INITIALIZATION ====================

function initCharts() {
    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        animation: false, // Disable animations for stability
        plugins: {
            legend: { display: false }
        },
        scales: {
            y: { 
                beginAtZero: true,
                grid: { color: 'rgba(255, 255, 255, 0.05)' }
            },
            x: {
                grid: { color: 'rgba(255, 255, 255, 0.05)' }
            }
        }
    };
    
    const heartCtx = document.getElementById('heart-chart').getContext('2d');
    window.heartChart = new Chart(heartCtx, {
        type: 'line',
        data: {
            labels: Array.from({length: 12}, (_, i) => i+1),
            datasets: [{
                label: 'Heart Rate',
                data: [70, 72, 75, 78, 80, 82, 80, 78, 76, 74, 72, 70],
                borderColor: '#ff6b6b',
                backgroundColor: 'rgba(255, 107, 107, 0.1)',
                tension: 0.4
            }]
        },
        options: chartOptions
    });
    
    const oxygenCtx = document.getElementById('oxygen-chart').getContext('2d');
    window.oxygenChart = new Chart(oxygenCtx, {
        type: 'line',
        data: {
            labels: Array.from({length: 12}, (_, i) => i+1),
            datasets: [{
                label: 'Oxygen Level',
                data: [96, 97, 98, 98, 97, 96, 97, 98, 99, 98, 97, 96],
                borderColor: '#00d4ff',
                backgroundColor: 'rgba(0, 212, 255, 0.1)',
                tension: 0.4
            }]
        },
        options: chartOptions
    });
    
    const complianceCtx = document.getElementById('compliance-chart').getContext('2d');
    window.complianceChart = new Chart(complianceCtx, {
        type: 'line',
        data: {
            labels: Array.from({length: 12}, (_, i) => i+1),
            datasets: [{
                label: 'Medicine Compliance',
                data: [92, 92, 93, 94, 94, 93, 92, 91, 90, 89, 88, 87],
                borderColor: '#00ff88',
                backgroundColor: 'rgba(0, 255, 136, 0.1)',
                tension: 0.4
            }]
        },
        options: chartOptions
    });
    
    const riskCtx = document.getElementById('risk-chart').getContext('2d');
    window.riskChart = new Chart(riskCtx, {
        type: 'bar',
        data: {
            labels: Array.from({length: 12}, (_, i) => i+1),
            datasets: [{
                label: 'Risk Score',
                data: [12, 14, 16, 15, 18, 22, 19, 15, 12, 14, 16, 18],
                backgroundColor: '#ff00ff'
            }]
        },
        options: {
            ...chartOptions,
            scales: {
                ...chartOptions.scales,
                y: { ...chartOptions.scales.y, max: 100 }
            }
        }
    });
}

function resetDashboard() {
    if (window.heartChart) window.heartChart.data.labels = Array.from({length: 12}, (_, i) => i+1);
    if (window.oxygenChart) window.oxygenChart.data.labels = Array.from({length: 12}, (_, i) => i+1);
    if (window.complianceChart) window.complianceChart.data.labels = Array.from({length: 12}, (_, i) => i+1);
    if (window.riskChart) window.riskChart.data.labels = Array.from({length: 12}, (_, i) => i+1);
    
    DOM.insightStream.innerHTML = '';
    
    // Reset previous values
    Object.keys(previousValues).forEach(key => previousValues[key] = null);
}

// ==================== EVENT LISTENERS ====================

function setupEventListeners() {
    document.getElementById('theme-toggle').addEventListener('click', toggleTheme);
    
    // Demo controls
    document.getElementById('btn-heart-attack').addEventListener('click', simulateHeartAttack);
    document.getElementById('btn-stroke-risk').addEventListener('click', triggerStrokeRisk);
    document.getElementById('btn-miss-medicine').addEventListener('click', missMedicine);
    document.getElementById('btn-recover').addEventListener('click', recoverPatient);
    document.getElementById('btn-emergency-call').addEventListener('click', sendEmergencyAlert);
    
    // EmailJS emergency alert (optional - requires setup)
    // Uncomment and configure after setting up EmailJS account
    // initEmailJS();
    
    // Emergency popup acknowledge button
    document.getElementById('popup-dismiss').addEventListener('click', () => {
        acknowledgeEmergency();
    });
    
    // Emergency popup cancel button
    document.getElementById('popup-cancel').addEventListener('click', () => {
        cancelEmergency();
    });
}

// ==================== EMERGENCY MANAGEMENT ====================

function acknowledgeEmergency() {
    if (!currentPatientState.emergencyActive) return;
    
    currentPatientState.emergencyAcknowledged = true;
    currentPatientState.patientStatus = PATIENT_STATUS.UNDER_OBSERVATION;
    
    // Hide popup and update display
    DOM.criticalPopup.classList.add('hidden');
    
    // Log acknowledgment
    addToHealthTimeline('Emergency Acknowledged', 'Medical team notified and monitoring active', 'warning');
    addToEmergencyLog('Emergency acknowledged', 'Patient condition acknowledged by healthcare provider');
    
    // Continue with monitoring
    speak('Emergency acknowledged. Patient monitoring continues.');
    
    // Persist to shared storage
    jbPersistCurrentPatient('Emergency acknowledged. Patient under active monitoring.', 'monitoring');
}

function cancelEmergency() {
    if (!currentPatientState.emergencyActive) return;
    
    // Set cancel timestamp to prevent immediate re-triggering
    currentPatientState.emergencyCancelledAt = Date.now();
    
    // Cancel the emergency completely
    currentPatientState.emergencyActive = false;
    currentPatientState.emergencyAcknowledged = false;
    currentPatientState.patientStatus = PATIENT_STATUS.STABLE;
    currentPatientState.emergencyStage = 0;
    currentPatientState.riskScore = 15; // Reset to low risk
    currentPatientState.riskState = 'SAFE';
    
    // Stabilize vitals to normal ranges
    currentPatientState.heartRate = 78;
    currentPatientState.oxygen = 97;
    currentPatientState.systolic = 120;
    currentPatientState.diastolic = 80;
    currentPatientState.diabetes = 110;
    
    // Hide popup and reset display
    DOM.criticalPopup.classList.add('hidden');
    document.body.classList.remove('emergency');
    
    // Clear any emergency intervals
    if (emergencyStageInterval) {
        clearInterval(emergencyStageInterval);
        emergencyStageInterval = null;
    }
    if (ambulanceTrackingInterval) {
        clearInterval(ambulanceTrackingInterval);
        ambulanceTrackingInterval = null;
    }
    
    // Reset ambulance status
    currentPatientState.ambulanceDispatched = false;
    currentPatientState.ambulanceETA = 0;
    currentPatientState.ambulanceStatus = 'Standby';
    
    // Log cancellation
    addToHealthTimeline('Emergency Cancelled', 'Alert cancelled by healthcare provider', 'info');
    addToEmergencyLog('Emergency cancelled', 'False alarm - alert cancelled');
    
    // Provide feedback
    speak('Emergency alert cancelled. System returning to normal monitoring.');
    
    // Persist to shared storage - this is critical
    jbPersistCurrentPatient('Emergency alert cancelled by provider.', 'normal');
}

// ==================== THEME MANAGEMENT ====================

function setTheme(theme) {
    const toggle = document.getElementById('theme-toggle');
    
    if (theme === 'light') {
        document.body.classList.add('light-mode');
        toggle.textContent = 'Dark Mode';
    } else {
        document.body.classList.remove('light-mode');
        toggle.textContent = 'Light Mode';
    }
    
    localStorage.setItem('jb-theme', theme);
}

function toggleTheme() {
    const currentTheme = localStorage.getItem('jb-theme') || 'dark';
    setTheme(currentTheme === 'dark' ? 'light' : 'dark');
}

// ==================== UTILITIES ====================

function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString('en-IN', { 
        hour: '2-digit', 
        minute: '2-digit', 
        second: '2-digit',
        hour12: false 
    });
    document.getElementById('dashboard-clock').textContent = time;
}

// ==================== DOCTOR PORTAL SYNC ====================

function triggerEmergencyFromDoctor() {
    console.log('Emergency triggered by doctor portal');
    currentPatientState.emergencyActive = true;
    currentPatientState.emergencyAcknowledged = false;
    currentPatientState.patientStatus = 'Critical Condition';
    currentPatientState.emergencyStage = 1;
    sendEmailAlert();
}

function clearEmergencyFromDoctor() {
    console.log('Emergency cleared by doctor portal');
    currentPatientState.emergencyActive = false;
    currentPatientState.emergencyAcknowledged = false;
    currentPatientState.patientStatus = 'Stable';
    currentPatientState.emergencyStage = 0;
}

// ==================== EMAIL ALERT SYSTEM (EmailJS) ====================
// To use EmailJS:
// 1. Sign up at https://www.emailjs.com/
// 2. Create email service and template
// 3. Replace YOUR_SERVICE_ID, YOUR_TEMPLATE_ID, YOUR_PUBLIC_KEY
// 4. Uncomment initEmailJS() in setupEventListeners()

function initEmailJS() {
    // Initialize EmailJS with your public key
    // emailjs.init('YOUR_PUBLIC_KEY');
}

function sendEmailAlert() {
    if (!currentPatient) return;
    
    console.log('📧 Emergency email alert triggered');
    console.log(`Patient: ${currentPatient.name}`);
    console.log(`Emergency Contact: ${currentPatient.emergencyContact}`);
    console.log(`Heart Rate: ${Math.round(currentPatientState.heartRate)} bpm`);
    console.log(`Oxygen: ${Math.round(currentPatientState.oxygen)}%`);
    console.log(`Risk Level: ${currentPatientState.riskState}`);
    
    // EmailJS send function (uncomment after setup)
    /*
    const templateParams = {
        patient_name: currentPatient.name,
        patient_id: currentPatient.id,
        emergency_contact: currentPatient.emergencyContact,
        heart_rate: Math.round(currentPatientState.heartRate),
        oxygen_level: Math.round(currentPatientState.oxygen),
        blood_pressure: `${Math.round(currentPatientState.systolic)}/${Math.round(currentPatientState.diastolic)}`,
        risk_level: currentPatientState.riskState,
        hospital: currentPatient.hospitalAssigned?.name || 'Not assigned',
        timestamp: new Date().toLocaleString('en-IN')
    };
    
    emailjs.send('YOUR_SERVICE_ID', 'YOUR_TEMPLATE_ID', templateParams)
        .then((response) => {
            console.log('✅ Emergency email sent successfully', response.status, response.text);
            alert('Emergency email sent to family!');
        }, (error) => {
            console.error('❌ Failed to send email', error);
        });
    */
    
    // Simulation message
    setTimeout(() => {
        alert(`📧 Emergency Email Sent!\n\nTo: ${currentPatient.emergencyContact}\nPatient: ${currentPatient.name}\nStatus: ${currentPatientState.riskState}\n\n(EmailJS integration ready - see script.js for setup)`);
    }, 500);
}

// ==================== FINAL CROSS-FOLDER SYNCHRONIZATION BRIDGE ====================
// Synchronizes JeevanBandh-AI with JeevanBandh- doc domain through g1_patients/localStorage.
const JBAI_SYNC_KEY = 'g1_patients';
const JBAI_UPDATE_KEY = 'g1_last_update';
let jbLastPersistAt = 0;

function jbLoadSharedPatients() {
    try {
        const data = localStorage.getItem(JBAI_SYNC_KEY);
        return data ? JSON.parse(data) : [];
    } catch (error) {
        console.error('Unable to read shared patients', error);
        return [];
    }
}

function jbSaveSharedPatients(patients) {
    localStorage.setItem(JBAI_SYNC_KEY, JSON.stringify(patients));
    localStorage.setItem(JBAI_UPDATE_KEY, Date.now().toString());
}

function jbRiskFromState() {
    if (!currentPatientState) return 'safe';
    if (currentPatientState.riskState === 'CRITICAL' || currentPatientState.emergencyActive) return 'critical';
    if (currentPatientState.riskState === 'WARNING' || currentPatientState.medicineCompliance < 82) return 'warning';
    return 'safe';
}

function jbStatusFromState(preferredStatus) {
    if (preferredStatus) return preferredStatus;
    if (currentPatientState.emergencyActive && !currentPatientState.emergencyAcknowledged) return 'emergency';
    if (currentPatientState.emergencyActive && currentPatientState.emergencyAcknowledged) return 'monitoring';
    if (currentPatientState.isStabilizing) return 'recovering';
    return jbRiskFromState() === 'safe' ? 'normal' : 'monitoring';
}

function jbWorkflow(stageText) {
    const logs = currentPatient?.emergencyWorkflow?.logs || [];
    const nextLogs = logs.slice(-7);
    nextLogs.push({ time: new Date().toLocaleTimeString(), text: stageText });
    return {
        ...(currentPatient?.emergencyWorkflow || {}),
        stage: stageText,
        startedAt: currentPatientState.emergencyStartTime ? new Date(currentPatientState.emergencyStartTime).getTime() : Date.now(),
        ambulanceEta: currentPatientState.ambulanceDispatched ? Math.max(0, Math.ceil(currentPatientState.ambulanceETA || 0)) : null,
        distanceKm: currentPatientState.ambulanceDispatched ? 2.8 : 0,
        confidence: Math.min(96, Math.max(28, Math.round((currentPatientState.riskScore || 0) + 14))),
        logs: nextLogs
    };
}

function jbPersistCurrentPatient(reason, preferredStatus) {
    if (!currentPatient || !currentPatientState) return;
    const now = Date.now();
    if (now - jbLastPersistAt < 500 && !preferredStatus) return;
    jbLastPersistAt = now;

    const patients = jbLoadSharedPatients();
    const index = patients.findIndex(patient => patient.id === currentPatient.id);
    if (index === -1) return;

    const previous = patients[index];
    const status = jbStatusFromState(preferredStatus);
    const workflow = jbWorkflow(reason || 'JeevanBandh-AI telemetry synchronized.');

    patients[index] = {
        ...previous,
        name: currentPatient.name,
        age: currentPatient.age,
        gender: currentPatient.gender,
        bloodGroup: currentPatient.bloodGroup,
        phone: currentPatient.phone,
        emergencyContact: currentPatient.emergencyContact,
        assignedDoctor: currentPatient.assignedDoctor || previous.assignedDoctor || 'JeevanBand Care Team',
        hospital: currentPatient.assignedHospital || previous.hospital,
        assignedHospital: currentPatient.assignedHospital || previous.assignedHospital || previous.hospital,
        lastHospitalVisit: currentPatient.lastVisit || previous.lastHospitalVisit,
        diseases: Array.isArray(currentPatient.chronicDiseases) ? currentPatient.chronicDiseases.join(', ') : previous.diseases,
        medicines: Array.isArray(currentPatient.medicines)
            ? currentPatient.medicines.map(medicine => `${medicine.name} (${medicine.time})`).join(', ')
            : previous.medicines,
        medicinesList: currentPatient.medicines,
        chronicDiseases: currentPatient.chronicDiseases,
        medicalHistory: currentPatient.medicalHistory,
        medicineCompliance: Math.round(currentPatientState.medicineCompliance || previous.medicineCompliance || 90),
        vitals: {
            heartRate: Math.round(currentPatientState.heartRate || previous.vitals?.heartRate || 78),
            oxygen: Math.round(currentPatientState.oxygen || previous.vitals?.oxygen || 97),
            bpSys: Math.round(currentPatientState.systolic || previous.vitals?.bpSys || 122),
            bpDia: Math.round(currentPatientState.diastolic || previous.vitals?.bpDia || 80),
            diabetes: Math.round(currentPatientState.diabetes || previous.vitals?.diabetes || 110)
        },
        riskLevel: jbRiskFromState(),
        status,
        doctorNotes: reason || previous.doctorNotes || '',
        emergencyWorkflow: workflow,
        lastUpdated: Date.now()
    };

    jbSaveSharedPatients(patients);
}

const jbOriginalSyncPatientState = syncPatientState;
syncPatientState = function(updatedPatient) {
    jbOriginalSyncPatientState(updatedPatient);
    if (!currentPatientState || !updatedPatient) return;

    if (updatedPatient.status === 'emergency' && !currentPatientState.emergencyActive) {
        triggerEmergencyFromDoctor();
    } else if (['monitoring', 'recovering'].includes(updatedPatient.status)) {
        currentPatientState.emergencyActive = true;
        currentPatientState.emergencyAcknowledged = true;
        currentPatientState.patientStatus = updatedPatient.status === 'recovering' ? 'Recovering' : 'Under Observation';
        currentPatientState.emergencyStage = 5;
    } else if (['normal', 'stabilized'].includes(updatedPatient.status)) {
        clearEmergencyFromDoctor();
    }

    if (updatedPatient.emergencyWorkflow) {
        currentPatient.emergencyWorkflow = updatedPatient.emergencyWorkflow;
        if (updatedPatient.emergencyWorkflow.ambulanceEta !== null && updatedPatient.emergencyWorkflow.ambulanceEta !== undefined) {
            currentPatientState.ambulanceDispatched = true;
            currentPatientState.ambulanceETA = updatedPatient.emergencyWorkflow.ambulanceEta;
            currentPatientState.ambulanceStatus = updatedPatient.emergencyWorkflow.stage || 'En Route';
        }
    }
};

const jbOriginalLoadPatient = loadPatient;
loadPatient = function(patientData) {
    jbOriginalLoadPatient(patientData);
    jbPersistCurrentPatient('JeevanBandh-AI patient view opened.', patientData.status === 'emergency' ? 'monitoring' : undefined);
};

function jbWrapAction(name, reason, status) {
    const original = window[name] || globalThis[name];
    if (typeof original !== 'function') return;
    globalThis[name] = function(...args) {
        const result = original.apply(this, args);
        jbPersistCurrentPatient(reason, status);
        return result;
    };
}

jbWrapAction('simulateHeartAttack', 'JeevanBandh-AI simulated cardiac emergency.', 'emergency');
jbWrapAction('triggerStrokeRisk', 'JeevanBandh-AI simulated stroke risk escalation.', 'monitoring');
jbWrapAction('missMedicine', 'JeevanBandh-AI recorded a missed medicine dose.', 'monitoring');
jbWrapAction('recoverPatient', 'JeevanBandh-AI started patient recovery tracking.', 'recovering');
jbWrapAction('sendEmergencyAlert', 'JeevanBandh-AI emergency call activated.', 'emergency');
jbWrapAction('acknowledgeEmergency', 'JeevanBandh-AI emergency acknowledged; monitoring continues.', 'monitoring');

setInterval(() => {
    if (currentPatient && currentPatientState) {
        jbPersistCurrentPatient('JeevanBandh-AI live telemetry heartbeat.');
    }
}, 6000);

// ==================== FINAL PREMIUM SHOWCASE UI LAYER ====================
// This layer reads existing runtime state only. It does not change the g1_patients sync contract.
const jbPremium = {
    lastChartPaint: 0,
    metricEls: {},
    tabsReady: false
};

function jbPremiumById(id) {
    return document.getElementById(id);
}

function jbPremiumClamp(value, min, max) {
    return Math.max(min, Math.min(max, Number(value) || 0));
}

function jbPremiumSetText(id, value) {
    const el = jbPremium.metricEls[id] || jbPremiumById(id);
    if (!el) return;
    jbPremium.metricEls[id] = el;
    if (el.textContent !== String(value)) el.textContent = value;
}

function jbPremiumRiskClass(score) {
    if (score >= 70) return 'critical';
    if (score >= 42) return 'warning';
    return 'safe';
}

function jbPremiumSetupTabs() {
    if (jbPremium.tabsReady) return;
    const tabs = document.querySelectorAll('.showcase-tab');
    if (!tabs.length) return;
    jbPremium.tabsReady = true;
    document.body.dataset.showcaseView = 'overview';
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const view = tab.dataset.view || 'overview';
            document.body.dataset.showcaseView = view;
            tabs.forEach(item => item.classList.toggle('active', item === tab));
            if (view === 'resources') jbPremiumById('healthcare-resources')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            if (view === 'emergency') jbPremiumById('emergency-card')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            if (view === 'analytics') jbPremiumById('advanced-analytics')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        });
    });
}

function jbPremiumRender() {
    if (!currentPatient || !currentPatientState || !currentPatientState.chartHistory) return;

    const riskScore = jbPremiumClamp(currentPatientState.riskScore, 0, 100);
    const stability = jbPremiumClamp(100 - riskScore + Math.round((currentPatientState.medicineCompliance || 0) / 12), 0, 100);
    const emergencyProbability = jbPremiumClamp(Math.round(riskScore * 0.82 + (currentPatientState.emergencyActive ? 18 : 0)), 0, 99);
    const eta = currentPatientState.ambulanceDispatched ? `${Math.ceil(currentPatientState.ambulanceETA || 0)} min` : 'Standby';
    const careMode = currentPatientState.patientStatus || currentPatientState.riskState || 'Stable';

    jbPremiumSetText('premium-stability-score', `${stability}%`);
    jbPremiumSetText('premium-emergency-probability', `${emergencyProbability}%`);
    jbPremiumSetText('premium-response-eta', eta);
    jbPremiumSetText('premium-care-mode', careMode);
    jbPremiumSetText('breathing-rate', Math.round(jbPremiumClamp(12 + (100 - (currentPatientState.oxygen || 96)) * 0.7 + riskScore / 18, 10, 32)));
    jbPremiumSetText('glucose-level', Math.round(currentPatientState.diabetes || 110));

    const hrv = jbPremiumClamp(Math.round(82 - riskScore * 0.48 + Math.sin(Date.now() / 2400) * 3), 24, 92);
    const oxygenVariability = jbPremiumClamp(Math.round((100 - (currentPatientState.oxygen || 97)) * 1.2), 1, 24);
    const bpLoad = jbPremiumClamp(Math.round(((currentPatientState.systolic || 120) - 110) * 0.7 + ((currentPatientState.diastolic || 80) - 70) * 0.5), 0, 100);
    const recovery = currentPatientState.isStabilizing ? jbPremiumClamp(currentPatientState.stabilizationProgress || 0, 0, 100) : jbPremiumClamp(100 - riskScore, 8, 98);

    jbPremiumSetText('metric-hrv', `${hrv} ms`);
    jbPremiumSetText('metric-o2v', `${oxygenVariability}%`);
    jbPremiumSetText('metric-bpload', bpLoad);
    jbPremiumSetText('metric-recovery', `${Math.round(recovery)}%`);

    const summary = currentPatientState.emergencyActive
        ? `Emergency intelligence active. ${currentPatientState.ambulanceStatus || 'Response team standby'}; AI confidence ${Math.min(96, riskScore + 14)}%.`
        : riskScore >= 45
            ? 'Elevated anomaly pattern detected. AI recommends continued observation and medicine verification.'
            : 'Vitals stable. Preventive monitoring, medication adherence, and hospital sync are operating normally.';
    jbPremiumSetText('ai-summary', summary);

    const heat = [
        ['heat-cardiac', currentPatientState.cardiacRisk || riskScore],
        ['heat-oxygen', 100 - (currentPatientState.oxygen || 97)],
        ['heat-bp', bpLoad],
        ['heat-medicine', 100 - (currentPatientState.medicineCompliance || 90)]
    ];
    heat.forEach(([id, score]) => {
        const el = jbPremiumById(id);
        if (!el) return;
        el.classList.remove('safe', 'warning', 'critical');
        el.classList.add(jbPremiumRiskClass(score));
    });

    document.querySelectorAll('#emergency-timeline span').forEach(item => {
        const stage = Number(item.dataset.stage || 0);
        item.classList.toggle('active', stage <= (currentPatientState.emergencyStage || 0));
    });

    const ecg = jbPremiumById('ecg-display');
    if (ecg) {
        ecg.classList.toggle('ecg-critical', currentPatientState.riskState === 'CRITICAL' || currentPatientState.emergencyActive);
        ecg.classList.toggle('ecg-warning', currentPatientState.riskState === 'WARNING');
        ecg.classList.toggle('ecg-normal', currentPatientState.riskState === 'SAFE' && !currentPatientState.emergencyActive);
    }
}

// Throttle Chart.js painting. The simulation still runs every frame, but charts repaint smoothly once per second.
if (typeof updateChartsIfChanged === 'function') {
    const jbPremiumOriginalUpdateChartsIfChanged = updateChartsIfChanged;
    updateChartsIfChanged = function() {
        const now = Date.now();
        if (now - jbPremium.lastChartPaint < 950) return;
        jbPremium.lastChartPaint = now;
        jbPremiumOriginalUpdateChartsIfChanged();
        if (window.riskChart && currentPatientState) {
            const riskLine = currentPatientState.chartHistory.heart.map((_, index) => {
                const heart = currentPatientState.chartHistory.heart[index] || 78;
                const oxygen = currentPatientState.chartHistory.oxygen[index] || 97;
                const compliance = currentPatientState.chartHistory.compliance[index] || 90;
                return jbPremiumClamp(Math.round((heart - 60) * 0.45 + (100 - oxygen) * 1.2 + (100 - compliance) * 0.35), 0, 100);
            });
            window.riskChart.data.datasets[0].data = riskLine;
            window.riskChart.update('none');
        }
    };
}

window.addEventListener('DOMContentLoaded', () => {
    jbPremiumSetupTabs();
    setInterval(jbPremiumRender, 900);
});
// ==================== FINAL STABILITY + MEDICAL PROFILE OPTIMIZATION ====================
// Additive command-center layer. It reads existing patient state and g1_patients data without replacing stable systems.
(function () {
    const SYNC_KEY = 'g1_patients';
    const UPDATE_KEY = 'g1_last_update';
    const state = { lastPatientId: '', lastSignature: '', feedIndex: 0 };

    window.addEventListener('DOMContentLoaded', () => {
        injectFinalCommandPanels();
        bindFinalCollapsibles();
        renderFinalCommandCenter();
        setInterval(renderFinalCommandCenter, 1200);
        window.addEventListener('storage', event => {
            if (event.key === SYNC_KEY || event.key === UPDATE_KEY) renderFinalCommandCenter(true);
        });
    });

    function injectFinalCommandPanels() {
        const centerPanel = document.querySelector('.center-panel');
        if (!centerPanel || document.getElementById('jb-final-profile-summary')) return;

        const profile = document.createElement('div');
        profile.className = 'glass-card jb-final-profile-summary';
        profile.id = 'jb-final-profile-summary';
        profile.innerHTML = `
            <div class="section-header"><span>Medical Profile Summary</span><span class="small-label">Doctor synchronized record</span></div>
            <div class="jb-profile-summary-grid" id="jb-profile-summary-grid"></div>`;

        const biomed = document.createElement('div');
        biomed.className = 'glass-card jb-final-biomed-panel';
        biomed.id = 'jb-final-biomed-panel';
        biomed.innerHTML = `
            <div class="section-header"><span>Biomedical Risk Radar</span><span class="small-label">AI predictive analytics</span></div>
            <div class="jb-biomed-grid" id="jb-biomed-grid"></div>`;

        const feed = document.createElement('div');
        feed.className = 'glass-card jb-final-activity-feed';
        feed.id = 'jb-final-activity-feed';
        feed.innerHTML = `
            <div class="section-header"><span>Live Healthcare Activity Feed</span><span class="small-label">Emergency workflow trace</span></div>
            <div class="jb-feed-grid" id="jb-feed-grid"></div>`;

        const analytics = document.getElementById('advanced-analytics');
        if (analytics) analytics.insertAdjacentElement('afterend', biomed);
        const aiCard = document.querySelector('.ai-card');
        if (aiCard) aiCard.insertAdjacentElement('afterend', profile);
        const emergency = document.getElementById('emergency-card');
        if (emergency) emergency.insertAdjacentElement('afterend', feed);
    }

    function bindFinalCollapsibles() {
        document.querySelectorAll('.glass-card .section-header').forEach(header => {
            const card = header.closest('.glass-card');
            if (!card || header.querySelector('.jb-collapse-toggle')) return;
            const button = document.createElement('button');
            button.className = 'jb-collapse-toggle';
            button.type = 'button';
            button.textContent = 'Collapse';
            button.addEventListener('click', () => {
                card.classList.toggle('jb-collapsed');
                button.textContent = card.classList.contains('jb-collapsed') ? 'Expand' : 'Collapse';
            });
            header.appendChild(button);
        });
    }

    function renderFinalCommandCenter(force = false) {
        const patient = getFinalPatient();
        const patientState = window.currentPatientState || {};
        if (!patient?.id) return;

        const signature = JSON.stringify({ id: patient.id, status: patient.status, risk: patient.riskLevel, vitals: patient.vitals, notes: patient.doctorNotes, profile: patient.medicalProfile, score: patientState.riskScore });
        if (!force && signature === state.lastSignature) return;
        state.lastSignature = signature;

        renderMedicalProfile(patient, patientState);
        renderBiomed(patient, patientState);
        renderActivity(patient, patientState);
        document.body.classList.toggle('jb-emergency-focus', patient.status === 'emergency' || patientState.emergencyActive);
    }

    function renderMedicalProfile(patient, patientState) {
        const grid = document.getElementById('jb-profile-summary-grid');
        if (!grid) return;
        const profile = patient.medicalProfile || {};
        const chronic = profile.chronicDetails || asText(patient.chronicDiseases || patient.diseases, 'Routine elderly monitoring');
        const overview = profile.background || patient.medicalHistory || patient.doctorNotes || 'No detailed clinical background recorded yet.';
        grid.innerHTML = [
            cell('Health overview', overview, 'wide'),
            cell('Treatment status', profile.treatmentSummary || patient.doctorNotes || patientState.patientStatus || 'Preventive monitoring active'),
            cell('Assigned doctor', patient.assignedDoctor || 'JeevanBandh Care Team'),
            cell('Assigned hospital', patient.assignedHospital || patient.hospital || 'Network hospital pending'),
            cell('Insurance status', profile.insuranceInfo || patient.insuranceInfo || 'Verification pending'),
            cell('Chronic diseases', chronic, 'wide'),
            cell('Lifestyle factors', profile.lifestyle || 'Family-supported elderly care, medication adherence under observation'),
            cell('Doctor recommendations', profile.recommendations || 'Continue vitals monitoring and follow emergency escalation protocol.', 'wide'),
            cell('Recovery progress', `${Math.max(8, Math.round(100 - Number(patientState.riskScore || 22)))}% confidence`),
            cell('Risk assessment notes', profile.riskNotes || profile.emergencyObservations || patient.emergencyReason || 'No active escalation notes.', 'wide')
        ].join('');
    }

    function renderBiomed(patient, patientState) {
        const grid = document.getElementById('jb-biomed-grid');
        if (!grid) return;
        const v = patient.vitals || {};
        const risk = clamp(Number(patientState.riskScore ?? riskFromVitals(v, patient)), 0, 100);
        const oxygenVar = clamp(Math.round((100 - Number(patientState.oxygen || v.oxygen || 97)) * 1.45), 0, 35);
        const bpInstability = clamp(Math.round(Math.abs(Number(patientState.systolic || v.bpSys || 120) - 120) * 0.8 + Math.abs(Number(patientState.diastolic || v.bpDia || 80) - 80) * 0.65), 0, 100);
        const complianceRisk = clamp(100 - Number(patientState.medicineCompliance || patient.medicineCompliance || 90), 0, 100);
        const recovery = clamp(100 - risk + Number(patientState.medicineCompliance || patient.medicineCompliance || 90) / 12, 0, 100);
        const stress = clamp(Math.round(risk * 0.65 + bpInstability * 0.25 + oxygenVar), 0, 100);

        grid.innerHTML = [
            metric('Cardiovascular Risk Index', `${risk}%`, risk),
            metric('Oxygen Variability', `${oxygenVar}%`, oxygenVar * 3),
            metric('BP Instability Score', `${bpInstability}`, bpInstability),
            metric('Emergency Escalation Probability', `${Math.min(98, Math.round(risk * 0.84 + (patient.status === 'emergency' ? 18 : 0)))}%`, risk),
            metric('Recovery Confidence', `${Math.round(recovery)}%`, recovery),
            metric('AI Anomaly Detection Index', `${Math.round((risk + stress) / 2)}%`, (risk + stress) / 2),
            metric('Medicine Adherence', `${Math.round(100 - complianceRisk)}%`, 100 - complianceRisk),
            metric('Stress Score Analysis', `${stress}`, stress)
        ].join('');
    }

    function renderActivity(patient, patientState) {
        const grid = document.getElementById('jb-feed-grid');
        if (!grid) return;
        const workflowLogs = patient.emergencyWorkflow?.logs || [];
        const recentLogs = workflowLogs.slice(-2).map(log => `${log.time || 'Now'} - ${log.text || log.stage || 'Workflow updated'}`);
        const feed = [
            `Doctor sync ${localStorage.getItem(UPDATE_KEY) ? 'received' : 'standing by'} for ${patient.name}.`,
            `AI risk engine reading ${Math.round(patientState.riskScore || riskFromVitals(patient.vitals || {}, patient))}/100.`,
            patient.status === 'emergency' || patientState.emergencyActive ? 'Emergency workflow active: hospital, caretaker, and ambulance simulation armed.' : 'Preventive monitoring active: no emergency escalation currently required.',
            patient.doctorNotes ? `Doctor note: ${patient.doctorNotes}` : 'Doctor notes awaiting next clinical update.',
            ...recentLogs
        ].slice(0, 6);
        grid.innerHTML = feed.map((text, index) => `<div class="jb-feed-item ${index === 0 ? 'wide' : ''}"><span>${index === 0 ? 'Sync status' : 'Clinical event'}</span><strong>${escapeHtml(text)}</strong></div>`).join('');
    }

    function getFinalPatient() {
        if (window.currentPatient?.id) return window.currentPatient;
        try {
            const patients = JSON.parse(localStorage.getItem(SYNC_KEY) || '[]');
            const selected = localStorage.getItem('jb_active_patient');
            return patients.find(item => item.id === selected) || patients[0] || null;
        } catch { return null; }
    }

    function riskFromVitals(v, patient) {
        let score = 12;
        if ((v.heartRate || 75) > 110 || (v.heartRate || 75) < 55) score += 24;
        if ((v.oxygen || 98) < 92) score += 28;
        if ((v.bpSys || 120) > 160 || (v.bpDia || 80) > 100) score += 20;
        if ((v.diabetes || 110) > 220 || (v.diabetes || 110) < 70) score += 14;
        if ((patient.medicineCompliance || 90) < 75) score += 14;
        return clamp(score, 0, 100);
    }

    function metric(label, value, percent) {
        return `<div class="jb-biomed-cell" style="--meter:${clamp(percent, 4, 100)}%"><span>${label}</span><strong>${escapeHtml(value)}</strong></div>`;
    }

    function cell(label, value, extra = '') {
        return `<div class="jb-summary-cell ${extra}"><span>${label}</span><strong>${escapeHtml(asText(value, 'Not recorded'))}</strong></div>`;
    }

    function asText(value, fallback) {
        if (Array.isArray(value)) return value.join(', ') || fallback;
        return value || fallback;
    }

    function clamp(value, min, max) { return Math.min(max, Math.max(min, Number(value) || 0)); }
    function escapeHtml(value) {
        return String(value ?? '').replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char]));
    }
})();

// ==================== FINAL ALERT CANCEL + NORMALIZATION PATCH ====================
// Keeps JeevanBandh-AI and the doctor domain synchronized after a user cancels
// an alert. Cancellation now suppresses repeat popups and resets vitals to a
// safe range in the shared g1_patients record.
(function () {
    const SUPPRESS_KEY = 'jbh_alert_suppressed_until_v2';
    const NORMAL_VITALS = { heartRate: 78, oxygen: 98, bpSys: 120, bpDia: 80, systolic: 120, diastolic: 80, diabetes: 110 };
    const SUPPRESS_MS = 10 * 60 * 1000;

    function suppressCurrentPatient() {
        if (!currentPatient?.id) return;
        const map = readSuppressions();
        map[currentPatient.id] = Date.now() + SUPPRESS_MS;
        localStorage.setItem(SUPPRESS_KEY, JSON.stringify(map));
    }

    function isSuppressed(patientId = currentPatient?.id) {
        const map = readSuppressions();
        return Number(map[patientId] || 0) > Date.now();
    }

    function readSuppressions() {
        try { return JSON.parse(localStorage.getItem(SUPPRESS_KEY) || '{}'); } catch { return {}; }
    }

    function normalizeRuntimeState() {
        if (!currentPatientState) return;
        currentPatientState.emergencyCancelledAt = Date.now();
        currentPatientState.emergencyActive = false;
        currentPatientState.emergencyAcknowledged = false;
        currentPatientState.isStabilizing = false;
        currentPatientState.patientStatus = PATIENT_STATUS.STABLE;
        currentPatientState.emergencyStage = 0;
        currentPatientState.riskScore = 12;
        currentPatientState.riskState = 'SAFE';
        currentPatientState.riskDetail = 'Alert cancelled. Vitals normalized and routine monitoring resumed.';
        currentPatientState.heartRate = NORMAL_VITALS.heartRate;
        currentPatientState.oxygen = NORMAL_VITALS.oxygen;
        currentPatientState.systolic = NORMAL_VITALS.bpSys;
        currentPatientState.diastolic = NORMAL_VITALS.bpDia;
        currentPatientState.diabetes = NORMAL_VITALS.diabetes;
        currentPatientState.ambulanceDispatched = false;
        currentPatientState.ambulanceETA = 0;
        currentPatientState.ambulanceStatus = 'Standby';
        if (currentPatient) {
            currentPatient.status = 'normal';
            currentPatient.riskLevel = 'safe';
            currentPatient.vitals = { ...NORMAL_VITALS };
        }
    }

    function clearEmergencyTimersAndUi() {
        if (typeof emergencyStageInterval !== 'undefined' && emergencyStageInterval) {
            clearInterval(emergencyStageInterval);
            emergencyStageInterval = null;
        }
        if (typeof ambulanceTrackingInterval !== 'undefined' && ambulanceTrackingInterval) {
            clearInterval(ambulanceTrackingInterval);
            ambulanceTrackingInterval = null;
        }
        DOM?.criticalPopup?.classList.add('hidden');
        document.body.classList.remove('emergency');
        if (window.speechSynthesis) window.speechSynthesis.cancel();
        updateDashboard?.();
    }

    function persistNormalizedPatient(reason) {
        if (!currentPatient?.id) return;
        const patients = jbLoadSharedPatients();
        const index = patients.findIndex(patient => patient.id === currentPatient.id);
        if (index === -1) return;
        const previous = patients[index];
        const logs = (previous.emergencyWorkflow?.logs || []).slice(-8);
        logs.push({ time: new Date().toLocaleTimeString(), text: reason });
        patients[index] = {
            ...previous,
            status: 'normal',
            riskLevel: 'safe',
            vitals: { ...NORMAL_VITALS },
            doctorNotes: reason,
            emergencyReason: '',
            emergencyWorkflow: {
                ...(previous.emergencyWorkflow || {}),
                stage: 'Alert Archived',
                ambulanceEta: null,
                distanceKm: 0,
                confidence: 22,
                logs
            },
            lastUpdated: Date.now()
        };
        jbSaveSharedPatients(patients);
    }

    const originalCancelEmergency = globalThis.cancelEmergency;
    globalThis.cancelEmergency = cancelEmergency = function (...args) {
        suppressCurrentPatient();
        normalizeRuntimeState();
        clearEmergencyTimersAndUi();
        addToHealthTimeline?.('Emergency Cancelled', 'Alert cancelled and vitals normalized.', 'success');
        addToEmergencyLog?.('Emergency cancelled', 'Alert cancelled; shared patient record returned to normal vitals.');
        persistNormalizedPatient('JeevanBandh-AI alert cancelled; vitals normalized.');
        window.JBAlertSystem?.notify({
            type: 'SYSTEM',
            severity: 'system',
            patientId: currentPatient?.id || 'patient',
            patientName: currentPatient?.name || 'Patient',
            title: 'Alert cancelled and normalized',
            message: 'Emergency popup closed. Patient vitals are back to safe monitoring range.',
            source: 'JeevanBandh-AI',
            dedupeKey: `${currentPatient?.id || 'patient'}:ai-cancel-normalized`
        });
        speak?.('Alert cancelled. Patient vitals are now normal.');
        return typeof originalCancelEmergency === 'function' ? undefined : args;
    };

    const originalTriggerEmergency = globalThis.triggerEmergency;
    globalThis.triggerEmergency = triggerEmergency = function (...args) {
        if (isSuppressed()) return;
        return originalTriggerEmergency?.apply(this, args);
    };

    const originalTriggerFromDoctor = globalThis.triggerEmergencyFromDoctor;
    globalThis.triggerEmergencyFromDoctor = triggerEmergencyFromDoctor = function (...args) {
        if (isSuppressed()) {
            normalizeRuntimeState();
            clearEmergencyTimersAndUi();
            persistNormalizedPatient('Doctor sync emergency ignored because alert was cancelled locally.');
            return;
        }
        return originalTriggerFromDoctor?.apply(this, args);
    };

    const originalPersistCurrentPatient = globalThis.jbPersistCurrentPatient || jbPersistCurrentPatient;
    globalThis.jbPersistCurrentPatient = jbPersistCurrentPatient = function (reason, preferredStatus) {
        if (isSuppressed() && preferredStatus === 'emergency') {
            normalizeRuntimeState();
            return originalPersistCurrentPatient.call(this, reason || 'Emergency suppressed after cancellation.', 'normal');
        }
        return originalPersistCurrentPatient.call(this, reason, preferredStatus);
    };

    window.addEventListener('jbh:alert-normalized', event => {
        if (!currentPatient?.id || event.detail?.patientId !== currentPatient.id) return;
        suppressCurrentPatient();
        normalizeRuntimeState();
        clearEmergencyTimersAndUi();
        speak?.('Alert cancelled. Patient vitals are now normal.');
    });
})();
