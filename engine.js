// ==================== PROFESSIONAL HEALTHCARE MONITORING ENGINE ====================
// Enterprise-grade emergency response with complete patient lifecycle tracking

// ==================== GLOBAL STATE ====================

let currentPatient = null;
let currentPatientState = {};
let healthSimulationInterval = null;
let emergencyStageInterval = null;
let ambulanceTrackingInterval = null;
let recoveryInterval = null;
let medicineCheckInterval = null;

// Emergency response stages (realistic healthcare workflow)
const EMERGENCY_STAGES = {
    RISK_DETECTED: { id: 1, label: 'Risk Detected', duration: 2000, description: 'AI detected critical vitals' },
    FAMILY_ALERTED: { id: 2, label: 'Family Alerted', duration: 3000, description: 'Emergency contact notified' },
    HOSPITAL_NOTIFIED: { id: 3, label: 'Hospital Notified', duration: 3000, description: 'Emergency department alerted' },
    AMBULANCE_DISPATCHED: { id: 4, label: 'Ambulance Dispatched', duration: 4000, description: 'Medical team en route' },
    UNDER_MONITORING: { id: 5, label: 'Under Monitoring', duration: 0, description: 'Continuous observation active' },
    STABILIZING: { id: 6, label: 'Stabilizing', duration: 0, description: 'Patient condition improving' },
    STABILIZED: { id: 7, label: 'Stabilized', duration: 0, description: 'Emergency resolved' }
};

// Patient status states (professional healthcare terminology)
const PATIENT_STATUS = {
    STABLE: 'Stable',
    MONITORING: 'Monitoring',
    WARNING: 'Warning',
    CRITICAL: 'Critical',
    EMERGENCY_ACTIVE: 'Emergency Active',
    UNDER_OBSERVATION: 'Under Observation',
    STABILIZING: 'Stabilizing',
    RECOVERING: 'Recovering'
};

// Emergency activity log (complete audit trail)
let emergencyLog = [];
let healthTimeline = [];

// ==================== STATE INITIALIZATION ====================

function initializePatientState(patientData) {
    currentPatient = patientData;
    
    // Initialize comprehensive patient state with full lifecycle tracking
    currentPatientState = {
        // Vitals (real-time monitoring)
        ...patientData.vitals,
        
        // Medicine tracking (compliance management)
        medicineCompliance: patientData.medicineCompliance,
        missedMedicines: 0,
        lastMedicineCheck: new Date(),
        nextMedicineTime: calculateNextMedicineTime(patientData.medicines),
        medicineReminders: [],
        
        // Emergency state (multi-stage workflow)
        emergencyActive: false,
        emergencyAcknowledged: false,
        emergencyStage: 0,
        emergencyStartTime: null,
        emergencyCaseId: null,
        emergencyDuration: 0,
        emergencyCancelledAt: null,
        
        // Patient status (professional healthcare states)
        patientStatus: PATIENT_STATUS.STABLE,
        observationLevel: 'Standard',
        
        // Hospital assignment (emergency response)
        hospitalAssigned: getHospitalById(findPatientHospitalId(patientData.id)),
        hospitalAccepted: false,
        emergencyBedAvailable: true,
        icuAvailable: true,
        assignedDoctor: 'Dr. ' + generateDoctorName(),
        
        // Ambulance tracking (real-time ETA)
        ambulanceDispatched: false,
        ambulanceETA: 0,
        ambulanceStatus: 'Standby',
        ambulanceLocation: 'Hospital',
        
        // Risk assessment (AI-powered)
        riskScore: 0,
        riskState: 'SAFE',
        riskDetail: 'Patient stable.',
        previousRiskState: 'SAFE',
        cardiacRisk: 0,
        strokeRisk: 0,
        diabetesRisk: 0,
        
        // AI insights (intelligent observations)
        aiInsights: [],
        lastInsightUpdate: Date.now(),
        
        // Chart history (trend analysis)
        chartHistory: {
            heart: [...patientData.riskHistory],
            oxygen: Array.from({ length: 12 }, () => 97 + Math.random() * 3),
            bloodPressure: Array.from({ length: 12 }, () => patientData.vitals.systolic),
            diabetes: Array.from({ length: 12 }, () => patientData.vitals.diabetes),
            compliance: Array.from({ length: 12 }, () => patientData.medicineCompliance)
        },
        
        // Stabilization tracking (recovery process)
        isStabilizing: false,
        stabilizationProgress: 0,
        recoveryStartTime: null,
        
        // Health timeline (complete history)
        lastEmergency: null,
        totalEmergencies: 0,
        lastHospitalVisit: patientData.lastVisit
    };
    
    // Initialize logs and timeline
    emergencyLog = [];
    healthTimeline = [];
    addToHealthTimeline('Patient Registered', 'Patient loaded into monitoring system', 'info');
    addToEmergencyLog('System initialized', `Patient ${patientData.name} loaded into monitoring system`);
    
    // Start medicine compliance monitoring
    startMedicineMonitoring();
}

