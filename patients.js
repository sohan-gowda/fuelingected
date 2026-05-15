// ==================== UNIFIED PATIENT DATABASE ====================
// Single source of truth for both Doctor and Patient portals
// Data synced via localStorage (key: 'g1_patients')

let patientDatabase = [];

// ==================== INITIALIZATION ====================

function initializePatientDatabase() {
    const storedPatients = localStorage.getItem('g1_patients');
    
    if (storedPatients) {
        try {
            patientDatabase = JSON.parse(storedPatients);
            console.log('✅ Loaded', patientDatabase.length, 'patients from localStorage');
        } catch (e) {
            console.error('❌ Error loading patients:', e);
            patientDatabase = createDefaultPatients();
            saveToLocalStorage();
        }
    } else {
        console.log('📦 No existing data. Creating default patients...');
        patientDatabase = createDefaultPatients();
        saveToLocalStorage();
    }
    
    return patientDatabase;
}

function saveToLocalStorage() {
    try {
        localStorage.setItem('g1_patients', JSON.stringify(patientDatabase));
        localStorage.setItem('g1_last_update', Date.now().toString());
        console.log('💾 Saved', patientDatabase.length, 'patients to localStorage');
    } catch (e) {
        console.error('❌ Error saving to localStorage:', e);
    }
}

// ==================== DEFAULT PATIENT DATA ====================

