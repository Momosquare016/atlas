import { BrowserWindow, screen } from 'electron';
import path from 'path';

let alertWindow: BrowserWindow | null = null;

export function createAlertWindow(message: string): BrowserWindow {
  if (alertWindow && !alertWindow.isDestroyed()) {
    alertWindow.focus();
    return alertWindow;
  }

  const primaryDisplay = screen.getPrimaryDisplay();
  const { width, height } = primaryDisplay.workAreaSize;

  alertWindow = new BrowserWindow({
    width,
    height,
    x: 0,
    y: 0,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    closable: false,
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Alert is always in ice mode (interactive)
  alertWindow.setIgnoreMouseEvents(false);

  if (process.env.VITE_DEV_SERVER_URL) {
    alertWindow.loadURL(
      `${process.env.VITE_DEV_SERVER_URL}alert.html?message=${encodeURIComponent(message)}`
    );
  } else {
    alertWindow.loadFile(path.join(__dirname, '../renderer/alert.html'), {
      query: { message },
    });
  }

  alertWindow.on('closed', () => {
    alertWindow = null;
  });

  return alertWindow;
}

export function closeAlertWindow(): void {
  if (alertWindow && !alertWindow.isDestroyed()) {
    alertWindow.destroy();
    alertWindow = null;
  }
}

export function getAlertWindow(): BrowserWindow | null {
  return alertWindow;
}
