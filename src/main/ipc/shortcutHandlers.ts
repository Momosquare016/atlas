import { globalShortcut, ipcMain } from 'electron';
import { IPC } from '../../shared/ipcChannels';
import { getSettings, setSettings } from '../services/storeService';
import { ShortcutConfig } from '../../shared/types';
import { DEFAULT_SETTINGS } from '../utils/constants';

type ShortcutAction = () => void;

const actionMap: Record<string, ShortcutAction> = {};

export function registerShortcutHandlers() {
  ipcMain.handle(IPC.SHORTCUT_REGISTER, (_event, key: keyof ShortcutConfig, accelerator: string) => {
    const settings = getSettings();
    const oldAccelerator = settings.shortcuts[key];

    // Unregister old shortcut
    if (oldAccelerator) {
      try {
        globalShortcut.unregister(oldAccelerator);
      } catch {
        // Ignore if not registered
      }
    }

    // Register new shortcut
    const action = actionMap[key];
    if (action) {
      const success = globalShortcut.register(accelerator, action);
      if (success) {
        const newShortcuts = { ...settings.shortcuts, [key]: accelerator };
        setSettings({ shortcuts: newShortcuts });
        return true;
      }
    }
    return false;
  });
}

export function registerAllShortcuts(actions: Record<string, ShortcutAction>) {
  const settings = getSettings();

  Object.entries(actions).forEach(([key, action]) => {
    actionMap[key] = action;
    const accelerator = settings.shortcuts[key as keyof ShortcutConfig]
      || DEFAULT_SETTINGS.shortcuts[key as keyof ShortcutConfig];
    if (accelerator) {
      try {
        const success = globalShortcut.register(accelerator, action);
        if (!success) {
          console.error(`Shortcut already in use or failed: ${key} = ${accelerator}`);
        }
      } catch (err) {
        console.error(`Failed to register shortcut ${key}: ${accelerator}`, err);
      }
    }
  });
}

export function unregisterAllShortcuts() {
  globalShortcut.unregisterAll();
}
