import Store from 'electron-store';
import { AtlasStoreSchema, Task, XpData, Project, ProjectTimeLog, TaskCompletionLog } from '../../shared/types';
import { DEFAULT_SETTINGS } from '../utils/constants';

const store = new Store<AtlasStoreSchema>({
  defaults: {
    tasks: [],
    xpData: [],
    projects: [],
    projectTimeLogs: [],
    taskCompletionLogs: [],
    settings: DEFAULT_SETTINGS,
  },
});

// ===== Tasks =====
export function getTasks(): Task[] {
  return store.get('tasks');
}

export function createTask(task: Task): Task {
  const tasks = getTasks();
  tasks.push(task);
  store.set('tasks', tasks);
  return task;
}

export function updateTask(updated: Task): Task | null {
  const tasks = getTasks();
  const idx = tasks.findIndex((t) => t.id === updated.id);
  if (idx === -1) return null;
  tasks[idx] = updated;
  store.set('tasks', tasks);
  return updated;
}

export function deleteTask(id: string): boolean {
  const tasks = getTasks();
  const filtered = tasks.filter((t) => t.id !== id);
  if (filtered.length === tasks.length) return false;
  store.set('tasks', filtered);
  // Clean up orphaned XP data
  const xpData = getXpData();
  store.set('xpData', xpData.filter((x) => x.taskId !== id));
  return true;
}

// ===== XP =====
export function getXpData(): XpData[] {
  return store.get('xpData');
}

export function getXpForTask(taskId: string): XpData | undefined {
  return getXpData().find((x) => x.taskId === taskId);
}

export function setXpForTask(data: XpData): void {
  const all = getXpData();
  const idx = all.findIndex((x) => x.taskId === data.taskId);
  if (idx === -1) {
    all.push(data);
  } else {
    all[idx] = data;
  }
  store.set('xpData', all);
}

// ===== Settings =====
export function getSettings() {
  const settings = store.get('settings');
  if (settings) {
    let migrated = false;

    // Ensure hudLayout exists and has all keys
    if (!settings.hudLayout) {
      settings.hudLayout = { ...DEFAULT_SETTINGS.hudLayout };
      migrated = true;
    } else {
      const layout = { ...settings.hudLayout };
      for (const key of Object.keys(DEFAULT_SETTINGS.hudLayout) as Array<keyof typeof DEFAULT_SETTINGS.hudLayout>) {
        // Add missing layout keys or migrate old -1 sentinel positions
        if (!layout[key] || (layout[key].x === -1 && layout[key].y === -1)) {
          layout[key] = { ...DEFAULT_SETTINGS.hudLayout[key] };
          migrated = true;
        }
      }
      if (migrated) settings.hudLayout = layout;
    }

    // Ensure hudVisibility has all keys
    if (settings.hudVisibility) {
      for (const key of Object.keys(DEFAULT_SETTINGS.hudVisibility) as Array<keyof typeof DEFAULT_SETTINGS.hudVisibility>) {
        if (settings.hudVisibility[key] === undefined) {
          settings.hudVisibility[key] = DEFAULT_SETTINGS.hudVisibility[key];
          migrated = true;
        }
      }
    }

    // Ensure shortcuts exists and has all keys
    if (!settings.shortcuts) {
      settings.shortcuts = { ...DEFAULT_SETTINGS.shortcuts };
      migrated = true;
    } else {
      for (const key of Object.keys(DEFAULT_SETTINGS.shortcuts) as Array<keyof typeof DEFAULT_SETTINGS.shortcuts>) {
        if (!settings.shortcuts[key]) {
          settings.shortcuts[key] = DEFAULT_SETTINGS.shortcuts[key];
          migrated = true;
        }
      }
    }

    // Ensure dayStartHour exists
    if (settings.dayStartHour === undefined) {
      settings.dayStartHour = DEFAULT_SETTINGS.dayStartHour;
      migrated = true;
    }

    if (migrated) store.set('settings', settings);
  }
  return settings;
}

