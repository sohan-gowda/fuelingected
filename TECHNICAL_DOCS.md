# JeevanBandh AI - Technical Documentation

## 📐 System Architecture

### Overview
JeevanBandh AI is a client-side healthcare monitoring system built with vanilla JavaScript, following a modular architecture pattern with clear separation of concerns.

### Architecture Pattern
```
┌─────────────────────────────────────────────────────────┐
│                     index.html                          │
│              (Structure & Layout)                       │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                     style.css                           │
│         (Presentation & Animations)                     │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────┐
│                     script.js                           │
│            (UI Controller & Events)                     │
└─────────────────────────────────────────────────────────┘
                          │
                ┌─────────┴─────────┐
                ▼                   ▼
┌───────────────────────┐  ┌───────────────────────┐
│    patients.js        │  │     engine.js         │
│   (Data Layer)        │  │  (Business Logic)     │
│                       │  │                       │
│ • Patient Database    │  │ • Risk Calculation    │
│ • Hospital Database   │  │ • Health Simulation   │
│ • Search Functions    │  │ • AI Insights         │
│ • Data Access         │  │ • Emergency System    │
└───────────────────────┘  └───────────────────────┘
```

## 🗂️ File Structure & Responsibilities

### 1. index.html (Structure)
**Purpose**: Application structure and semantic markup

**Key Sections**:
- Startup screen with boot animation
- Header with search, clock, theme toggle
- Three-panel dashboard layout
- Patient profile card
- Vitals monitoring grid
- Medicine schedule
- AI insights panel
- Charts (heart rate, oxygen, compliance, risk)
- Demo control buttons
- Emergency system display
- Hospital connectivity
- Critical emergency popup

**External Dependencies**:
- Google Fonts (Inter, Orbitron)
- Chart.js CDN
- patients.js, engine.js, script.js

### 2. style.css (Presentation)
**Purpose**: Visual design, animations, responsive layout

**Key Features**:
- CSS custom properties for theming
- Glassmorphism effects (backdrop-filter)
- Neon glow animations
- ECG waveform animations
- Emergency shake effects
- Responsive grid layouts
- Dark/light theme support
- Particle background effects
- Radial progress meters
- Chart styling

**Animation Keyframes**:
- `loading-bar` - Startup progress
- `ecg-normal` - Normal ECG rhythm
- `ecg-warning` - Warning ECG rhythm
- `ecg-critical` - Critical ECG rhythm
- `floatIn` - Insight appearance
- `shake` - Emergency vibration
- `pulse-glow` - Emergency card glow
- `vibrate` - Vibration alert

### 3. patients.js (Data Layer)
**Purpose**: Patient and hospital data management

**Data Structures**:
```javascript
// Patient Object Schema
{
    id: String,              // Unique identifier (JB-001)
    name: String,            // Full name
    age: Number,             // Age in years
    gender: String,          // Male/Female
    bloodGroup: String,      // A+, B+, O+, AB+, etc.
    phone: String,           // +91 format
    address: String,         // City, State
    chronicDiseases: Array,  // List of conditions
    medicalHistory: String,  // Medical background
    emergencyContact: String,// Contact person
    assignedHospital: String,// Hospital name
    lastVisit: String,       // Date (YYYY-MM-DD)
    medicines: Array,        // Medicine objects
    vitals: Object,          // Current vitals
    medicineCompliance: Number, // Percentage
    riskHistory: Array       // Historical risk scores
}

// Medicine Object Schema
{
    name: String,    // Medicine name and dosage
    time: String,    // Time (HH:MM format)
    dosage: String   // Dosage instructions
}

// Hospital Object Schema
{
    id: String,          // Unique identifier (H-001)
    name: String,        // Hospital name
    city: String,        // City location
    distance: Number,    // Distance in km
    phone: String,       // Contact number
    ambulanceETA: Number // ETA in minutes
}
```

