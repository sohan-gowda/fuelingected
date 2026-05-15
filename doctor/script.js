// ==================== GLOBAL STATE ====================
let patients = [];
let selectedPatientId = null;
let isEditMode = false;
let vitalUpdateInterval = null;
let chartsInstance = { heart: null, oxygen: null, bp: null, diabetes: null };
let lastVitalSimTime = 0;

// Emergency workflow state management
let emergencyWorkflowState = {};

// ==================== INITIALIZATION ====================
window.addEventListener('DOMContentLoaded', () => {
    initializeSystem();
    setupEventListeners();
    startClock();
    loadPatients();
    renderPatientTable();
    updateStatistics();
});

// ==================== SYSTEM INITIALIZATION ====================
function initializeSystem() {
    // Initialize with default patients if localStorage is empty
    if (!localStorage.getItem('g1_patients')) {
        const defaultPatients = [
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
                doctorNotes: 'Patient stable. Continue current medication. Last checkup 2 weeks ago, vitals excellent.',
                medicineCompliance: 98,
                treatmentPlan: {
                    createdDate: '2024-05-01',
                    followUpDate: '2024-05-15',
                    priority: 'MEDIUM',
                    doctorNotes: 'Stable cardiac condition. Monitor BP weekly.'
                },
                lastUpdated: Date.now()
            },
            {
                id: 'JB-002',
                name: 'Rajesh Kumar',
                age: 68,
                gender: 'Male',
                bloodGroup: 'A+',
                phone: '+91 87654 32109',
                diseases: 'Type 2 Diabetes, Hypertension',
                medicines: 'Metformin 500mg (08:00, 20:00), Amlodipine 5mg (08:00)',
                emergencyContact: 'Son - Amit (+91 87654 32110)',
                hospital: 'Max Healthcare, Delhi',
                vitals: { heartRate: 82, oxygen: 94, bpSys: 142, bpDia: 88, diabetes: 145 },
                riskLevel: 'warning',
                status: 'normal',
                doctorNotes: 'Monitor blood sugar levels closely. Compliance good, continue current regimen.',
                medicineCompliance: 92,
                treatmentPlan: {
                    createdDate: '2024-04-28',
                    followUpDate: '2024-05-12',
                    priority: 'MEDIUM',
                    doctorNotes: 'Diabetes trending upward. Increase monitoring frequency.'
                },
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
                doctorNotes: 'HIGH RISK: Oxygen levels dropping critically. Immediate hospitalization in progress. ETA 6 minutes.',
                medicineCompliance: 85,
                treatmentPlan: {
                    createdDate: '2024-05-14',
                    followUpDate: '2024-05-14',
                    priority: 'CRITICAL',
                    doctorNotes: 'Emergency respiratory support initiated. ICU standby activated.'
                },
                lastUpdated: Date.now()
            },
            {
                id: 'JB-004',
                name: 'Suresh Patel',
                age: 70,
                gender: 'Male',
                bloodGroup: 'AB+',
                phone: '+91 65432 10987',
                diseases: 'Hypertension, Chronic Kidney Disease',
                medicines: 'Losartan 50mg (08:00), Furosemide 40mg (08:00)',
                emergencyContact: 'Wife - Sunita (+91 65432 10988)',
                hospital: 'AMRI Hospital, Kolkata',
                vitals: { heartRate: 76, oxygen: 97, bpSys: 138, bpDia: 82, diabetes: 105 },
                riskLevel: 'safe',
                status: 'normal',
                doctorNotes: 'Kidney function stable. Continue monitoring. Recent labs excellent.',
                medicineCompliance: 96,
                treatmentPlan: {
                    createdDate: '2024-04-30',
                    followUpDate: '2024-05-14',
                    priority: 'LOW',
                    doctorNotes: 'Stable renal function. Routine quarterly review.'
                },
                lastUpdated: Date.now()
            },
            {
                id: 'JB-005',
                name: 'Kamala Reddy',
                age: 69,
                gender: 'Female',
                bloodGroup: 'O-',
                phone: '+91 54321 09876',
                diseases: 'Type 2 Diabetes, Osteoporosis',
                medicines: 'Insulin Glargine (20:00), Calcium 500mg (08:00, 20:00)',
                emergencyContact: 'Son - Ravi (+91 54321 09877)',
                hospital: 'Care Hospital, Hyderabad',
                vitals: { heartRate: 80, oxygen: 95, bpSys: 130, bpDia: 80, diabetes: 160 },
                riskLevel: 'warning',
                status: 'monitoring',
                doctorNotes: 'Diabetes slightly elevated. Adjust insulin dosage. Continue calcium therapy.',
                medicineCompliance: 88,
                treatmentPlan: {
                    createdDate: '2024-05-07',
                    followUpDate: '2024-05-21',
                    priority: 'MEDIUM',
                    doctorNotes: 'Insulin dosage increased. Monitor glucose levels daily.'
                },
                lastUpdated: Date.now()
            }
        ];
        localStorage.setItem('g1_patients', JSON.stringify(defaultPatients));
    }
}

// ==================== EVENT LISTENERS ====================
function setupEventListeners() {
    // Search
    document.getElementById('search-input').addEventListener('input', handleSearch);
    
    // Add Patient
    document.getElementById('btn-add-patient').addEventListener('click', openAddPatientModal);
    
    // Edit/Delete Patient
    document.getElementById('btn-edit-patient').addEventListener('click', openEditPatientModal);
    document.getElementById('btn-delete-patient').addEventListener('click', deletePatient);
    
    // Update Vitals
    document.getElementById('btn-update-vitals').addEventListener('click', openVitalsModal);
    
    // Save Notes
    document.getElementById('btn-save-notes').addEventListener('click', saveDoctorNotes);
    
    // Emergency Controls
    document.getElementById('btn-trigger-emergency').addEventListener('click', triggerEmergency);
    document.getElementById('btn-clear-emergency').addEventListener('click', clearEmergency);
    
    // Modal Controls
    document.getElementById('modal-close').addEventListener('click', closePatientModal);
    document.getElementById('btn-cancel').addEventListener('click', closePatientModal);
    document.getElementById('patient-form').addEventListener('submit', handlePatientFormSubmit);
    
    document.getElementById('vitals-modal-close').addEventListener('click', closeVitalsModal);
    document.getElementById('btn-vitals-cancel').addEventListener('click', closeVitalsModal);
    document.getElementById('vitals-form').addEventListener('submit', handleVitalsFormSubmit);
    
    // Listen for localStorage changes from patient portal
    window.addEventListener('storage', (e) => {
        if (e.key === 'g1_patients') {
            loadPatients();
            renderPatientTable();
            updateStatistics();
            if (selectedPatientId) {
                displayPatientDetails(selectedPatientId);
            }
        }
    });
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
    document.getElementById('clock').textContent = `${hours}:${minutes}:${seconds}`;
}

// ==================== DATA MANAGEMENT ====================
function loadPatients() {
    const data = localStorage.getItem('g1_patients');
    patients = data ? JSON.parse(data) : [];
}

function savePatients() {
    localStorage.setItem('g1_patients', JSON.stringify(patients));
    localStorage.setItem('g1_last_update', Date.now().toString());
    console.log('✅ Doctor Portal: Saved', patients.length, 'patients to localStorage');
    console.log('🔄 Patient Portal will sync automatically');
}

function getPatientById(id) {
    return patients.find(p => p.id === id);
}

// ==================== SEARCH ====================
function handleSearch(e) {
    const query = e.target.value.toLowerCase();
    const filtered = patients.filter(p => 
        p.id.toLowerCase().includes(query) ||
        p.name.toLowerCase().includes(query) ||
        p.phone.includes(query)
    );
    renderPatientTable(filtered);
}

// ==================== PATIENT TABLE ====================
function renderPatientTable(patientList = patients) {
    const tbody = document.getElementById('patient-table-body');
    
    if (patientList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center; padding: 2rem; color: var(--text-secondary);">No patients found</td></tr>';
        return;
    }
    
    tbody.innerHTML = patientList.map(p => `
        <tr onclick="selectPatient('${p.id}')" class="${selectedPatientId === p.id ? 'selected' : ''}">
            <td>${p.id}</td>
            <td>${p.name}</td>
            <td>${p.age}</td>
            <td><span class="risk-badge ${p.riskLevel}">${p.riskLevel.toUpperCase()}</span></td>
            <td><span class="status-badge ${p.status}">${formatStatusLabel(p.status)}</span></td>
            <td>
                <button class="action-btn" onclick="event.stopPropagation(); selectAndEdit('${p.id}')">Edit</button>
            </td>
        </tr>
    `).join('');
}

function selectPatient(id) {
    selectedPatientId = id;
    renderPatientTable();
    displayPatientDetails(id);
}

