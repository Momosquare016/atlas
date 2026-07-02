import { BrowserWindow } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import { getSettings } from './storeService';
import { pauseTimerForInactivity, getTimerState } from '../ipc/timerHandlers';
import { createAlertWindow } from '../windows/alertWindow';

let pollInterval: ReturnType<typeof setInterval> | null = null;
let koffiLoaded = false;
let getIdleTimeMs: (() => number) | null = null;

async function loadKoffi() {
  if (koffiLoaded) return;
  try {
    const koffi = require('koffi');
    const user32 = koffi.load('user32.dll');
    const kernel32 = koffi.load('kernel32.dll');

    const LASTINPUTINFO = koffi.struct('LASTINPUTINFO', {
      cbSize: 'uint32',
      dwTime: 'uint32',
    });

    const GetLastInputInfo = user32.func('GetLastInputInfo', 'bool', [
      koffi.inout(koffi.pointer(LASTINPUTINFO)),
    ]);
    const GetTickCount = kernel32.func('GetTickCount', 'uint32', []);

    getIdleTimeMs = () => {
      const info = { cbSize: 8, dwTime: 0 };
      GetLastInputInfo(info);
      return GetTickCount() - info.dwTime;
    };

    koffiLoaded = true;
  } catch (err) {
    console.error('Failed to load koffi for inactivity detection:', err);
  }
}

export function startInactivityMonitoring(hudWindow: BrowserWindow) {
  loadKoffi().catch(() => {});

  pollInterval = setInterval(() => {
    const settings = getSettings();
    if (!settings.inactivity.enabled || !getIdleTimeMs) return;

    const timerState = getTimerState();
    if (!timerState.isRunning) return; // Only check during active work

    const idleMs = getIdleTimeMs();
    const thresholdMs = settings.inactivity.thresholdSeconds * 1000;

    if (idleMs >= thresholdMs) {
      // Pause timer
      pauseTimerForInactivity();

      // Show big alert
      const minutes = Math.floor(idleMs / 60000);
      createAlertWindow(`You've been inactive for ${minutes} minutes! Your timer has been paused.`);

      // Notify renderer
      hudWindow.webContents.send(IPC.INACTIVITY_DETECTED);
    }
  }, 10000); // Poll every 10 seconds
}

export function stopInactivityMonitoring() {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
}
