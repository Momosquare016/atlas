import { exec, execSync } from 'child_process';
import { getSettings } from './storeService';

const BLOCKED_COMMANDS = [
  'rm -rf', 'rmdir /s', 'del /f', 'format', 'diskpart',
  'rd /s', 'Remove-Item -Recurse -Force', 'shutdown', 'restart',
];

const BLOCKED_PATTERNS = [
  /\brm\s+(-[a-z]*f|-[a-z]*r)/i,
  /\bdel\s+\/[a-z]*f/i,
  /\bformat\b/i,
  /\brmdir\b.*\/s/i,
  /\bRemove-Item\b.*-Recurse/i,
  /\bInvoke-WebRequest\b/i,
  /\bInvoke-Expression\b/i,
  /\biex\b/i,
  /\bStart-Process\b/i,
  /\bnet\s+user\b/i,
  /\breg\s+(delete|add)\b/i,
  /\bcertutil\b/i,
  /\bbitsadmin\b/i,
  /\bpowershell\s+-enc/i,
  /\|\s*iex\b/i,
  /\bDownloadString\b/i,
  /\bDownloadFile\b/i,
  /\bNew-Object\s+Net\.WebClient/i,
  /\bSet-ExecutionPolicy\b/i,
  /\bAdd-MpPreference\b/i,
];

export function isCommandSafe(command: string): { safe: boolean; reason?: string } {
  const lower = command.toLowerCase().trim();

  for (const blocked of BLOCKED_COMMANDS) {
    if (lower.includes(blocked.toLowerCase())) {
      return { safe: false, reason: `Blocked command pattern: "${blocked}"` };
    }
  }

  for (const pattern of BLOCKED_PATTERNS) {
    if (pattern.test(command)) {
      return { safe: false, reason: `Matches blocked pattern: ${pattern}` };
    }
  }

  return { safe: true };
}

export function verifyPassword(inputPassword: string): boolean {
  const envPassword = process.env.USER_PASSWORD;
  if (!envPassword) return false;
  return inputPassword === envPassword;
}

export interface CommandResult {
  success: boolean;
  output: string;
  error?: string;
}

export function runCommand(command: string): Promise<CommandResult> {
  return new Promise((resolve) => {
    const safety = isCommandSafe(command);
    if (!safety.safe) {
      resolve({
        success: false,
        output: '',
        error: `Command blocked: ${safety.reason}`,
      });
      return;
    }

    exec(command, { timeout: 30000, shell: 'powershell.exe' }, (error, stdout, stderr) => {
      if (error) {
        resolve({
          success: false,
          output: stdout?.toString() || '',
          error: stderr?.toString() || error.message,
        });
      } else {
        resolve({
          success: true,
          output: stdout?.toString() || '',
          error: stderr?.toString() || undefined,
        });
      }
    });
  });
}

export function openApplication(appName: string): Promise<CommandResult> {
  // Map common app names to executables
  const appMap: Record<string, string> = {
    chrome: 'start chrome',
    'google chrome': 'start chrome',
    firefox: 'start firefox',
    edge: 'start msedge',
    notepad: 'start notepad',
    'notepad++': 'start notepad++',
    explorer: 'start explorer',
    'file explorer': 'start explorer',
    terminal: 'start wt',
    'windows terminal': 'start wt',
    powershell: 'start powershell',
    cmd: 'start cmd',
    spotify: 'start spotify:',
    discord: 'start discord:',
    vscode: 'start code',
    'vs code': 'start code',
    'visual studio code': 'start code',
    calculator: 'start calc',
    settings: 'start ms-settings:',
    slack: 'start slack:',
    teams: 'start msteams:',
    outlook: 'start outlook:',
    word: 'start winword',
    excel: 'start excel',
    powerpoint: 'start powerpnt',
  };

  const lower = appName.toLowerCase().trim();
  const command = appMap[lower];
  if (!command) {
    // Only allow alphanumeric app names to prevent injection
    if (!/^[a-zA-Z0-9\s._-]+$/.test(appName)) {
      return Promise.resolve({ success: false, output: '', error: 'Invalid application name' });
    }
    return runCommand(`start ${appName}`);
  }
  return runCommand(command);
}

export function moveWindow(appTitle: string, x: number, y: number): Promise<CommandResult> {
  // Use PowerShell to move a window by title
  const psCommand = `
    Add-Type @"
    using System;
    using System.Runtime.InteropServices;
    public class WinAPI {
      [DllImport("user32.dll")] public static extern bool MoveWindow(IntPtr hWnd, int X, int Y, int nWidth, int nHeight, bool bRepaint);
      [DllImport("user32.dll")] public static extern IntPtr FindWindow(string lpClassName, string lpWindowName);
      [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
      [StructLayout(LayoutKind.Sequential)] public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }
    }
"@
    $hwnd = [WinAPI]::FindWindow($null, "${appTitle.replace(/["$`\\]/g, '')}")
    if ($hwnd -ne [IntPtr]::Zero) {
      $rect = New-Object WinAPI+RECT
      [WinAPI]::GetWindowRect($hwnd, [ref]$rect)
      $width = $rect.Right - $rect.Left
      $height = $rect.Bottom - $rect.Top
      [WinAPI]::MoveWindow($hwnd, ${x}, ${y}, $width, $height, $true)
      "Moved window to (${x}, ${y})"
    } else { "Window not found: ${appTitle}" }
  `.trim();

  return runCommand(psCommand);
}
