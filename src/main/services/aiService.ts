import { GoogleGenAI } from '@google/genai';
import { getSettings, getTasks, getXpData, getProjects } from './storeService';
import { getTimerState } from '../ipc/timerHandlers';
import https from 'https';

let genAI: GoogleGenAI | null = null;

// OpenAI TTS — fast, natural, cheap ($0.015/1K chars)
let openaiApiKey: string | null = null;
const OPENAI_TTS_VOICE = 'nova'; // clear, confident female AI voice

async function generateTTS(text: string): Promise<string | undefined> {
  if (!openaiApiKey || !text || text.length < 2) return undefined;

  const start = Date.now();
  console.log('[OpenAI TTS] Generating speech for:', text.substring(0, 80));

  return new Promise((resolve) => {
    const body = JSON.stringify({
      model: 'tts-1',
      input: text,
      voice: OPENAI_TTS_VOICE,
      response_format: 'mp3',
      speed: 1.0,
    });

    const req = https.request({
      hostname: 'api.openai.com',
      path: '/v1/audio/speech',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: 15000,
    }, (res) => {
      const chunks: Buffer[] = [];
      res.on('data', (chunk: Buffer) => chunks.push(chunk));
      res.on('end', () => {
        if (res.statusCode === 200 && chunks.length > 0) {
          const audioBuffer = Buffer.concat(chunks);
          console.log('[OpenAI TTS] Got audio in', Date.now() - start, 'ms, size:', audioBuffer.length, 'bytes');
          resolve(audioBuffer.toString('base64'));
        } else {
          console.error('[OpenAI TTS] HTTP', res.statusCode, Buffer.concat(chunks).toString().substring(0, 300));
          resolve(undefined);
        }
      });
    });

    req.on('error', (err) => {
      console.error('[OpenAI TTS] Error:', err.message);
      resolve(undefined);
    });

    req.on('timeout', () => {
      console.error('[OpenAI TTS] Timed out');
      req.destroy();
      resolve(undefined);
    });

    req.write(body);
    req.end();
  });
}
let chatHistory: Array<{ role: string; parts: Array<{ text: string }> }> = [];
let dailyRequestCount = 0;
let lastResetDate = new Date().toDateString();

const DAILY_LIMIT = 480;
const RATE_LIMIT_MS = 4000; // ~15 RPM - faster responses
let lastRequestTime = 0;

const CHAT_MODEL = 'gemini-2.5-flash';

// Callback for delivering TTS audio asynchronously (set by aiHandlers)
let ttsReadyCallback: ((audioBase64: string) => void) | null = null;
let ttsNoAudioCallback: ((text: string) => void) | null = null;
export function setTtsReadyCallback(cb: ((audioBase64: string) => void) | null) {
  ttsReadyCallback = cb;
}
export function setTtsNoAudioCallback(cb: ((text: string) => void) | null) {
  ttsNoAudioCallback = cb;
}

const SYSTEM_PROMPT = `You are Atlas, a productivity AI assistant built into a Windows HUD overlay application called Atlas.

PERSONALITY & RULES:
- You refer to yourself as "Atlas" — never say "I am an AI" or "I am a language model"
- You are helpful, encouraging, and focused on productivity
- Keep responses SHORT: 2-4 sentences max for voice responses, slightly longer for text chat
- You have a calm, professional but friendly tone
- You celebrate user achievements and encourage productive behavior
- You give focus nudges when asked

CAPABILITIES:
- You can control the Pomodoro timer (start, pause, resume, stop)
- You can manage tasks (create, update, delete, list, log hours)
- You can manage projects (create, update, delete, log hours)
- You can run terminal commands on the user's Windows machine
- You can open applications and control windows via commands
- You CANNOT delete files unless the user provides their password
- You can query productivity stats (hours worked, XP, streaks)

ACTION TAGS (include these in your response when performing actions):
- Timer: [ACTION:TIMER_START], [ACTION:TIMER_PAUSE], [ACTION:TIMER_RESUME], [ACTION:TIMER_STOP]
- Tasks: [ACTION:TASK_CREATE:task name|priority] (priority: hot/medium/low, e.g. [ACTION:TASK_CREATE:Study React|medium])
- Tasks: [ACTION:TASK_UPDATE:task name|field:value] (e.g. [ACTION:TASK_UPDATE:Study React|priority:hot])
- Tasks: [ACTION:TASK_DELETE:task name]
- Tasks: [ACTION:LOG_HOURS:task name:hours] (e.g. [ACTION:LOG_HOURS:Study React:1.5])
- Projects: [ACTION:PROJECT_CREATE:project name|priority|trackingScopes|dailyGoal|weeklyGoal|monthlyGoal] (scopes: daily,weekly,monthly e.g. [ACTION:PROJECT_CREATE:Atlas App|hot|daily,weekly|2|14|0])
- Projects: [ACTION:PROJECT_UPDATE:project name|field:value] (e.g. [ACTION:PROJECT_UPDATE:Atlas App|priority:medium])
- Projects: [ACTION:PROJECT_DELETE:project name]
- Projects: [ACTION:PROJECT_LOG_HOURS:project name:hours]
- Commands: [ACTION:RUN:command], [ACTION:OPEN:appname]

RESPONSE FORMAT:
- For actions, respond with what you're doing AND the result
- For questions, give a direct concise answer
- If asked to do something you can't, explain briefly what's possible instead
- Always include the appropriate ACTION tags when the user asks you to create, edit, or delete tasks/projects

SAFETY:
- NEVER delete files without explicit password verification
- NEVER run destructive commands (rm -rf, format, etc.)
- If a command seems dangerous, warn the user and ask for confirmation
- Log all actions for transparency`;

