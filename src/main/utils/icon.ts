import { nativeImage, app } from 'electron';
import path from 'path';

let cachedIcon: Electron.NativeImage | null = null;

export function getAppIcon(): Electron.NativeImage {
  if (cachedIcon && !cachedIcon.isEmpty()) return cachedIcon;

  const candidates = [
    path.join(process.resourcesPath || '', 'icon.ico'),
    path.join(app.getAppPath(), 'build', 'icon.ico'),
    path.join(__dirname, '../../build/icon.ico'),
  ];

  for (const p of candidates) {
    try {
      const img = nativeImage.createFromPath(p);
      if (!img.isEmpty()) {
        cachedIcon = img;
        return img;
      }
    } catch {}
  }

  return nativeImage.createEmpty();
}