function createDefaultPatients() {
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
            vitals: {
                heartRate: 78,
                oxygen: 96,
                bpSys: 135,
                bpDia: 85,
                diabetes: 110
            },
            riskLevel: 'safe',
            status: 'normal',
            doctorNotes: 'Patient stable. Continue current medication.',
            lastUpdated: Date.now(),
            // Extended data for patient portal
            address: 'Mumbai, Maharashtra',
            chronicDiseases: ['Cardiac irregularity', 'Type 2 Diabetes', 'Hypertension'],
            medicalHistory: 'Recent angioplasty (2025), elevated A1C levels, family history of stroke',
            assignedHospital: 'Metro Health Emergency',
            lastVisit: '2026-05-09',
            medicinesList: [
                { name: 'CardioShield (Aspirin 75mg)', time: '08:00', dosage: '1 tablet' },
                { name: 'GlucoseGuard (Metformin 500mg)', time: '12:00', dosage: '2 tablets' },
                { name: 'PressureCalm (Lisinopril 10mg)', time: '18:00', dosage: '1 tablet' }
            ],
            medicineCompliance: 92,
            riskHistory: [12, 14, 16, 15, 18, 22, 19, 15, 12, 14, 16, 18]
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
            vitals: {
                heartRate: 82,
                oxygen: 94,
                bpSys: 142,
                bpDia: 88,
                diabetes: 145
            },
            riskLevel: 'warning',
            status: 'normal',
            doctorNotes: 'Monitor blood sugar levels closely.',
            lastUpdated: Date.now(),
            address: 'Delhi, Delhi',
            chronicDiseases: ['Hypertension', 'Coronary Artery Disease', 'Atrial Fibrillation'],
            medicalHistory: 'Stent placement 3 years ago, irregular heartbeat, sleep apnea',
            assignedHospital: 'Max Healthcare Delhi',
            lastVisit: '2026-04-28',
            medicinesList: [
                { name: 'BeatSync (Beta-Blocker)', time: '08:00', dosage: '1 tablet' },
                { name: 'BloodFlow (Atorvastatin 20mg)', time: '20:00', dosage: '1 tablet' },
                { name: 'RhythmGuard (Digoxin 0.25mg)', time: '12:00', dosage: '1 tablet' }
            ],
            medicineCompliance: 78,
            riskHistory: [28, 32, 31, 35, 38, 42, 45, 48, 52, 55, 58, 60]
        },
        {
            id: 'JB-003',
            name: 'Lakshmi Iyer',
            age: 75,
            gender: 'Female',
            bloodGroup: 'AB-',
            phone: '+91 76543 21098',
            diseases: 'COPD, Cardiac Arrhythmia',
            medicines: 'Salbutamol Inhaler (as needed), Digoxin 0.25mg (08:00)',
            emergencyContact: 'Daughter - Meera (+91 76543 21099)',
            hospital: 'Fortis Hospital, Bangalore',
            vitals: {
                heartRate: 95,
                oxygen: 89,
                bpSys: 155,
                bpDia: 95,
                diabetes: 98
            },
            riskLevel: 'critical',
            status: 'emergency',
            doctorNotes: 'HIGH RISK: Oxygen levels dropping. Immediate monitoring required.',
            lastUpdated: Date.now(),
            address: 'Bangalore, Karnataka',
            chronicDiseases: ['Type 2 Diabetes', 'Chronic Kidney Disease', 'Osteoporosis'],
            medicalHistory: 'Dialysis patient, multiple hospital admissions last year, fragile health',
            assignedHospital: 'Apollo Bangalore',
            lastVisit: '2026-05-01',
            medicinesList: [
                { name: 'InsulinPro (Insulin injection)', time: '08:00', dosage: '20 units' },
                { name: 'KidneyGuard (Phosphate binder)', time: '12:00', dosage: '2 tablets' },
                { name: 'BoneHealth (Calcium supplement)', time: '18:00', dosage: '1 tablet' }
            ],
            medicineCompliance: 65,
            riskHistory: [48, 52, 56, 60, 62, 65, 68, 70, 72, 74, 76, 78]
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
            vitals: {
                heartRate: 76,
                oxygen: 97,
                bpSys: 138,
                bpDia: 82,
                diabetes: 105
            },
            riskLevel: 'safe',
            status: 'normal',
            doctorNotes: 'Kidney function stable. Continue monitoring.',
            lastUpdated: Date.now(),
            address: 'Chandigarh, Punjab',
            chronicDiseases: ['COPD', 'Hypertension', 'Gastric Ulcer'],
            medicalHistory: 'Former smoker, chronic lung issues, frequent respiratory infections',
            assignedHospital: 'Fortis Chandigarh',
            lastVisit: '2026-05-05',
            medicinesList: [
                { name: 'BreatheEasy (Salbutamol inhaler)', time: '08:00', dosage: '2 puffs' },
                { name: 'LungGuard (Fluticasone inhaler)', time: '18:00', dosage: '2 puffs' },
                { name: 'PressureFree (Enalapril 5mg)', time: '12:00', dosage: '1 tablet' }
            ],
            medicineCompliance: 55,
            riskHistory: [38, 42, 45, 48, 52, 56, 60, 64, 68, 70, 72, 74]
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
            vitals: {
                heartRate: 80,
                oxygen: 95,
                bpSys: 130,
                bpDia: 80,
                diabetes: 160
            },
            riskLevel: 'warning',
            status: 'normal',
            doctorNotes: 'Diabetes slightly elevated. Adjust insulin dosage.',
            lastUpdated: Date.now(),
            address: 'Ahmedabad, Gujarat',
            chronicDiseases: ['Dementia (Early Stage)', 'Hypertension', 'Arthritis'],
            medicalHistory: 'Memory issues, confusion, cognitive decline, lives with family',
            assignedHospital: 'Zydus Ahmedabad',
            lastVisit: '2026-05-02',
            medicinesList: [
                { name: 'MindGuard (Donepezil 10mg)', time: '08:00', dosage: '1 tablet' },
                { name: 'PressureControl (Amlodipine 5mg)', time: '18:00', dosage: '1 tablet' },
                { name: 'PainRelief (Paracetamol 500mg)', time: '12:00', dosage: '1 tablet' }
            ],
            medicineCompliance: 72,
            riskHistory: [18, 20, 22, 25, 28, 32, 36, 40, 44, 48, 52, 56]
        }
    ];
}

// ==================== SEARCH & RETRIEVAL FUNCTIONS ====================

function getPatientById(patientId) {
    // Always get fresh data from localStorage
    const storedData = localStorage.getItem('g1_patients');
    const patients = storedData ? JSON.parse(storedData) : patientDatabase;
    
    const patient = patients.find(p => p.id === patientId);
    
    if (patient) {
        console.log('👤 Found patient:', patient.name, '(' + patient.id + ')');
        // Convert vitals format for patient portal compatibility
        return convertPatientFormat(patient);
    }
    
    console.warn('⚠️ Patient not found:', patientId);
    return null;
}