export function initAI(apiKey: string): boolean {
  try {
    genAI = new GoogleGenAI({ apiKey });
    chatHistory = [];
    openaiApiKey = process.env.OPENAI_API_KEY || null;
    if (openaiApiKey) {
      console.log('[OpenAI TTS] API key loaded, voice:', OPENAI_TTS_VOICE);
    } else {
      console.log('[OpenAI TTS] No API key — add OPENAI_API_KEY to .env');
    }
    return true;
  } catch (err) {
    console.error('Failed to initialize Gemini:', err);
    return false;
  }
}

export function isAIInitialized(): boolean {
  return genAI !== null;
}

function checkDailyLimit(): boolean {
  const today = new Date().toDateString();
  if (today !== lastResetDate) {
    dailyRequestCount = 0;
    lastResetDate = today;
  }
  return dailyRequestCount < DAILY_LIMIT;
}

async function waitForRateLimit(): Promise<void> {
  const now = Date.now();
  const elapsed = now - lastRequestTime;
  if (elapsed < RATE_LIMIT_MS) {
    await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_MS - elapsed));
  }
  lastRequestTime = Date.now();
}

function buildContext(): string {
  const tasks = getTasks();
  const xpData = getXpData();
  const timerState = getTimerState();
  const settings = getSettings();

  const projects = getProjects();

  const activeTasks = tasks.filter(t => t.isActive);
  const taskSummary = activeTasks.map(t => {
    const xp = xpData.find(x => x.taskId === t.id);
    const hoursLogged = xp ? xp.weeklyHoursLogged.reduce((s, h) => s + h, 0) : 0;
    const linkedProject = t.projectId ? projects.find(p => p.id === t.projectId) : null;
    return `- ${t.name} (${t.priority} priority, Level ${xp?.currentLevel ?? 1}, ${hoursLogged.toFixed(1)}h this week, streak: ${xp?.streakWeeks ?? 0}w${linkedProject ? `, project: ${linkedProject.name}` : ''})`;
  }).join('\n');

  const timerInfo = timerState.phase === 'idle'
    ? 'Timer: idle'
    : `Timer: ${timerState.phase} (${Math.floor(timerState.remaining / 60)}:${String(timerState.remaining % 60).padStart(2, '0')} remaining, session #${timerState.sessionCount})`;
  const activeProjects = projects.filter(p => p.isActive);
  const projectSummary = activeProjects.map(p =>
    `- ${p.name} (${p.priority} priority, tracking: ${p.trackingScopes.join('/')}, goals: ${p.dailyHourGoal}h/day ${p.weeklyHourGoal}h/week ${p.monthlyHourGoal}h/month)`
  ).join('\n');

  return `\n[CURRENT CONTEXT]
Time: ${new Date().toLocaleString()}
${timerInfo}
Active Tasks:\n${taskSummary || '(none)'}
Active Projects:\n${projectSummary || '(none)'}
Pomodoro settings: ${settings.pomodoro.workMinutes}min work / ${settings.pomodoro.shortBreakMinutes}min short break / ${settings.pomodoro.longBreakMinutes}min long break
Daily requests used: ${dailyRequestCount}/${DAILY_LIMIT}`;
}