**Functions**:
- `getPatientById(patientId)` - Retrieve patient by ID
- `searchPatients(query)` - Search by ID, name, or phone
- `getHospitalById(hospitalId)` - Retrieve hospital by ID
- `getAllHospitals()` - Get all hospitals

### 4. engine.js (Business Logic)
**Purpose**: AI risk calculation, health simulation, emergency management

**Global State**:
```javascript
let currentPatient = null;           // Active patient object
let currentPatientState = {};        // Current health state
let healthSimulationInterval = null; // Simulation timer
let aiInsightIndex = 0;              // Insight rotation
let emergencyIntervalId = null;      // Emergency countdown
```

**Core Functions**:

#### State Management
- `initializePatientState(patientData)` - Initialize patient state
- `findPatientHospitalId(patientId)` - Find assigned hospital

#### Health Simulation
- `simulateHealthChanges()` - Update vitals with realistic drift
- `shouldTriggerMedicineReminder()` - Check medicine timing
- `triggerMedicineReminder()` - Handle missed medicines
- `updateChartHistory()` - Maintain chart data arrays

#### AI Risk Engine
- `computeAIRisk()` - Calculate risk score (0-100)
  - Age factor: +8 for 70+, +6 for 75+
  - Heart rate: +24 (>110), +12 (>95), +18 (<50)
  - Oxygen: +28 (<90), +16 (<94)
  - Blood pressure: +22 (>180/110), +14 (>160/100), +20 (<90/60)
  - Diabetes: +16 (>300), +8 (>200), +18 (<70)
  - Compliance: +20 (<50), +12 (<70)
  - Chronic diseases: +15 (cardiac), +10 (diabetes)

#### Risk States
- **SAFE**: 0-44 points
- **WARNING**: 45-74 points
- **CRITICAL**: 75-100 points

#### AI Insights
- `generateAIInsights()` - Create contextual observations
- `aiObservations` - Insight templates by category

#### Emergency System
- `triggerEmergency()` - Activate emergency mode
- `clearEmergency()` - Deactivate emergency mode
- `vibrationAlert(type)` - Visual/haptic feedback
- `speak(message)` - Text-to-speech alerts

#### Demo Controls
- `simulateHeartAttack()` - Trigger cardiac event
- `triggerStrokeRisk()` - Trigger stroke warning
- `missMedicine()` - Simulate missed dose
- `triggerOxygenDrop()` - Simulate hypoxia
- `recoverPatient()` - Reset to baseline
- `sendEmergencyAlert()` - Manual emergency trigger

#### Simulation Control
- `startHealthSimulation()` - Begin vitals updates
- `stopHealthSimulation()` - Pause vitals updates

### 5. script.js (UI Controller)
**Purpose**: DOM manipulation, event handling, chart management

**Initialization Flow**:
```javascript
DOMContentLoaded
    ↓
loadStartupScreen() → 3s animation
    ↓
initializeSystem()
    ↓
├─ Load default patient (JB-001)
├─ Setup event listeners
├─ Start clock (1s interval)
├─ Initialize charts
├─ Start health simulation (2.6s interval)
├─ Apply saved theme
└─ Setup patient search
```

**Core Functions**:

#### Patient Management
- `loadPatient(patientData)` - Load patient into system
- `updatePatientProfile()` - Update profile card
- `updateMedicineList()` - Render medicine schedule
- `updateHospitalInfo()` - Display hospital details

#### Search System
- `setupPatientSearch()` - Initialize search listeners
- `displaySearchResults(patients, container)` - Render results

#### Dashboard Updates
- `resetDashboard()` - Clear dashboard state
- `updateDashboard()` - Main update loop (500ms)
- `updateECGDisplay()` - Update ECG animation
- `updateChartDisplay()` - Update all charts
- `updateInsightDisplay()` - Render AI insights
- `updateRiskMeters()` - Update radial meters
- `updateEmergencyDisplay()` - Update emergency UI
- `updateMedicineProgress()` - Update medicine countdown