function calculateNextMedicineTime(medicines) {
    if (!medicines || medicines.length === 0) return null;
    const now = new Date();
    const times = medicines.map(m => {
        const [h, min] = m.time.split(':');
        const medTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, min);
        if (medTime < now) medTime.setDate(medTime.getDate() + 1);
        return medTime;
    });
    return times.sort((a, b) => a - b)[0];
}

function generateDoctorName() {
    const names = ['Sharma', 'Patel', 'Kumar', 'Singh', 'Reddy', 'Iyer', 'Gupta', 'Mehta'];
    return names[Math.floor(Math.random() * names.length)];
}

function startMedicineMonitoring() {
    if (medicineCheckInterval) clearInterval(medicineCheckInterval);
    medicineCheckInterval = setInterval(() => {
        checkMedicineCompliance();
    }, 60000); // Check every minute
}

function checkMedicineCompliance() {
    if (!currentPatient || !currentPatient.medicines) return;
    
    const now = new Date();
    const nextMed = currentPatientState.nextMedicineTime;
    
    if (nextMed && now >= nextMed) {
        // Medicine time passed - check if taken
        const timeSinceDue = (now - nextMed) / 60000; // minutes
        if (timeSinceDue > 30) {
            // Medicine missed (30 min grace period)
            currentPatientState.missedMedicines++;
            currentPatientState.medicineCompliance = Math.max(30, currentPatientState.medicineCompliance - 8);
            addToHealthTimeline('Medicine Missed', 'Patient missed scheduled medication', 'warning');
            vibrationAlert('missed-medicine');
            speak('Medicine reminder. Please take your scheduled medication.');
        }
        // Update next medicine time
        currentPatientState.nextMedicineTime = calculateNextMedicineTime(currentPatient.medicines);
    }
}

function findPatientHospitalId(patientId) {
    const patient = getPatientById(patientId);
    const hospital = hospitalDatabase.find(h => h.name === patient.assignedHospital);
    return hospital ? hospital.id : 'H-001';
}

// ==================== REALISTIC HEALTH SIMULATION ====================

function simulateHealthChanges() {
    if (!currentPatient) return;
    
    // Don't simulate during active emergency (before acknowledgment)
    if (currentPatientState.emergencyActive && !currentPatientState.emergencyAcknowledged) return;
    
    // Gradual stabilization during recovery
    if (currentPatientState.isStabilizing) {
        stabilizeVitals();
        return;
    }
    
    // Normal health simulation with realistic drift
    const driftFactor = currentPatientState.emergencyAcknowledged ? 0.3 : 1.0; // Slower changes during monitoring
    
    // Heart rate - gradual changes
    const heartRateDrift = (Math.random() - 0.5) * 3 * driftFactor;
    currentPatientState.heartRate = Math.max(55, Math.min(130, 
        currentPatientState.heartRate + heartRateDrift
    ));
    
    // Oxygen - small fluctuations
    const oxygenDrift = (Math.random() - 0.5) * 1.5 * driftFactor;
    currentPatientState.oxygen = Math.max(85, Math.min(100,
        currentPatientState.oxygen + oxygenDrift
    ));
    
    // Blood pressure - gradual changes
    const systolicDrift = (Math.random() - 0.5) * 2 * driftFactor;
    const diastolicDrift = (Math.random() - 0.5) * 1.5 * driftFactor;
    currentPatientState.systolic = Math.max(90, Math.min(200,
        currentPatientState.systolic + systolicDrift
    ));
    currentPatientState.diastolic = Math.max(50, Math.min(120,
        currentPatientState.diastolic + diastolicDrift
    ));
    
    // Diabetes - slow changes
    const diabetesDrift = (Math.random() - 0.5) * 5 * driftFactor;
    currentPatientState.diabetes = Math.max(60, Math.min(350,
        currentPatientState.diabetes + diabetesDrift
    ));
    
    // Update chart history
    updateChartHistory();
    
    // Compute risk
    computeAIRisk();
    
    // Generate AI insights
    generateAIInsights();
}