function formatStatusLabel(status) {
    const labels = {
        normal: 'Normal',
        monitoring: 'Monitoring',
        warning: 'Warning',
        critical: 'Critical',
        emergency: 'Emergency',
        recovering: 'Recovering',
        stabilized: 'Stabilized'
    };
    return labels[status] || 'Normal';
}

function selectAndEdit(id) {
    selectPatient(id);
    openEditPatientModal();
}

// ==================== PATIENT DETAILS ====================
function displayPatientDetails(id) {
    const patient = getPatientById(id);
    if (!patient) return;
    
    document.getElementById('patient-details-view').style.display = 'none';
    document.getElementById('patient-details-content').style.display = 'block';
    
    // Profile
    document.getElementById('detail-id').textContent = patient.id;
    document.getElementById('detail-name').textContent = patient.name;
    document.getElementById('detail-age').textContent = patient.age;
    document.getElementById('detail-gender').textContent = patient.gender;
    document.getElementById('detail-blood').textContent = patient.bloodGroup;
    document.getElementById('detail-phone').textContent = patient.phone;
    
    // Vitals
    document.getElementById('detail-hr').textContent = patient.vitals.heartRate;
    document.getElementById('detail-oxygen').textContent = patient.vitals.oxygen;
    document.getElementById('detail-bp').textContent = `${patient.vitals.bpSys}/${patient.vitals.bpDia}`;
    document.getElementById('detail-diabetes').textContent = patient.vitals.diabetes;
    
    // Medical Info
    document.getElementById('detail-diseases').textContent = patient.diseases || 'None';
    document.getElementById('detail-medicines').textContent = patient.medicines || 'None';
    document.getElementById('detail-hospital').textContent = patient.hospital || 'Not assigned';
    
    // Doctor Notes
    document.getElementById('doctor-notes').value = patient.doctorNotes || '';
    
    // New Advanced Features
    displayAIInsights(id);
    displayHospitalOptions(id);
    displayMedicineCompliance(id);
    displayTreatmentPlan(id);
    updateMonitoringPanels();
}

// ==================== MODAL MANAGEMENT ====================
function openAddPatientModal() {
    isEditMode = false;
    document.getElementById('modal-title').textContent = 'Add New Patient';
    document.getElementById('patient-form').reset();
    document.getElementById('form-id').disabled = false;
    document.getElementById('patient-modal').classList.add('active');
}

function openEditPatientModal() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    
    isEditMode = true;
    document.getElementById('modal-title').textContent = 'Edit Patient';
    document.getElementById('form-id').value = patient.id;
    document.getElementById('form-id').disabled = true;
    document.getElementById('form-name').value = patient.name;
    document.getElementById('form-age').value = patient.age;
    document.getElementById('form-gender').value = patient.gender;
    document.getElementById('form-blood').value = patient.bloodGroup;
    document.getElementById('form-phone').value = patient.phone;
    document.getElementById('form-diseases').value = patient.diseases || '';
    document.getElementById('form-emergency').value = patient.emergencyContact || '';
    document.getElementById('form-hospital').value = patient.hospital || '';
    
    document.getElementById('patient-modal').classList.add('active');
}

function closePatientModal() {
    document.getElementById('patient-modal').classList.remove('active');
}

function handlePatientFormSubmit(e) {
    e.preventDefault();
    
    const patientData = {
        id: document.getElementById('form-id').value,
        name: document.getElementById('form-name').value,
        age: parseInt(document.getElementById('form-age').value),
        gender: document.getElementById('form-gender').value,
        bloodGroup: document.getElementById('form-blood').value,
        phone: document.getElementById('form-phone').value,
        diseases: document.getElementById('form-diseases').value,
        medicines: '',
        emergencyContact: document.getElementById('form-emergency').value,
        hospital: document.getElementById('form-hospital').value,
        vitals: { heartRate: 75, oxygen: 98, bpSys: 120, bpDia: 80, diabetes: 100 },
        riskLevel: 'safe',
        status: 'normal',
        doctorNotes: '',
        lastUpdated: Date.now()
    };
    
    if (isEditMode) {
        const index = patients.findIndex(p => p.id === patientData.id);
        if (index !== -1) {
            patients[index] = { ...patients[index], ...patientData };
        }
    } else {
        if (patients.find(p => p.id === patientData.id)) {
            alert('Patient ID already exists');
            return;
        }
        patients.push(patientData);
    }
    
    savePatients();
    renderPatientTable();
    updateStatistics();
    closePatientModal();
    
    if (isEditMode) {
        displayPatientDetails(patientData.id);
    }
}

function deletePatient() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    
    if (!confirm('Are you sure you want to delete this patient?')) {
        return;
    }
    
    patients = patients.filter(p => p.id !== selectedPatientId);
    savePatients();
    renderPatientTable();
    updateStatistics();
    
    selectedPatientId = null;
    document.getElementById('patient-details-view').style.display = 'block';
    document.getElementById('patient-details-content').style.display = 'none';
}

// ==================== VITALS MANAGEMENT ====================
function openVitalsModal() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    
    document.getElementById('form-hr').value = patient.vitals.heartRate;
    document.getElementById('form-oxygen').value = patient.vitals.oxygen;
    document.getElementById('form-bp-sys').value = patient.vitals.bpSys;
    document.getElementById('form-bp-dia').value = patient.vitals.bpDia;
    document.getElementById('form-diabetes').value = patient.vitals.diabetes;
    
    document.getElementById('vitals-modal').classList.add('active');
}

function closeVitalsModal() {
    document.getElementById('vitals-modal').classList.remove('active');
}

function handleVitalsFormSubmit(e) {
    e.preventDefault();
    
    if (!selectedPatientId) return;
    
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    
    const newVitals = {
        heartRate: parseInt(document.getElementById('form-hr').value),
        oxygen: parseInt(document.getElementById('form-oxygen').value),
        bpSys: parseInt(document.getElementById('form-bp-sys').value),
        bpDia: parseInt(document.getElementById('form-bp-dia').value),
        diabetes: parseInt(document.getElementById('form-diabetes').value)
    };
    
    patient.vitals = newVitals;
    
    // Auto-calculate risk level
    patient.riskLevel = calculateRiskLevel(patient.vitals);
    patient.lastUpdated = Date.now();
    
    console.log('👨‍⚕️ Doctor updated vitals for', patient.name);
    console.log('  Heart Rate:', newVitals.heartRate, 'bpm');
    console.log('  Oxygen:', newVitals.oxygen, '%');
    console.log('  BP:', newVitals.bpSys + '/' + newVitals.bpDia, 'mmHg');
    console.log('  Risk Level:', patient.riskLevel);
    
    savePatients();
    renderPatientTable();
    displayPatientDetails(selectedPatientId);
    updateStatistics();
    closeVitalsModal();
    
    alert('✅ Vitals updated successfully!\nPatient Portal will sync within 2 seconds.');
}

function calculateRiskLevel(vitals) {
    let riskScore = 0;
    
    if (vitals.heartRate < 60 || vitals.heartRate > 100) riskScore += 20;
    if (vitals.oxygen < 95) riskScore += 25;
    if (vitals.bpSys > 140 || vitals.bpDia > 90) riskScore += 20;
    if (vitals.diabetes > 140) riskScore += 15;
    
    if (riskScore >= 50) return 'critical';
    if (riskScore >= 25) return 'warning';
    return 'safe';
}

// ==================== DOCTOR NOTES ====================
function saveDoctorNotes() {
    if (!selectedPatientId) return;
    
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    
    patient.doctorNotes = document.getElementById('doctor-notes').value;
    patient.lastUpdated = Date.now();
    
    savePatients();
    alert('Doctor notes saved successfully');
}

// ==================== EMERGENCY MANAGEMENT ====================
function triggerEmergency() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    
    patient.status = 'emergency';
    patient.riskLevel = 'critical';
    patient.lastUpdated = Date.now();
    
    console.log('🚨 Doctor triggered emergency for', patient.name);
    
    savePatients();
    renderPatientTable();
    displayPatientDetails(selectedPatientId);
    updateStatistics();
    
    alert(`🚨 Emergency Alert Triggered!\n\nPatient: ${patient.name}\nStatus: EMERGENCY\n\nPatient portal will be notified immediately.`);
}

function clearEmergency() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    
    patient.status = 'normal';
    patient.lastUpdated = Date.now();
    
    console.log('✅ Doctor cleared emergency for', patient.name);
    
    savePatients();
    renderPatientTable();
    displayPatientDetails(selectedPatientId);
    updateStatistics();
    
    alert(`✅ Emergency Cleared\n\nPatient: ${patient.name}\nStatus: NORMAL`);
}

