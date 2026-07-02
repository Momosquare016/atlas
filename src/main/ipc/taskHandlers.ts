import { ipcMain, BrowserWindow } from 'electron';
import { v4 as uuidv4 } from 'uuid';
import { IPC } from '../../shared/ipcChannels';
import { Task, TaskCompletionLog } from '../../shared/types';
import { getTasks, createTask, updateTask, deleteTask, getXpForTask, setXpForTask, addTaskCompletionLog, getTaskCompletionLogsForTask, getTaskCompletionStats, logProjectHours, getProjects } from '../services/storeService';
import { broadcastToPanels } from '../windows/panelWindows';

const TASKS_CHANGED = 'tasks:changed';

export function registerTaskHandlers(hudWindow: BrowserWindow) {
  function notifyTasksChanged() {
    const tasks = getTasks();
    hudWindow.webContents.send(TASKS_CHANGED, tasks);
    broadcastToPanels(TASKS_CHANGED, tasks);
  }

  ipcMain.handle(IPC.TASK_LIST, () => {
    return getTasks();
  });

  ipcMain.handle(IPC.TASK_CREATE, (_event, taskData: Omit<Task, 'id' | 'createdAt' | 'isActive'>) => {
    const task: Task = {
      ...taskData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    createTask(task);

    // Initialize XP data for new task
    setXpForTask({
      taskId: task.id,
      totalXp: 0,
      currentLevel: 1,
      weeklyHoursLogged: [0, 0, 0, 0, 0, 0, 0],
      streakWeeks: 0,
      lastWeekCompleted: '',
    });

    notifyTasksChanged();
    return task;
  });

  ipcMain.handle(IPC.TASK_UPDATE, (_event, task: Task) => {
    const result = updateTask(task);
    notifyTasksChanged();
    return result;
  });

  ipcMain.handle(IPC.TASK_DELETE, (_event, id: string) => {
    const result = deleteTask(id);
    notifyTasksChanged();
    return result;
  });

  // ===== Task Completion Logs (repetitive tasks) =====
  ipcMain.handle(IPC.TASK_COMPLETION_LOG, (_event, log: TaskCompletionLog) => {
    return addTaskCompletionLog(log);
  });

  ipcMain.handle(IPC.TASK_COMPLETION_LOGS_GET, (_event, taskId: string) => {
    return getTaskCompletionLogsForTask(taskId);
  });

  ipcMain.handle(IPC.TASK_COMPLETION_STATS, (_event, taskId: string) => {
    return getTaskCompletionStats(taskId);
  });

  ipcMain.handle(IPC.TASK_LOG_HOURS, (_event, taskId: string, hours: number) => {
    const xp = getXpForTask(taskId);
    if (!xp) return null;

    const dayOfWeek = new Date().getDay(); // 0=Sun, 6=Sat
    xp.weeklyHoursLogged[dayOfWeek] += hours;
    xp.totalXp += hours * 100; // 100 XP per hour

    // Check level up
    const newLevel = Math.floor(xp.totalXp / 500) + 1;
    const leveledUp = newLevel > xp.currentLevel;
    xp.currentLevel = newLevel;

    setXpForTask(xp);

    // Broadcast level-up event to renderer
    if (leveledUp) {
      hudWindow.webContents.send(IPC.XP_LEVEL_UP, { taskId, newLevel });
      broadcastToPanels(IPC.XP_LEVEL_UP, { taskId, newLevel });
    }

    // If task is linked to a project, also log hours to that project
    const tasks = getTasks();
    const task = tasks.find((t) => t.id === taskId);
    if (task?.projectId) {
      const today = new Date().toISOString().split('T')[0];
      logProjectHours(task.projectId, today, hours);
      // Broadcast project changes
      const allProjects = getProjects();
      hudWindow.webContents.send('projects:changed', allProjects);
      broadcastToPanels('projects:changed', allProjects);
    }

    return { xp, leveledUp, newLevel };
  });
}