function stabilizeVitals() {
    // Gradually return vitals to baseline
    const targetHeartRate = currentPatient.vitals.heartRate;
    const targetOxygen = currentPatient.vitals.oxygen;
    const targetSystolic = currentPatient.vitals.systolic;
    const targetDiastolic = currentPatient.vitals.diastolic;
    const targetDiabetes = currentPatient.vitals.diabetes;
    
    // Smooth transition (10% per update)
    currentPatientState.heartRate += (targetHeartRate - currentPatientState.heartRate) * 0.1;
    currentPatientState.oxygen += (targetOxygen - currentPatientState.oxygen) * 0.1;
    currentPatientState.systolic += (targetSystolic - currentPatientState.systolic) * 0.1;
    currentPatientState.diastolic += (targetDiastolic - currentPatientState.diastolic) * 0.1;
    currentPatientState.diabetes += (targetDiabetes - currentPatientState.diabetes) * 0.1;
    
    // Update stabilization progress
    currentPatientState.stabilizationProgress += 5;
    
    // Check if stabilization complete
    if (currentPatientState.stabilizationProgress >= 100) {
        completeStabilization();
    }
    
    // Update chart history
    updateChartHistory();
    
    // Recompute risk
    computeAIRisk();
    
    // Update insights
    generateAIInsights();
}

function completeStabilization() {
    currentPatientState.isStabilizing = false;
    currentPatientState.stabilizationProgress = 100;
    currentPatientState.patientStatus = PATIENT_STATUS.STABLE;
    currentPatientState.emergencyActive = false;
    currentPatientState.emergencyAcknowledged = false;
    currentPatientState.emergencyStage = EMERGENCY_STAGES.STABILIZED.id;
    currentPatientState.observationLevel = 'Standard';
    
    // Clear emergency visuals
    document.body.classList.remove('emergency');
    
    // Update emergency history
    if (currentPatientState.emergencyStartTime) {
        const duration = Math.round((Date.now() - currentPatientState.emergencyStartTime) / 60000);
        currentPatientState.lastEmergency = {
            caseId: currentPatientState.emergencyCaseId,
            startTime: currentPatientState.emergencyStartTime,
            duration: duration,
            resolved: new Date()
        };
    }
    
    addToHealthTimeline('Patient Stabilized', 'All vitals returned to normal range. Emergency resolved.', 'success');
    addToEmergencyLog('Patient stabilized', 'All vitals returned to normal range');
    speak('Patient condition stabilized. Emergency resolved.');
}

function updateChartHistory() {
    currentPatientState.chartHistory.heart.push(currentPatientState.heartRate);
    if (currentPatientState.chartHistory.heart.length > 12) {
        currentPatientState.chartHistory.heart.shift();
    }
    
    currentPatientState.chartHistory.oxygen.push(currentPatientState.oxygen);
    if (currentPatientState.chartHistory.oxygen.length > 12) {
        currentPatientState.chartHistory.oxygen.shift();
    }
    
    currentPatientState.chartHistory.bloodPressure.push(currentPatientState.systolic);
    if (currentPatientState.chartHistory.bloodPressure.length > 12) {
        currentPatientState.chartHistory.bloodPressure.shift();
    }
    
    currentPatientState.chartHistory.diabetes.push(currentPatientState.diabetes);
    if (currentPatientState.chartHistory.diabetes.length > 12) {
        currentPatientState.chartHistory.diabetes.shift();
    }
    
    currentPatientState.chartHistory.compliance.push(currentPatientState.medicineCompliance);
    if (currentPatientState.chartHistory.compliance.length > 12) {
        currentPatientState.chartHistory.compliance.shift();
    }
}

// ==================== AI RISK DETECTION ====================

