import { Tray, Menu, app } from 'electron';
import { createSettingsWindow } from '../windows/settingsWindow';
import { getAppIcon } from '../utils/icon';

let tray: Tray | null = null;

export function createTray(
  onToggleMode: () => void,
  onToggleHud: () => void,
  onMoveDisplay?: () => void
): Tray {
  const icon = getAppIcon();

  tray = new Tray(icon);
  tray.setToolTip('Atlas HUD');

  const contextMenu = Menu.buildFromTemplate([
    {
      label: 'Atlas HUD',
      enabled: false,
    },
    { type: 'separator' },
    {
      label: 'Toggle Mode (Water/Ice)',
      click: onToggleMode,
    },
    {
      label: 'Toggle HUD Visibility',
      click: onToggleHud,
    },
    {
      label: 'Move to Next Display (Alt+D)',
      click: () => onMoveDisplay?.(),
    },
    {
      label: 'Settings & Tasks',
      click: () => createSettingsWindow(),
    },
    { type: 'separator' },
    {
      label: 'Quit Atlas',
      click: () => app.quit(),
    },
  ]);

  tray.setContextMenu(contextMenu);
  tray.on('double-click', () => createSettingsWindow());

  return tray;
}

export function destroyTray() {
  if (tray) {
    tray.destroy();
    tray = null;
  }
}
