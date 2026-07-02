const XP_PER_HOUR = 100;
const XP_PER_LEVEL = 500;

export function xpForLevel(level: number): number {
  return level * XP_PER_LEVEL;
}

export function currentLevel(totalXp: number): number {
  return Math.floor(totalXp / XP_PER_LEVEL) + 1;
}

export function levelProgress(totalXp: number): number {
  const xpInCurrentLevel = totalXp % XP_PER_LEVEL;
  return xpInCurrentLevel / XP_PER_LEVEL;
}

export function weeklyFillPercent(hoursLogged: number, weeklyTarget: number): number {
  if (weeklyTarget <= 0) return 1;
  return Math.min(hoursLogged / weeklyTarget, 1);
}

export function totalWeeklyHours(weeklyHoursLogged: number[]): number {
  return weeklyHoursLogged.reduce((sum, h) => sum + h, 0);
}

export function progressColor(
  hoursLogged: number,
  weeklyTarget: number,
  dayOfWeek: number
): string {
  if (weeklyTarget <= 0) return '#00E676';
  const expectedByNow = (weeklyTarget / 7) * (dayOfWeek + 1);
  const ratio = expectedByNow > 0 ? hoursLogged / expectedByNow : 1;

  if (ratio < 0.5) return '#FF4444';
  if (ratio < 0.75) return '#FF8C00';
  if (ratio < 1.0) return '#FFD700';
  return '#00E676';
}

export function streakMultiplier(streakWeeks: number): number {
  return Math.min(1.0 + streakWeeks * 0.1, 2.0);
}

export function formatHours(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