// ==================== MONITORING PANELS ====================
function updateMonitoringPanels() {
    // Emergency List
    const emergencyList = document.getElementById('emergency-list');
    const emergencies = patients.filter(p => p.status === 'emergency');
    
    if (emergencies.length === 0) {
        emergencyList.innerHTML = '<div class="empty-state-small">No active emergencies</div>';
    } else {
        emergencyList.innerHTML = emergencies.map(p => `
            <div class="monitor-item">
                <div class="monitor-item-header">
                    <span class="monitor-item-name">${p.name}</span>
                    <span class="monitor-item-id">${p.id}</span>
                </div>
                <div class="monitor-item-info">HR: ${p.vitals.heartRate} | O2: ${p.vitals.oxygen}%</div>
            </div>
        `).join('');
    }
    
    // High Risk List
    const highRiskList = document.getElementById('high-risk-list');
    const highRisk = patients.filter(p => p.riskLevel === 'warning' || p.riskLevel === 'critical');
    
    if (highRisk.length === 0) {
        highRiskList.innerHTML = '<div class="empty-state-small">No high risk patients</div>';
    } else {
        highRiskList.innerHTML = highRisk.map(p => `
            <div class="monitor-item ${p.riskLevel === 'warning' ? 'warning' : ''}">
                <div class="monitor-item-header">
                    <span class="monitor-item-name">${p.name}</span>
                    <span class="monitor-item-id">${p.id}</span>
                </div>
                <div class="monitor-item-info">Risk: ${p.riskLevel.toUpperCase()}</div>
            </div>
        `).join('');
    }
}

function updateStatistics() {
    document.getElementById('stat-total').textContent = patients.length;
    document.getElementById('stat-critical').textContent = patients.filter(p => p.riskLevel === 'critical').length;
    document.getElementById('stat-warning').textContent = patients.filter(p => p.riskLevel === 'warning').length;
    document.getElementById('stat-safe').textContent = patients.filter(p => p.riskLevel === 'safe').length;
    
    updateMonitoringPanels();
    updateImpactMetrics();
}

// ==================== ADVANCED DOCTOR FEATURES ====================

// ==================== TREATMENT PLAN MANAGEMENT ====================
function createTreatmentPlan(patientId) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    const plan = {
        patientId: patientId,
        createdDate: new Date().toLocaleString(),
        treatments: [],
        followUpDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString(),
        priority: patient.riskLevel === 'critical' ? 'HIGH' : patient.riskLevel === 'warning' ? 'MEDIUM' : 'LOW',
        doctorNotes: patient.doctorNotes || ''
    };
    
    patient.treatmentPlan = plan;
    savePatients();
    console.log('📋 Treatment plan created for', patient.name);
}

function addMedicinePrescription(patientId, medicineName, dosage, frequency, duration) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    const medicine = {
        name: medicineName,
        dosage: dosage,
        frequency: frequency,
        duration: duration,
        prescribedDate: new Date().toLocaleString(),
        compliance: 100
    };
    
    if (!patient.prescriptions) patient.prescriptions = [];
    patient.prescriptions.push(medicine);
    patient.lastUpdated = Date.now();
    
    savePatients();
    console.log('💊 Medicine prescribed:', medicineName);
}

function updateMedicineCompliance(patientId, compliance) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    patient.medicineCompliance = compliance;
    
    // AI: Adjust risk if compliance is low
    if (compliance < 50) {
        if (patient.riskLevel === 'safe') patient.riskLevel = 'warning';
        if (patient.riskLevel === 'warning') patient.riskLevel = 'critical';
    }
    
    patient.lastUpdated = Date.now();
    savePatients();
}

// ==================== HOSPITAL MANAGEMENT ====================
function assignHospital(patientId, hospitalName, capacity, ambulanceETA) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    patient.hospitalAssignment = {
        name: hospitalName,
        capacity: capacity,
        ambulanceETA: ambulanceETA,
        assignedTime: new Date().toLocaleString(),
        status: 'ACTIVE'
    };
    
    patient.hospital = hospitalName;
    patient.lastUpdated = Date.now();
    
    savePatients();
    console.log('🏥 Hospital assigned:', hospitalName);
}

function getHostpitalResponse(patientId) {
    const hospitals = [
        { name: 'Apollo Hospital', capacity: '85%', eta: 8, ambulances: 3 },
        { name: 'Max Healthcare', capacity: '92%', eta: 12, ambulances: 1 },
        { name: 'Fortis Hospital', capacity: '70%', eta: 6, ambulances: 4 },
        { name: 'AMRI Hospital', capacity: '78%', eta: 10, ambulances: 2 }
    ];
    
    return hospitals;
}

// ==================== AI RISK PREDICTION ====================
function analyzePatientRisk(patient) {
    const v = patient.vitals;
    let riskFactors = [];
    let riskScore = 0;
    
    // Cardiac Risk
    if (v.heartRate > 100) {
        riskFactors.push('Tachycardia - High Heart Rate');
        riskScore += 20;
    }
    if (v.heartRate < 60) {
        riskFactors.push('Bradycardia - Low Heart Rate');
        riskScore += 15;
    }
    
    // Respiratory Risk
    if (v.oxygen < 92) {
        riskFactors.push('Hypoxemia - Low Oxygen Levels');
        riskScore += 25;
    }
    
    // Hypertension Risk
    if (v.bpSys > 160 || v.bpDia > 100) {
        riskFactors.push('Severe Hypertension');
        riskScore += 25;
    } else if (v.bpSys > 140 || v.bpDia > 90) {
        riskFactors.push('Hypertension');
        riskScore += 15;
    }
    
    // Diabetes Risk
    if (v.diabetes > 180) {
        riskFactors.push('Severe Hyperglycemia');
        riskScore += 20;
    } else if (v.diabetes > 140) {
        riskFactors.push('Moderate Hyperglycemia');
        riskScore += 10;
    }
    
    // Age Factor
    if (patient.age > 75) {
        riskFactors.push('Advanced Age - Increased Risk');
        riskScore += 10;
    }
    
    // Medicine Compliance
    if (patient.medicineCompliance && patient.medicineCompliance < 50) {
        riskFactors.push('Low Medicine Compliance');
        riskScore += 15;
    }
    
    return {
        overallRisk: Math.min(riskScore, 100),
        riskFactors: riskFactors,
        recommendation: generateRiskRecommendation(riskScore),
        predictedEmergencyLikelihood: Math.ceil(riskScore / 2) + '%'
    };
}

function generateRiskRecommendation(riskScore) {
    if (riskScore >= 70) return '🚨 CRITICAL - Immediate hospitalization recommended';
    if (riskScore >= 50) return '⚠️ HIGH - Close monitoring and medication adjustment needed';
    if (riskScore >= 30) return '👁️ MODERATE - Regular monitoring, lifestyle modification advised';
    return '✅ LOW - Continue current management';
}

// ==================== PATIENT LIFECYCLE TRACKING ====================
function createPatientLifecycleEvent(patientId, eventType, description) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    const event = {
        type: eventType,
        description: description,
        timestamp: new Date().toLocaleString(),
        status: 'COMPLETED'
    };
    
    if (!patient.lifecycleEvents) patient.lifecycleEvents = [];
    patient.lifecycleEvents.push(event);
    patient.lastUpdated = Date.now();
    
    savePatients();
    console.log('📅 Lifecycle event recorded:', eventType);
}

const PATIENT_LIFECYCLE_STATES = {
    'REGISTERED': 'Patient registered in system',
    'MONITORING_ACTIVE': 'Health monitoring started',
    'RISK_DETECTED': 'Risk indicator triggered',
    'FAMILY_ALERTED': 'Emergency contact notified',
    'HOSPITAL_NOTIFIED': 'Hospital emergency department contacted',
    'AMBULANCE_DISPATCHED': 'Ambulance en route to patient',
    'EMERGENCY_ACTIVE': 'Patient under emergency care',
    'STABILIZED': 'Patient condition stabilized',
    'MONITORING_RESUMED': 'Routine monitoring resumed',
    'RECOVERY': 'Patient in recovery phase',
    'DISCHARGED': 'Patient discharged from hospital'
};

// ==================== DOCTOR DECISION PANEL ====================
function generateDoctorInsights(patientId) {
    const patient = getPatientById(patientId);
    if (!patient) return [];
    
    const insights = [];
    const riskAnalysis = analyzePatientRisk(patient);
    
    insights.push({
        icon: '⚕️',
        title: 'Clinical Assessment',
        content: riskAnalysis.recommendation
    });
    
    if (patient.vitals.diabetes > 140) {
        insights.push({
            icon: '🩸',
            title: 'Endocrinology Alert',
            content: 'Consider reviewing insulin dosage or medication adjustment'
        });
    }
    
    if (patient.medicineCompliance && patient.medicineCompliance < 50) {
        insights.push({
            icon: '💊',
            title: 'Compliance Issue',
            content: 'Patient has low medicine compliance. Consider counseling or simpler regimen'
        });
    }
    
    return insights;
}

