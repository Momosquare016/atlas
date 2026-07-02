import { ipcMain, BrowserWindow } from 'electron';
import https from 'https';
import { sendMessage, getAIStats, resetChat, initAI, isAIInitialized, AIAction, setTtsReadyCallback, setTtsNoAudioCallback } from '../services/aiService';
import { runCommand, openApplication, moveWindow, verifyPassword, isCommandSafe } from '../services/desktopControlService';
import { getTasks, getXpForTask, setXpForTask, createTask, updateTask, deleteTask, getProjects, createProject, updateProject, deleteProject, logProjectHours } from '../services/storeService';
import { v4 as uuidv4 } from 'uuid';
import { broadcastToPanels } from '../windows/panelWindows';

export const AI_IPC = {
  AI_SEND: 'ai:send',
  AI_RESPONSE: 'ai:response',
  AI_STATS: 'ai:stats',
  AI_RESET: 'ai:reset',
  AI_STATUS: 'ai:status',
  AI_RUN_COMMAND: 'ai:runCommand',
  AI_OPEN_APP: 'ai:openApp',
  AI_VERIFY_PASSWORD: 'ai:verifyPassword',
  AI_STATE_CHANGE: 'ai:stateChange', // idle, listening, thinking, speaking
  AI_TTS_READY: 'ai:ttsReady', // background TTS audio ready
} as const;

function safeSendTo(hudWindow: BrowserWindow, channel: string, ...args: any[]) {
  if (!hudWindow.isDestroyed()) hudWindow.webContents.send(channel, ...args);
  broadcastToPanels(channel, ...args);
}

export function registerAIHandlers(hudWindow: BrowserWindow) {
  const safeSend = (channel: string, ...args: any[]) => safeSendTo(hudWindow, channel, ...args);

  setTtsReadyCallback((audioBase64: string) => {
    console.log('[Atlas TTS] Audio ready, size:', audioBase64.length, 'chars');
    safeSend(AI_IPC.AI_TTS_READY, audioBase64);
  });

  // If TTS fails or returns no audio, send fallback text for browser speechSynthesis
  setTtsNoAudioCallback((text: string) => {
    console.log('[Atlas TTS] Gemini TTS failed, sending fallback text for browser speech');
    safeSend('ai:ttsFallback', text);
  });

  // When audio playback finishes in the chat panel, broadcast idle to ALL windows
  ipcMain.on('ai:playbackDone', () => {
    safeSend(AI_IPC.AI_STATE_CHANGE, 'idle');
  });

  ipcMain.handle(AI_IPC.AI_SEND, async (_event, message: string) => {
    safeSend(AI_IPC.AI_STATE_CHANGE, 'thinking');

    const response = await sendMessage(message);

    // Execute any actions the AI returned
    const actionResults: string[] = [];
    for (const action of response.actions) {
      const result = await executeAction(action, hudWindow, safeSend);
      if (result) actionResults.push(result);
    }

    // If there were action results, append them to the response
    let finalText = response.text;
    if (actionResults.length > 0) {
      finalText += '\n' + actionResults.join('\n');
    }

    safeSend(AI_IPC.AI_STATE_CHANGE, 'speaking');

    return { text: finalText, actions: response.actions };
  });

  ipcMain.handle(AI_IPC.AI_STATS, () => {
    return getAIStats();
  });

  ipcMain.handle(AI_IPC.AI_RESET, () => {
    resetChat();
    return true;
  });

  ipcMain.handle(AI_IPC.AI_STATUS, () => {
    return { initialized: isAIInitialized() };
  });

  ipcMain.handle(AI_IPC.AI_RUN_COMMAND, async (_event, command: string) => {
    const safety = isCommandSafe(command);
    if (!safety.safe) {
      return { success: false, output: '', error: safety.reason };
    }
    return runCommand(command);
  });

  ipcMain.handle(AI_IPC.AI_OPEN_APP, async (_event, appName: string) => {
    return openApplication(appName);
  });

  ipcMain.handle(AI_IPC.AI_VERIFY_PASSWORD, (_event, password: string) => {
    return verifyPassword(password);
  });

  // Whisper STT — receive base64 audio, send to OpenAI, return transcript
  ipcMain.handle('ai:transcribe', async (_event, audioBase64: string) => {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return '';

    try {
      const audioBuffer = Buffer.from(audioBase64, 'base64');
      console.log('[Whisper STT] Transcribing audio, size:', audioBuffer.length);

      // Build multipart form data manually
      const boundary = '----AtlasWhisper' + Date.now();
      const parts: Buffer[] = [];

      // File part
      parts.push(Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="audio.webm"\r\nContent-Type: audio/webm\r\n\r\n`
      ));
      parts.push(audioBuffer);
      parts.push(Buffer.from('\r\n'));

      // Model part
      parts.push(Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="model"\r\n\r\nwhisper-1\r\n`
      ));

      // Language part
      parts.push(Buffer.from(
        `--${boundary}\r\nContent-Disposition: form-data; name="language"\r\n\r\nen\r\n`
      ));

      parts.push(Buffer.from(`--${boundary}--\r\n`));

      const body = Buffer.concat(parts);

      return new Promise<string>((resolve) => {
        const req = https.request({
          hostname: 'api.openai.com',
          path: '/v1/audio/transcriptions',
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': `multipart/form-data; boundary=${boundary}`,
            'Content-Length': body.length,
          },
          timeout: 15000,
        }, (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (chunk: Buffer) => chunks.push(chunk));
          res.on('end', () => {
            const responseText = Buffer.concat(chunks).toString();
            if (res.statusCode === 200) {
              try {
                const json = JSON.parse(responseText);
                console.log('[Whisper STT] Transcript:', json.text);
                resolve(json.text || '');
              } catch {
                resolve('');
              }
            } else {
              console.error('[Whisper STT] HTTP', res.statusCode, responseText.substring(0, 200));
              resolve('');
            }
          });
        });

        req.on('error', (err) => {
          console.error('[Whisper STT] Error:', err.message);
          resolve('');
        });

        req.on('timeout', () => {
          req.destroy();
          resolve('');
        });

        req.write(body);
        req.end();
      });
    } catch (err: any) {
      console.error('[Whisper STT] Failed:', err.message);
      return '';
    }
  });
}

