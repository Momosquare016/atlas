import React from 'react';
import { streakMultiplier } from '../../utils/xpCalculator';

interface Props {
  streakWeeks: number;
}

export default function StreakBadge({ streakWeeks }: Props) {
  if (streakWeeks === 0) return null;

  const multiplier = streakMultiplier(streakWeeks);

  return (
    <div className="streak-badge" style={{ animation: 'streak-flame 1s ease-in-out infinite' }}>
      <span>🔥</span>
      <span>{multiplier.toFixed(1)}x</span>
      <span style={{ color: 'var(--text-dim)', fontSize: 9 }}>({streakWeeks}w)</span>
    </div>
  );
}