// ==================== EMERGENCY ESCALATION ====================
function escalateToEmergency(patientId, reason) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    patient.status = 'emergency';
    patient.riskLevel = 'critical';
    patient.emergencyReason = reason;
    patient.emergencyTime = new Date().toLocaleString();
    patient.lastUpdated = Date.now();
    
    createPatientLifecycleEvent(patientId, 'EMERGENCY_ESCALATED', 'Doctor escalated to emergency: ' + reason);
    
    savePatients();
    console.log('🚨 EMERGENCY ESCALATED:', reason);
}

// ==================== MULTI-PATIENT DASHBOARD ====================
function getHighRiskPatients() {
    return patients.filter(p => p.riskLevel === 'critical' || p.riskLevel === 'warning')
        .sort((a, b) => (b.riskLevel === 'critical' ? 1 : 0) - (a.riskLevel === 'critical' ? 1 : 0));
}

function getActiveEmergencies() {
    return patients.filter(p => p.status === 'emergency');
}

function generateMultiPatientSummary() {
    return {
        totalPatients: patients.length,
        criticalPatients: patients.filter(p => p.riskLevel === 'critical').length,
        warningPatients: patients.filter(p => p.riskLevel === 'warning').length,
        safePatients: patients.filter(p => p.riskLevel === 'safe').length,
        activeEmergencies: patients.filter(p => p.status === 'emergency').length,
        hospitalizedPatients: patients.filter(p => p.hospitalAssignment).length
    };
}

// ==================== SYSTEM OPTIMIZATION ====================
console.log('✅ JeevanBandh AI - Doctor Portal Enhanced');
console.log('📊 Advanced analytics enabled');
console.log('🤖 AI risk prediction active');
console.log('🏥 Hospital integration ready');
console.log('💊 Medicine intelligence system active');

// ==================== DISPLAY FUNCTIONS FOR NEW FEATURES ====================

function displayAIInsights(patientId) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    const insights = generateDoctorInsights(patientId);
    const container = document.getElementById('ai-insights-content');
    
    if (insights.length === 0) {
        container.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.875rem;">Analyzing patient data...</p>';
        return;
    }
    
    container.innerHTML = insights.map(insight => `
        <div style="padding: 1rem; background: rgba(15, 23, 42, 0.7); border-radius: 6px; margin-bottom: 0.75rem; border-left: 3px solid var(--primary);">
            <div style="font-weight: 600; margin-bottom: 0.5rem;">${insight.icon} ${insight.title}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary);">${insight.content}</div>
        </div>
    `).join('');
}

function displayHospitalOptions(patientId) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    const hospitals = getHostpitalResponse(patientId);
    const container = document.getElementById('hospital-list');
    
    if (!container) return;
    
    container.innerHTML = hospitals.map(h => `
        <div style="padding: 1rem; background: rgba(15, 23, 42, 0.7); border-radius: 6px; margin-bottom: 0.75rem; cursor: pointer; border-left: 3px solid var(--primary); transition: all 0.3s;">
            <div style="font-weight: 600; margin-bottom: 0.5rem;">${h.name}</div>
            <div style="font-size: 0.875rem; color: var(--text-secondary); display: flex; justify-content: space-between;">
                <span>Capacity: ${h.capacity}</span>
                <span>ETA: ${h.eta}m</span>
                <span>Ambulances: ${h.ambulances}</span>
            </div>
        </div>
    `).join('');
}

function displayMedicineCompliance(patientId) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    const compliance = patient.medicineCompliance || 95;
    const container = document.getElementById('medicine-compliance');
    
    if (!container) return;
    
    container.innerHTML = `
        <div style="padding: 1rem;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 0.75rem;">
                <span>Medicine Compliance:</span>
                <span style="font-weight: 600; color: ${compliance > 80 ? 'var(--success)' : compliance > 50 ? 'var(--warning)' : 'var(--danger)'};">${compliance}%</span>
            </div>
            <div style="width: 100%; height: 8px; background: rgba(15, 23, 42, 0.7); border-radius: 4px; overflow: hidden;">
                <div style="width: ${compliance}%; height: 100%; background: ${compliance > 80 ? 'var(--success)' : compliance > 50 ? 'var(--warning)' : 'var(--danger)'}; transition: width 0.3s;"></div>
            </div>
        </div>
    `;
}

function displayTreatmentPlan(patientId) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    const container = document.getElementById('treatment-plan-content');
    if (!container) return;
    
    if (patient.treatmentPlan) {
        container.innerHTML = `
            <div style="padding: 1rem; background: rgba(15, 23, 42, 0.7); border-radius: 6px;">
                <div style="margin-bottom: 0.75rem;"><strong>Created:</strong> ${patient.treatmentPlan.createdDate}</div>
                <div style="margin-bottom: 0.75rem;"><strong>Follow-up:</strong> ${patient.treatmentPlan.followUpDate}</div>
                <div style="margin-bottom: 0.75rem;"><strong>Priority:</strong> <span style="color: var(--danger);">${patient.treatmentPlan.priority}</span></div>
                <div><strong>Notes:</strong> ${patient.treatmentPlan.doctorNotes}</div>
            </div>
        `;
    } else {
        container.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.875rem;">No treatment plan yet</p>';
    }
}

function updateImpactMetrics() {
    const summary = generateMultiPatientSummary();
    
    // Update impact section
    const impactElders = document.getElementById('impact-elderly');
    const impactPrevented = document.getElementById('impact-prevented');
    const impactResponse = document.getElementById('impact-response');
    const impactLives = document.getElementById('impact-lives');
    
    if (impactElders) {
        impactElders.textContent = `${summary.totalPatients} 👴👵`;
    }
    if (impactPrevented) {
        impactPrevented.textContent = `${Math.floor(summary.totalPatients * 2.4)} ✅`;
    }
    if (impactResponse) {
        impactResponse.textContent = '-42% ⚡';
    }
    if (impactLives) {
        impactLives.textContent = `${Math.floor(summary.totalPatients * 0.6)} ❤️`;
    }
}

// ==================== CHART.JS VISUALIZATIONS ====================

/**
 * Generates historical data points for chart visualization
 * Creates realistic variations around the current vital value
 */
function generateHistoricalData(currentValue, count, variationPercent) {
    const data = [];
    for (let i = 0; i < count; i++) {
        const variation = (Math.random() - 0.5) * 2 * currentValue * variationPercent;
        data.push(Math.round(currentValue + variation));
    }
    return data;
}

/**
 * Generates time labels for the past N hours
 */
function generateTimeLabels(count) {
    const labels = [];
    const now = new Date();
    for (let i = count - 1; i >= 0; i--) {
        const time = new Date(now - i * 3600000);
        labels.push(String(time.getHours()).padStart(2, '0') + ':00');
    }
    return labels;
}

/**
 * Initialize or update all patient vitals charts
 * Called when a patient is selected or when displayPatientDetails is called
 */