function computeAIRisk() {
    let riskScore = 0;
    let riskFactors = [];
    
    // Store previous state
    currentPatientState.previousRiskState = currentPatientState.riskState;
    
    // Age factor (elderly baseline risk)
    if (currentPatient.age > 70) riskScore += 8;
    if (currentPatient.age > 75) riskScore += 6;
    
    // Cardiac factors (heart rate abnormalities)
    if (currentPatientState.heartRate > 110) {
        riskScore += 24;
        riskFactors.push('severe tachycardia');
    } else if (currentPatientState.heartRate > 95) {
        riskScore += 12;
        riskFactors.push('elevated heart rate');
    } else if (currentPatientState.heartRate < 50) {
        riskScore += 18;
        riskFactors.push('severe bradycardia');
    }
    
    // Oxygen saturation (respiratory function)
    if (currentPatientState.oxygen < 90) {
        riskScore += 28;
        riskFactors.push('critical oxygen drop');
    } else if (currentPatientState.oxygen < 94) {
        riskScore += 16;
        riskFactors.push('low oxygen saturation');
    }
    
    // Blood pressure (cardiovascular stress)
    if (currentPatientState.systolic > 180 || currentPatientState.diastolic > 110) {
        riskScore += 22;
        riskFactors.push('hypertensive crisis');
    } else if (currentPatientState.systolic > 160 || currentPatientState.diastolic > 100) {
        riskScore += 14;
        riskFactors.push('elevated blood pressure');
    } else if (currentPatientState.systolic < 90 || currentPatientState.diastolic < 60) {
        riskScore += 20;
        riskFactors.push('hypotensive risk');
    }
    
    // Diabetes control (metabolic stability)
    if (currentPatientState.diabetes > 300) {
        riskScore += 16;
        riskFactors.push('severe hyperglycemia');
    } else if (currentPatientState.diabetes > 200) {
        riskScore += 8;
        riskFactors.push('high blood sugar');
    } else if (currentPatientState.diabetes < 70) {
        riskScore += 18;
        riskFactors.push('hypoglycemic risk');
    }
    
    // Medicine compliance (treatment adherence)
    if (currentPatientState.medicineCompliance < 50) {
        riskScore += 20;
        riskFactors.push('critical medicine non-compliance');
    } else if (currentPatientState.medicineCompliance < 70) {
        riskScore += 12;
        riskFactors.push('poor medication adherence');
    }
    
    // Chronic disease multiplier (pre-existing conditions)
    if (currentPatient.chronicDiseases.includes('Cardiac irregularity') ||
        currentPatient.chronicDiseases.includes('Coronary Artery Disease')) {
        riskScore += 15;
    }
    if (currentPatient.chronicDiseases.includes('Type 2 Diabetes') ||
        currentPatient.chronicDiseases.includes('Type 1 Diabetes')) {
        riskScore += 10;
    }
    
    currentPatientState.riskScore = Math.min(100, riskScore);
    
    // Calculate specific risk probabilities (AI prediction engine)
    calculatePredictiveRisks();
    
    // Determine risk state
    if (currentPatientState.riskScore >= 75) {
        currentPatientState.riskState = 'CRITICAL';
        currentPatientState.riskDetail = riskFactors.length > 0 
            ? `Critical: ${riskFactors[0]}`
            : 'Critical condition detected';
        
        // Only trigger emergency if not already active
        if (!currentPatientState.emergencyActive) {
            triggerEmergency();
        }
    } else if (currentPatientState.riskScore >= 45) {
        currentPatientState.riskState = 'WARNING';
        currentPatientState.riskDetail = riskFactors.length > 0 
            ? `Warning: ${riskFactors[0]}`
            : 'Elevated risk detected';
        
        if (!currentPatientState.emergencyActive) {
            currentPatientState.patientStatus = PATIENT_STATUS.WARNING;
            currentPatientState.observationLevel = 'Enhanced';
        }
    } else {
        currentPatientState.riskState = 'SAFE';
        currentPatientState.riskDetail = 'Patient stable. All vitals normal.';
        
        if (!currentPatientState.emergencyActive && !currentPatientState.isStabilizing) {
            currentPatientState.patientStatus = PATIENT_STATUS.STABLE;
            currentPatientState.observationLevel = 'Standard';
        }
    }
}

// ==================== PREDICTIVE RISK ENGINE ====================

function calculatePredictiveRisks() {
    // Cardiac risk (heart attack probability)
    let cardiacRisk = 0;
    
    // Heart rate contribution
    if (currentPatientState.heartRate > 110) cardiacRisk += 35;
    else if (currentPatientState.heartRate > 95) cardiacRisk += 20;
    else if (currentPatientState.heartRate < 50) cardiacRisk += 25;
    
    // Blood pressure contribution
    if (currentPatientState.systolic > 160) cardiacRisk += 25;
    else if (currentPatientState.systolic < 90) cardiacRisk += 20;
    
    // Age and chronic disease factors
    if (currentPatient.age > 70) cardiacRisk += 15;
    if (currentPatient.chronicDiseases.includes('Cardiac irregularity')) cardiacRisk += 20;
    if (currentPatient.chronicDiseases.includes('Coronary Artery Disease')) cardiacRisk += 25;
    
    currentPatientState.cardiacRisk = Math.min(100, cardiacRisk);
    
    // Stroke risk (cerebrovascular event probability)
    let strokeRisk = 0;
    
    // Blood pressure contribution (primary stroke factor)
    if (currentPatientState.systolic > 180) strokeRisk += 40;
    else if (currentPatientState.systolic > 160) strokeRisk += 25;
    else if (currentPatientState.systolic > 140) strokeRisk += 15;
    
    // Heart rate irregularity
    if (currentPatientState.heartRate > 110 || currentPatientState.heartRate < 50) strokeRisk += 20;
    
    // Age factor (stroke risk increases with age)
    if (currentPatient.age > 75) strokeRisk += 20;
    else if (currentPatient.age > 70) strokeRisk += 10;
    
    // Chronic conditions
    if (currentPatient.chronicDiseases.includes('Hypertension')) strokeRisk += 15;
    if (currentPatient.chronicDiseases.includes('Atrial Fibrillation')) strokeRisk += 25;
    
    currentPatientState.strokeRisk = Math.min(100, strokeRisk);
    
    // Diabetes complications risk
    let diabetesRisk = 0;
    
    // Blood sugar levels
    if (currentPatientState.diabetes > 300) diabetesRisk += 45;
    else if (currentPatientState.diabetes > 250) diabetesRisk += 30;
    else if (currentPatientState.diabetes > 200) diabetesRisk += 20;
    else if (currentPatientState.diabetes < 70) diabetesRisk += 35;
    
    // Medicine compliance (critical for diabetes)
    if (currentPatientState.medicineCompliance < 60) diabetesRisk += 25;
    else if (currentPatientState.medicineCompliance < 80) diabetesRisk += 15;
    
    // Chronic diabetes
    if (currentPatient.chronicDiseases.includes('Type 2 Diabetes')) diabetesRisk += 20;
    if (currentPatient.chronicDiseases.includes('Type 1 Diabetes')) diabetesRisk += 25;
    
    currentPatientState.diabetesRisk = Math.min(100, diabetesRisk);
}

