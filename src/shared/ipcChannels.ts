export const IPC = {
  // Mode
  MODE_TOGGLE: 'mode:toggle',
  MODE_SET: 'mode:set',
  MODE_CHANGED: 'mode:changed',

  // Tasks
  TASK_LIST: 'task:list',
  TASK_CREATE: 'task:create',
  TASK_UPDATE: 'task:update',
  TASK_DELETE: 'task:delete',
  TASK_LOG_HOURS: 'task:logHours',
  TASK_SELECT: 'task:select',

  // XP
  XP_GET: 'xp:get',
  XP_GET_ALL: 'xp:getAll',
  XP_LEVEL_UP: 'xp:levelUp',

  // Timer
  TIMER_START: 'timer:start',
  TIMER_PAUSE: 'timer:pause',
  TIMER_RESUME: 'timer:resume',
  TIMER_STOP: 'timer:stop',
  TIMER_TICK: 'timer:tick',
  TIMER_PHASE_CHANGE: 'timer:phaseChange',
  TIMER_STATE: 'timer:state',

  // Settings
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  SETTINGS_CHANGED: 'settings:changed',

  // Shortcuts
  SHORTCUT_REGISTER: 'shortcut:register',
  SHORTCUT_UNREGISTER: 'shortcut:unregister',

  // Alert
  ALERT_SHOW: 'alert:show',
  ALERT_DISMISS: 'alert:dismiss',

  // Inactivity
  INACTIVITY_DETECTED: 'inactivity:detected',

  // Window
  WINDOW_OPEN_SETTINGS: 'window:openSettings',
  WINDOW_CLOSE_SETTINGS: 'window:closeSettings',
  WINDOW_SET_POSITION: 'window:setPosition',
  WINDOW_SET_SIZE: 'window:setSize',

  // AI
  AI_SEND: 'ai:send',
  AI_RESPONSE: 'ai:response',
  AI_STATS: 'ai:stats',
  AI_RESET: 'ai:reset',
  AI_STATUS: 'ai:status',
  AI_RUN_COMMAND: 'ai:runCommand',
  AI_OPEN_APP: 'ai:openApp',
  AI_VERIFY_PASSWORD: 'ai:verifyPassword',
  AI_STATE_CHANGE: 'ai:stateChange',
  AI_SPEAK: 'ai:speak',
  AI_STOP_SPEAKING: 'ai:stopSpeaking',
  // Task Completion Logs (repetitive task stats)
  TASK_COMPLETION_LOG: 'task:completionLog',
  TASK_COMPLETION_LOGS_GET: 'task:completionLogsGet',
  TASK_COMPLETION_STATS: 'task:completionStats',

  // Display
  DISPLAY_LIST: 'display:list',
  DISPLAY_SET: 'display:set',

  // Daily Hours
  DAILY_HOURS_GET: 'dailyHours:get',

  // Meditate
  MEDITATE_ENDED: 'meditate:ended',
  MEDITATE_FULLSCREEN: 'meditate:fullscreen',  // expand overlay to all displays
  MEDITATE_RESTORE: 'meditate:restore',        // restore overlay to single display

  // Projects
  PROJECT_LIST: 'project:list',
  PROJECT_CREATE: 'project:create',
  PROJECT_UPDATE: 'project:update',
  PROJECT_DELETE: 'project:delete',
  PROJECT_LOG_HOURS: 'project:logHours',
  PROJECT_GET_LOGS: 'project:getLogs',

  // Support
  SUPPORT_SEND: 'support:send',
} as const;