function searchPatients(query) {
    // Always get fresh data from localStorage
    const storedData = localStorage.getItem('g1_patients');
    const patients = storedData ? JSON.parse(storedData) : patientDatabase;
    
    if (!query || query.trim() === '') {
        console.log('🔍 Empty search query');
        return [];
    }
    
    const q = query.toLowerCase().trim();
    console.log('🔍 Searching for:', q);
    
    const results = patients.filter(p => {
        const matchId = p.id && p.id.toLowerCase().includes(q);
        const matchName = p.name && p.name.toLowerCase().includes(q);
        const matchPhone = p.phone && p.phone.includes(q);
        
        return matchId || matchName || matchPhone;
    });
    
    console.log('📊 Search results:', results.length, 'patients found');
    
    // Convert format for patient portal
    return results.map(p => convertPatientFormat(p));
}

function getAllPatients() {
    const storedData = localStorage.getItem('g1_patients');
    const patients = storedData ? JSON.parse(storedData) : patientDatabase;
    return patients.map(p => convertPatientFormat(p));
}

// ==================== FORMAT CONVERSION ====================

function convertPatientFormat(patient) {
    // Ensure patient has all required fields for patient portal
    return {
        id: patient.id,
        name: patient.name,
        age: patient.age,
        gender: patient.gender,
        bloodGroup: patient.bloodGroup,
        phone: patient.phone,
        address: patient.address || patient.hospital,
        chronicDiseases: patient.chronicDiseases || patient.diseases.split(', '),
        medicalHistory: patient.medicalHistory || patient.doctorNotes,
        emergencyContact: patient.emergencyContact,
        assignedHospital: patient.assignedHospital || patient.hospital,
        lastVisit: patient.lastVisit || new Date().toISOString().split('T')[0],
        medicines: patient.medicinesList || parseMedicines(patient.medicines),
        vitals: {
            heartRate: patient.vitals.heartRate,
            oxygen: patient.vitals.oxygen,
            systolic: patient.vitals.bpSys,
            diastolic: patient.vitals.bpDia,
            diabetes: patient.vitals.diabetes
        },
        medicineCompliance: patient.medicineCompliance || 85,
        riskHistory: patient.riskHistory || [20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42],
        riskLevel: patient.riskLevel,
        status: patient.status,
        doctorNotes: patient.doctorNotes
    };
}

function parseMedicines(medicineString) {
    if (!medicineString) return [];
    
    // Parse medicine string into array of objects
    const meds = medicineString.split('),').map(m => m.trim() + (m.includes(')') ? '' : ')'));
    
    return meds.map(med => {
        const match = med.match(/(.+?)\s*\((\d{2}:\d{2}(?:,\s*\d{2}:\d{2})*)\)/);
        if (match) {
            return {
                name: match[1].trim(),
                time: match[2].split(',')[0].trim(),
                dosage: '1 tablet'
            };
        }
        return {
            name: med,
            time: '08:00',
            dosage: '1 tablet'
        };
    });
}

// ==================== HOSPITAL DATABASE ====================

const hospitalDatabase = [
    { id: 'H-001', name: 'Metro Health Emergency', city: 'Mumbai', distance: 2.8, phone: '+91 22 6754 3210', ambulanceETA: 8 },
    { id: 'H-002', name: 'Max Healthcare Delhi', city: 'Delhi', distance: 3.2, phone: '+91 11 4166 7890', ambulanceETA: 6 },
    { id: 'H-003', name: 'Apollo Bangalore', city: 'Bangalore', distance: 4.1, phone: '+91 80 4060 4060', ambulanceETA: 10 },
    { id: 'H-004', name: 'Fortis Chandigarh', city: 'Chandigarh', distance: 2.5, phone: '+91 172 503 0000', ambulanceETA: 5 },
    { id: 'H-005', name: 'Zydus Ahmedabad', city: 'Ahmedabad', distance: 3.5, phone: '+91 79 6110 0000', ambulanceETA: 7 },
    { id: 'H-006', name: 'AMRI Kolkata', city: 'Kolkata', distance: 3.8, phone: '+91 33 3000 1000', ambulanceETA: 9 },
    { id: 'H-007', name: 'Ruby Hall Pune', city: 'Pune', distance: 2.3, phone: '+91 20 6630 5000', ambulanceETA: 5 },
    { id: 'H-008', name: 'Medanta Lucknow', city: 'Lucknow', distance: 4.2, phone: '+91 522 408 6000', ambulanceETA: 11 },
    { id: 'H-009', name: 'Apollo Chennai', city: 'Chennai', distance: 3.9, phone: '+91 44 2829 0000', ambulanceETA: 8 },
    { id: 'H-010', name: 'Max Jaipur', city: 'Jaipur', distance: 3.1, phone: '+91 141 660 7800', ambulanceETA: 7 }
];