// ==================== MULTI-STAGE EMERGENCY SYSTEM ====================

function triggerEmergency() {
    // Prevent re-triggering if emergency is already active and not acknowledged yet
    if (currentPatientState.emergencyActive && !currentPatientState.emergencyAcknowledged) return;
    
    // Don't trigger if emergency was just cancelled (cooldown)
    if (currentPatientState.emergencyCancelledAt && (Date.now() - currentPatientState.emergencyCancelledAt) < 5000) return;
    
    currentPatientState.emergencyActive = true;
    currentPatientState.emergencyAcknowledged = false;
    currentPatientState.emergencyStage = 0;
    currentPatientState.emergencyStartTime = new Date();
    currentPatientState.emergencyCaseId = generateEmergencyCaseId();
    currentPatientState.patientStatus = PATIENT_STATUS.EMERGENCY_ACTIVE;
    currentPatientState.observationLevel = 'Critical';
    currentPatientState.totalEmergencies++;
    currentPatientState.emergencyCancelledAt = null; // Clear cancel cooldown
    
    // Add to logs and timeline
    addToHealthTimeline('Emergency Detected', `Critical condition - Risk score: ${currentPatientState.riskScore}`, 'critical');
    addToEmergencyLog('Emergency detected', `Critical condition - Risk score: ${currentPatientState.riskScore}`);
    
    // Visual and audio alerts
    document.body.classList.add('emergency');
    vibrationAlert('emergency');
    speak('CRITICAL CONDITION DETECTED. EMERGENCY ALERT ACTIVATED.');
    
    // Start emergency stage progression
    progressEmergencyStages();
}

function progressEmergencyStages() {
    if (emergencyStageInterval) clearInterval(emergencyStageInterval);
    
    const stages = [
        EMERGENCY_STAGES.RISK_DETECTED,
        EMERGENCY_STAGES.FAMILY_ALERTED,
        EMERGENCY_STAGES.HOSPITAL_NOTIFIED,
        EMERGENCY_STAGES.AMBULANCE_DISPATCHED,
        EMERGENCY_STAGES.UNDER_MONITORING
    ];
    
    let currentStageIndex = 0;
    
    function advanceStage() {
        if (currentStageIndex >= stages.length) {
            clearInterval(emergencyStageInterval);
            return;
        }
        
        const stage = stages[currentStageIndex];
        currentPatientState.emergencyStage = stage.id;
        
        // Log stage progression
        addToEmergencyLog(stage.label, getStageDescription(stage.id));
        
        // Trigger stage-specific actions
        handleEmergencyStage(stage.id);
        
        currentStageIndex++;
        
        if (currentStageIndex < stages.length) {
            setTimeout(advanceStage, stage.duration);
        }
    }
    
    advanceStage();
}

function handleEmergencyStage(stageId) {
    switch(stageId) {
        case EMERGENCY_STAGES.RISK_DETECTED.id:
            addToHealthTimeline('Risk Detected', 'AI detected critical health condition', 'critical');
            break;
        case EMERGENCY_STAGES.FAMILY_ALERTED.id:
            speak('Family members notified.');
            addToHealthTimeline('Family Alerted', `Emergency contact ${currentPatient.emergencyContact} notified`, 'critical');
            break;
        case EMERGENCY_STAGES.HOSPITAL_NOTIFIED.id:
            currentPatientState.hospitalAccepted = true;
            speak('Hospital response team notified.');
            addToHealthTimeline('Hospital Notified', `${currentPatientState.hospitalAssigned.name} emergency department alerted`, 'critical');
            break;
        case EMERGENCY_STAGES.AMBULANCE_DISPATCHED.id:
            dispatchAmbulance();
            speak('Ambulance dispatched. En route to patient location.');
            addToHealthTimeline('Ambulance Dispatched', `Medical team en route - ETA ${currentPatientState.hospitalAssigned.ambulanceETA} minutes`, 'critical');
            break;
        case EMERGENCY_STAGES.UNDER_MONITORING.id:
            currentPatientState.patientStatus = PATIENT_STATUS.UNDER_OBSERVATION;
            speak('Patient under continuous monitoring.');
            addToHealthTimeline('Under Monitoring', 'Continuous vital sign monitoring activated', 'warning');
            break;
    }
}

