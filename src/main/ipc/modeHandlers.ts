import { ipcMain, BrowserWindow } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import { HudMode } from '../../shared/types';
import { getSettings } from '../services/storeService';
import { getAllPanelWindows, getAllPanelWindowsWithType } from '../windows/panelWindows';

let currentMode: HudMode = 'water';
let hudWin: BrowserWindow | null = null;

export function registerModeHandlers(hudWindow: BrowserWindow) {
  hudWin = hudWindow;

  ipcMain.handle(IPC.MODE_TOGGLE, () => {
    return toggleMode();
  });

  ipcMain.handle(IPC.MODE_SET, (_event, mode: HudMode) => {
    currentMode = mode;
    applyMode();
    broadcastMode();
    return currentMode;
  });

  // Window resize (for frameless transparent windows)
  ipcMain.on('window:setBounds', (event, bounds: { x: number; y: number; width: number; height: number }) => {
    const senderWebContents = event.sender;
    const allWindows = BrowserWindow.getAllWindows();
    const senderWindow = allWindows.find(w => w.webContents === senderWebContents);
    if (senderWindow && !senderWindow.isDestroyed()) {
      senderWindow.setBounds(bounds);
    }
  });

  // Dynamic click-through control
  // Each panel window sends this to toggle its own click-through
  ipcMain.on('window:setClickThrough', (event, clickThrough: boolean) => {
    // Find which window sent this event
    const senderWebContents = event.sender;
    const allWindows = BrowserWindow.getAllWindows();
    const senderWindow = allWindows.find(w => w.webContents === senderWebContents);
    if (senderWindow && !senderWindow.isDestroyed()) {
      if (clickThrough) {
        senderWindow.setIgnoreMouseEvents(true, { forward: true });
      } else {
        senderWindow.setIgnoreMouseEvents(false);
      }
    }
  });
}

export function toggleMode(): HudMode {
  currentMode = currentMode === 'water' ? 'ice' : 'water';
  applyMode();
  broadcastMode();
  return currentMode;
}

function applyMode() {
  const settings = getSettings();
  const opacity = currentMode === 'water' ? settings.transparency.water : settings.transparency.ice;

  // Apply to overlay window
  if (hudWin && !hudWin.isDestroyed()) {
    hudWin.setIgnoreMouseEvents(true, { forward: true });
    hudWin.setOpacity(opacity);
  }

  // Panel windows: Water = click-through + low opacity, Ice = interactive + full opacity
  // Chat panel is ALWAYS interactive (never click-through) in both modes
  for (const { type, win } of getAllPanelWindowsWithType()) {
    if (type === 'chat') {
      // Chat is always interactive
      win.setIgnoreMouseEvents(false);
    } else if (currentMode === 'water') {
      win.setIgnoreMouseEvents(true, { forward: true });
    } else {
      win.setIgnoreMouseEvents(false);
    }
    win.setOpacity(opacity);
  }
}

function broadcastMode() {
  // Broadcast to overlay
  if (hudWin && !hudWin.isDestroyed()) {
    hudWin.webContents.send(IPC.MODE_CHANGED, currentMode);
  }
  // Broadcast to all panels
  for (const win of getAllPanelWindows()) {
    win.webContents.send(IPC.MODE_CHANGED, currentMode);
  }
}

export function getCurrentMode(): HudMode {
  return currentMode;
}
