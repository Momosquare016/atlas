import React from 'react';
import { motion } from 'framer-motion';
import { XpData } from '../../../shared/types';
import { levelProgress, totalWeeklyHours, streakMultiplier, formatHours } from '../../utils/xpCalculator';
import '../../styles/xp.css';

interface Props {
  xpData: XpData;
  taskName: string;
  priority: string;
  size?: number;
}

export default function XpCircle({ xpData, taskName, priority, size = 110 }: Props) {
  const center = size / 2;
  const hoursLogged = totalWeeklyHours(xpData.weeklyHoursLogged);
  const streak = xpData.streakWeeks;

  // Use level progress as the main ring fill
  const lvlProgress = levelProgress(xpData.totalXp);
  const color = priority === 'hot' ? '#FF4444' : '#e0e8ff';

  // Ring dimensions
  const outerR = center - 4;
  const mainR = center - 14;
  const innerR = center - 22;
  const mainCirc = 2 * Math.PI * mainR;
  const innerCirc = 2 * Math.PI * innerR;

  // Tick marks on outer ring — show level progress
  const tickCount = 60;
  const ticks = Array.from({ length: tickCount }, (_, i) => {
    const angle = (i / tickCount) * 360;
    const rad = (angle - 90) * (Math.PI / 180);
    const isMajor = i % 5 === 0;
    const outerTick = outerR;
    const innerTick = outerR - (isMajor ? 7 : 4);
    const filled = i / tickCount <= lvlProgress;
    return { angle, rad, outerTick, innerTick, isMajor, filled };
  });

  // Segment markers (4 quadrant notches)
  const segments = [0, 90, 180, 270];

  return (
    <div className={`xp-circle-container ${priority === 'hot' ? 'hot' : ''}`}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <svg
          width={size}
          height={size}
          style={{
            filter: `drop-shadow(0 0 6px ${color}44)`,
          }}
        >
          {/* Outer tick ring */}
          {ticks.map((t, i) => (
            <line
              key={i}
              x1={center + Math.cos(t.rad) * t.innerTick}
              y1={center + Math.sin(t.rad) * t.innerTick}
              x2={center + Math.cos(t.rad) * t.outerTick}
              y2={center + Math.sin(t.rad) * t.outerTick}
              stroke={t.filled ? color : 'rgba(224, 232, 255, 0.12)'}
              strokeWidth={t.isMajor ? 1.5 : 0.8}
              opacity={t.filled ? 1 : 0.5}
            />
          ))}

          {/* Quadrant segment markers */}
          {segments.map((deg) => {
            const rad = (deg - 90) * (Math.PI / 180);
            return (
              <line
                key={deg}
                x1={center + Math.cos(rad) * (outerR - 8)}
                y1={center + Math.sin(rad) * (outerR - 8)}
                x2={center + Math.cos(rad) * (outerR + 1)}
                y2={center + Math.sin(rad) * (outerR + 1)}
                stroke={color}
                strokeWidth={2}
                opacity={0.6}
              />
            );
          })}

          {/* Main progress ring background */}
          <circle
            cx={center}
            cy={center}
            r={mainR}
            fill="none"
            stroke="rgba(224, 232, 255, 0.06)"
            strokeWidth={5}
          />

          {/* Main progress ring — level progress */}
          <motion.circle
            cx={center}
            cy={center}
            r={mainR}
            fill="none"
            stroke={color}
            strokeWidth={5}
            strokeLinecap="round"
            strokeDasharray={mainCirc}
            style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
            initial={{ strokeDashoffset: mainCirc }}
            animate={{ strokeDashoffset: mainCirc * (1 - lvlProgress) }}
            transition={{ duration: 1, ease: 'easeOut' }}
          />

          {/* Inner level ring background */}
          <circle
            cx={center}
            cy={center}
            r={innerR}
            fill="none"
            stroke="rgba(224, 232, 255, 0.04)"
            strokeWidth={2}
          />

          {/* Inner level ring progress */}
          <motion.circle
            cx={center}
            cy={center}
            r={innerR}
            fill="none"
            stroke={`${color}88`}
            strokeWidth={2}
            strokeLinecap="round"
            strokeDasharray={innerCirc}
            style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
            initial={{ strokeDashoffset: innerCirc }}
            animate={{ strokeDashoffset: innerCirc * (1 - lvlProgress) }}
            transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
          />

          {/* Center dark fill */}
          <circle
            cx={center}
            cy={center}
            r={innerR - 4}
            fill="rgba(0, 2, 4, 0.9)"
          />

          {/* Decorative corner brackets inside */}
          {[45, 135, 225, 315].map((deg) => {
            const rad = (deg - 90) * (Math.PI / 180);
            const r1 = innerR - 6;
            return (
              <circle
                key={deg}
                cx={center + Math.cos(rad) * r1}
                cy={center + Math.sin(rad) * r1}
                r={1}
                fill={color}
                opacity={0.3}
              />
            );
          })}
        </svg>

        {/* Center text overlay */}
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div
            style={{
              fontSize: 8,
              fontFamily: 'Consolas, monospace',
              color: 'rgba(224, 232, 255, 0.5)',
              letterSpacing: 2,
              textTransform: 'uppercase',
              marginBottom: 1,
              textShadow: '0 0 8px rgba(0,0,0,1)',
            }}
          >
            {streak > 0 ? `${streakMultiplier(streak).toFixed(1)}x STREAK` : `LVL ${xpData.currentLevel}`}
          </div>
          <div
            style={{
              fontSize: 11,
              fontWeight: 700,
              fontFamily: 'Consolas, monospace',
              color: '#e0e8ff',
              letterSpacing: 1,
              lineHeight: 1.1,
              maxWidth: size * 0.5,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              textShadow: '0 0 8px rgba(0,0,0,1)',
            }}
          >
            {taskName.toUpperCase()}
          </div>
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              fontFamily: 'Consolas, monospace',
              color,
              lineHeight: 1.2,
              textShadow: '0 0 10px rgba(0,0,0,1), 0 0 20px rgba(0,0,0,0.8)',
            }}
          >
            {Math.round(lvlProgress * 100)}%
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          gap: 12,
          fontSize: 9,
          fontFamily: 'Consolas, monospace',
          color: 'rgba(224, 232, 255, 0.5)',
          marginTop: 2,
          textShadow: '0 0 8px rgba(0,0,0,1)',
        }}
      >
        <span>HRS {formatHours(hoursLogged)}</span>
        <span>XP {xpData.totalXp}</span>
      </div>
    </div>
  );
}
