/**
 * FuelInjector.com - Platform Configuration
 */

window.JBAI_CONFIG = {
    FIREBASE: {
        apiKey: "AIzaSyDLj9xRzc9xRzc9xRzc9xRzc9xRzc9xRzc",
        authDomain: "jeevanbandh-ai.firebaseapp.com",
        projectId: "jeevanbandh-ai",
        storageBucket: "jeevanbandh-ai.appspot.com",
        messagingSenderId: "123456789",
        appId: "1:123456789:web:abc123def456"
    },
    FUNCTIONS: {
        REGION: "asia-south1",
        DOCUMENT_CLASSIFIER: "classifyVehicleDocument",
        DIAGNOSTICS_REPORT: "generateDiagnosticsReport",
        TELEMETRY_INGEST: "ingestVehicleTelemetry"
    },
    AI: {
        MAX_MEMORY_SIZE: 1400,
        MEMORY_RETENTION_DAYS: 365,
        CONTEXT_WINDOW: 12,
        MAX_RESPONSE_LENGTH: 2400,
        STREAMING_CHUNK_SIZE: 48,
        RESPONSE_TIMEOUT_MS: 30000,
        INTENT_CONFIDENCE_THRESHOLD: 0.6,
        EMOTION_SENSITIVITY: 0.6,
        PROACTIVE_CHECK_INTERVAL_MS: 5000,
        PROACTIVE_ALERT_THRESHOLD: 0.78
    },
    AUTOMOTIVE: {
        TELEMETRY: {
            RPM_IDLE: 850,
            RPM_LIMIT: 6800,
            ENGINE_TEMP_MIN: 78,
            ENGINE_TEMP_MAX: 105,
            BATTERY_MIN: 12.4,
            BATTERY_MAX: 15,
            OIL_PRESSURE_MIN: 2.2,
            BOOST_MAX_DAILY: 1.2
        },
        RISK_WEIGHTS: {
            temperature: 0.22,
            oilPressure: 0.24,
            battery: 0.12,
            vibration: 0.16,
            throttle: 0.12,
            fuelEfficiency: 0.14
        },
        TRUSTED_DOMAINS: [
            "team-bhp.com",
            "carwale.com",
            "bikewale.com",
            "zigwheels.com",
            "autocarindia.com"
        ]
    },
    VOICE: {
        LANGUAGE: "en-IN",
        MAX_RECOGNITION_TIME_MS: 30000,
        SILENCE_TIMEOUT_MS: 3000,
        SPEECH_RATE: 1.0,
        PITCH: 1.0,
        VOLUME: 1.0,
        VOICE_NAME: "Google UK English Male"
    },
    CLOUD_SYNC: {
        AUTO_SYNC_INTERVAL_MS: 30000,
        FORCE_SYNC_INTERVAL_MS: 300000,
        ENABLE_OFFLINE_MODE: true,
        OFFLINE_STORAGE_KEY: "fuelinjector_offline_data",
        LAST_WRITE_WINS: true,
        HISTORY_RETENTION_DAYS: 365
    },
    UI: {
        TRANSITION_FAST_MS: 150,
        TRANSITION_BASE_MS: 260,
        TRANSITION_SLOW_MS: 360,
        NOTIFICATION_DURATION_MS: 4000,
        MAX_NOTIFICATIONS: 8,
        MESSAGE_ANIMATION_DURATION_MS: 280,
        TYPING_INDICATOR_SPEED_MS: 1200,
        DARK_MODE: true,
        AUTO_THEME_SWITCH: false
    },
    NOTIFICATIONS: {
        REQUEST_PERMISSION_DELAY_MS: 5000,
        ENABLE_SOUND: true,
        ENABLE_VIBRATION: true,
        DND_START_HOUR: 23,
        DND_END_HOUR: 7,
        ALLOW_CRITICAL_DURING_DND: true
    },
    WEB_SEARCH: {
        ENABLE_WEB_SEARCH: true,
        SEARCH_PROXY_URL: "",
        SEARCH_TIMEOUT_MS: 10000,
        MAX_SEARCH_RESULTS: 5
    },
    PERFORMANCE: {
        MAX_CACHE_SIZE_MB: 70,
        CACHE_CLEANUP_INTERVAL_MS: 300000,
        ENABLE_VIRTUAL_SCROLLING: true,
        RENDER_BATCH_SIZE: 12,
        ENABLE_DEBUG_LOGGING: false,
        LOG_LEVEL: "info"
    },
    FEATURES: {
        VOICE_ASSISTANT: true,
        EMERGENCY_COGNITION: true,
        MEMORY_SYSTEM: true,
        CLOUD_SYNC: true,
        WEB_SEARCH: true,
        MULTIMODAL_INPUT: true,
        HEALTH_INTELLIGENCE: true,
        PROACTIVE_MONITORING: true,
        VEHICLE_VISUALIZATION: true
    }
};

if (typeof module !== "undefined" && module.exports) {
    module.exports = window.JBAI_CONFIG;
}
