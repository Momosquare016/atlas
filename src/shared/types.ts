// ===== Task Types =====
export type Priority = 'hot' | 'medium' | 'low';

export interface Task {
  id: string;
  name: string;
  priority: Priority;
  color: string;
  createdAt: string;
  isActive: boolean;
  isRepetitive?: boolean;  // If true, each completion is logged for time tracking stats
  showInHud?: boolean;     // If true, task appears in HUD overlay (defaults to true for first 3 active)
  projectId?: string;      // Optional: link task to a project — hours logged to this task also accumulate on the project
}

// ===== XP Types =====
export interface XpData {
  taskId: string;
  totalXp: number;
  currentLevel: number;
  weeklyHoursLogged: number[];  // hours per day, 7 entries (Sun-Sat)
  streakWeeks: number;
  lastWeekCompleted: string;    // ISO date of last completed week
}

export interface LevelUpData {
  taskId: string;
  taskName: string;
  newLevel: number;
  totalXp: number;
}

// ===== Timer Types =====
export type TimerPhase = 'idle' | 'work' | 'shortBreak' | 'longBreak';

export interface TimerState {
  phase: TimerPhase;
  remaining: number;       // seconds
  totalDuration: number;   // seconds for current phase
  sessionCount: number;    // completed work sessions
  isRunning: boolean;
  linkedTaskId?: string;
}

export interface PomodoroConfig {
  workMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  sessionsBeforeLongBreak: number;
}

// ===== Settings Types =====
export interface ThemeConfig {
  primary: string;         // Cyan HUD #00f0ff
  accent: string;          // White #FFFFFF
  background: string;      // Dark background
  text: string;
  waterBackground: string; // HUD background in Water mode
  iceBackground: string;   // HUD background in Ice mode
}

export interface TransparencyConfig {
  water: number;  // 0.0 - 1.0
  ice: number;    // 0.0 - 1.0
}

export interface ShortcutConfig {
  toggleMode: string;
  openSettings: string;
  startPomodoro: string;
  toggleHud: string;
  pushToTalk: string;
  meditate: string;
  moveDisplay: string;
}

export interface EmailConfig {
  smtpHost: string;
  smtpPort: number;
  user: string;
  pass: string;
  to: string;
  enabled: boolean;
}

export interface InactivityConfig {
  thresholdSeconds: number;
  enabled: boolean;
}

export interface HudPositionConfig {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ElementPosition {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface HudLayoutConfig {
  tasks: ElementPosition;
  xpCircles: ElementPosition;
  timer: ElementPosition;
  chat: ElementPosition;
  jarvis: ElementPosition;
  projects: ElementPosition;
  dailyHours: ElementPosition;
}

export interface HudVisibility {
  tasks: boolean;
  timer: boolean;
  xpCircles: boolean;
  projects: boolean;
  chat: boolean;
  jarvis: boolean;
  dailyHours: boolean;
}

export interface AtlasSettings {
  theme: ThemeConfig;
  transparency: TransparencyConfig;
  shortcuts: ShortcutConfig;
  pomodoro: PomodoroConfig;
  email: EmailConfig;
  inactivity: InactivityConfig;
  hudPosition: HudPositionConfig;
  hudLayout: HudLayoutConfig;
  hudVisibility: HudVisibility;
  displayId?: number;  // Which display/monitor to show HUD on (0-based index, undefined = primary)
  dayStartHour: number; // Hour (0-23) when the "work day" resets (default 6 = 6:00 AM)
}

// ===== Store Schema =====
export interface AtlasStoreSchema {
  tasks: Task[];
  xpData: XpData[];
  projects: Project[];
  projectTimeLogs: ProjectTimeLog[];
  taskCompletionLogs: TaskCompletionLog[];
  settings: AtlasSettings;
}

// ===== Task Completion Log (for repetitive tasks) =====
export interface TaskCompletionLog {
  taskId: string;
  date: string;           // ISO date (YYYY-MM-DD)
  startedAt: string;      // ISO timestamp
  completedAt: string;    // ISO timestamp
  durationMinutes: number; // how long it took
  notes?: string;
}

// ===== Project Types =====
export type TrackingScope = 'daily' | 'weekly' | 'monthly';

export interface Project {
  id: string;
  name: string;
  color: string;
  priority: Priority;
  trackingScopes: TrackingScope[];  // user picks which to track: any combo of daily/weekly/monthly
  dailyHourGoal: number;           // target hours per day (0 if not tracking daily)
  weeklyHourGoal: number;          // target hours per week (0 if not tracking weekly)
  monthlyHourGoal: number;         // target hours per month (0 if not tracking monthly)
  createdAt: string;
  isActive: boolean;
}

export interface ProjectTimeLog {
  projectId: string;
  date: string;           // ISO date string (YYYY-MM-DD)
  hoursLogged: number;    // hours logged on this date
}

// ===== Mode =====
export type HudMode = 'water' | 'ice';
