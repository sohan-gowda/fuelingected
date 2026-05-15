const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("JBHDesktop", {
    isDesktop: true,
    getRuntime: () => ipcRenderer.invoke("jbh:get-runtime")
});

window.addEventListener("DOMContentLoaded", () => {
    document.documentElement.classList.add("jbh-electron-runtime");
});