#### Chart Management
- `initCharts()` - Initialize Chart.js instances
- Chart types: Line (heart, oxygen, compliance), Bar (risk)
- Update method: `chart.update('none')` for smooth updates

#### Event Handlers
- `setupEventListeners()` - Register all event listeners
- Theme toggle
- Demo control buttons
- Emergency popup dismiss

#### Utilities
- `updateClock()` - Real-time clock display
- `calculateNextDoseTime(now)` - Medicine countdown
- `calculateMedicineProgress()` - Daily progress bar
- `manageEmergencyCountdown()` - Emergency timer

## ⚙️ Configuration & Constants

### Timing Configuration
```javascript
// Update intervals (milliseconds)
const DASHBOARD_UPDATE = 500;      // UI refresh rate
const HEALTH_SIMULATION = 2600;    // Vitals update rate
const CLOCK_UPDATE = 1000;         // Clock refresh rate
const MEDICINE_CHECK = 1800000;    // 30 minutes
const EMERGENCY_COUNTDOWN = 30;    // 30 seconds
```

### Risk Thresholds
```javascript
// Risk score ranges
const SAFE_MAX = 44;
const WARNING_MIN = 45;
const WARNING_MAX = 74;
const CRITICAL_MIN = 75;

// Vital ranges
const HEART_RATE_MIN = 55;
const HEART_RATE_MAX = 130;
const OXYGEN_MIN = 85;
const OXYGEN_MAX = 100;
const SYSTOLIC_MIN = 90;
const SYSTOLIC_MAX = 200;
const DIASTOLIC_MIN = 50;
const DIASTOLIC_MAX = 120;
const DIABETES_MIN = 60;
const DIABETES_MAX = 350;
```

### Chart Configuration
```javascript
const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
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
```

## 🔄 Data Flow Diagrams

### Patient Loading Flow
```
User searches patient
    ↓
searchPatients(query) → Filter database
    ↓
displaySearchResults() → Show matches
    ↓
User clicks result
    ↓
loadPatient(patientData)
    ↓
initializePatientState() → Setup state
    ↓
updatePatientProfile() → Update UI
    ↓
resetDashboard() → Clear charts
    ↓
startHealthSimulation() → Begin monitoring
```

### Real-Time Update Flow
```
setInterval(2600ms)
    ↓
simulateHealthChanges()
    ↓
├─ Update heart rate (random drift)
├─ Update oxygen (random drift)
├─ Update blood pressure (random drift)
├─ Update diabetes (random drift)
├─ Check medicine reminders
└─ Update chart history
    ↓
computeAIRisk()
    ↓
├─ Calculate risk score
├─ Determine risk state
├─ Check for emergency
└─ Update risk detail
    ↓
generateAIInsights()
    ↓
Create contextual observations
    ↓
updateDashboard() [500ms interval]
    ↓
├─ Update vitals display
├─ Update ECG animation
├─ Update charts
├─ Update AI insights
├─ Update risk meters
└─ Update emergency display
```

### Emergency Cascade Flow
```
Risk score >= 75
    ↓
triggerEmergency()
    ↓
├─ Set emergencyActive = true
├─ Start countdown timer
├─ Call vibrationAlert('emergency')
└─ Call speak('CRITICAL CONDITION')
    ↓
vibrationAlert()
    ↓
├─ Trigger device vibration
├─ Add 'vibrating' class
└─ Add 'emergency' class
    ↓
updateEmergencyDisplay()
    ↓
├─ Show emergency popup
├─ Update warning chip
├─ Show family alert
├─ Update ambulance status
└─ Highlight hospital card
    ↓
manageEmergencyCountdown()
    ↓
Count down from 30 seconds
    ↓
User clicks "Recover Patient"
    ↓
recoverPatient()
    ↓
├─ Reset all vitals
├─ Clear emergency state
├─ Remove visual effects
└─ Return to SAFE state
```

## 🎨 Styling System

