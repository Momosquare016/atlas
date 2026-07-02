import { contextBridge, ipcRenderer } from 'electron';
import { IPC } from '../shared/ipcChannels';
import type { Task, AtlasSettings, HudMode, TimerState, XpData, LevelUpData, Project, ProjectTimeLog, TaskCompletionLog } from '../shared/types';

const api = {
  // Mode
  mode: {
    toggle: (): Promise<HudMode> => ipcRenderer.invoke(IPC.MODE_TOGGLE),
    set: (mode: HudMode): Promise<HudMode> => ipcRenderer.invoke(IPC.MODE_SET, mode),
  },

  // Mouse passthrough control (for Ice mode click-through on transparent areas)
  setClickThrough: (clickThrough: boolean) => {
    ipcRenderer.send('window:setClickThrough', clickThrough);
  },

  // Window resize (for frameless transparent windows on Windows)
  setWindowBounds: (bounds: { x: number; y: number; width: number; height: number }) => {
    ipcRenderer.send('window:setBounds', bounds);
  },

  // Tasks
  tasks: {
    list: (): Promise<Task[]> => ipcRenderer.invoke(IPC.TASK_LIST),
    create: (task: Omit<Task, 'id' | 'createdAt' | 'isActive'>): Promise<Task> =>
      ipcRenderer.invoke(IPC.TASK_CREATE, task),
    update: (task: Task): Promise<Task | null> => ipcRenderer.invoke(IPC.TASK_UPDATE, task),
    delete: (id: string): Promise<boolean> => ipcRenderer.invoke(IPC.TASK_DELETE, id),
    logHours: (taskId: string, hours: number): Promise<any> =>
      ipcRenderer.invoke(IPC.TASK_LOG_HOURS, taskId, hours),
    logCompletion: (log: TaskCompletionLog): Promise<TaskCompletionLog> =>
      ipcRenderer.invoke(IPC.TASK_COMPLETION_LOG, log),
    getCompletionLogs: (taskId: string): Promise<TaskCompletionLog[]> =>
      ipcRenderer.invoke(IPC.TASK_COMPLETION_LOGS_GET, taskId),
    getCompletionStats: (taskId: string): Promise<{
      totalCompletions: number;
      avgMinutes: number;
      minMinutes: number;
      maxMinutes: number;
      last7Days: TaskCompletionLog[];
      last30Days: TaskCompletionLog[];
    }> => ipcRenderer.invoke(IPC.TASK_COMPLETION_STATS, taskId),
  },

  // XP
  xp: {
    get: (taskId: string): Promise<XpData | null> => ipcRenderer.invoke(IPC.XP_GET, taskId),
    getAll: (): Promise<XpData[]> => ipcRenderer.invoke(IPC.XP_GET_ALL),
  },

  // Timer
  timer: {
    start: (taskId?: string): Promise<TimerState> => ipcRenderer.invoke(IPC.TIMER_START, taskId),
    pause: (): Promise<TimerState> => ipcRenderer.invoke(IPC.TIMER_PAUSE),
    resume: (): Promise<TimerState> => ipcRenderer.invoke(IPC.TIMER_RESUME),
    stop: (): Promise<TimerState> => ipcRenderer.invoke(IPC.TIMER_STOP),
    getState: (): Promise<TimerState> => ipcRenderer.invoke(IPC.TIMER_STATE),
  },

  // Settings
  settings: {
    get: (): Promise<AtlasSettings> => ipcRenderer.invoke(IPC.SETTINGS_GET),
    set: (partial: Partial<AtlasSettings>): Promise<AtlasSettings> =>
      ipcRenderer.invoke(IPC.SETTINGS_SET, partial),
  },

  // Shortcuts
  shortcuts: {
    register: (key: string, accelerator: string): Promise<boolean> =>
      ipcRenderer.invoke(IPC.SHORTCUT_REGISTER, key, accelerator),
  },

  // Window
  window: {
    openSettings: (): Promise<boolean> => ipcRenderer.invoke(IPC.WINDOW_OPEN_SETTINGS),
    closeSettings: (): Promise<boolean> => ipcRenderer.invoke(IPC.WINDOW_CLOSE_SETTINGS),
  },

  // Meditate — expand/restore overlay to span all monitors
  meditate: {
    goFullscreen: () => ipcRenderer.invoke(IPC.MEDITATE_FULLSCREEN),
    restore: () => ipcRenderer.invoke(IPC.MEDITATE_RESTORE),
  },

  // Alert
  alert: {
    dismiss: (): Promise<boolean> => ipcRenderer.invoke(IPC.ALERT_DISMISS),
  },

  // AI
  ai: {
    send: (message: string): Promise<{ text: string; actions: any[]; audioBase64?: string }> =>
      ipcRenderer.invoke(IPC.AI_SEND, message),
    stats: (): Promise<{ dailyRequestCount: number; dailyLimit: number; isInitialized: boolean; remainingToday: number }> =>
      ipcRenderer.invoke(IPC.AI_STATS),
    reset: (): Promise<boolean> => ipcRenderer.invoke(IPC.AI_RESET),
    status: (): Promise<{ initialized: boolean }> => ipcRenderer.invoke(IPC.AI_STATUS),
    runCommand: (command: string): Promise<{ success: boolean; output: string; error?: string }> =>
      ipcRenderer.invoke(IPC.AI_RUN_COMMAND, command),
    openApp: (appName: string): Promise<{ success: boolean; output: string; error?: string }> =>
      ipcRenderer.invoke(IPC.AI_OPEN_APP, appName),
    verifyPassword: (password: string): Promise<boolean> =>
      ipcRenderer.invoke(IPC.AI_VERIFY_PASSWORD, password),
    transcribe: (audioBase64: string): Promise<string> =>
      ipcRenderer.invoke('ai:transcribe', audioBase64),
  },

  // Daily Hours
  dailyHours: {
    get: (): Promise<{ totalHours: number; taskHours: number; projectHours: number; dayStartHour: number }> =>
      ipcRenderer.invoke(IPC.DAILY_HOURS_GET),
  },

  // Display
  display: {
    list: (): Promise<Array<{ id: number; label: string; width: number; height: number; isPrimary: boolean }>> =>
      ipcRenderer.invoke(IPC.DISPLAY_LIST),
    set: (displayIndex: number): Promise<any> =>
      ipcRenderer.invoke(IPC.DISPLAY_SET, displayIndex),
  },

  // Projects
  projects: {
    list: (): Promise<Project[]> => ipcRenderer.invoke(IPC.PROJECT_LIST),
    create: (data: Omit<Project, 'id' | 'createdAt' | 'isActive'>): Promise<Project> =>
      ipcRenderer.invoke(IPC.PROJECT_CREATE, data),
    update: (project: Project): Promise<Project | null> => ipcRenderer.invoke(IPC.PROJECT_UPDATE, project),
    delete: (id: string): Promise<boolean> => ipcRenderer.invoke(IPC.PROJECT_DELETE, id),
    logHours: (projectId: string, hours: number): Promise<ProjectTimeLog> =>
      ipcRenderer.invoke(IPC.PROJECT_LOG_HOURS, projectId, hours),
    getLogs: (projectId: string): Promise<ProjectTimeLog[]> =>
      ipcRenderer.invoke(IPC.PROJECT_GET_LOGS, projectId),
  },

  // Support
  support: {
    send: (data: { subject: string; message: string; userEmail: string }): Promise<boolean> =>
      ipcRenderer.invoke(IPC.SUPPORT_SEND, data),
  },

  // Notify main that audio playback finished (so all windows get idle state)
  notifyPlaybackDone: () => {
    ipcRenderer.send('ai:playbackDone');
  },

  // Event listeners (main -> renderer)
  on: {
    modeChanged: (cb: (mode: HudMode) => void) => {
      const handler = (_: any, mode: HudMode) => cb(mode);
      ipcRenderer.on(IPC.MODE_CHANGED, handler);
      return () => { ipcRenderer.removeListener(IPC.MODE_CHANGED, handler); };
    },
    timerTick: (cb: (state: TimerState) => void) => {
      const handler = (_: any, state: TimerState) => cb(state);
      ipcRenderer.on(IPC.TIMER_TICK, handler);
      return () => { ipcRenderer.removeListener(IPC.TIMER_TICK, handler); };
    },
    timerPhaseChange: (cb: (state: TimerState) => void) => {
      const handler = (_: any, state: TimerState) => cb(state);
      ipcRenderer.on(IPC.TIMER_PHASE_CHANGE, handler);
      return () => { ipcRenderer.removeListener(IPC.TIMER_PHASE_CHANGE, handler); };
    },
    levelUp: (cb: (data: LevelUpData) => void) => {
      const handler = (_: any, data: LevelUpData) => cb(data);
      ipcRenderer.on(IPC.XP_LEVEL_UP, handler);
      return () => { ipcRenderer.removeListener(IPC.XP_LEVEL_UP, handler); };
    },
    inactivity: (cb: () => void) => {
      const handler = () => cb();
      ipcRenderer.on(IPC.INACTIVITY_DETECTED, handler);
      return () => { ipcRenderer.removeListener(IPC.INACTIVITY_DETECTED, handler); };
    },
    settingsChanged: (cb: (settings: AtlasSettings) => void) => {
      const handler = (_: any, s: AtlasSettings) => cb(s);
      ipcRenderer.on(IPC.SETTINGS_CHANGED, handler);
      return () => { ipcRenderer.removeListener(IPC.SETTINGS_CHANGED, handler); };
    },
    aiStateChange: (cb: (state: string) => void) => {
      const handler = (_: any, state: string) => cb(state);
      ipcRenderer.on(IPC.AI_STATE_CHANGE, handler);
      return () => { ipcRenderer.removeListener(IPC.AI_STATE_CHANGE, handler); };
    },
    aiTtsReady: (cb: (audioBase64: string) => void) => {
      const handler = (_: any, audioBase64: string) => cb(audioBase64);
      ipcRenderer.on('ai:ttsReady', handler);
      return () => { ipcRenderer.removeListener('ai:ttsReady', handler); };
    },
    aiTtsFallback: (cb: (text: string) => void) => {
      const handler = (_: any, text: string) => cb(text);
      ipcRenderer.on('ai:ttsFallback', handler);
      return () => { ipcRenderer.removeListener('ai:ttsFallback', handler); };
    },
    tasksChanged: (cb: (tasks: Task[]) => void) => {
      const handler = (_: any, tasks: Task[]) => cb(tasks);
      ipcRenderer.on('tasks:changed', handler);
      return () => { ipcRenderer.removeListener('tasks:changed', handler); };
    },
    projectsChanged: (cb: (projects: Project[]) => void) => {
      const handler = (_: any, projects: Project[]) => cb(projects);
      ipcRenderer.on('projects:changed', handler);
      return () => { ipcRenderer.removeListener('projects:changed', handler); };
    },
    pushToTalk: (cb: () => void) => {
      const handler = () => cb();
      ipcRenderer.on('shortcut:pushToTalk', handler);
      return () => { ipcRenderer.removeListener('shortcut:pushToTalk', handler); };
    },
    startPomodoro: (cb: () => void) => {
      const handler = () => cb();
      ipcRenderer.on('shortcut:startPomodoro', handler);
      return () => { ipcRenderer.removeListener('shortcut:startPomodoro', handler); };
    },
    meditate: (cb: () => void) => {
      const handler = () => cb();
      ipcRenderer.on('shortcut:meditate', handler);
      return () => { ipcRenderer.removeListener('shortcut:meditate', handler); };
    },
    meditateEnded: (cb: () => void) => {
      const handler = () => cb();
      ipcRenderer.on(IPC.MEDITATE_ENDED, handler);
      return () => { ipcRenderer.removeListener(IPC.MEDITATE_ENDED, handler); };
    },
    aiChatMessage: (cb: (data: { role: string; text: string }) => void) => {
      const handler = (_: any, data: { role: string; text: string }) => cb(data);
      ipcRenderer.on('ai:chatMessage', handler);
      return () => { ipcRenderer.removeListener('ai:chatMessage', handler); };
    },
    meditateEsc: (cb: () => void) => {
      const handler = () => cb();
      ipcRenderer.on('meditate:escPressed', handler);
      return () => { ipcRenderer.removeListener('meditate:escPressed', handler); };
    },
  },
};

contextBridge.exposeInMainWorld('atlas', api);

// Type declaration for renderer
export type AtlasAPI = typeof api;
