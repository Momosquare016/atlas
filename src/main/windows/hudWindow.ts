import { BrowserWindow, screen } from 'electron';
import path from 'path';
import { getSettings } from '../services/storeService';
import { getAppIcon } from '../utils/icon';

let hudWindow: BrowserWindow | null = null;

export function createHudWindow(): BrowserWindow {
  const settings = getSettings();
  const allDisplays = screen.getAllDisplays();
  // Default to primary display (laptop screen), not index 0
  const selectedDisplay = settings.displayId != null
    ? (allDisplays[settings.displayId] || screen.getPrimaryDisplay())
    : screen.getPrimaryDisplay();
  const { width, height } = selectedDisplay.workAreaSize;
  const { x: displayX, y: displayY } = selectedDisplay.bounds;

  const icon = getAppIcon();

  hudWindow = new BrowserWindow({
    width,
    height,
    x: displayX,
    y: displayY,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: false,
    show: false, // Don't show until ready — fixes taskbar visibility on Windows 11
    backgroundColor: '#00000000',
    resizable: false,
    hasShadow: false,
    icon,
    title: 'Atlas HUD',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Show window once ready — ensures proper taskbar registration on Windows 11
  hudWindow.once('ready-to-show', () => {
    hudWindow?.show();
    // Re-apply always-on-top with 'floating' level for better taskbar compat
    hudWindow?.setAlwaysOnTop(true, 'floating');
  });

  // Start in water mode (click-through)
  hudWindow.setIgnoreMouseEvents(true, { forward: true });
  hudWindow.setOpacity(settings.transparency.water);

  // Load the renderer
  if (process.env.VITE_DEV_SERVER_URL) {
    hudWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    hudWindow.loadFile(path.join(__dirname, '../renderer/index.html'));
  }

  hudWindow.on('closed', () => {
    hudWindow = null;
  });

  return hudWindow;
}

export function getHudWindow(): BrowserWindow | null {
  return hudWindow;
}