### CSS Custom Properties
```css
:root {
    --bg: #070a12;
    --surface: rgba(20, 28, 42, 0.82);
    --border: rgba(111, 201, 255, 0.16);
    --text: #eef7ff;
    --muted: #8da4c2;
    --accent: #52f2e2;
    --accent-strong: #ff5fed;
    --danger: #ff4365;
    --warning: #ff9c3b;
    --success: #2bf7b6;
}
```

### Glassmorphism Effect
```css
.glass-card {
    background: rgba(9, 15, 28, 0.88);
    border: 1px solid rgba(255,255,255,0.06);
    backdrop-filter: blur(22px);
    box-shadow: 0 20px 80px rgba(0,0,0,0.18);
}
```

### Responsive Breakpoints
```css
@media (max-width: 1080px) { /* Tablet */ }
@media (max-width: 980px)  { /* Small tablet */ }
@media (max-width: 680px)  { /* Mobile */ }
```

## 🔧 API Reference

### Patient Database API
```javascript
// Get patient by ID
const patient = getPatientById('JB-001');

// Search patients
const results = searchPatients('Maya');
// Returns: Array of matching patients

// Get hospital
const hospital = getHospitalById('H-001');

// Get all hospitals
const hospitals = getAllHospitals();
```

### Engine API
```javascript
// Initialize patient
initializePatientState(patientData);

// Access current state
currentPatientState.heartRate      // Current heart rate
currentPatientState.oxygen         // Current oxygen level
currentPatientState.riskScore      // Risk score (0-100)
currentPatientState.riskState      // 'SAFE', 'WARNING', 'CRITICAL'
currentPatientState.emergencyActive // Boolean

// Control simulation
startHealthSimulation();
stopHealthSimulation();

// Trigger events
simulateHeartAttack();
triggerStrokeRisk();
missMedicine();
recoverPatient();
sendEmergencyAlert();
```

### UI Update API
```javascript
// Update entire dashboard
updateDashboard();

// Update specific components
updatePatientProfile();
updateECGDisplay();
updateChartDisplay();
updateInsightDisplay();
updateRiskMeters();
updateEmergencyDisplay();
updateMedicineProgress();
```

### Chart API
```javascript
// Access chart instances
window.heartChart
window.oxygenChart
window.complianceChart
window.riskChart

// Update chart data
window.heartChart.data.datasets[0].data = newDataArray;
window.heartChart.update('none'); // Update without animation
```

## 🧪 Testing Guide

### Manual Testing Checklist

#### Startup
- [ ] Boot animation plays for 3 seconds
- [ ] Dashboard fades in smoothly
- [ ] Default patient (JB-001) loads
- [ ] All vitals display correctly
- [ ] Charts initialize with data

#### Patient Search
- [ ] Search by ID works (JB-002)
- [ ] Search by name works (Rajesh)
- [ ] Search by phone works (+91 87654)
- [ ] Results display correctly
- [ ] Clicking result loads patient
- [ ] Dashboard updates instantly

#### Real-Time Monitoring
- [ ] Heart rate changes every 2.6s
- [ ] Oxygen level fluctuates
- [ ] Blood pressure updates
- [ ] ECG waveform animates
- [ ] Charts update smoothly
- [ ] AI insights appear

#### Risk Detection
- [ ] SAFE state displays correctly
- [ ] WARNING state triggers at 45+
- [ ] CRITICAL state triggers at 75+
- [ ] Risk meters update
- [ ] ECG changes with risk state

#### Emergency System
- [ ] Heart attack button triggers emergency
- [ ] Emergency popup appears
- [ ] Family alert shows
- [ ] Ambulance status updates
- [ ] Countdown timer works
- [ ] Vibration effect plays
- [ ] Voice alert speaks

#### Medicine System
- [ ] Medicine list displays
- [ ] Next dose countdown works
- [ ] Progress bar updates
- [ ] Miss medicine button works
- [ ] Compliance drops correctly
- [ ] AI warns about missed doses

