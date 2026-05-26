/**
 * FuelInjector.com - Notifications
 */

window.JBNotifications = (function() {
    const config = window.JBAI_CONFIG.NOTIFICATIONS;
    let notificationPermission = "default";
    let notifications = [];

    function requestPermission() {
        if (!("Notification" in window)) return Promise.reject("Not supported");
        if (Notification.permission === "granted") {
            notificationPermission = "granted";
            return Promise.resolve("granted");
        }
        if (Notification.permission === "denied") {
            notificationPermission = "denied";
            return Promise.resolve("denied");
        }
        return Notification.requestPermission().then(permission => {
            notificationPermission = permission;
            return permission;
        });
    }

    function shouldNotify(severity = "normal") {
        const hour = new Date().getHours();
        const inDnd = hour >= config.DND_START_HOUR || hour < config.DND_END_HOUR;
        return !inDnd || (config.ALLOW_CRITICAL_DURING_DND && severity === "critical");
    }

    function playSound(type = "default") {
        if (!config.ENABLE_SOUND) return;
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gain = audioContext.createGain();
            oscillator.connect(gain);
            gain.connect(audioContext.destination);
            const frequencies = { default: 680, warning: 920, critical: 1280, success: 520 };
            oscillator.frequency.value = frequencies[type] || 680;
            oscillator.type = "sine";
            gain.gain.setValueAtTime(0.16, audioContext.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.24);
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.24);
        } catch (error) {
            console.warn("Audio notification failed:", error);
        }
    }

    function vibrate(pattern = [120]) {
        if (config.ENABLE_VIBRATION && navigator.vibrate) navigator.vibrate(pattern);
    }

    function showBrowserNotification(title, options = {}) {
        if (notificationPermission !== "granted" || !("Notification" in window) || !shouldNotify(options.severity)) return;
        try {
            const notification = new Notification(title, {
                icon: "/assets/icons/icon-192.png",
                tag: options.tag || "fuelinjector-notification",
                requireInteraction: options.severity === "critical",
                ...options
            });
            notification.onclick = () => {
                window.focus();
                notification.close();
                options.onClick?.();
            };
            return notification;
        } catch (error) {
            console.error("Failed to create notification:", error);
        }
    }

    function notify(message, severity = "normal", options = {}) {
        const notification = {
            id: `n-${Date.now()}`,
            message,
            severity,
            timestamp: Date.now(),
            read: false
        };
        notifications.push(notification);
        if (notifications.length > config.MAX_NOTIFICATIONS * 2) notifications.shift();
        window.JBUIController?.showNotification?.(message, severity);
        playSound(severity);
        vibrate(severity === "critical" ? [300, 80, 300] : [120]);
        if (severity === "critical") showBrowserNotification(message, { body: options.details || "", severity, tag: "vehicle-critical" });
        return notification;
    }

    function setupPermissionRequest() {
        if ("Notification" in window && Notification.permission === "default") {
            setTimeout(() => {
                requestPermission().then(permission => {
                    if (permission === "granted") notify("FuelInjector notifications enabled", "success");
                });
            }, config.REQUEST_PERMISSION_DELAY_MS);
        }
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", setupPermissionRequest);
    else setupPermissionRequest();

    return {
        requestPermission,
        notify,
        showBrowserNotification,
        playSound,
        vibrate,
        markAsRead: id => {
            const notification = notifications.find(item => item.id === id);
            if (notification) notification.read = true;
        },
        getUnread: () => notifications.filter(item => !item.read),
        clearAll: () => { notifications = []; },
        getNotifications: () => notifications
    };
})();
