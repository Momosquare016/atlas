import React, { useState, useEffect, useCallback } from 'react';

interface DailyHoursData {
  totalHours: number;
  taskHours: number;
  projectHours: number;
  dayStartHour: number;
}

export default function DailyHoursPanel() {
  const [data, setData] = useState<DailyHoursData | null>(null);

  const fetchData = useCallback(async () => {
    try {
      const result = await window.atlas.dailyHours.get();
      setData(result);
    } catch (err) {
      console.error('Failed to fetch daily hours:', err);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const totalHours = data?.totalHours ?? 0;
  const h = Math.floor(totalHours);
  const m = Math.round((totalHours - h) * 60);

  // Progress ring (8h work day target)
  const targetHours = 8;
  const progress = Math.min(totalHours / targetHours, 1);
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - progress);

  // Color based on progress — brighter at all stages
  const progressColor = totalHours >= targetHours
    ? '#d0d8f0'
    : totalHours >= targetHours * 0.5
      ? '#e0e8ff'
      : '#00c8e0';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 2 }}>
      {/* Circular progress */}
      <div style={{ position: 'relative', width: 90, height: 90 }}>
        <svg width={90} height={90} style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx={45} cy={45} r={radius}
            fill="none"
            stroke="rgba(224, 232, 255, 0.15)"
            strokeWidth={3}
          />
          <circle
            cx={45} cy={45} r={radius}
            fill="none"
            stroke={progressColor}
            strokeWidth={3.5}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 0.5s ease',
              filter: `drop-shadow(0 0 4px ${progressColor})`,
            }}
          />
        </svg>
        <div style={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          textAlign: 'center',
        }}>
          <div style={{
            fontSize: 20,
            fontFamily: 'Consolas, monospace',
            fontWeight: 700,
            color: progressColor,
            lineHeight: 1,
            textShadow: `0 0 8px ${progressColor}`,
          }}>
            {h}:{String(m).padStart(2, '0')}
          </div>
          <div style={{
            fontSize: 8,
            fontFamily: 'Consolas, monospace',
            color: 'rgba(224, 232, 255, 0.6)',
            textTransform: 'uppercase',
            letterSpacing: 1,
            marginTop: 2,
          }}>
            hours
          </div>
        </div>
      </div>

      {/* Breakdown */}
      {data && (data.taskHours > 0 || data.projectHours > 0) && (
        <div style={{ display: 'flex', gap: 12, fontSize: 9, fontFamily: 'Consolas, monospace', marginTop: 4 }}>
          {data.taskHours > 0 && (
            <span style={{ color: 'rgba(224, 232, 255, 0.5)' }}>
              Tasks: {data.taskHours.toFixed(1)}h
            </span>
          )}
          {data.projectHours > 0 && (
            <span style={{ color: 'rgba(224, 232, 255, 0.5)' }}>
              Projects: {data.projectHours.toFixed(1)}h
            </span>
          )}
        </div>
      )}
    </div>
  );
}
