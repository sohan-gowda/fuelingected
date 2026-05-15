// JeevanBandh AI Firebase configuration.
// 1. Create a Firebase web app in the Firebase console.
// 2. Replace the placeholder values below with the app config.
// 3. Keep real production secrets out of public repos; Firebase web config is
//    meant to identify the project, while Firestore rules enforce data access.
(function () {
    window.JBH_FIREBASE_CONFIG = window.JBH_FIREBASE_CONFIG || {
        apiKey: "PASTE_FIREBASE_API_KEY",
        authDomain: "jeevanband-ai.firebaseapp.com",
        projectId: "jeevanband-ai",
        storageBucket: "jeevanband-ai.appspot.com",
        messagingSenderId: "000000000000",
        appId: "1:000000000000:web:0000000000000000000000"
    };

    window.JBH_FIREBASE_OPTIONS = {
        enabled: true,
        environment: "production-ready-demo",
        collections: {
            patients: "patients",
            doctorNotes: "doctor-notes",
            telemetry: "telemetry",
            alerts: "alerts",
            monitoringHistory: "monitoring-history",
            medicineSchedules: "medicine-schedules",
            communicationLogs: "communication-logs",
            deviceStatus: "device-status",
            chatbotMemory: "chatbot-memory",
            contacts: "contact-information"
        }
    };
})();