function getStageDescription(stageId) {
    const descriptions = {
        1: 'Critical vitals detected by AI monitoring system',
        2: `Emergency contact ${currentPatient.emergencyContact} notified via SMS and call`,
        3: `${currentPatientState.hospitalAssigned.name} emergency department alerted`,
        4: `Ambulance dispatched from ${currentPatientState.hospitalAssigned.name}`,
        5: 'Continuous vital monitoring active. Awaiting medical response.'
    };
    return descriptions[stageId] || '';
}

function generateEmergencyCaseId() {
    const timestamp = Date.now().toString().slice(-6);
    const patientId = currentPatient.id.replace('JB-', '');
    return `EMG-${patientId}-${timestamp}`;
}

// ==================== AMBULANCE TRACKING ====================

function dispatchAmbulance() {
    currentPatientState.ambulanceDispatched = true;
    currentPatientState.ambulanceETA = currentPatientState.hospitalAssigned.ambulanceETA;
    currentPatientState.ambulanceStatus = 'En Route';
    
    // Start ETA countdown
    if (ambulanceTrackingInterval) clearInterval(ambulanceTrackingInterval);
    
    ambulanceTrackingInterval = setInterval(() => {
        if (currentPatientState.ambulanceETA > 0) {
            currentPatientState.ambulanceETA -= 0.1;
            
            // Update status based on ETA
            if (currentPatientState.ambulanceETA < 2) {
                currentPatientState.ambulanceStatus = 'Arriving Soon';
            } else if (currentPatientState.ambulanceETA < 5) {
                currentPatientState.ambulanceStatus = 'Nearby';
            }
        } else {
            currentPatientState.ambulanceETA = 0;
            currentPatientState.ambulanceStatus = 'Arrived';
            clearInterval(ambulanceTrackingInterval);
            addToEmergencyLog('Ambulance arrived', 'Medical team on scene');
        }
    }, 6000); // Update every 6 seconds (0.1 minute)
}

// ==================== EMERGENCY ACKNOWLEDGMENT ====================

function acknowledgeEmergency() {
    if (!currentPatientState.emergencyActive) return;
    
    currentPatientState.emergencyAcknowledged = true;
    currentPatientState.patientStatus = PATIENT_STATUS.UNDER_OBSERVATION;
    currentPatientState.observationLevel = 'Intensive';
    
    // Stop alarm sounds
    if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
    }
    
    addToHealthTimeline('Emergency Acknowledged', 'Medical team alerted. Patient under observation.', 'warning');
    addToEmergencyLog('Emergency acknowledged', 'Medical team alerted. Patient under observation.');
    speak('Emergency acknowledged. Patient under continuous monitoring.');
}

// ==================== EMERGENCY ACTIONS ====================

function callAmbulance() {
    if (!currentPatientState.ambulanceDispatched) {
        dispatchAmbulance();
        addToEmergencyLog('Ambulance called', 'Manual ambulance dispatch initiated');
        speak('Ambulance dispatch confirmed.');
    }
}

function notifyFamily() {
    addToEmergencyLog('Family notified', `Additional notification sent to ${currentPatient.emergencyContact}`);
    speak('Family members notified.');
}

function startLiveMonitoring() {
    currentPatientState.patientStatus = PATIENT_STATUS.UNDER_OBSERVATION;
    addToEmergencyLog('Live monitoring started', 'Continuous vital sign monitoring activated');
    speak('Live monitoring mode activated.');
}

function markPatientStabilized() {
    if (!currentPatientState.emergencyActive) return;
    
    currentPatientState.isStabilizing = true;
    currentPatientState.stabilizationProgress = 0;
    currentPatientState.patientStatus = PATIENT_STATUS.STABILIZING;
    currentPatientState.recoveryStartTime = new Date();
    currentPatientState.observationLevel = 'Recovery';
    
    addToHealthTimeline('Stabilization Initiated', 'Patient vitals improving. Beginning recovery process.', 'success');
    addToEmergencyLog('Stabilization initiated', 'Patient vitals improving. Beginning recovery process.');
    speak('Patient stabilization process initiated.');
}

