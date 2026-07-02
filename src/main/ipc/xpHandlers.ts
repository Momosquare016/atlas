import { ipcMain } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import { getXpData, getXpForTask } from '../services/storeService';

export function registerXpHandlers() {
  ipcMain.handle(IPC.XP_GET, (_event, taskId: string) => {
    return getXpForTask(taskId) || null;
  });

  ipcMain.handle(IPC.XP_GET_ALL, () => {
    return getXpData();
  });
}
