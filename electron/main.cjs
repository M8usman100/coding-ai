const { app, BrowserWindow, dialog } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

let server;
let windowRef;

async function startBackend() {
  process.env.NODE_ENV = "production";
  process.env.ELECTRON_RUN = "true";
  process.env.MEMORY_FILE = path.join(app.getPath("userData"), "memory.json");
  const entry = pathToFileURL(path.join(app.getAppPath(), "server/index.js")).href;
  const module = await import(entry);
  server = module.createApp().listen(0, "127.0.0.1");
  await new Promise((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  return server.address().port;
}

async function createWindow() {
  try {
    const port = await startBackend();
    windowRef = new BrowserWindow({
      width: 1280,
      height: 820,
      minWidth: 900,
      minHeight: 600,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    await windowRef.loadURL("http://127.0.0.1:" + port);
  } catch (error) {
    dialog.showErrorBox("Coding AI failed to start", error.message);
    app.quit();
  }
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (server) server.close(); if (process.platform !== "darwin") app.quit(); });
app.on("before-quit", () => { if (server) server.close(); });
