const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

const SAVE_DIR = path.join(__dirname, '..', 'save');

function ensureSaveDir() {
  if (!fs.existsSync(SAVE_DIR)) {
    fs.mkdirSync(SAVE_DIR, { recursive: true });
  }
}

function filePath(id) {
  return path.join(SAVE_DIR, `${id}.json`);
}

ipcMain.handle('save:write', (_event, { id, data }) => {
  ensureSaveDir();
  fs.writeFileSync(filePath(id), JSON.stringify(data, null, 2), 'utf-8');
  return true;
});

ipcMain.handle('save:read', (_event, id) => {
  const fp = filePath(id);
  if (!fs.existsSync(fp)) return null;
  return JSON.parse(fs.readFileSync(fp, 'utf-8'));
});

ipcMain.handle('save:list', () => {
  ensureSaveDir();
  return fs.readdirSync(SAVE_DIR)
    .filter(f => f.endsWith('.json'))
    .map(f => JSON.parse(fs.readFileSync(path.join(SAVE_DIR, f), 'utf-8')));
});

ipcMain.handle('save:delete', (_event, id) => {
  const fp = filePath(id);
  if (fs.existsSync(fp)) fs.unlinkSync(fp);
  return true;
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
