import { AtlasSettings } from '../../shared/types';

export const DEFAULT_SETTINGS: AtlasSettings = {
  theme: {
    primary: '#00f0ff',          // Cyan HUD
    accent: '#00f0ff',           // Cyan accent
    background: '#000000',       // Pure black
    text: '#c0f0f0',
    waterBackground: '#000000',  // Black for Water mode
    iceBackground: '#000a0c',    // Near-black for Ice mode
  },
  transparency: {
    water: 0.7,
    ice: 0.95,
  },
  shortcuts: {
    toggleMode: 'Alt+Space',
    openSettings: 'Alt+S',
    startPomodoro: 'Alt+P',
    toggleHud: 'Alt+H',
    pushToTalk: 'Alt+T',
    meditate: 'Alt+M',
    moveDisplay: '',
  },
  pomodoro: {
    workMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    sessionsBeforeLongBreak: 4,
  },
  email: {
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    user: '',
    pass: '',
    to: '',
    enabled: false,
  },
  inactivity: {
    thresholdSeconds: 300, // 5 minutes
    enabled: true,
  },
  hudPosition: {
    x: 50,
    y: 50,
    width: 400,
    height: 300,
  },
  hudLayout: {
    // LEFT COLUMN (x: 15)
    tasks:      { x: 15,   y: 35,  width: 280, height: 180 },   // top-left
    dailyHours: { x: 15,   y: 230, width: 200, height: 170 },   // below tasks
    timer:      { x: 15,   y: 415, width: 230, height: 260 },   // below daily hours

    // RIGHT COLUMN (right-aligned ~1260px for 1700px screens)
    projects:   { x: 1260, y: 35,  width: 420, height: 340 },   // top-right
    xpCircles:  { x: 1260, y: 390, width: 420, height: 260 },   // below projects

    // BOTTOM RIGHT
    jarvis:     { x: 1500, y: 700, width: 160, height: 160 },   // orb — bigger
    chat:       { x: 1060, y: 870, width: 400, height: 80 },    // chat bar at bottom
  },
  hudVisibility: {
    tasks: true,
    timer: true,
    xpCircles: true,
    projects: true,
    chat: true,
    jarvis: true,
    dailyHours: true,
  },
  dayStartHour: 6,
};