async function executeAction(action: AIAction, hudWindow: BrowserWindow, safeSend?: (...args: any[]) => void): Promise<string | null> {
  if (!safeSend) safeSend = (channel: string, ...args: any[]) => safeSendTo(hudWindow, channel, ...args);
  try {
    switch (action.type) {
      case 'timer_start': {
        const safeTaskId = action.params?.taskId ? String(action.params.taskId).replace(/[^a-zA-Z0-9_-]/g, '') : '';
        hudWindow.webContents.executeJavaScript(
          `window.atlas?.timer?.start?.(${safeTaskId ? `"${safeTaskId}"` : ''})`
        ).catch(() => {});
        return null;
      }
      case 'timer_pause': {
        hudWindow.webContents.executeJavaScript('window.atlas?.timer?.pause?.()').catch(() => {});
        return null;
      }
      case 'timer_resume': {
        hudWindow.webContents.executeJavaScript('window.atlas?.timer?.resume?.()').catch(() => {});
        return null;
      }
      case 'timer_stop': {
        hudWindow.webContents.executeJavaScript('window.atlas?.timer?.stop?.()').catch(() => {});
        return null;
      }
      case 'run_command': {
        if (action.params?.command) {
          const result = await runCommand(action.params.command);
          return result.success ? result.output.slice(0, 200) : `Error: ${result.error}`;
        }
        return null;
      }
      case 'open_app': {
        if (action.params?.app) {
          await openApplication(action.params.app);
          return null;
        }
        return null;
      }

      // ===== TASK ACTIONS =====
      case 'task_create': {
        if (action.params?.name) {
          const newTask = createTask({
            id: uuidv4(),
            name: action.params.name,
            priority: action.params.priority || 'medium',
            color: action.params.priority === 'hot' ? '#ff4444' : action.params.priority === 'low' ? '#44aaff' : '#ffaa00',
            createdAt: new Date().toISOString(),
            isActive: true,
          });
          // Initialize XP for the new task
          setXpForTask({
            taskId: newTask.id,
            totalXp: 0,
            currentLevel: 1,
            weeklyHoursLogged: [0, 0, 0, 0, 0, 0, 0],
            streakWeeks: 0,
            lastWeekCompleted: '',
          });
          // Notify renderer
          safeSend('tasks:changed', getTasks());
          return `Created task: ${newTask.name}`;
        }
        return null;
      }
      case 'task_update': {
        if (action.params?.taskName) {
          const tasks = getTasks();
          const task = tasks.find(t =>
            t.name.toLowerCase().includes(action.params!.taskName.toLowerCase())
          );
          if (task) {
            const field = action.params.field;
            const value = action.params.value;
            if (field === 'priority') (task as any).priority = value;
            else if (field === 'name') task.name = value;
            else if (field === 'color') task.color = value;
            else if (field === 'isActive') task.isActive = value === 'true';
            updateTask(task);
            safeSend('tasks:changed', getTasks());
            return `Updated task: ${task.name}`;
          }
          return `Task "${action.params.taskName}" not found`;
        }
        return null;
      }
      case 'task_delete': {
        if (action.params?.taskName) {
          const tasks = getTasks();
          const task = tasks.find(t =>
            t.name.toLowerCase().includes(action.params!.taskName.toLowerCase())
          );
          if (task) {
            deleteTask(task.id);
            safeSend('tasks:changed', getTasks());
            return `Deleted task: ${task.name}`;
          }
          return `Task "${action.params.taskName}" not found`;
        }
        return null;
      }
      case 'task_log_hours': {
        if (action.params?.taskName && action.params?.hours) {
          const tasks = getTasks();
          const task = tasks.find(t =>
            t.name.toLowerCase().includes(action.params!.taskName.toLowerCase())
          );
          if (task) {
            const xp = getXpForTask(task.id);
            if (xp) {
              const dayOfWeek = new Date().getDay();
              xp.weeklyHoursLogged[dayOfWeek] += action.params.hours;
              xp.totalXp += Math.round(action.params.hours * 100);
              xp.currentLevel = Math.floor(xp.totalXp / 500) + 1;
              setXpForTask(xp);

              // Cascade to linked project
              if (task.projectId) {
                const today = new Date().toISOString().split('T')[0];
                logProjectHours(task.projectId, today, action.params.hours);
                safeSend('projects:changed', getProjects());
              }

              return `Logged ${action.params.hours}h for ${task.name}`;
            }
          }
          return `Task "${action.params.taskName}" not found`;
        }
        return null;
      }

      // ===== PROJECT ACTIONS =====
      case 'project_create': {
        if (action.params?.name) {
          const newProject = createProject({
            id: uuidv4(),
            name: action.params.name,
            color: action.params.priority === 'hot' ? '#ff4444' : action.params.priority === 'low' ? '#44aaff' : '#ffaa00',
            priority: action.params.priority || 'medium',
            trackingScopes: action.params.trackingScopes || ['weekly'],
            dailyHourGoal: action.params.dailyHourGoal || 0,
            weeklyHourGoal: action.params.weeklyHourGoal || 0,
            monthlyHourGoal: action.params.monthlyHourGoal || 0,
            createdAt: new Date().toISOString(),
            isActive: true,
          });
          safeSend('projects:changed', getProjects());
          return `Created project: ${newProject.name}`;
        }
        return null;
      }
      case 'project_update': {
        if (action.params?.projectName) {
          const projects = getProjects();
          const project = projects.find(p =>
            p.name.toLowerCase().includes(action.params!.projectName.toLowerCase())
          );
          if (project) {
            const field = action.params.field;
            const value = action.params.value;
            if (field === 'priority') (project as any).priority = value;
            else if (field === 'name') project.name = value;
            else if (field === 'weeklyHourGoal') project.weeklyHourGoal = parseFloat(value);
            else if (field === 'dailyHourGoal') project.dailyHourGoal = parseFloat(value);
            else if (field === 'monthlyHourGoal') project.monthlyHourGoal = parseFloat(value);
            else if (field === 'color') project.color = value;
            else if (field === 'isActive') project.isActive = value === 'true';
            updateProject(project);
            safeSend('projects:changed', getProjects());
            return `Updated project: ${project.name}`;
          }
          return `Project "${action.params.projectName}" not found`;
        }
        return null;
      }
      case 'project_delete': {
        if (action.params?.projectName) {
          const projects = getProjects();
          const project = projects.find(p =>
            p.name.toLowerCase().includes(action.params!.projectName.toLowerCase())
          );
          if (project) {
            deleteProject(project.id);
            safeSend('projects:changed', getProjects());
            return `Deleted project: ${project.name}`;
          }
          return `Project "${action.params.projectName}" not found`;
        }
        return null;
      }
      case 'project_log_hours': {
        if (action.params?.projectName && action.params?.hours) {
          const projects = getProjects();
          const project = projects.find(p =>
            p.name.toLowerCase().includes(action.params!.projectName.toLowerCase())
          );
          if (project) {
            const today = new Date().toISOString().split('T')[0];
            logProjectHours(project.id, today, action.params.hours);
            safeSend('projects:changed', getProjects());
            return `Logged ${action.params.hours}h for project ${project.name}`;
          }
          return `Project "${action.params.projectName}" not found`;
        }
        return null;
      }

      default:
        return null;
    }
  } catch (err: any) {
    console.error('Failed to execute AI action:', err);
    return `Action failed: ${err.message}`;
  }
}