// ==================== HEALTH TIMELINE & LOGS ====================

function addToEmergencyLog(event, description) {
    const logEntry = {
        timestamp: new Date(),
        event: event,
        description: description,
        patientId: currentPatient ? currentPatient.id : 'N/A',
        riskScore: currentPatientState.riskScore || 0,
        type: 'emergency'
    };
    
    emergencyLog.unshift(logEntry);
    if (emergencyLog.length > 50) {
        emergencyLog = emergencyLog.slice(0, 50);
    }
}

function addToHealthTimeline(event, description, type = 'info') {
    const timelineEntry = {
        timestamp: new Date(),
        event: event,
        description: description,
        patientId: currentPatient ? currentPatient.id : 'N/A',
        type: type, // 'info', 'warning', 'critical', 'success'
        vitals: {
            heartRate: Math.round(currentPatientState.heartRate),
            oxygen: Math.round(currentPatientState.oxygen),
            riskScore: currentPatientState.riskScore
        }
    };
    
    healthTimeline.unshift(timelineEntry);
    if (healthTimeline.length > 100) {
        healthTimeline = healthTimeline.slice(0, 100);
    }
}

function getEmergencyLog() {
    return emergencyLog;
}

function getHealthTimeline() {
    return healthTimeline;
}

function exportMedicalReport() {
    if (!currentPatient) return null;
    
    return {
        reportId: `MED-${currentPatient.id}-${Date.now()}`,
        generatedAt: new Date().toISOString(),
        patient: {
            id: currentPatient.id,
            name: currentPatient.name,
            age: currentPatient.age,
            gender: currentPatient.gender,
            bloodGroup: currentPatient.bloodGroup
        },
        currentVitals: {
            heartRate: Math.round(currentPatientState.heartRate),
            oxygen: Math.round(currentPatientState.oxygen),
            bloodPressure: `${Math.round(currentPatientState.systolic)}/${Math.round(currentPatientState.diastolic)}`,
            diabetes: Math.round(currentPatientState.diabetes)
        },
        riskAssessment: {
            overallRisk: currentPatientState.riskState,
            riskScore: currentPatientState.riskScore,
            cardiacRisk: currentPatientState.cardiacRisk,
            strokeRisk: currentPatientState.strokeRisk,
            diabetesRisk: currentPatientState.diabetesRisk
        },
        medicineCompliance: {
            rate: Math.round(currentPatientState.medicineCompliance),
            missedDoses: currentPatientState.missedMedicines,
            medicines: currentPatient.medicines
        },
        emergencyHistory: {
            totalEmergencies: currentPatientState.totalEmergencies,
            lastEmergency: currentPatientState.lastEmergency,
            recentLog: emergencyLog.slice(0, 10)
        },
        healthTimeline: healthTimeline.slice(0, 20),
        aiInsights: currentPatientState.aiInsights,
        hospitalAssignment: currentPatientState.hospitalAssigned,
        assignedDoctor: currentPatientState.assignedDoctor
    };
}

// ==================== AI INSIGHTS ====================

const aiObservations = {
    cardiac: [
        'Irregular cardiovascular pattern detected.',
        'Heart rate trending toward concerning levels.',
        'Cardiac stress indicators rising.'
    ],
    oxygen: [
        'Oxygen saturation dropping. Monitor closely.',
        'Respiratory challenge detected.',
        'Possible hypoxia risk emerging.'
    ],
    diabetes: [
        'Blood sugar levels fluctuating abnormally.',
        'Diabetes instability detected.',
        'Glucose control deteriorating.'
    ],
    medicine: [
        'Patient skipped medications. Risk increased.',
        'Medicine compliance critically low.',
        'Missed doses accumulating.'
    ],
    warning: [
        'Possible stroke risk emerging; prepare response.',
        'AI recommends immediate medical intervention.',
        'Emergency escalation probability increasing.'
    ],
    monitoring: [
        'Patient under continuous observation.',
        'Vital signs being monitored closely.',
        'Medical response team on standby.'
    ],
    stabilizing: [
        'Vitals stabilizing. Patient improving.',
        'Recovery process progressing normally.',
        'Risk levels trending downward.'
    ],
    positive: [
        'All vitals within normal range.',
        'Medication compliance strengthening.',
        'Patient showing stable condition.'
    ]
};