function initializeDoctorCharts(patientId) {
    const patient = getPatientById(patientId);
    if (!patient) return;
    
    const v = patient.vitals;
    const labels = generateTimeLabels(12);
    
    // Common chart options
    const commonOptions = {
        responsive: true,
        maintainAspectRatio: true,
        plugins: {
            legend: { display: false }
        },
        scales: {
            x: {
                grid: { color: 'rgba(148, 163, 184, 0.1)' },
                ticks: { color: '#94a3b8', font: { size: 10 } }
            },
            y: {
                grid: { color: 'rgba(148, 163, 184, 0.1)' },
                ticks: { color: '#94a3b8', font: { size: 10 } }
            }
        }
    };
    
    // Heart Rate Chart
    const heartCtx = document.getElementById('doctor-heart-chart');
    if (heartCtx) {
        if (chartsInstance.heart) chartsInstance.heart.destroy();
        const heartData = generateHistoricalData(v.heartRate, 12, 0.15);
        chartsInstance.heart = new Chart(heartCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Heart Rate (bpm)',
                    data: heartData,
                    borderColor: '#ef4444',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 2,
                    pointBackgroundColor: '#ef4444'
                }]
            },
            options: {
                ...commonOptions,
                scales: {
                    ...commonOptions.scales,
                    y: {
                        ...commonOptions.scales.y,
                        min: Math.min(...heartData) - 10,
                        max: Math.max(...heartData) + 10
                    }
                }
            }
        });
    }
    
    // Oxygen Chart
    const oxygenCtx = document.getElementById('doctor-oxygen-chart');
    if (oxygenCtx) {
        if (chartsInstance.oxygen) chartsInstance.oxygen.destroy();
        const oxygenData = generateHistoricalData(v.oxygen, 12, 0.05);
        chartsInstance.oxygen = new Chart(oxygenCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Oxygen (%)',
                    data: oxygenData,
                    borderColor: '#3b82f6',
                    backgroundColor: 'rgba(59, 130, 246, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 2,
                    pointBackgroundColor: '#3b82f6'
                }]
            },
            options: {
                ...commonOptions,
                scales: {
                    ...commonOptions.scales,
                    y: {
                        ...commonOptions.scales.y,
                        min: 80,
                        max: 100
                    }
                }
            }
        });
    }
    
    // Blood Pressure Chart
    const bpCtx = document.getElementById('doctor-bp-chart');
    if (bpCtx) {
        if (chartsInstance.bp) chartsInstance.bp.destroy();
        const sysData = generateHistoricalData(v.bpSys, 12, 0.1);
        const diaData = generateHistoricalData(v.bpDia, 12, 0.1);
        chartsInstance.bp = new Chart(bpCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Systolic',
                        data: sysData,
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: false,
                        pointRadius: 2
                    },
                    {
                        label: 'Diastolic',
                        data: diaData,
                        borderColor: '#3b82f6',
                        backgroundColor: 'rgba(59, 130, 246, 0.1)',
                        borderWidth: 2,
                        tension: 0.4,
                        fill: false,
                        pointRadius: 2
                    }
                ]
            },
            options: {
                ...commonOptions,
                plugins: {
                    legend: { display: true, position: 'top', labels: { color: '#94a3b8', font: { size: 10 } } }
                },
                scales: {
                    ...commonOptions.scales,
                    y: {
                        ...commonOptions.scales.y,
                        min: 60,
                        max: 200
                    }
                }
            }
        });
    }
    
    // Diabetes Chart
    const diabetesCtx = document.getElementById('doctor-diabetes-chart');
    if (diabetesCtx) {
        if (chartsInstance.diabetes) chartsInstance.diabetes.destroy();
        const diabetesData = generateHistoricalData(v.diabetes, 12, 0.15);
        chartsInstance.diabetes = new Chart(diabetesCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Blood Sugar (mg/dL)',
                    data: diabetesData,
                    borderColor: '#10b981',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    borderWidth: 2,
                    tension: 0.4,
                    fill: true,
                    pointRadius: 2,
                    pointBackgroundColor: '#10b981'
                }]
            },
            options: {
                ...commonOptions,
                scales: {
                    ...commonOptions.scales,
                    y: {
                        ...commonOptions.scales.y,
                        min: 60,
                        max: 250
                    }
                }
            }
        });
    }
}

// ==================== EXPORT PATIENT REPORT ====================

/**
 * Exports a comprehensive patient medical report as a downloadable text file
 * Format is designed to be PDF-ready when printed
 */