#### Demo Controls
- [ ] All 5 buttons work
- [ ] Vitals change appropriately
- [ ] Risk state updates
- [ ] Charts reflect changes
- [ ] Recover button resets everything

#### Theme Toggle
- [ ] Light mode activates
- [ ] Colors change appropriately
- [ ] Glassmorphism adjusts
- [ ] Theme persists on reload

### Browser Testing
- [ ] Chrome (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Edge (latest)
- [ ] Mobile Chrome
- [ ] Mobile Safari

### Performance Testing
- [ ] Dashboard updates at 60fps
- [ ] No memory leaks after 10 minutes
- [ ] Charts render smoothly
- [ ] Search is instant
- [ ] No console errors

## 🐛 Common Issues & Solutions

### Issue: Charts not displaying
**Cause**: Chart.js CDN not loaded
**Solution**: Check internet connection, verify CDN URL

### Issue: Vitals not updating
**Cause**: Simulation interval not started
**Solution**: Check `startHealthSimulation()` is called

### Issue: Search not working
**Cause**: patients.js not loaded
**Solution**: Verify script load order in HTML

### Issue: Emergency won't clear
**Cause**: Emergency state not reset
**Solution**: Call `recoverPatient()` or refresh page

### Issue: Theme not persisting
**Cause**: localStorage not available
**Solution**: Check browser privacy settings

## 📊 Performance Optimization

### Current Optimizations
- Chart updates use `update('none')` to skip animations
- Intervals cleared before creating new ones
- CSS animations use hardware acceleration
- Minimal DOM queries (cache elements)
- Debounced search input

### Future Optimizations
- Virtual scrolling for large patient lists
- Web Workers for risk calculations
- IndexedDB for offline data storage
- Service Worker for PWA functionality
- Lazy loading for charts

## 🔐 Security Considerations

### Current Implementation
- No authentication (demo only)
- No data encryption
- No API calls
- Client-side only

### Production Requirements
- User authentication (JWT)
- End-to-end encryption
- HTTPS only
- CORS configuration
- Input sanitization
- XSS protection
- CSRF tokens
- Rate limiting
- Audit logging

## 📈 Scalability Path

### Phase 1: Current (Demo)
- Client-side only
- 10 patients
- Simulated data
- No persistence

### Phase 2: MVP
- Backend API (Node.js/Express)
- Database (MongoDB/PostgreSQL)
- Real-time updates (WebSocket)
- User authentication
- 100+ patients

### Phase 3: Production
- Microservices architecture
- Load balancing
- CDN for static assets
- Redis caching
- Message queue (RabbitMQ)
- 10,000+ patients

### Phase 4: Scale
- Kubernetes orchestration
- Multi-region deployment
- Auto-scaling
- Real IoT device integration
- ML-based risk prediction
- 1,000,000+ patients

## 🛠️ Development Workflow

### Setup
```bash
git clone <repository>
cd JeevanBandh-AI
# No build step needed!
```

### Development
```bash
# Open in VS Code
code .

# Install Live Server extension
# Right-click index.html → Open with Live Server
```

### Testing
```bash
# Manual testing in browser
# Use demo controls to test scenarios
# Check console for errors
```

### Deployment
```bash
# Deploy to any static hosting
# Examples:
# - GitHub Pages
# - Netlify
# - Vercel
# - AWS S3
# - Firebase Hosting
```

## 📚 Additional Resources

### Learning Resources
- [Chart.js Documentation](https://www.chartjs.org/docs/)
- [CSS Glassmorphism](https://css.glass/)
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [Vibration API](https://developer.mozilla.org/en-US/docs/Web/API/Vibration_API)

### Healthcare Resources
- [WHO Elderly Health Guidelines](https://www.who.int/health-topics/ageing)
- [India Healthcare Statistics](https://main.mohfw.gov.in/)
- [Cardiac Risk Assessment](https://www.heart.org/)

---

**Built with ❤️ for India's elderly citizens**

*For technical support, refer to code comments or create an issue.*

