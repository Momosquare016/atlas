import { BrowserWindow, screen } from 'electron';
import path from 'path';
import { getSettings, setSettings } from '../services/storeService';
import { HudLayoutConfig, ElementPosition } from '../../shared/types';
import { getAppIcon } from '../utils/icon';

type PanelType = keyof HudLayoutConfig;

const PANEL_TITLES: Record<PanelType, string> = {
  tasks: 'Atlas — Tasks',
  dailyHours: 'Atlas — Daily Hours',
  timer: 'Atlas — Timer',
  projects: 'Atlas — Projects',
  xpCircles: 'Atlas — Performance',
  jarvis: 'Atlas — Jarvis',
  chat: 'Atlas — Chat',
};

const panelWindows: Map<PanelType, BrowserWindow> = new Map();


// Smart default positions so panels don't stack on top of each other
function getDefaultPosition(panelType: PanelType): ElementPosition {
  const display = screen.getPrimaryDisplay();
  const { width: sw, height: sh } = display.workAreaSize;
  const { x: ox, y: oy } = display.workArea;

  const defaults: Record<PanelType, ElementPosition> = {
    jarvis:     { x: ox + sw - 180, y: oy + Math.round(sh * 0.3),  width: 160, height: 160 },
    chat:       { x: ox + sw - 340, y: oy + Math.round(sh * 0.35), width: 320, height: 400 },
    tasks:      { x: ox + 20,       y: oy + 60,                     width: 280, height: 300 },
    timer:      { x: ox + 20,       y: oy + 380,                    width: 200, height: 120 },
    dailyHours: { x: ox + 20,       y: oy + 520,                    width: 160, height: 160 },
    projects:   { x: ox + 320,      y: oy + 60,                     width: 280, height: 300 },
    xpCircles:  { x: ox + 320,      y: oy + 380,                    width: 280, height: 200 },
  };

  return defaults[panelType];
}

// Ensure position is within visible display bounds
function clampToScreen(pos: ElementPosition): ElementPosition {
  const displays = screen.getAllDisplays();
  // Check if the panel center is visible on any display
  const cx = pos.x + pos.width / 2;
  const cy = pos.y + pos.height / 2;
  const onScreen = displays.some(d => {
    const b = d.bounds;
    return cx >= b.x && cx <= b.x + b.width && cy >= b.y && cy <= b.y + b.height;
  });

  if (onScreen) return pos;

  // Panel is off-screen — move it to primary display
  const primary = screen.getPrimaryDisplay();
  const wa = primary.workArea;
  return {
    x: Math.max(wa.x, Math.min(pos.x, wa.x + wa.width - pos.width)),
    y: Math.max(wa.y, Math.min(pos.y, wa.y + wa.height - pos.height)),
    width: pos.width,
    height: pos.height,
  };
}

export function createPanelWindow(panelType: PanelType): BrowserWindow {
  // If already exists, focus it
  const existing = panelWindows.get(panelType);
  if (existing && !existing.isDestroyed()) {
    existing.focus();
    return existing;
  }

  const settings = getSettings();
  const rawPos: ElementPosition = settings.hudLayout?.[panelType] || getDefaultPosition(panelType);
  const saved = clampToScreen(rawPos);

  const win = new BrowserWindow({
    x: saved.x,
    y: saved.y,
    width: saved.width,
    height: saved.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    resizable: true,
    backgroundColor: '#00000000',
    minWidth: 100,
    minHeight: 80,
    icon: getAppIcon(),
    title: PANEL_TITLES[panelType] || 'Atlas Panel',
    webPreferences: {
      preload: path.join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Load the panel renderer with query param
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    const base = devUrl.endsWith('/') ? devUrl : devUrl + '/';
    win.loadURL(`${base}panel.html?panel=${panelType}`);
  } else {
    win.loadFile(path.join(__dirname, '../renderer/panel.html'), {
      query: { panel: panelType },
    });
  }

  // Save bounds on move/resize
  let saveTimeout: ReturnType<typeof setTimeout> | null = null;
  const saveBounds = () => {
    if (saveTimeout) clearTimeout(saveTimeout);
    saveTimeout = setTimeout(() => {
      if (win.isDestroyed()) return;
      const bounds = win.getBounds();
      const currentSettings = getSettings();
      const updatedLayout: HudLayoutConfig = {
        ...currentSettings.hudLayout,
        [panelType]: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height },
      };
      setSettings({ hudLayout: updatedLayout });
    }, 300); // Debounce 300ms
  };

  win.on('moved', saveBounds);
  win.on('resized', saveBounds);

  win.on('closed', () => {
    panelWindows.delete(panelType);
    if (saveTimeout) clearTimeout(saveTimeout);
  });

  panelWindows.set(panelType, win);
  return win;
}

export function getAllPanelWindows(): BrowserWindow[] {
  const wins: BrowserWindow[] = [];
  for (const [, win] of panelWindows) {
    if (!win.isDestroyed()) wins.push(win);
  }
  return wins;
}

// Returns panels with their type so callers can handle special cases (e.g., chat is always interactive)
export function getAllPanelWindowsWithType(): Array<{ type: PanelType; win: BrowserWindow }> {
  const result: Array<{ type: PanelType; win: BrowserWindow }> = [];
  for (const [type, win] of panelWindows) {
    if (!win.isDestroyed()) result.push({ type, win });
  }
  return result;
}

export function getPanelWindow(panelType: PanelType): BrowserWindow | null {
  const win = panelWindows.get(panelType);
  return win && !win.isDestroyed() ? win : null;
}

export function createAllPanelWindows(): BrowserWindow[] {
  const settings = getSettings();
  const vis = settings.hudVisibility ?? {
    tasks: true, timer: true, xpCircles: true,
    projects: true, chat: true, jarvis: true, dailyHours: true,
  };

  const panels: PanelType[] = ['tasks', 'dailyHours', 'timer', 'projects', 'xpCircles', 'jarvis', 'chat'];
  const windows: BrowserWindow[] = [];

  for (const panel of panels) {
    if (vis[panel]) {
      windows.push(createPanelWindow(panel));
    }
  }

  return windows;
}

export function setAllPanelsAlwaysOnTop(level: boolean) {
  for (const win of getAllPanelWindows()) {
    win.setAlwaysOnTop(level, 'floating');
  }
}

export function showAllPanels() {
  for (const win of getAllPanelWindows()) win.show();
}

export function hideAllPanels() {
  for (const win of getAllPanelWindows()) win.hide();
}

// Broadcast IPC event to all panel windows
export function broadcastToPanels(channel: string, ...args: any[]) {
  for (const win of getAllPanelWindows()) {
    win.webContents.send(channel, ...args);
  }
}
