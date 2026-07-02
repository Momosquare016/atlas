import { app, BrowserWindow, screen, session } from 'electron';
import path from 'path';
import { createHudWindow, getHudWindow } from './windows/hudWindow';
import { createAllPanelWindows, getAllPanelWindows, broadcastToPanels, showAllPanels, hideAllPanels } from './windows/panelWindows';
import { createSettingsWindow } from './windows/settingsWindow';
import { registerAllHandlers } from './ipc/handlers';
import { registerAIHandlers } from './ipc/aiHandlers';
import { createTray, destroyTray } from './services/trayService';
import { registerAllShortcuts, unregisterAllShortcuts } from './ipc/shortcutHandlers';
import { toggleMode } from './ipc/modeHandlers';
import { startInactivityMonitoring, stopInactivityMonitoring } from './services/inactivityService';
import { initAI } from './services/aiService';

// Prevent EPIPE crashes when stdout pipe breaks (e.g., Vite dev server restarts)
const _origLog = console.log;
const _origErr = console.error;
console.log = (...args: any[]) => { try { _origLog(...args); } catch {} };
console.error = (...args: any[]) => { try { _origErr(...args); } catch {} };

// Load .env for our custom vars (GEMINI_API_KEY, USER_PASSWORD)
function loadEnv() {
  try {
    const dotenv = require('dotenv');
    const candidates = [
      path.join(process.resourcesPath || '', '.env'),
      path.join(app.getPath('userData'), '.env'),
      path.join(process.cwd(), '.env'),
      path.join(__dirname, '../../.env'),
      path.join(__dirname, '../.env'),
    ];
    for (const envPath of candidates) {
      dotenv.config({ path: envPath, override: false });
    }
  } catch {
    // dotenv not available
  }
}

// Prevent multiple instances
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let hudWindow: BrowserWindow | null = null;
let hudVisible = true;

app.on('second-instance', () => {
  if (hudWindow) {
    if (!hudVisible) {
      hudWindow.show();
      showAllPanels();
      hudVisible = true;
    }
  }
});

app.whenReady().then(() => {
  loadEnv();
  console.log('VITE_DEV_SERVER_URL:', process.env.VITE_DEV_SERVER_URL || '(not set)');

  // Grant microphone permission for Web Speech API (voice-to-text)
  session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowedPermissions = ['media', 'notifications'];
    callback(allowedPermissions.includes(permission));
  });

  // Create the thin overlay window (mode indicator, break overlay, meditate, level-up)
  hudWindow = createHudWindow();

  // Create individual panel windows (each is its own draggable window)
  const panelWins = createAllPanelWindows();
  console.log(`Created ${panelWins.length} panel windows`);

  // Register IPC handlers — pass hudWindow as the "main" window for broadcasts
  // We'll also broadcast to panel windows
  registerAllHandlers(hudWindow);
  registerAIHandlers(hudWindow);

  // Initialize AI
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    const success = initAI(apiKey);
    console.log(success ? 'Atlas AI initialized successfully' : 'Failed to initialize Atlas AI');
  } else {
    console.log('No GEMINI_API_KEY found in .env - AI features disabled');
  }

  // Register global shortcuts
  registerAllShortcuts({
    toggleMode: () => {
      toggleMode();
    },
    openSettings: () => {
      createSettingsWindow();
    },
    startPomodoro: () => {
      // Send to all panel windows (the timer panel will pick it up)
      broadcastToPanels('shortcut:startPomodoro');
      hudWindow?.webContents.send('shortcut:startPomodoro');
    },
    toggleHud: () => {
      const isCurrentlyVisible = hudWindow && !hudWindow.isDestroyed() && hudWindow.isVisible();
      if (isCurrentlyVisible) {
        hudWindow!.hide();
        hideAllPanels();
        hudVisible = false;
      } else {
        hudWindow?.show();
        showAllPanels();
        hudVisible = true;
      }
    },
    pushToTalk: () => {
      broadcastToPanels('shortcut:pushToTalk');
      hudWindow?.webContents.send('shortcut:pushToTalk');
    },
    meditate: () => {
      hudWindow?.webContents.send('shortcut:meditate');
    },
    moveDisplay: () => {
      // No-op — panels are individually moveable now
    },
  });

  // Create system tray
  createTray(
    () => {
      toggleMode();
    },
    () => {
      const isCurrentlyVisible = hudWindow && !hudWindow.isDestroyed() && hudWindow.isVisible();
      if (isCurrentlyVisible) {
        hudWindow!.hide();
        hideAllPanels();
        hudVisible = false;
      } else {
        hudWindow?.show();
        showAllPanels();
        hudVisible = true;
      }
    },
    () => {
      // Move display — no-op, panels are individually moveable
    }
  );

  // Start inactivity monitoring
  startInactivityMonitoring(hudWindow);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('will-quit', () => {
  unregisterAllShortcuts();
  stopInactivityMonitoring();
  destroyTray();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    hudWindow = createHudWindow();
    createAllPanelWindows();
  }
});
