import { BrowserWindow, ipcMain, screen, globalShortcut } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import { registerModeHandlers, getCurrentMode } from './modeHandlers';
import { registerTaskHandlers } from './taskHandlers';
import { registerXpHandlers } from './xpHandlers';
import { registerTimerHandlers } from './timerHandlers';
import { registerShortcutHandlers } from './shortcutHandlers';
import { registerProjectHandlers } from './projectHandlers';
import { getSettings, setSettings, getXpData, getProjectTimeLogs } from '../services/storeService';
import { sendNotificationEmail } from '../services/emailService';
import { createSettingsWindow, getSettingsWindow } from '../windows/settingsWindow';
import { closeAlertWindow } from '../windows/alertWindow';
import { broadcastToPanels, getAllPanelWindows } from '../windows/panelWindows';

export function registerAllHandlers(hudWindow: BrowserWindow) {
  registerModeHandlers(hudWindow);
  registerTaskHandlers(hudWindow);
  registerXpHandlers();
  registerTimerHandlers(hudWindow);
  registerShortcutHandlers();
  registerProjectHandlers(hudWindow);

  // Settings handlers
  ipcMain.handle(IPC.SETTINGS_GET, () => {
    return getSettings();
  });

  ipcMain.handle(IPC.SETTINGS_SET, (_event, partial) => {
    const updated = setSettings(partial);
    const mode = getCurrentMode();
    const opacity = mode === 'water' ? updated.transparency.water : updated.transparency.ice;
    hudWindow.setOpacity(opacity);
    hudWindow.webContents.send(IPC.SETTINGS_CHANGED, updated);
    // Apply to all panel windows too
    for (const win of getAllPanelWindows()) {
      win.setOpacity(opacity);
    }
    broadcastToPanels(IPC.SETTINGS_CHANGED, updated);
    return updated;
  });

  // Window handlers
  ipcMain.handle(IPC.WINDOW_OPEN_SETTINGS, () => {
    createSettingsWindow();
    return true;
  });

  ipcMain.handle(IPC.WINDOW_CLOSE_SETTINGS, () => {
    const win = getSettingsWindow();
    if (win && !win.isDestroyed()) {
      win.close();
    }
    return true;
  });

  // Alert handlers
  ipcMain.handle(IPC.ALERT_DISMISS, () => {
    closeAlertWindow();
    return true;
  });

  // Display handlers
  ipcMain.handle(IPC.DISPLAY_LIST, () => {
    const displays = screen.getAllDisplays();
    const primary = screen.getPrimaryDisplay();
    return displays.map((d, i) => ({
      id: i,
      label: `${d.label || `Display ${i + 1}`} (${d.size.width}x${d.size.height})${d.id === primary.id ? ' - Primary' : ''}`,
      width: d.size.width,
      height: d.size.height,
      isPrimary: d.id === primary.id,
    }));
  });

  // Daily Hours
  ipcMain.handle(IPC.DAILY_HOURS_GET, () => {
    const settings = getSettings();
    const dayStartHour = settings.dayStartHour ?? 6;

    // Calculate the "today" boundary based on dayStartHour
    const now = new Date();
    const dayStart = new Date(now);
    dayStart.setHours(dayStartHour, 0, 0, 0);
    if (now < dayStart) {
      // If before today's start hour, the "day" started yesterday
      dayStart.setDate(dayStart.getDate() - 1);
    }
    const todayDate = dayStart.toISOString().split('T')[0];
    const dayOfWeek = dayStart.getDay(); // 0=Sun, 6=Sat

    // Source 1: XP weekly hours (task pomodoro work)
    const xpData = getXpData();
    const taskHours = xpData.reduce((sum, xp) => {
      return sum + (xp.weeklyHoursLogged?.[dayOfWeek] ?? 0);
    }, 0);

    // Source 2: Project time logs for today
    const projectLogs = getProjectTimeLogs();
    const projectHours = projectLogs
      .filter(l => l.date === todayDate)
      .reduce((sum, l) => sum + l.hoursLogged, 0);

    const totalHours = taskHours + projectHours;

    return {
      totalHours: Math.round(totalHours * 100) / 100,
      taskHours: Math.round(taskHours * 100) / 100,
      projectHours: Math.round(projectHours * 100) / 100,
      dayStartHour,
    };
  });

  // Meditate fullscreen — create black cover windows on every display
  let meditateCovers: BrowserWindow[] = [];

  ipcMain.handle(IPC.MEDITATE_FULLSCREEN, () => {
    // Clean up any existing covers
    for (const w of meditateCovers) { if (!w.isDestroyed()) w.close(); }
    meditateCovers = [];

    const displays = screen.getAllDisplays();
    // Find which display the overlay is on — that one gets interactive (overlay handles UI)
    const overlayDisplay = hudWindow && !hudWindow.isDestroyed()
      ? screen.getDisplayMatching(hudWindow.getBounds())
      : screen.getPrimaryDisplay();

    // Make the overlay interactive and on top for the meditation UI
    if (hudWindow && !hudWindow.isDestroyed()) {
      hudWindow.setIgnoreMouseEvents(false);
      hudWindow.setOpacity(1);
      hudWindow.setAlwaysOnTop(true, 'screen-saver');
      // Expand to full display bounds (including taskbar area)
      const db = overlayDisplay.bounds;
      hudWindow.setResizable(true);
      hudWindow.setBounds({ x: db.x, y: db.y, width: db.width, height: db.height });
      hudWindow.setResizable(false);
    }

    // Create opaque black cover windows for ALL other displays
    for (const d of displays) {
      if (d.id === overlayDisplay.id) continue; // skip the overlay's display
      const cover = new BrowserWindow({
        x: d.bounds.x,
        y: d.bounds.y,
        width: d.bounds.width,
        height: d.bounds.height,
        frame: false,
        transparent: false,
        backgroundColor: '#000000',
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        focusable: false,
        show: true,
      });
      cover.setAlwaysOnTop(true, 'screen-saver');
      meditateCovers.push(cover);
    }

    // Focus the overlay so keyboard events work
    if (hudWindow && !hudWindow.isDestroyed()) {
      hudWindow.focus();
      hudWindow.webContents.focus();
    }

    // Register global ESC shortcut to exit meditation (works even if cover windows steal focus)
    try { globalShortcut.unregister('Escape'); } catch {}
    globalShortcut.register('Escape', () => {
      hudWindow.webContents.send('meditate:escPressed');
    });

    return true;
  });

  // Fade out cover windows gradually, then restore overlay
  ipcMain.handle(IPC.MEDITATE_RESTORE, () => {
    // Unregister global ESC shortcut
    try { globalShortcut.unregister('Escape'); } catch {}

    const FADE_DURATION = 3000; // 3 seconds total fade
    const FADE_STEPS = 30;
    const stepInterval = FADE_DURATION / FADE_STEPS;
    let step = 0;

    const fadeTimer = setInterval(() => {
      step++;
      const opacity = 1 - step / FADE_STEPS;

      for (const w of meditateCovers) {
        if (!w.isDestroyed()) {
          try { w.setOpacity(Math.max(0, opacity)); } catch {}
        }
      }

      if (step >= FADE_STEPS) {
        clearInterval(fadeTimer);
        // Close all cover windows after fade completes
        for (const w of meditateCovers) { if (!w.isDestroyed()) w.close(); }
        meditateCovers = [];
      }
    }, stepInterval);

    // Restore overlay to normal position/size immediately (the overlay's own fade is handled by React)
    if (hudWindow && !hudWindow.isDestroyed()) {
      const settings = getSettings();
      const selectedDisplay = settings.displayId != null
        ? (screen.getAllDisplays()[settings.displayId] || screen.getPrimaryDisplay())
        : screen.getPrimaryDisplay();
      const { width, height } = selectedDisplay.workAreaSize;
      const { x, y } = selectedDisplay.bounds;

      hudWindow.setResizable(true);
      hudWindow.setBounds({ x, y, width, height });
      hudWindow.setResizable(false);

      const mode = getCurrentMode();
      const opacity = mode === 'water' ? settings.transparency.water : settings.transparency.ice;
      hudWindow.setIgnoreMouseEvents(true, { forward: true });
      hudWindow.setOpacity(opacity);
      hudWindow.setAlwaysOnTop(true, 'floating');
    }
    return true;
  });

  // Support
  ipcMain.handle(IPC.SUPPORT_SEND, async (_event, { subject, message, userEmail }: { subject: string; message: string; userEmail: string }) => {
    const body = `From: ${userEmail}\n\n${message}`;
    return sendNotificationEmail(subject, body);
  });

  ipcMain.handle(IPC.DISPLAY_SET, (_event, displayIndex: number) => {
    const updated = setSettings({ displayId: displayIndex });
    // Move the overlay window to the selected display
    const displays = screen.getAllDisplays();
    const target = displays[displayIndex] || screen.getPrimaryDisplay();
    const { x, y } = target.bounds;
    const { width, height } = target.workAreaSize;
    hudWindow.setBounds({ x, y, width, height });
    hudWindow.webContents.send(IPC.SETTINGS_CHANGED, updated);
    broadcastToPanels(IPC.SETTINGS_CHANGED, updated);
    return updated;
  });
}