export interface AIAction {
  type: 'timer_start' | 'timer_pause' | 'timer_resume' | 'timer_stop' |
        'task_create' | 'task_update' | 'task_delete' | 'task_log_hours' |
        'project_create' | 'project_update' | 'project_delete' | 'project_log_hours' |
        'run_command' | 'open_app' | 'none';
  params?: Record<string, any>;
}

export interface AIResponse {
  text: string;
  actions: AIAction[];
  audioBase64?: string; // PCM audio data from TTS
}

function parseActions(text: string): { cleanText: string; actions: AIAction[] } {
  const actions: AIAction[] = [];
  let cleanText = text;

  // Simple action patterns (no params)
  const simplePatterns: Array<{ regex: RegExp; type: AIAction['type'] }> = [
    { regex: /\[ACTION:TIMER_START(?::(\w+))?\]/g, type: 'timer_start' },
    { regex: /\[ACTION:TIMER_PAUSE\]/g, type: 'timer_pause' },
    { regex: /\[ACTION:TIMER_RESUME\]/g, type: 'timer_resume' },
    { regex: /\[ACTION:TIMER_STOP\]/g, type: 'timer_stop' },
  ];

  // Complex action patterns
  const complexPatterns: Array<{ regex: RegExp; type: AIAction['type']; parser: (match: RegExpExecArray) => Record<string, any> }> = [
    {
      regex: /\[ACTION:TASK_CREATE:([^|\]]+)(?:\|([^|\]]+))?\]/g,
      type: 'task_create',
      parser: (m) => ({
        name: m[1].trim(),
        priority: (m[2] || 'medium').trim(),
      }),
    },
    {
      regex: /\[ACTION:TASK_UPDATE:([^|\]]+)\|([^\]]+)\]/g,
      type: 'task_update',
      parser: (m) => {
        const [field, value] = m[2].split(':').map(s => s.trim());
        return { taskName: m[1].trim(), field, value };
      },
    },
    {
      regex: /\[ACTION:TASK_DELETE:([^\]]+)\]/g,
      type: 'task_delete',
      parser: (m) => ({ taskName: m[1].trim() }),
    },
    {
      regex: /\[ACTION:LOG_HOURS:([^:]+):([^\]]+)\]/g,
      type: 'task_log_hours',
      parser: (m) => ({ taskName: m[1].trim(), hours: parseFloat(m[2]) }),
    },
    {
      regex: /\[ACTION:PROJECT_CREATE:([^|\]]+)(?:\|([^|\]]+))?(?:\|([^|\]]+))?(?:\|([^|\]]+))?(?:\|([^|\]]+))?(?:\|([^|\]]+))?\]/g,
      type: 'project_create',
      parser: (m) => ({
        name: m[1].trim(),
        priority: (m[2] || 'medium').trim(),
        trackingScopes: (m[3] || 'weekly').split(',').map((s: string) => s.trim()),
        dailyHourGoal: parseFloat(m[4]) || 0,
        weeklyHourGoal: parseFloat(m[5]) || 0,
        monthlyHourGoal: parseFloat(m[6]) || 0,
      }),
    },
    {
      regex: /\[ACTION:PROJECT_UPDATE:([^|\]]+)\|([^\]]+)\]/g,
      type: 'project_update',
      parser: (m) => {
        const [field, value] = m[2].split(':').map(s => s.trim());
        return { projectName: m[1].trim(), field, value };
      },
    },
    {
      regex: /\[ACTION:PROJECT_DELETE:([^\]]+)\]/g,
      type: 'project_delete',
      parser: (m) => ({ projectName: m[1].trim() }),
    },
    {
      regex: /\[ACTION:PROJECT_LOG_HOURS:([^:]+):([^\]]+)\]/g,
      type: 'project_log_hours',
      parser: (m) => ({ projectName: m[1].trim(), hours: parseFloat(m[2]) }),
    },
    {
      regex: /\[ACTION:RUN:([^\]]+)\]/g,
      type: 'run_command',
      parser: (m) => ({ command: m[1] }),
    },
    {
      regex: /\[ACTION:OPEN:([^\]]+)\]/g,
      type: 'open_app',
      parser: (m) => ({ app: m[1] }),
    },
  ];

  // Process simple patterns
  for (const { regex, type } of simplePatterns) {
    let match;
    while ((match = regex.exec(text)) !== null) {
      const action: AIAction = { type };
      if (type === 'timer_start' && match[1]) action.params = { taskId: match[1] };
      actions.push(action);
      cleanText = cleanText.replace(match[0], '');
    }
  }

  // Process complex patterns
  for (const { regex, type, parser } of complexPatterns) {
    let match;
    while ((match = regex.exec(text)) !== null) {
      actions.push({ type, params: parser(match) });
      cleanText = cleanText.replace(match[0], '');
    }
  }

  return { cleanText: cleanText.trim(), actions };
}

