/**
 * FuelInjector.com - Automotive Search and Retrieval Layer
 * Browser-safe retrieval for live vehicle context, public vehicle data, and optional search proxy.
 */

window.FuelAutomotiveSearch = (function() {
    const cache = new Map();
    const CACHE_TTL_MS = 15 * 60 * 1000;

    async function search(query, context = {}, options = {}) {
        const normalized = normalizeQuery(query, context);
        const cacheKey = normalized.toLowerCase();
        const cached = cache.get(cacheKey);
        if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) return cached.result;

        const tasks = [
            searchConfiguredProxy(normalized, options),
            searchWikipedia(normalized, options),
            searchNhtsa(context, options)
        ];

        const settled = await Promise.allSettled(tasks);
        const sources = settled
            .filter(item => item.status === "fulfilled")
            .flatMap(item => item.value || [])
            .filter(Boolean)
            .slice(0, options.limit || window.JBAI_CONFIG?.WEB_SEARCH?.MAX_SEARCH_RESULTS || 5);

        const result = {
            query: normalized,
            sources,
            usedLiveNetwork: sources.some(source => source.live),
            searchedAt: new Date().toISOString()
        };
        cache.set(cacheKey, { timestamp: Date.now(), result });
        return result;
    }

    function normalizeQuery(query, context = {}) {
        const vehicle = context.activeVehicle;
        const vehicleText = vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model} ${vehicle.engine}` : "";
        return `${query} ${vehicleText}`.replace(/\s+/g, " ").trim();
    }

    async function searchConfiguredProxy(query, options = {}) {
        const endpoint = window.JBAI_CONFIG?.WEB_SEARCH?.SEARCH_PROXY_URL;
        if (!endpoint) return [];
        const url = `${endpoint}${endpoint.includes("?") ? "&" : "?"}q=${encodeURIComponent(query)}`;
        const data = await fetchJson(url, options.timeoutMs);
        const items = Array.isArray(data?.results) ? data.results : [];
        return items.slice(0, 4).map(item => ({
            title: item.title || item.name || "Automotive search result",
            snippet: item.snippet || item.summary || item.description || "",
            url: item.url || item.link || "",
            provider: "search-proxy",
            live: true
        }));
    }

    async function searchWikipedia(query, options = {}) {
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&origin=*&namespace=0&limit=3&search=${encodeURIComponent(query)}`;
        const data = await fetchJson(searchUrl, options.timeoutMs);
        const titles = data?.[1] || [];
        const descriptions = data?.[2] || [];
        const urls = data?.[3] || [];
        return titles.map((title, index) => ({
            title,
            snippet: descriptions[index] || "Reference article matched the automotive query.",
            url: urls[index] || `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replaceAll(" ", "_"))}`,
            provider: "wikipedia",
            live: true
        }));
    }

    async function searchNhtsa(context = {}, options = {}) {
        const vehicle = context.activeVehicle;
        if (!vehicle?.make) return [];
        const year = vehicle.year ? `/modelyear/${vehicle.year}` : "";
        const url = `https://vpic.nhtsa.dot.gov/api/vehicles/GetModelsForMakeYear/make/${encodeURIComponent(vehicle.make)}${year}?format=json`;
        const data = await fetchJson(url, options.timeoutMs);
        const models = (data?.Results || []).filter(item => {
            const model = String(item.Model_Name || "").toLowerCase();
            return model.includes(String(vehicle.model || "").split(" ")[0].toLowerCase()) || String(vehicle.model || "").toLowerCase().includes(model);
        }).slice(0, 3);
        if (!models.length) return [];
        return models.map(item => ({
            title: `${item.Make_Name} ${item.Model_Name}`,
            snippet: `NHTSA vPIC model entry for ${item.Make_Name} ${item.Model_Name}${vehicle.year ? `, model year ${vehicle.year}` : ""}.`,
            url: "https://vpic.nhtsa.dot.gov/api/",
            provider: "nhtsa-vpic",
            live: true
        }));
    }

    async function fetchJson(url, timeoutMs) {
        const controller = new AbortController();
        const timeout = window.setTimeout(() => controller.abort(), timeoutMs || window.JBAI_CONFIG?.WEB_SEARCH?.SEARCH_TIMEOUT_MS || 8000);
        try {
            const response = await fetch(url, { signal: controller.signal, mode: "cors" });
            if (!response.ok) throw new Error(`Search request failed: ${response.status}`);
            return response.json();
        } finally {
            window.clearTimeout(timeout);
        }
    }

    function shouldSearch(message, intent = {}) {
        if (!window.JBAI_CONFIG?.WEB_SEARCH?.ENABLE_WEB_SEARCH) return false;
        if (/latest|current|today|news|price|spec|compatib|part|code|dtc|recall|review|compare|vs|versus|internet|search|look up|find/i.test(message)) return true;
        return ["marketplace", "tuning", "maintenance", "fault", "conversation"].includes(intent.name);
    }

    return { search, shouldSearch };
})();
