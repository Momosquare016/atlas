import React from 'react';
import { TimerPhase } from '../../../shared/types';
import '../../styles/timer.css';

interface Props {
  phase: TimerPhase;
}

export default function BreakOverlay({ phase }: Props) {
  const isBreak = phase === 'shortBreak' || phase === 'longBreak';

  return (
    <div
      className={`break-overlay ${isBreak ? 'active' : ''} ${phase === 'longBreak' ? 'long-break' : ''}`}
    />
  );
}