function generateAIInsights() {
    currentPatientState.aiInsights = [];
    
    // Emergency monitoring insights
    if (currentPatientState.emergencyAcknowledged) {
        currentPatientState.aiInsights.push(
            aiObservations.monitoring[Math.floor(Math.random() * aiObservations.monitoring.length)]
        );
    }
    
    // Stabilization insights
    if (currentPatientState.isStabilizing) {
        currentPatientState.aiInsights.push(
            aiObservations.stabilizing[Math.floor(Math.random() * aiObservations.stabilizing.length)]
        );
    }
    
    // Critical insights
    if (currentPatientState.riskState === 'CRITICAL' && !currentPatientState.emergencyAcknowledged) {
        currentPatientState.aiInsights.push(
            aiObservations.warning[Math.floor(Math.random() * aiObservations.warning.length)]
        );
    }
    
    // Vital-specific insights
    if (currentPatientState.heartRate > 105 || currentPatientState.heartRate < 55) {
        currentPatientState.aiInsights.push(
            aiObservations.cardiac[Math.floor(Math.random() * aiObservations.cardiac.length)]
        );
    }
    
    if (currentPatientState.oxygen < 94) {
        currentPatientState.aiInsights.push(
            aiObservations.oxygen[Math.floor(Math.random() * aiObservations.oxygen.length)]
        );
    }
    
    if (currentPatientState.diabetes > 250 || currentPatientState.diabetes < 80) {
        currentPatientState.aiInsights.push(
            aiObservations.diabetes[Math.floor(Math.random() * aiObservations.diabetes.length)]
        );
    }
    
    if (currentPatientState.medicineCompliance < 60) {
        currentPatientState.aiInsights.push(
            aiObservations.medicine[Math.floor(Math.random() * aiObservations.medicine.length)]
        );
    }
    
    // Positive insights for stable patients
    if (currentPatientState.riskState === 'SAFE' && !currentPatientState.emergencyActive && Math.random() < 0.3) {
        currentPatientState.aiInsights.push(
            aiObservations.positive[Math.floor(Math.random() * aiObservations.positive.length)]
        );
    }
    
    // Limit to 4 insights
    if (currentPatientState.aiInsights.length > 4) {
        currentPatientState.aiInsights = currentPatientState.aiInsights.slice(0, 4);
    }
    
    // Always show at least one insight
    if (currentPatientState.aiInsights.length === 0) {
        currentPatientState.aiInsights.push('System monitoring patient vitals...');
    }
}

// ==================== VIBRATION & ALERTS ====================

function vibrationAlert(type) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        if (type === 'emergency') {
            navigator.vibrate([300, 100, 300, 100, 300]);
        } else if (type === 'missed-medicine') {
            navigator.vibrate([100, 50, 100, 50]);
        }
    }
    
    document.body.classList.add('vibrating');
    setTimeout(() => {
        document.body.classList.remove('vibrating');
    }, 300);
}

function speak(message) {
    if (!window.speechSynthesis) return;
    const utterance = new SpeechSynthesisUtterance(message);
    utterance.rate = 0.9;
    utterance.pitch = 1;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
}

// ==================== DEMO CONTROLS ====================

function simulateHeartAttack() {
    currentPatientState.heartRate = 160;
    currentPatientState.oxygen = 85;
    currentPatientState.systolic = 185;
    currentPatientState.diastolic = 110;
    currentPatientState.diabetes = 220;
    computeAIRisk();
}

function triggerStrokeRisk() {
    currentPatientState.heartRate = 125;
    currentPatientState.systolic = 175;
    currentPatientState.diastolic = 105;
    currentPatientState.oxygen = 92;
    currentPatientState.medicineCompliance = Math.max(40, currentPatientState.medicineCompliance - 15);
    computeAIRisk();
}

function missMedicine() {
    currentPatientState.missedMedicines++;
    currentPatientState.medicineCompliance = Math.max(30, currentPatientState.medicineCompliance - 12);
    currentPatientState.heartRate = Math.min(130, currentPatientState.heartRate + 15);
    
    addToHealthTimeline('Medicine Missed', `Compliance dropped to ${Math.round(currentPatientState.medicineCompliance)}%`, 'warning');
    addToEmergencyLog('Medicine missed', `Compliance dropped to ${Math.round(currentPatientState.medicineCompliance)}%`);
    
    vibrationAlert('missed-medicine');
    speak('Medicine reminder missed. Compliance score decreasing.');
    computeAIRisk();
}

function recoverPatient() {
    // Start gradual recovery
    markPatientStabilized();
}

function sendEmergencyAlert() {
    if (!currentPatientState.emergencyActive) {
        triggerEmergency();
    }
}

// ==================== SIMULATION CONTROL ====================

function startHealthSimulation() {
    if (healthSimulationInterval) clearInterval(healthSimulationInterval);
    healthSimulationInterval = setInterval(() => {
        simulateHealthChanges();
    }, 3000); // Every 3 seconds for stability
}

function stopHealthSimulation() {
    if (healthSimulationInterval) {
        clearInterval(healthSimulationInterval);
        healthSimulationInterval = null;
    }
}