function getHospitalById(hospitalId) {
    return hospitalDatabase.find(h => h.id === hospitalId);
}

function getAllHospitals() {
    return hospitalDatabase;
}

// ==================== AUTO-INITIALIZE ====================

if (typeof window !== 'undefined') {
    window.patientDatabase = initializePatientDatabase();
    console.log('🏥 Patient Database Ready:', window.patientDatabase.length, 'patients');
    console.log('🔍 Search test: Try searching for "Maya", "JB-001", or "+91 98765"');
}

// ==================== FINAL CROSS-FOLDER FORMAT NORMALIZATION ====================
// Keeps JeevanBandh-AI compatible with JeevanBandh- doc domain doctor/patient records.
function convertPatientFormat(patient) {
    const rawDiseases = patient.diseases || patient.condition || '';
    const chronicDiseases = Array.isArray(patient.chronicDiseases)
        ? patient.chronicDiseases
        : rawDiseases.split(',').map(d => d.trim()).filter(Boolean);
    const medicines = Array.isArray(patient.medicinesList)
        ? patient.medicinesList
        : Array.isArray(patient.medicines)
            ? patient.medicines
            : parseMedicines(patient.medicines || '');
    const vitals = patient.vitals || {};

    return {
        id: patient.id,
        name: patient.name || 'Unknown Patient',
        age: patient.age || 0,
        gender: patient.gender || 'N/A',
        bloodGroup: patient.bloodGroup || 'N/A',
        phone: patient.phone || 'N/A',
        address: patient.address || patient.location || patient.hospital || 'Home monitoring zone',
        chronicDiseases: chronicDiseases.length ? chronicDiseases : ['Routine monitoring'],
        medicalHistory: patient.medicalHistory || patient.doctorNotes || 'No medical history recorded',
        emergencyContact: patient.emergencyContact || 'Emergency contact not set',
        assignedHospital: patient.assignedHospital || patient.hospital || 'Network hospital pending',
        assignedDoctor: patient.assignedDoctor || 'JeevanBandh Care Team',
        lastVisit: patient.lastVisit || patient.lastHospitalVisit || new Date().toISOString().split('T')[0],
        medicines,
        vitals: {
            heartRate: Number(vitals.heartRate || 78),
            oxygen: Number(vitals.oxygen || 97),
            systolic: Number(vitals.bpSys || vitals.systolic || 122),
            diastolic: Number(vitals.bpDia || vitals.diastolic || 80),
            diabetes: Number(vitals.diabetes || 110)
        },
        medicineCompliance: Number(patient.medicineCompliance ?? 90),
        riskHistory: patient.riskHistory || patient.analytics?.risk || [20, 22, 24, 26, 28, 30, 32, 34, 36, 38, 40, 42],
        riskLevel: patient.riskLevel || 'safe',
        status: patient.status || 'normal',
        doctorNotes: patient.doctorNotes || '',
                medicalProfile: patient.medicalProfile || null,
        insuranceInfo: patient.insuranceInfo || patient.medicalProfile?.insuranceInfo || '',
        emergencyWorkflow: patient.emergencyWorkflow || null,
        communication: patient.communication || null
    };
}

function parseMedicines(medicineString) {
    if (!medicineString || typeof medicineString !== 'string') return [];
    return medicineString.split(/,(?=\s*[^()]*(?:\(|$))/).map(item => item.trim()).filter(Boolean).map(med => {
        const match = med.match(/(.+?)\s*\(([^)]+)\)/);
        return {
            name: match ? match[1].trim() : med,
            time: match ? match[2].split(',')[0].trim() : '08:00',
            dosage: '1 dose'
        };
    });
}



