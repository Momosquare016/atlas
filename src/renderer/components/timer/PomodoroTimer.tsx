import React from 'react';
import { useTimerStore } from '../../stores/timerStore';
import { useTaskStore } from '../../stores/taskStore';
import { formatTime } from '../../utils/timeUtils';
import '../../styles/timer.css';

export default function PomodoroTimer() {
  const { phase, remaining, totalDuration, sessionCount, isRunning, linkedTaskId, start, pause, resume, stop } = useTimerStore();
  const tasks = useTaskStore((s) => s.tasks);
  const selectedTaskId = useTaskStore((s) => s.selectedTaskId);

  const size = 120;
  const radius = (size - 8) / 2;
  const circumference = 2 * Math.PI * radius;
  const center = size / 2;
  const strokeWidth = 6;

  const progress = totalDuration > 0 ? remaining / totalDuration : 0;
  const dashOffset = circumference * (1 - progress);

  const phaseLabel = {
    idle: 'Ready',
    work: 'Focus',
    shortBreak: 'Short Break',
    longBreak: 'Long Break',
  }[phase];

  return (
    <div className="pomodoro-timer">
      <div className="timer-ring-container">
        <svg className="timer-ring-svg" width={size} height={size}>
          <circle
            className="timer-ring-bg"
            cx={center}
            cy={center}
            r={radius}
            strokeWidth={strokeWidth}
          />
          {phase !== 'idle' && (
            <circle
              className={`timer-ring-progress ${phase}`}
              cx={center}
              cy={center}
              r={radius}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transformOrigin: 'center' }}
            />
          )}
        </svg>
        <div className="timer-center-text">
          <div className="timer-time">{phase === 'idle' ? '--:--' : formatTime(remaining)}</div>
          <div className="timer-phase">{phaseLabel}</div>
        </div>
      </div>

      <div className="timer-sessions">
        {Array.from({ length: 4 }, (_, i) => (
          <div
            key={i}
            className={`timer-session-dot ${i < sessionCount ? 'completed' : ''}`}
          />
        ))}
      </div>

      <div className="timer-controls">
        {phase === 'idle' ? (
          <button
            className="timer-btn primary"
            onClick={() => start(selectedTaskId || undefined)}
          >
            Start
          </button>
        ) : (
          <>
            {isRunning ? (
              <button className="timer-btn secondary" onClick={pause}>
                Pause
              </button>
            ) : (
              <button className="timer-btn primary" onClick={resume}>
                Resume
              </button>
            )}
            <button className="timer-btn danger" onClick={stop}>
              Stop
            </button>
          </>
        )}
      </div>

      {linkedTaskId && (
        <div style={{ fontSize: 10, color: 'var(--text-dim)', textAlign: 'center' }}>
          {tasks.find((t) => t.id === linkedTaskId)?.name || 'Unknown task'}
        </div>
      )}
    </div>
  );
}