function exportPatientReport() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    
    const riskAnalysis = analyzePatientRisk(patient);
    const now = new Date().toLocaleString();
    
    const report = `
╔══════════════════════════════════════════════════════════════╗
║                                                              ║
║     🏥 JEEVANBAND AI - PATIENT MEDICAL REPORT 🏥            ║
║     Advanced Healthcare Monitoring System                    ║
║                                                              ║
╚══════════════════════════════════════════════════════════════╝

📋 PATIENT INFORMATION
──────────────────────
Patient ID:        ${patient.id}
Name:              ${patient.name}
Age:               ${patient.age} years
Gender:            ${patient.gender}
Blood Group:       ${patient.bloodGroup}
Phone:             ${patient.phone}
Emergency Contact: ${patient.emergencyContact || 'Not provided'}
Assigned Hospital: ${patient.hospital || 'Not assigned'}

❤️ CURRENT VITALS
─────────────────
Heart Rate:        ${patient.vitals.heartRate} bpm
Oxygen Level:      ${patient.vitals.oxygen}%
Blood Pressure:    ${patient.vitals.bpSys}/${patient.vitals.bpDia} mmHg
Blood Sugar:       ${patient.vitals.diabetes} mg/dL

⚠️ RISK ASSESSMENT
──────────────────
Current Status:    ${patient.status.toUpperCase()}
Risk Level:        ${patient.riskLevel.toUpperCase()}
Emergency Score:   ${riskAnalysis.overallRisk}/100
Emergency Risk:    ${riskAnalysis.predictedEmergencyLikelihood}

Risk Factors:
${riskAnalysis.riskFactors.length > 0 ? riskAnalysis.riskFactors.map(f => '  • ' + f).join('\n') : '  • No significant risk factors detected'}

Recommendation:    ${riskAnalysis.recommendation}

🏥 MEDICAL CONDITIONS
─────────────────────
${patient.diseases || 'No conditions recorded'}

💊 CURRENT MEDICATIONS
──────────────────────
${patient.medicines || 'No medicines prescribed'}

Medicine Compliance: ${patient.medicineCompliance || 'N/A'}%

📝 DOCTOR NOTES
───────────────
${patient.doctorNotes || 'No notes recorded'}

📊 TREATMENT PLAN
─────────────────
${patient.treatmentPlan ? `
Priority:    ${patient.treatmentPlan.priority}
Created:     ${patient.treatmentPlan.createdDate}
Follow-up:   ${patient.treatmentPlan.followUpDate}
Notes:       ${patient.treatmentPlan.doctorNotes || 'N/A'}
` : 'No treatment plan created yet'}

📅 LIFECYCLE EVENTS
───────────────────
${patient.lifecycleEvents && patient.lifecycleEvents.length > 0 
    ? patient.lifecycleEvents.map(e => `  [${e.timestamp}] ${e.type}: ${e.description}`).join('\n')
    : 'No lifecycle events recorded'}

═══════════════════════════════════════════════════════════════

📧 EMERGENCY CONTACT INFORMATION
────────────────────────────────
In case of emergency, contact:
${patient.emergencyContact || 'No emergency contact on file'}

Assigned Hospital: ${patient.hospital || 'No hospital assigned'}

═══════════════════════════════════════════════════════════════

Report Generated: ${now}
Report ID: JBAI-${patient.id}-${Date.now().toString().slice(-8)}

This report is generated by JeevanBandh AI Healthcare Platform.
For medical emergencies, call your local emergency number immediately.

═══════════════════════════════════════════════════════════════
`;
    
    // Create download
    const blob = new Blob([report], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `JeevanBand_Report_${patient.id}_${Date.now()}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    console.log('📄 Report exported for patient:', patient.name);
    alert('✅ Patient report exported successfully!\n\nFile: JeevanBand_Report_' + patient.id + '.txt');
}

// ==================== EMAIL ALERT SYSTEM (EmailJS Placeholder) ====================

/**
 * Simulates sending emergency alert emails using EmailJS placeholders
 * In production, integrate with actual EmailJS SDK
 * 
 * EmailJS Setup Instructions:
 * 1. Create account at https://www.emailjs.com/
 * 2. Create an Email Service (e.g., Gmail, Outlook)
 * 3. Create an Email Template with variables: {{patient_name}}, {{patient_id}}, {{vitals}}, {{risk_level}}
 * 4. Replace YOUR_SERVICE_ID, YOUR_TEMPLATE_ID, YOUR_PUBLIC_KEY below
 * 5. Include EmailJS SDK: <script src="https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js"><\/script>
 * 6. Initialize: emailjs.init("YOUR_PUBLIC_KEY")
 * 7. Send: emailjs.send("YOUR_SERVICE_ID", "YOUR_TEMPLATE_ID", templateParams)
 */
function sendEmergencyEmail() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    
    // Simulate email sending with realistic workflow
    console.log('📧 Initiating emergency email alert...');
    console.log('📧 Patient:', patient.name, '(' + patient.id + ')');
    console.log('📧 Risk Level:', patient.riskLevel.toUpperCase());
    
    // Show loading state
    const alertMsg = `
📧 EMERGENCY EMAIL ALERT SYSTEM
═══════════════════════════════

Preparing emergency notification for:
  Patient: ${patient.name} (${patient.id})
  Status: ${patient.status.toUpperCase()}
  Risk: ${patient.riskLevel.toUpperCase()}
  
Recipients:
  ✓ Emergency Contact: ${patient.emergencyContact || 'Not set'}
  ✓ Assigned Hospital: ${patient.hospital || 'Not assigned'}
  ✓ Primary Care Physician
  
Email Content:
  Subject: 🚨 EMERGENCY ALERT - ${patient.name} (${patient.id})
  
  Dear Emergency Contact,
  
  This is an automated emergency alert from JeevanBandh AI.
  
  Patient: ${patient.name}
  Current Status: ${patient.status.toUpperCase()}
  Risk Level: ${patient.riskLevel.toUpperCase()}
  
  Latest Vitals:
  • Heart Rate: ${patient.vitals.heartRate} bpm
  • Oxygen: ${patient.vitals.oxygen}%
  • Blood Pressure: ${patient.vitals.bpSys}/${patient.vitals.bpDia} mmHg
  • Blood Sugar: ${patient.vitals.diabetes} mg/dL
  
  ${patient.doctorNotes ? 'Doctor Notes: ' + patient.doctorNotes : ''}
  
  Please monitor the situation closely. If you observe any deterioration, 
  contact emergency services immediately.
  
  — JeevanBandh AI Healthcare System
  
═══════════════════════════════════════════

✅ EmailJS Integration Ready
   (Configure YOUR_SERVICE_ID, YOUR_TEMPLATE_ID in code)

📧 Simulating email delivery...
    `;
    
    alert(alertMsg);
    
    // Simulate successful delivery
    setTimeout(() => {
        console.log('✅ Emergency email sent successfully');
        console.log('✅ Recipients notified');
        
        // Record email sent event
        createPatientLifecycleEvent(selectedPatientId, 'EMAIL_ALERT_SENT', 'Emergency alert email sent to contacts');
        
        alert('✅ Emergency Alert Email Sent!\n\n✓ Emergency contact notified\n✓ Hospital informed\n✓ Primary physician alerted\n\nCheck console for details.');
    }, 1500);
}

// ==================== EMAILJS PRODUCTION INTEGRATION TEMPLATE ====================
/*
// Add this to your HTML head for production:
// <script src="https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js"><\/script>

const EMAILJS_CONFIG = {
    publicKey: 'YOUR_PUBLIC_KEY',      // Get from EmailJS dashboard
    serviceId: 'YOUR_SERVICE_ID',      // Your email service ID
    templateId: 'YOUR_TEMPLATE_ID'     // Your emergency alert template ID
};

function sendEmergencyEmailProduction(patient) {
    // Initialize EmailJS
    emailjs.init(EMAILJS_CONFIG.publicKey);
    
    const templateParams = {
        patient_name: patient.name,
        patient_id: patient.id,
        patient_age: patient.age,
        status: patient.status.toUpperCase(),
        risk_level: patient.riskLevel.toUpperCase(),
        heart_rate: patient.vitals.heartRate,
        oxygen: patient.vitals.oxygen,
        bp_sys: patient.vitals.bpSys,
        bp_dia: patient.vitals.bpDia,
        diabetes: patient.vitals.diabetes,
        doctor_notes: patient.doctorNotes || 'No notes',
        emergency_contact: patient.emergencyContact,
        hospital: patient.hospital
    };
    
    emailjs.send(EMAILJS_CONFIG.serviceId, EMAILJS_CONFIG.templateId, templateParams)
        .then(function(response) {
            console.log('✅ Email sent successfully!', response.status, response.text);
            alert('Emergency alert email sent successfully!');
        })
        .catch(function(error) {
            console.error('❌ Failed to send email:', error);
            alert('Failed to send emergency email. Please try again.');
        });
}
*/

// ==================== OVERRIDE displayPatientDetails TO INCLUDE CHARTS ====================

// Store original function reference
const originalDisplayPatientDetails = displayPatientDetails;

// Override to add chart initialization
displayPatientDetails = function(id) {
    originalDisplayPatientDetails(id);
    // Initialize charts after a short delay to ensure DOM is ready
    setTimeout(() => {
        initializeDoctorCharts(id);
    }, 100);
};

// ==================== FINAL CONTROL CENTER UPGRADE LAYER ====================
let activeSmartFilter = 'all';

const originalDoctorSetupEventListeners = setupEventListeners;
setupEventListeners = function() {
    originalDoctorSetupEventListeners();
    document.querySelectorAll('.filter-chip').forEach(button => {
        button.addEventListener('click', () => applySmartFilter(button.dataset.filter));
    });
    const saveAssignment = document.getElementById('btn-save-assignment');
    const saveMedicine = document.getElementById('btn-save-medicine');
    if (saveAssignment) saveAssignment.addEventListener('click', saveCommandAssignment);
    if (saveMedicine) saveMedicine.addEventListener('click', saveMedicinePlan);
};

const originalDoctorLoadPatients = loadPatients;
loadPatients = function() {
    originalDoctorLoadPatients();
    patients = patients.map((patient, index) => normalizeDoctorPatient(patient, index));
};

const originalDoctorSavePatients = savePatients;
savePatients = function() {
    patients = patients.map((patient, index) => normalizeDoctorPatient(patient, index));
    originalDoctorSavePatients();
};

function normalizeDoctorPatient(patient, index = 0) {
    const doctors = ['Dr. Ananya Sen', 'Dr. Vikram Mehta', 'Dr. Farah Khan', 'Dr. Rohit Nair', 'Dr. Meera Joshi'];
    const locations = ['Andheri West, Mumbai', 'Saket, Delhi', 'Indiranagar, Bangalore', 'Salt Lake, Kolkata', 'Banjara Hills, Hyderabad'];
    return {
        assignedDoctor: patient.assignedDoctor || doctors[index % doctors.length],
        lastHospitalVisit: patient.lastHospitalVisit || '2026-05-' + String(6 + index).padStart(2, '0'),
        location: patient.location || locations[index % locations.length],
        medicineCompliance: patient.medicineCompliance ?? 94,
        emergencyWorkflow: patient.emergencyWorkflow || buildDoctorWorkflow(patient.status),
        analytics: patient.analytics || buildDoctorAnalytics(patient.vitals || {}),
        ...patient
    };
}

function buildDoctorWorkflow(status) {
    return {
        stage: status === 'emergency' ? 'Ambulance Dispatched' : status === 'monitoring' ? 'Under Monitoring' : 'Stabilized',
        startedAt: Date.now(),
        ambulanceEta: status === 'emergency' ? 7 : null,
        distanceKm: status === 'emergency' ? 3.4 : 0,
        confidence: status === 'emergency' ? 91 : 42,
        logs: [{ time: new Date().toLocaleTimeString(), text: 'Hospital command center linked.' }]
    };
}

function buildDoctorAnalytics(vitals) {
    const labels = generateTimeLabels(12);
    const risk = calculateRiskScore(vitals);
    return {
        labels,
        heartRate: labels.map((_, i) => clampNumber((vitals.heartRate || 78) + Math.round(Math.sin(i / 2) * 4), 48, 160)),
        oxygen: labels.map((_, i) => clampNumber((vitals.oxygen || 96) - Math.round(Math.cos(i / 3) * 1), 82, 100)),
        bpSys: labels.map((_, i) => clampNumber((vitals.bpSys || 125) + Math.round(Math.sin(i / 3) * 5), 90, 205)),
        bpDia: labels.map((_, i) => clampNumber((vitals.bpDia || 82) + Math.round(Math.cos(i / 4) * 3), 55, 130)),
        diabetes: labels.map((_, i) => clampNumber((vitals.diabetes || 112) + Math.round(Math.sin(i / 2.5) * 10), 65, 280)),
        risk: labels.map((_, i) => clampNumber(risk + Math.round(Math.sin(i / 3) * 5), 0, 100))
    };
}

const originalRenderPatientTable = renderPatientTable;
renderPatientTable = function(patientList = patients) {
    const filtered = filterPatients(patientList, activeSmartFilter);
    originalRenderPatientTable(filtered);
};

function applySmartFilter(filter) {
    activeSmartFilter = filter;
    document.querySelectorAll('.filter-chip').forEach(button => button.classList.toggle('active', button.dataset.filter === filter));
    renderPatientTable();
}

function filterPatients(patientList, filter) {
    if (filter === 'critical') return patientList.filter(p => p.riskLevel === 'critical');
    if (filter === 'diabetes') return patientList.filter(p => (p.diseases || '').toLowerCase().includes('diabetes'));
    if (filter === 'cardiac') return patientList.filter(p => /(cardiac|heart|arrhythmia)/i.test(p.diseases || ''));
    if (filter === 'stabilized') return patientList.filter(p => ['stabilized', 'recovering'].includes(p.status));
    if (filter === 'emergency') return patientList.filter(p => p.status === 'emergency');
    return patientList;
}

const originalDoctorDisplayPatientDetails = displayPatientDetails;
displayPatientDetails = function(id) {
    originalDoctorDisplayPatientDetails(id);
    const patient = getPatientById(id);
    if (!patient) return;
    setDoctorText('detail-doctor', patient.assignedDoctor || 'JeevanBand Care Team');
    setDoctorText('detail-last-visit', patient.lastHospitalVisit || 'Not recorded');
    setDoctorValue('quick-doctor', patient.assignedDoctor || '');
    setDoctorValue('quick-hospital', patient.hospital || '');
    setDoctorValue('quick-medicine', '');
    setDoctorValue('quick-compliance', patient.medicineCompliance || 95);
    renderResponseQueue();
    renderActivityFeed();
};

function saveCommandAssignment() {
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    patient.assignedDoctor = valueOfDoctor('quick-doctor') || patient.assignedDoctor;
    patient.hospital = valueOfDoctor('quick-hospital') || patient.hospital;
    patient.lastHospitalVisit = new Date().toISOString().slice(0, 10);
    patient.emergencyWorkflow = {
        ...(patient.emergencyWorkflow || buildDoctorWorkflow(patient.status)),
        logs: appendDoctorLog(patient, 'Doctor and hospital assignment updated.')
    };
    savePatients();
    displayPatientDetails(selectedPatientId);
    alert('Assignment synchronized to patient portal.');
}

function saveMedicinePlan() {
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    const newMedicine = valueOfDoctor('quick-medicine');
    const compliance = parseInt(valueOfDoctor('quick-compliance'), 10);
    if (newMedicine) patient.medicines = patient.medicines ? patient.medicines + ', ' + newMedicine : newMedicine;
    if (!Number.isNaN(compliance)) patient.medicineCompliance = clampNumber(compliance, 0, 100);
    patient.riskLevel = calculateRiskLevel(patient.vitals);
    if ((patient.medicineCompliance || 100) < 80 && patient.riskLevel === 'safe') patient.riskLevel = 'warning';
    patient.emergencyWorkflow = {
        ...(patient.emergencyWorkflow || buildDoctorWorkflow(patient.status)),
        logs: appendDoctorLog(patient, 'Medicine plan and compliance updated by doctor.')
    };
    savePatients();
    displayPatientDetails(selectedPatientId);
    updateStatistics();
    alert('Medicine plan synchronized to patient portal.');
}

const originalHandleVitalsFormSubmit = handleVitalsFormSubmit;
handleVitalsFormSubmit = function(e) {
    originalHandleVitalsFormSubmit(e);
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    const score = calculateRiskScore(patient.vitals);
    if (score >= 78) patient.status = 'emergency';
    else if (score >= 45) patient.status = 'monitoring';
    else if (patient.status === 'emergency') patient.status = 'monitoring';
    patient.emergencyWorkflow = {
        ...(patient.emergencyWorkflow || buildDoctorWorkflow(patient.status)),
        stage: score >= 78 ? 'Risk Detected' : score >= 45 ? 'Under Monitoring' : 'Stabilized',
        confidence: clampNumber(score + 12, 25, 96),
        ambulanceEta: score >= 78 ? 7 : patient.emergencyWorkflow?.ambulanceEta || null,
        logs: appendDoctorLog(patient, 'Vitals updated. AI risk score ' + score + '/100.')
    };
    savePatients();
    renderPatientTable();
    updateStatistics();
    displayPatientDetails(selectedPatientId);
};

triggerEmergency = function() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    patient.status = 'emergency';
    patient.riskLevel = 'critical';
    patient.emergencyReason = 'Doctor initiated emergency response';
    patient.emergencyTime = new Date().toLocaleString();
    patient.emergencyWorkflow = {
        ...(patient.emergencyWorkflow || buildDoctorWorkflow('emergency')),
        stage: 'Ambulance Dispatched',
        ambulanceEta: 7,
        distanceKm: 3.4,
        confidence: 94,
        logs: appendDoctorLog(patient, 'Emergency activated. Family, hospital and ambulance workflow started.')
    };
    createPatientLifecycleEvent(selectedPatientId, 'EMERGENCY_ACTIVE', 'Doctor triggered emergency response.');
    savePatients();
    renderPatientTable();
    displayPatientDetails(selectedPatientId);
    updateStatistics();
    if (window.JBAlertSystem?.notify) {
        window.JBAlertSystem.notify({
            type: 'EMERGENCY',
            severity: 'emergency',
            patientId: patient.id,
            patientName: patient.name,
            title: 'Doctor emergency escalation: ' + patient.name,
            message: 'Family, hospital, ambulance dispatch, and patient portal emergency workflow are synchronized.',
            source: 'G1-Doctor',
            dedupeKey: patient.id + ':doctor-emergency'
        });
    } else {
        alert('Emergency response synchronized. Patient portal will enter emergency mode.');
    }
};

clearEmergency = function() {
    if (!selectedPatientId) {
        alert('Please select a patient first');
        return;
    }
    const patient = getPatientById(selectedPatientId);
    if (!patient) return;
    patient.status = 'recovering';
    patient.riskLevel = calculateRiskLevel(patient.vitals);
    patient.emergencyWorkflow = {
        ...(patient.emergencyWorkflow || buildDoctorWorkflow('recovering')),
        stage: 'Recovery Tracking',
        ambulanceEta: null,
        distanceKm: 0,
        confidence: 48,
        logs: appendDoctorLog(patient, 'Emergency cleared by doctor. Patient moved to recovery monitoring.')
    };
    createPatientLifecycleEvent(selectedPatientId, 'RECOVERY_TRACKING', 'Emergency cleared; recovery tracking active.');
    savePatients();
    renderPatientTable();
    displayPatientDetails(selectedPatientId);
    updateStatistics();
    if (window.JBAlertSystem?.notify) {
        window.JBAlertSystem.notify({
            type: 'MONITORING_ALERT',
            severity: 'monitoring',
            patientId: patient.id,
            patientName: patient.name,
            title: 'Recovery monitoring started: ' + patient.name,
            message: 'Emergency intensity reduced. Patient remains under observation until vitals stabilize.',
            source: 'G1-Doctor',
            dedupeKey: patient.id + ':doctor-recovery'
        });
    } else {
        alert('Emergency moved to recovery tracking instead of instant closure.');
    }
};

const originalDoctorUpdateMonitoringPanels = updateMonitoringPanels;
updateMonitoringPanels = function() {
    originalDoctorUpdateMonitoringPanels();
    renderResponseQueue();
    renderActivityFeed();
};

function renderResponseQueue() {
    const container = document.getElementById('response-queue');
    if (!container) return;
    const queue = patients
        .filter(p => p.status === 'emergency' || p.status === 'monitoring' || p.riskLevel === 'critical')
        .sort((a, b) => calculateRiskScore(b.vitals) - calculateRiskScore(a.vitals));
    if (!queue.length) {
        container.innerHTML = '<div class="empty-state-small">No active response queue</div>';
        return;
    }
    container.innerHTML = queue.map(p => `
        <div class="monitor-item ${p.status === 'monitoring' ? 'warning' : ''}">
            <div class="monitor-item-header"><span class="monitor-item-name">${p.name}</span><span class="monitor-item-id">${p.emergencyWorkflow?.ambulanceEta || 'OBS'} min</span></div>
            <div class="monitor-item-info">${p.emergencyWorkflow?.stage || p.status} - ${p.hospital || 'Hospital pending'}</div>
        </div>
    `).join('');
}

function renderActivityFeed() {
    const container = document.getElementById('doctor-activity-feed');
    if (!container) return;
    const events = patients.flatMap(p => (p.emergencyWorkflow?.logs || []).map(log => ({ ...log, patient: p.name, id: p.id }))).slice(-8).reverse();
    if (!events.length) {
        container.innerHTML = '<div class="empty-state-small">Awaiting synchronized events</div>';
        return;
    }
    container.innerHTML = events.map(event => `
        <div class="feed-item">
            <span>${event.time}</span>
            <strong>${event.patient}</strong>
            <p>${event.text}</p>
        </div>
    `).join('');
}

function calculateRiskScore(vitals) {
    if (!vitals) return 0;
    let score = 0;
    if (vitals.heartRate > 120 || vitals.heartRate < 50) score += 32;
    else if (vitals.heartRate > 100 || vitals.heartRate < 60) score += 16;
    if (vitals.oxygen < 88) score += 36;
    else if (vitals.oxygen < 95) score += 18;
    if (vitals.bpSys > 180 || vitals.bpDia > 110) score += 30;
    else if (vitals.bpSys > 140 || vitals.bpDia > 90) score += 14;
    if (vitals.diabetes > 220) score += 20;
    else if (vitals.diabetes > 150) score += 10;
    return clampNumber(score, 0, 100);
}

function appendDoctorLog(patient, text) {
    const logs = (patient.emergencyWorkflow?.logs || []).slice(-7);
    logs.push({ time: new Date().toLocaleTimeString(), text });
    return logs;
}

function setDoctorText(id, value) {
    const el = document.getElementById(id);
    if (el) el.textContent = value;
}

function setDoctorValue(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value;
}

function valueOfDoctor(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : '';
}

function clampNumber(value, min, max) {
    return Math.max(min, Math.min(max, Number(value) || 0));
}

// ==================== SYSTEM READY ====================
console.log('📊 Chart.js visualizations enabled');
console.log('📄 Export report functionality ready');
console.log('📧 EmailJS integration placeholders configured');
// ==================== FINAL MEDICAL PROFILE SYNC LAYER ====================
// Adds structured patient profile fields and synchronizes them through the existing g1_patients/localStorage workflow.
(function () {
    document.addEventListener('DOMContentLoaded', () => {
        injectDoctorMedicalProfileUi();
        bindDoctorMedicalProfileSave();
    });

    function injectDoctorMedicalProfileUi() {
        const notesCard = document.getElementById('doctor-notes')?.closest('.detail-card');
        if (notesCard && !document.getElementById('doctor-profile-summary')) {
            const summary = document.createElement('div');
            summary.className = 'detail-card medical-profile-card';
            summary.id = 'doctor-profile-summary';
            summary.innerHTML = `
                <h3>Medical Profile Summary</h3>
                <div class="doctor-profile-summary-grid" id="doctor-profile-summary-grid">
                    <div class="profile-summary-cell"><span>Profile</span><strong>Select a patient to view structured profile.</strong></div>
                </div>`;
            notesCard.insertAdjacentElement('beforebegin', summary);
        }

        const notesButton = document.getElementById('btn-save-notes');
        if (notesButton && !document.getElementById('doctor-medical-profile-editor')) {
            const editor = document.createElement('div');
            editor.className = 'detail-card medical-profile-card';
            editor.id = 'doctor-medical-profile-editor';
            editor.innerHTML = `
                <h3>Structured Medical Description</h3>
                <div class="medical-profile-grid">
                    <div class="form-group"><label>Patient Background</label><textarea id="profile-background" placeholder="Living context, family support, baseline mobility..."></textarea></div>
                    <div class="form-group"><label>Medical History</label><textarea id="profile-history" placeholder="Past admissions, surgeries, major diagnoses..."></textarea></div>
                    <div class="form-group"><label>Lifestyle Conditions</label><textarea id="profile-lifestyle" placeholder="Diet, activity, smoking history, sleep, fall risk..."></textarea></div>
                    <div class="form-group"><label>Insurance Information</label><textarea id="profile-insurance" placeholder="Ayushman/insurance status, policy notes, approval status..."></textarea></div>
                    <div class="form-group"><label>Treatment Summary</label><textarea id="profile-treatment" placeholder="Current treatment plan and stabilization goals..."></textarea></div>
                    <div class="form-group"><label>Emergency Observations</label><textarea id="profile-emergency" placeholder="Emergency triggers, ambulance notes, escalation observations..."></textarea></div>
                    <div class="form-group"><label>Chronic Condition Details</label><textarea id="profile-chronic" placeholder="Diabetes, cardiac, COPD, renal, neuro conditions..."></textarea></div>
                    <div class="form-group"><label>Monitoring Recommendations</label><textarea id="profile-recommendations" placeholder="Doctor instructions for patient portal monitoring..."></textarea></div>
                    <div class="form-group"><label>Doctor Remarks</label><textarea id="profile-remarks" placeholder="Clinical remarks for hospital/caretaker handoff..."></textarea></div>
                    <div class="form-group"><label>Risk Assessment Notes</label><textarea id="profile-risk-notes" placeholder="Risk explanation, insurance/hospital justification..."></textarea></div>
                </div>
                <button class="btn btn-secondary" id="btn-save-medical-profile" style="width:100%; margin-top:0.75rem;">Save Medical Profile to Patient Portal</button>`;
            notesButton.closest('.detail-card').insertAdjacentElement('afterend', editor);
        }
    }

    function bindDoctorMedicalProfileSave() {
        document.getElementById('btn-save-medical-profile')?.addEventListener('click', saveDoctorMedicalProfile);
    }

    const originalDisplay = window.displayPatientDetails || displayPatientDetails;
    if (typeof originalDisplay === 'function' && !originalDisplay.__profileWrapped) {
        window.displayPatientDetails = displayPatientDetails = function(id) {
            originalDisplay(id);
            hydrateDoctorMedicalProfile(id);
        };
        displayPatientDetails.__profileWrapped = true;
    }

    function hydrateDoctorMedicalProfile(id) {
        const patient = getPatientById(id);
        if (!patient) return;
        const profile = patient.medicalProfile || buildDefaultProfile(patient);
        setValue('profile-background', profile.background);
        setValue('profile-history', profile.history || patient.medicalHistory || patient.doctorNotes || '');
        setValue('profile-lifestyle', profile.lifestyle);
        setValue('profile-insurance', profile.insuranceInfo);
        setValue('profile-treatment', profile.treatmentSummary);
        setValue('profile-emergency', profile.emergencyObservations);
        setValue('profile-chronic', profile.chronicDetails || patient.diseases || '');
        setValue('profile-recommendations', profile.recommendations);
        setValue('profile-remarks', profile.doctorRemarks || patient.doctorNotes || '');
        setValue('profile-risk-notes', profile.riskNotes);
        renderDoctorProfileSummary(patient, profile);
    }

    function saveDoctorMedicalProfile() {
        if (!selectedPatientId) {
            alert('Please select a patient first');
            return;
        }
        const patient = getPatientById(selectedPatientId);
        if (!patient) return;
        patient.medicalProfile = collectProfile(patient);
        patient.medicalHistory = patient.medicalProfile.history || patient.medicalHistory;
        patient.insuranceInfo = patient.medicalProfile.insuranceInfo;
        patient.doctorNotes = valueOfDoctor('profile-remarks') || patient.doctorNotes;
        patient.emergencyWorkflow = {
            ...(patient.emergencyWorkflow || buildDoctorWorkflow(patient.status)),
            logs: appendDoctorLog(patient, 'Structured medical profile updated for patient portal and hospital handoff.')
        };
        savePatients();
        displayPatientDetails(selectedPatientId);
        alert('Medical profile synchronized to JeevanBandh AI patient portal.');
    }

    function collectProfile(patient) {
        return {
            background: valueOfDoctor('profile-background'),
            history: valueOfDoctor('profile-history'),
            lifestyle: valueOfDoctor('profile-lifestyle'),
            insuranceInfo: valueOfDoctor('profile-insurance'),
            treatmentSummary: valueOfDoctor('profile-treatment'),
            emergencyObservations: valueOfDoctor('profile-emergency'),
            chronicDetails: valueOfDoctor('profile-chronic'),
            recommendations: valueOfDoctor('profile-recommendations'),
            doctorRemarks: valueOfDoctor('profile-remarks'),
            riskNotes: valueOfDoctor('profile-risk-notes'),
            updatedAt: new Date().toLocaleString()
        };
    }

    function buildDefaultProfile(patient) {
        return {
            background: `${patient.name || 'Patient'} is enrolled for elderly preventive monitoring with family and doctor oversight.`,
            history: patient.medicalHistory || patient.doctorNotes || 'Medical history pending doctor update.',
            lifestyle: 'Daily vitals monitoring, medication adherence review, fall-risk and stress observation recommended.',
            insuranceInfo: patient.insuranceInfo || 'Insurance/Ayushman eligibility not verified.',
            treatmentSummary: patient.doctorNotes || 'Continue current monitoring and medication plan.',
            emergencyObservations: patient.emergencyReason || 'No active emergency observation recorded.',
            chronicDetails: patient.diseases || patient.chronicDiseases || 'Routine monitoring',
            recommendations: 'Maintain medicine compliance, monitor BP/SpO2/glucose, and escalate if AI risk rises.',
            doctorRemarks: patient.doctorNotes || '',
            riskNotes: `Current risk level: ${(patient.riskLevel || 'safe').toUpperCase()}.`,
            updatedAt: patient.lastUpdated ? new Date(patient.lastUpdated).toLocaleString() : new Date().toLocaleString()
        };
    }

    function renderDoctorProfileSummary(patient, profile) {
        const grid = document.getElementById('doctor-profile-summary-grid');
        if (!grid) return;
        grid.innerHTML = [
            summaryCell('Health overview', profile.background || patient.medicalHistory || 'Not recorded'),
            summaryCell('Insurance', profile.insuranceInfo || 'Verification pending'),
            summaryCell('Treatment', profile.treatmentSummary || patient.doctorNotes || 'Monitoring active'),
            summaryCell('Chronic conditions', profile.chronicDetails || patient.diseases || 'None recorded'),
            summaryCell('Emergency notes', profile.emergencyObservations || patient.emergencyReason || 'No active emergency'),
            summaryCell('Recommendations', profile.recommendations || 'Continue current care plan')
        ].join('');
    }

    function summaryCell(label, value) {
        return `<div class="profile-summary-cell"><span>${label}</span><strong>${escapeHtml(value || 'Not recorded')}</strong></div>`;
    }

    function setValue(id, value) { const el = document.getElementById(id); if (el) el.value = value || ''; }
    function escapeHtml(value) { return String(value).replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[char])); }
})();
