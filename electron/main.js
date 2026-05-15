const { app, BrowserWindow, Menu, shell, ipcMain } = require("electron");
const path = require("path");

const isDev = process.argv.includes("--dev");

let mainWindow;
let splashWindow;

function createSplashWindow() {
    splashWindow = new BrowserWindow({
        width: 520,
        height: 360,
        frame: false,
        resizable: false,
        show: true,
        center: true,
        backgroundColor: "#07121c",
        icon: iconPath(),
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false
        }
    });

    splashWindow.loadFile(path.join(app.getAppPath(), "electron", "splash.html"));
}

function createMainWindow() {
    mainWindow = new BrowserWindow({
        width: 1440,
        height: 920,
        minWidth: 1120,
        minHeight: 720,
        show: false,
        title: "JeevanBandh AI",
        backgroundColor: "#07121c",
        icon: iconPath(),
        autoHideMenuBar: true,
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false,
            webSecurity: true
        }
    });

    mainWindow.loadFile(path.join(app.getAppPath(), "index.html"));

    mainWindow.once("ready-to-show", () => {
        setTimeout(() => {
            if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
            mainWindow.show();
            mainWindow.focus();
        }, 850);
    });

    mainWindow.webContents.setWindowOpenHandler(({ url }) => {
        if (url.startsWith("file://")) return { action: "allow" };
        shell.openExternal(url);
        return { action: "deny" };
    });

    mainWindow.on("closed", () => {
        mainWindow = null;
    });
}

function iconPath() {
    return path.join(app.getAppPath(), "build", "icon.ico");
}

function configureAppMenu() {
    const template = [
        {
            label: "JeevanBandh AI",
            submenu: [
                { label: "Reload", role: "reload" },
                { label: "Toggle Full Screen", role: "togglefullscreen" },
                { type: "separator" },
                { label: "Quit", role: "quit" }
            ]
        },
        {
            label: "Portals",
            submenu: [
                { label: "AI Command Center", click: () => mainWindow?.loadFile(path.join(app.getAppPath(), "index.html")) },
                { label: "Doctor Portal", click: () => mainWindow?.loadFile(path.join(app.getAppPath(), "doctor", "index.html")) },
                { label: "Patient Portal", click: () => mainWindow?.loadFile(path.join(app.getAppPath(), "patient", "index.html")) }
            ]
        }
    ];
    Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
    configureAppMenu();
    createSplashWindow();
    createMainWindow();
});

app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createSplashWindow();
        createMainWindow();
    }
});

ipcMain.handle("jbh:get-runtime", () => ({
    desktop: true,
    platform: process.platform,
    version: app.getVersion(),
    dev: isDev
}));