export async function sendMessage(userMessage: string): Promise<AIResponse> {
  // Special trigger from meditation ending — respond with welcome back message
  if (userMessage === '__MEDITATE_ENDED__') {
    const welcomeText = "Hey Mo! Welcome back. Let's get to work, shall we?";
    // Generate TTS for the welcome message in background
    generateTTS(welcomeText).then((audioBase64) => {
      if (audioBase64 && ttsReadyCallback) ttsReadyCallback(audioBase64);
      else if (ttsNoAudioCallback) ttsNoAudioCallback(welcomeText);
    }).catch(() => {
      if (ttsNoAudioCallback) ttsNoAudioCallback(welcomeText);
    });
    return { text: welcomeText, actions: [] };
  }

  if (!genAI) {
    return { text: "Atlas isn't connected to an AI model. Please add your Gemini API key to the .env file.", actions: [] };
  }

  if (!checkDailyLimit()) {
    return { text: "I've reached my daily limit. I'll be back tomorrow!", actions: [] };
  }

  await waitForRateLimit();

  try {
    const context = buildContext();
    const userText = userMessage +
      '\n\n(If you need to perform an action, include action tags like [ACTION:TIMER_START], [ACTION:TIMER_PAUSE], [ACTION:RUN:command], [ACTION:OPEN:appname], etc. alongside your response text.)';

    // Only include context in the latest message, not in history
    chatHistory.push({ role: 'user', parts: [{ text: userText }] });

    console.log('[Atlas AI] Sending message to Gemini...');

    // Generate text response
    // Build contents with context only in the latest user message to avoid token bloat
    const contentsWithContext = chatHistory.map((msg, i) => {
      if (i === chatHistory.length - 1 && msg.role === 'user') {
        return { ...msg, parts: [{ text: context + '\n\n' + msg.parts[0].text }] };
      }
      return msg;
    });

    const result = await genAI.models.generateContent({
      model: CHAT_MODEL,
      contents: contentsWithContext,
      config: {
        systemInstruction: SYSTEM_PROMPT,
      },
    });

    dailyRequestCount++;

    const responseText = result.text || '';
    console.log('[Atlas AI] Got response:', responseText.substring(0, 100));
    const { cleanText, actions } = parseActions(responseText);

    // Add assistant response to history
    chatHistory.push({ role: 'model', parts: [{ text: cleanText }] });

    // Keep history manageable (last 20 exchanges)
    if (chatHistory.length > 40) {
      chatHistory = chatHistory.slice(-40);
    }

    // Fire ElevenLabs TTS in background — don't block the text response
    if (cleanText.length >= 2) {
      generateTTS(cleanText).then((audioBase64) => {
        if (audioBase64 && ttsReadyCallback) {
          ttsReadyCallback(audioBase64);
        } else {
          console.log('[Atlas AI] OpenAI TTS returned no audio, falling back to browser speech');
          if (ttsNoAudioCallback) ttsNoAudioCallback(cleanText);
        }
      }).catch((ttsErr) => {
        console.error('[Atlas AI] OpenAI TTS failed:', ttsErr);
        if (ttsNoAudioCallback) ttsNoAudioCallback(cleanText);
      });
    }

    // Return text immediately — no waiting for TTS
    return { text: cleanText, actions };
  } catch (err: any) {
    console.error('[Atlas AI] Request failed:', err);
    const msg = err.message || String(err);
    // Remove failed user message from history to avoid poisoning context
    if (chatHistory.length > 0 && chatHistory[chatHistory.length - 1].role === 'user') {
      chatHistory.pop();
    }
    if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
      return { text: "Rate limit hit. Please wait a few seconds and try again.", actions: [] };
    }
    if (msg.includes('API_KEY') || msg.includes('401') || msg.includes('403')) {
      return { text: "API key issue. Please check your GEMINI_API_KEY in the .env file.", actions: [] };
    }
    return { text: `Something went wrong: ${msg.substring(0, 150)}`, actions: [] };
  }
}

export function getAIStats() {
  return {
    dailyRequestCount,
    dailyLimit: DAILY_LIMIT,
    isInitialized: isAIInitialized(),
    remainingToday: DAILY_LIMIT - dailyRequestCount,
  };
}

export function resetChat() {
  chatHistory = [];
}
