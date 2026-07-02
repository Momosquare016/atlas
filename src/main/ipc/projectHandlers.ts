import { BrowserWindow, ipcMain } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import { Project } from '../../shared/types';
import {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  logProjectHours,
  getProjectTimeLogsForProject,
} from '../services/storeService';
import { broadcastToPanels } from '../windows/panelWindows';
import { v4 as uuidv4 } from 'uuid';

export function registerProjectHandlers(hudWindow: BrowserWindow) {
  ipcMain.handle(IPC.PROJECT_LIST, () => {
    return getProjects();
  });

  ipcMain.handle(IPC.PROJECT_CREATE, (_event, data: Omit<Project, 'id' | 'createdAt' | 'isActive'>) => {
    const project: Project = {
      ...data,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      isActive: true,
    };
    const created = createProject(project);
    const allProjects = getProjects();
    hudWindow.webContents.send('projects:changed', allProjects);
    broadcastToPanels('projects:changed', allProjects);
    return created;
  });

  ipcMain.handle(IPC.PROJECT_UPDATE, (_event, project: Project) => {
    const updated = updateProject(project);
    const allProjects = getProjects();
    hudWindow.webContents.send('projects:changed', allProjects);
    broadcastToPanels('projects:changed', allProjects);
    return updated;
  });

  ipcMain.handle(IPC.PROJECT_DELETE, (_event, id: string) => {
    const result = deleteProject(id);
    const allProjects = getProjects();
    hudWindow.webContents.send('projects:changed', allProjects);
    broadcastToPanels('projects:changed', allProjects);
    return result;
  });

  ipcMain.handle(IPC.PROJECT_LOG_HOURS, (_event, projectId: string, hours: number) => {
    const today = new Date().toISOString().split('T')[0];
    const log = logProjectHours(projectId, today, hours);
    const allProjects = getProjects();
    hudWindow.webContents.send('projects:changed', allProjects);
    broadcastToPanels('projects:changed', allProjects);
    return log;
  });

  ipcMain.handle(IPC.PROJECT_GET_LOGS, (_event, projectId: string) => {
    return getProjectTimeLogsForProject(projectId);
  });
}
