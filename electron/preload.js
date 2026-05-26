const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("FuelInjectorDesktop", {
    isDesktop: true,
    getRuntime: () => ipcRenderer.invoke("fuelinjector:get-runtime")
});

window.addEventListener("DOMContentLoaded", () => {
    document.documentElement.classList.add("fuelinjector-electron-runtime");
});
