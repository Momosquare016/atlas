import { ipcMain, BrowserWindow } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import { TimerState, TimerPhase } from '../../shared/types';
import { getSettings, getXpForTask, setXpForTask, getTasks, logProjectHours, getProjects } from '../services/storeService';
import { broadcastToPanels } from '../windows/panelWindows';

let timerState: TimerState = {
  phase: 'idle',
  remaining: 0,
  totalDuration: 0,
  sessionCount: 0,
  isRunning: false,
  linkedTaskId: undefined,
};

let timerInterval: ReturnType<typeof setInterval> | null = null;
let workStartTime: number | null = null;

export function registerTimerHandlers(hudWindow: BrowserWindow) {
  ipcMain.handle(IPC.TIMER_START, (_event, taskId?: string) => {
    const settings = getSettings();
    timerState.linkedTaskId = taskId;
    timerState.phase = 'work';
    timerState.remaining = settings.pomodoro.workMinutes * 60;
    timerState.totalDuration = timerState.remaining;
    timerState.isRunning = true;
    workStartTime = Date.now();
    startTicking(hudWindow);
    return timerState;
  });

  ipcMain.handle(IPC.TIMER_PAUSE, () => {
    timerState.isRunning = false;
    stopTicking();
    // Log partial time if pausing during work
    if (timerState.phase === 'work' && workStartTime && timerState.linkedTaskId) {
      const elapsedHours = (Date.now() - workStartTime) / 3600000;
      logHoursToTask(timerState.linkedTaskId, elapsedHours);
      workStartTime = null;
    }
    return timerState;
  });

  ipcMain.handle(IPC.TIMER_RESUME, () => {
    timerState.isRunning = true;
    if (timerState.phase === 'work') {
      workStartTime = Date.now();
    }
    startTicking(hudWindow);
    return timerState;
  });

  ipcMain.handle(IPC.TIMER_STOP, () => {
    // Log any remaining time
    if (timerState.phase === 'work' && workStartTime && timerState.linkedTaskId) {
      const elapsedHours = (Date.now() - workStartTime) / 3600000;
      logHoursToTask(timerState.linkedTaskId, elapsedHours);
    }
    resetTimer();
    return timerState;
  });

  ipcMain.handle(IPC.TIMER_STATE, () => {
    return timerState;
  });
}

function startTicking(hudWindow: BrowserWindow) {
  stopTicking();
  timerInterval = setInterval(() => {
    if (!timerState.isRunning) return;

    timerState.remaining--;
    if (timerState.remaining <= 0) {
      timerState.remaining = 0;
      hudWindow.webContents.send(IPC.TIMER_TICK, timerState);
      broadcastToPanels(IPC.TIMER_TICK, timerState);
      onPhaseComplete(hudWindow);
      return;
    }
    hudWindow.webContents.send(IPC.TIMER_TICK, timerState);
    broadcastToPanels(IPC.TIMER_TICK, timerState);
  }, 1000);
}

function stopTicking() {
  if (timerInterval) {
    clearInterval(timerInterval);
    timerInterval = null;
  }
}

function onPhaseComplete(hudWindow: BrowserWindow) {
  const settings = getSettings();

  if (timerState.phase === 'work') {
    // Log remaining work time since last pause/start (not the full session, to avoid double-counting)
    if (timerState.linkedTaskId && workStartTime) {
      const elapsedHours = (Date.now() - workStartTime) / 3600000;
      logHoursToTask(timerState.linkedTaskId, elapsedHours);
    }
    workStartTime = null;

    timerState.sessionCount++;

    // Determine break type
    if (timerState.sessionCount % settings.pomodoro.sessionsBeforeLongBreak === 0) {
      timerState.phase = 'longBreak';
      timerState.remaining = settings.pomodoro.longBreakMinutes * 60;
    } else {
      timerState.phase = 'shortBreak';
      timerState.remaining = settings.pomodoro.shortBreakMinutes * 60;
    }
    timerState.totalDuration = timerState.remaining;
  } else {
    // Break is over, start work
    timerState.phase = 'work';
    timerState.remaining = settings.pomodoro.workMinutes * 60;
    timerState.totalDuration = timerState.remaining;
    workStartTime = Date.now();
  }

  hudWindow.webContents.send(IPC.TIMER_PHASE_CHANGE, timerState);
  broadcastToPanels(IPC.TIMER_PHASE_CHANGE, timerState);
}

function logHoursToTask(taskId: string, hours: number) {
  const xp = getXpForTask(taskId);
  if (!xp) return;

  // Reset weekly hours if we're in a new week (Sunday = 0)
  const now = new Date();
  const dayOfWeek = now.getDay();
  const weekId = `${now.getFullYear()}-W${Math.ceil((now.getTime() - new Date(now.getFullYear(), 0, 1).getTime()) / 604800000)}`;
  if ((xp as any)._lastWeekId && (xp as any)._lastWeekId !== weekId) {
    xp.weeklyHoursLogged = [0, 0, 0, 0, 0, 0, 0];
  }
  (xp as any)._lastWeekId = weekId;

  xp.weeklyHoursLogged[dayOfWeek] += hours;
  xp.totalXp += Math.round(hours * 100);

  const newLevel = Math.floor(xp.totalXp / 500) + 1;
  xp.currentLevel = newLevel;

  setXpForTask(xp);

  // Cascade to linked project
  const tasks = getTasks();
  const task = tasks.find((t) => t.id === taskId);
  if (task?.projectId) {
    const today = new Date().toISOString().split('T')[0];
    logProjectHours(task.projectId, today, hours);
  }
}

function resetTimer() {
  stopTicking();
  timerState = {
    phase: 'idle',
    remaining: 0,
    totalDuration: 0,
    sessionCount: 0,
    isRunning: false,
    linkedTaskId: undefined,
  };
  workStartTime = null;
}

export function pauseTimerForInactivity() {
  if (timerState.isRunning) {
    timerState.isRunning = false;
    stopTicking();
  }
}

export function getTimerState(): TimerState {
  return timerState;
}
