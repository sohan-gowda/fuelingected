/**
 * FuelInjector.com - Automotive Document Workflow
 */

window.FuelDocumentSystem = (function() {
    const rules = [
        ["insurance", /insurance|policy|idv|premium|claim/i],
        ["registration", /\brc\b|registration|rto|chassis|engine number/i],
        ["service", /service|invoice|oil|filter|labour|inspection/i],
        ["modification", /mod|remap|exhaust|intake|turbo|suspension|ecu/i],
        ["warranty", /warranty|guarantee|valid until|coverage/i]
    ];

    function initialize() {
        document.getElementById("document-input")?.addEventListener("change", event => {
            ingestFiles(Array.from(event.target.files || []));
            event.target.value = "";
        });
    }

    async function ingestFiles(files) {
        if (!files.length) return;
        const context = window.JBAdvancedMemory?.generateContext?.();
        const vehicleId = context?.activeVehicle?.id;
        for (const file of files) {
            const analysis = analyzeDocument(file);
            window.JBUIController?.appendCognitionStage?.(`Document pipeline: ${file.name} classified as ${analysis.category}.`);
            const storage = await window.FuelProductionData?.uploadDocument?.(file, {
                vehicleId,
                category: analysis.category,
                title: analysis.title
            }) || { storagePath: "", downloadUrl: "" };
            const document = window.JBAdvancedMemory?.recordDocument?.({
                vehicleId,
                title: analysis.title,
                category: analysis.category,
                fileName: file.name,
                size: file.size,
                contentType: file.type,
                storagePath: storage.storagePath,
                downloadUrl: storage.downloadUrl,
                expiryDate: analysis.expiryDate,
                metadata: analysis.metadata,
                summary: analysis.summary,
                status: analysis.expiryDate ? classifyExpiry(analysis.expiryDate) : "active"
            });
            await window.FuelProductionData?.write?.("documents", document.id, document);
            window.FuelProductionData?.callFunction?.(window.JBAI_CONFIG?.FUNCTIONS?.DOCUMENT_CLASSIFIER || "classifyVehicleDocument", {
                documentId: document.id,
                vehicleId,
                category: analysis.category,
                storagePath: storage.storagePath
            });
            if (analysis.expiryDate) scheduleRenewal(document);
        }
        window.JBUIController?.refreshContextViews?.();
        window.JBUIController?.showNotification?.(`${files.length} document${files.length > 1 ? "s" : ""} processed`, "success");
    }

    function analyzeDocument(file) {
        const name = file.name.toLowerCase();
        const category = rules.find(([, pattern]) => pattern.test(name))?.[0] || "document";
        const expiryDate = inferExpiryDate(name, category);
        const title = titleFor(category, file.name);
        return {
            category,
            title,
            expiryDate,
            metadata: {
                confidence: category === "document" ? 0.48 : 0.78,
                originalName: file.name,
                sizeKb: Math.round(file.size / 1024)
            },
            summary: summaryFor(category, expiryDate)
        };
    }

    function inferExpiryDate(name, category) {
        const explicit = name.match(/(20\d{2})[-_ ]?([01]\d)[-_ ]?([0-3]\d)/);
        if (explicit) return new Date(Number(explicit[1]), Number(explicit[2]) - 1, Number(explicit[3])).toISOString();
        if (category === "insurance") return new Date(Date.now() + 300 * 24 * 60 * 60 * 1000).toISOString();
        if (category === "warranty") return new Date(Date.now() + 540 * 24 * 60 * 60 * 1000).toISOString();
        return "";
    }

    function classifyExpiry(iso) {
        const days = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
        if (days < 0) return "expired";
        if (days <= 45) return "renew-soon";
        return "active";
    }

    function scheduleRenewal(document) {
        const days = Math.ceil((new Date(document.expiryDate).getTime() - Date.now()) / 86400000);
        if (days <= 60) {
            window.JBAdvancedMemory?.recordRecommendation?.("DOCUMENT RENEWAL", `${document.title} needs attention in ${days} days.`, "medium");
            window.JBNotifications?.notify?.(`${document.title} renewal window detected`, days < 15 ? "warning" : "normal");
        }
    }

    function titleFor(category, name) {
        const labels = {
            insurance: "Insurance policy",
            registration: "Registration certificate",
            service: "Service record",
            modification: "Modification document",
            warranty: "Warranty document",
            document: "Vehicle document"
        };
        return `${labels[category] || "Vehicle document"} - ${name}`;
    }

    function summaryFor(category, expiryDate) {
        const base = {
            insurance: "Insurance record classified and linked to renewal monitoring.",
            registration: "Registration document classified and linked to vehicle identity.",
            service: "Service document classified and linked to maintenance intelligence.",
            modification: "Modification record classified for tuning and reliability reasoning.",
            warranty: "Warranty record classified and monitored for coverage expiry.",
            document: "Vehicle document stored with metadata for future AI reasoning."
        }[category] || "Vehicle document stored.";
        return expiryDate ? `${base} Expiry detected: ${new Date(expiryDate).toLocaleDateString()}.` : base;
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initialize);
    else initialize();

    return { ingestFiles, analyzeDocument, classifyExpiry };
})();