export function setSettings(partial: Partial<AtlasStoreSchema['settings']>) {
  const current = getSettings();
  // Deep merge for nested objects so partial updates don't lose sibling keys
  const merged = { ...current };
  for (const key of Object.keys(partial) as Array<keyof AtlasStoreSchema['settings']>) {
    const val = partial[key];
    if (val && typeof val === 'object' && !Array.isArray(val) && current[key] && typeof current[key] === 'object') {
      // Deep merge two levels to preserve nested properties like hudLayout.tasks.{x,y,width,height}
      const currentObj = current[key] as Record<string, any>;
      const valObj = val as Record<string, any>;
      const mergedChild: Record<string, any> = { ...currentObj };
      for (const childKey of Object.keys(valObj)) {
        if (valObj[childKey] && typeof valObj[childKey] === 'object' && !Array.isArray(valObj[childKey]) && currentObj[childKey] && typeof currentObj[childKey] === 'object') {
          mergedChild[childKey] = { ...currentObj[childKey], ...valObj[childKey] };
        } else {
          mergedChild[childKey] = valObj[childKey];
        }
      }
      (merged as any)[key] = mergedChild;
    } else {
      (merged as any)[key] = val;
    }
  }
  store.set('settings', merged);
  return merged;
}

// ===== Projects =====
export function getProjects(): Project[] {
  return store.get('projects') || [];
}

export function createProject(project: Project): Project {
  const projects = getProjects();
  projects.push(project);
  store.set('projects', projects);
  return project;
}

export function updateProject(updated: Project): Project | null {
  const projects = getProjects();
  const idx = projects.findIndex((p) => p.id === updated.id);
  if (idx === -1) return null;
  projects[idx] = updated;
  store.set('projects', projects);
  return updated;
}

export function deleteProject(id: string): boolean {
  const projects = getProjects();
  const filtered = projects.filter((p) => p.id !== id);
  if (filtered.length === projects.length) return false;
  store.set('projects', filtered);
  // Also clean up time logs for this project
  const logs = getProjectTimeLogs();
  store.set('projectTimeLogs', logs.filter((l) => l.projectId !== id));
  return true;
}

// ===== Project Time Logs =====
export function getProjectTimeLogs(): ProjectTimeLog[] {
  return store.get('projectTimeLogs') || [];
}

export function getProjectTimeLogsForProject(projectId: string): ProjectTimeLog[] {
  return getProjectTimeLogs().filter((l) => l.projectId === projectId);
}

export function logProjectHours(projectId: string, date: string, hours: number): ProjectTimeLog {
  const logs = getProjectTimeLogs();
  const existing = logs.find((l) => l.projectId === projectId && l.date === date);
  if (existing) {
    existing.hoursLogged += hours;
    store.set('projectTimeLogs', logs);
    return existing;
  } else {
    const newLog: ProjectTimeLog = { projectId, date, hoursLogged: hours };
    logs.push(newLog);
    store.set('projectTimeLogs', logs);
    return newLog;
  }
}

// ===== Task Completion Logs =====
export function getTaskCompletionLogs(): TaskCompletionLog[] {
  return store.get('taskCompletionLogs') || [];
}

export function getTaskCompletionLogsForTask(taskId: string): TaskCompletionLog[] {
  return getTaskCompletionLogs().filter((l) => l.taskId === taskId);
}

export function addTaskCompletionLog(log: TaskCompletionLog): TaskCompletionLog {
  const logs = getTaskCompletionLogs();
  logs.push(log);
  store.set('taskCompletionLogs', logs);
  return log;
}

export function getTaskCompletionStats(taskId: string): {
  totalCompletions: number;
  avgMinutes: number;
  minMinutes: number;
  maxMinutes: number;
  last7Days: TaskCompletionLog[];
  last30Days: TaskCompletionLog[];
} {
  const logs = getTaskCompletionLogsForTask(taskId);
  if (logs.length === 0) {
    return { totalCompletions: 0, avgMinutes: 0, minMinutes: 0, maxMinutes: 0, last7Days: [], last30Days: [] };
  }

  const durations = logs.map(l => l.durationMinutes);
  const avg = durations.reduce((s, d) => s + d, 0) / durations.length;
  const min = Math.min(...durations);
  const max = Math.max(...durations);

  const now = new Date();
  const d7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  return {
    totalCompletions: logs.length,
    avgMinutes: Math.round(avg * 10) / 10,
    minMinutes: Math.round(min * 10) / 10,
    maxMinutes: Math.round(max * 10) / 10,
    last7Days: logs.filter(l => l.date >= d7),
    last30Days: logs.filter(l => l.date >= d30),
  };
}

export { store };
