import React, { useRef, useState, useEffect, useMemo } from 'react';
import { motion, useAnimationFrame } from 'framer-motion';
import { AIState } from '../../stores/aiStore';

interface Props {
  state: AIState;
  size?: number | 'auto';
}

const S = 100;
const C = S / 2;

// Floating particle that orbits the orb
function Particle({ index, color, speaking, thinking }: { index: number; color: string; speaking: boolean; thinking: boolean }) {
  const baseAngle = (index * 137.5) % 360; // golden angle spread
  const orbitR = 30 + (index % 4) * 6;
  const size = 1 + (index % 3) * 0.5;
  const baseDur = speaking ? 4 + index * 0.5 : thinking ? 4 + index * 0.5 : 8 + index * 1.2;

  return (
    <motion.circle
      r={size}
      fill={color}
      opacity={speaking ? 0.8 : 0.4}
      animate={{
        cx: [
          C + orbitR * Math.cos((baseAngle * Math.PI) / 180),
          C + (orbitR + (speaking ? 6 : 2)) * Math.cos(((baseAngle + 120) * Math.PI) / 180),
          C + (orbitR - (speaking ? 4 : 1)) * Math.cos(((baseAngle + 240) * Math.PI) / 180),
          C + orbitR * Math.cos(((baseAngle + 360) * Math.PI) / 180),
        ],
        cy: [
          C + orbitR * Math.sin((baseAngle * Math.PI) / 180),
          C + (orbitR + (speaking ? 6 : 2)) * Math.sin(((baseAngle + 120) * Math.PI) / 180),
          C + (orbitR - (speaking ? 4 : 1)) * Math.sin(((baseAngle + 240) * Math.PI) / 180),
          C + orbitR * Math.sin(((baseAngle + 360) * Math.PI) / 180),
        ],
      }}
      transition={{
        duration: baseDur,
        repeat: Infinity,
        ease: 'linear',
      }}
    />
  );
}

// Scanner sweep line
function ScannerSweep({ color, speed }: { color: string; speed: number }) {
  return (
    <motion.line
      x1={C}
      y1={C}
      x2={C + 44}
      y2={C}
      stroke={color}
      strokeWidth={0.8}
      opacity={0.2}
      animate={{ rotate: 360 }}
      transition={{ duration: speed, repeat: Infinity, ease: 'linear' }}
      style={{ transformOrigin: `${C}px ${C}px` }}
    />
  );
}

export default function JarvisOrb({ state, size: sizeProp = 80 }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [measured, setMeasured] = useState(80);

  useEffect(() => {
    if (sizeProp !== 'auto' || !containerRef.current) return;
    const el = containerRef.current.parentElement;
    if (!el) return;
    const measure = () => {
      const rect = el.getBoundingClientRect();
      const s = Math.min(rect.width, rect.height);
      if (s > 10) setMeasured(s);
    };
    measure();
    const obs = new ResizeObserver(measure);
    obs.observe(el);
    return () => obs.disconnect();
  }, [sizeProp]);

  const displaySize = sizeProp === 'auto' ? measured : sizeProp;
  const isSpeaking = state === 'speaking';
  const isThinking = state === 'thinking';
  const isListening = state === 'listening';
  const isActive = isSpeaking || isThinking || isListening;

  const color = isThinking ? '#FFD700' : '#e0e8ff';

  // Ring configs with breathing radius animation even in idle
  const rings = useMemo(() => [
    {
      baseR: 46, sw: 1.5,
      dash: isSpeaking ? '20 8 12 6 18 8' : '40 15 20 10 30 15',
      speed: isSpeaking ? 4 : isThinking ? 5 : isListening ? 8 : 18,
      dir: 1, op: 0.85,
      breathAmp: isSpeaking ? 3 : 1.5,
      breathDur: isSpeaking ? 1.2 : 3,
    },
    {
      baseR: 38, sw: 2.5,
      dash: isSpeaking ? '30 10 15 10' : '60 20 30 20',
      speed: isSpeaking ? 3.5 : isThinking ? 4 : isListening ? 6 : 14,
      dir: -1, op: 1,
      breathAmp: isSpeaking ? 2.5 : 1,
      breathDur: isSpeaking ? 1.4 : 4,
    },
    {
      baseR: 29, sw: 1.5,
      dash: isSpeaking ? '10 6 8 6 14 6' : '25 12 15 12 35 12',
      speed: isSpeaking ? 2.5 : isThinking ? 3 : isListening ? 4 : 9,
      dir: 1, op: 0.75,
      breathAmp: isSpeaking ? 3.5 : 1.5,
      breathDur: isSpeaking ? 1 : 3.5,
    },
    {
      baseR: 20, sw: 1,
      dash: isSpeaking ? '6 4 4 4 8 4' : '18 10 10 10',
      speed: isSpeaking ? 2 : isThinking ? 2 : isListening ? 3 : 11,
      dir: -1, op: 0.6,
      breathAmp: isSpeaking ? 2 : 1,
      breathDur: isSpeaking ? 0.9 : 5,
    },
  ], [isSpeaking, isThinking, isListening]);

  // Outer tick ring
  const tickCount = 48;
  const tickR = 48;

  // Whole-orb breathing scale
  const breathScale = isSpeaking
    ? [1, 1.03, 0.98, 1.02, 0.99, 1]
    : isListening
    ? [1, 1.03, 0.98, 1.02, 1]
    : [1, 1.015, 0.985, 1];
  const breathDur = isSpeaking ? 2 : isListening ? 1.5 : 4;

  // Wobble for speaking
  const wobble = isSpeaking
    ? { rotate: [0, 1.5, -2, 1, -1.5, 0] }
    : isThinking
    ? { rotate: [0, 0.8, -0.8, 0] }
    : { rotate: 0 };
  const wobbleDur = isSpeaking ? 1.5 : isThinking ? 2.5 : 1;

  return (
    <div
      ref={containerRef}
      style={{
        position: 'relative',
        width: sizeProp === 'auto' ? '100%' : displaySize,
        height: sizeProp === 'auto' ? '100%' : displaySize,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {/* Breathing scale wrapper */}
      <motion.div
        animate={{ scale: breathScale }}
        transition={{ duration: breathDur, repeat: Infinity, ease: 'easeInOut' }}
        style={{
          position: 'relative',
          width: displaySize,
          height: displaySize,
          maxWidth: '100%',
          maxHeight: '100%',
          aspectRatio: '1 / 1',
          flexShrink: 0,
        }}
      >
        {/* Wobble wrapper */}
        <motion.div
          animate={wobble}
          transition={{ duration: wobbleDur, repeat: isActive ? Infinity : 0, ease: 'easeInOut' }}
          style={{ width: '100%', height: '100%', position: 'relative' }}
        >
          <svg
            width="100%"
            height="100%"
            viewBox={`0 0 ${S} ${S}`}
            style={{ position: 'absolute', inset: 0 }}
          >
            {/* Scanner sweep */}
            <ScannerSweep color={color} speed={isSpeaking ? 3 : isListening ? 3 : 6} />

            {/* Outer tick marks — counter-rotating */}
            <motion.g
              animate={{ rotate: -360 }}
              transition={{ duration: isSpeaking ? 3 : isListening ? 8 : 25, repeat: Infinity, ease: 'linear' }}
              style={{ transformOrigin: `${C}px ${C}px` }}
            >
              {Array.from({ length: tickCount }).map((_, i) => {
                const major = i % 4 === 0;
                const mid = i % 4 === 2;
                const angle = (i * 360) / tickCount;
                const rad = (angle * Math.PI) / 180;
                const inner = tickR - (major ? 5 : mid ? 3 : 1.5);
                return (
                  <line
                    key={i}
                    x1={C + inner * Math.cos(rad)}
                    y1={C + inner * Math.sin(rad)}
                    x2={C + tickR * Math.cos(rad)}
                    y2={C + tickR * Math.sin(rad)}
                    stroke={color}
                    strokeWidth={major ? 1.5 : mid ? 1 : 0.4}
                    opacity={major ? 0.8 : mid ? 0.5 : 0.25}
                  />
                );
              })}
            </motion.g>

            {/* Main rotating arc rings with breathing radius */}
            {rings.map((ring, idx) => (
              <motion.circle
                key={idx}
                cx={C}
                cy={C}
                fill="none"
                stroke={color}
                strokeWidth={ring.sw}
                strokeDasharray={ring.dash}
                strokeLinecap="round"
                opacity={ring.op}
                animate={{
                  rotate: 360 * ring.dir,
                  r: [
                    ring.baseR,
                    ring.baseR + ring.breathAmp,
                    ring.baseR - ring.breathAmp * 0.6,
                    ring.baseR + ring.breathAmp * 0.8,
                    ring.baseR,
                  ],
                }}
                transition={{
                  rotate: { duration: ring.speed, repeat: Infinity, ease: 'linear' },
                  r: { duration: ring.breathDur, repeat: Infinity, ease: 'easeInOut' },
                }}
                style={{ transformOrigin: `${C}px ${C}px` }}
              />
            ))}

            {/* Floating particles */}
            {Array.from({ length: 12 }).map((_, i) => (
              <Particle
                key={i}
                index={i}
                color={color}
                speaking={isSpeaking}
                thinking={isThinking}
              />
            ))}

            {/* Inner crosshair — breathes with activity */}
            <motion.g
              animate={{
                opacity: isSpeaking ? [0.5, 0.8, 0.3, 0.7, 0.5] : [0.3, 0.5, 0.3],
              }}
              transition={{ duration: isSpeaking ? 1.2 : 3, repeat: Infinity, ease: 'easeInOut' }}
            >
              <line x1={C - 7} y1={C} x2={C - 13} y2={C} stroke={color} strokeWidth="0.6" />
              <line x1={C + 7} y1={C} x2={C + 13} y2={C} stroke={color} strokeWidth="0.6" />
              <line x1={C} y1={C - 7} x2={C} y2={C - 13} stroke={color} strokeWidth="0.6" />
              <line x1={C} y1={C + 7} x2={C} y2={C + 13} stroke={color} strokeWidth="0.6" />
              {/* Diagonal crosshairs */}
              <line x1={C - 5} y1={C - 5} x2={C - 9} y2={C - 9} stroke={color} strokeWidth="0.4" opacity={0.5} />
              <line x1={C + 5} y1={C - 5} x2={C + 9} y2={C - 9} stroke={color} strokeWidth="0.4" opacity={0.5} />
              <line x1={C - 5} y1={C + 5} x2={C - 9} y2={C + 9} stroke={color} strokeWidth="0.4" opacity={0.5} />
              <line x1={C + 5} y1={C + 5} x2={C + 9} y2={C + 9} stroke={color} strokeWidth="0.4" opacity={0.5} />
            </motion.g>

            {/* Center: small pulsing dot */}
            <motion.circle
              cx={C}
              cy={C}
              fill={color}
              animate={{
                r: isSpeaking ? [2, 4, 1.5, 3.5, 2] : isListening ? [2, 3.5, 2] : [2, 2.8, 2],
                opacity: isSpeaking ? [0.8, 1, 0.5, 0.9, 0.8] : [0.5, 0.7, 0.5],
              }}
              transition={{
                duration: isSpeaking ? 0.8 : isListening ? 1 : 3,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />

            {/* Speaking: waveform bars replacing center */}
            {isSpeaking && (
              <g>
                {[-8, -4, 0, 4, 8].map((xOff, i) => (
                  <motion.rect
                    key={i}
                    x={C + xOff - 1}
                    width={2}
                    rx={1}
                    fill="#fff"
                    opacity={0.7}
                    animate={{
                      height: [2, 10 + i * 2, 3, 8 + i * 1.5, 2],
                      y: [C - 1, C - 5 - i, C - 1.5, C - 4 - i * 0.75, C - 1],
                    }}
                    transition={{ duration: 0.8 + i * 0.08, repeat: Infinity, delay: i * 0.1 }}
                  />
                ))}
              </g>
            )}

            {/* Listening: expanding pulse rings from center */}
            {isListening && (
              <>
                <motion.circle
                  cx={C} cy={C} fill="none" stroke={color} strokeWidth={1}
                  animate={{ r: [5, 20], opacity: [0.6, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut' }}
                />
                <motion.circle
                  cx={C} cy={C} fill="none" stroke={color} strokeWidth={0.8}
                  animate={{ r: [5, 20], opacity: [0.4, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'easeOut', delay: 0.5 }}
                />
              </>
            )}

            {/* Thinking: orbiting dashed rings */}
            {isThinking && (
              <>
                <motion.circle
                  cx={C} cy={C} r={12} fill="none" stroke={color}
                  strokeWidth={1} strokeDasharray="3 5" opacity={0.5}
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                  style={{ transformOrigin: `${C}px ${C}px` }}
                />
                <motion.circle
                  cx={C} cy={C} r={8} fill="none" stroke={color}
                  strokeWidth={0.8} strokeDasharray="2 4" opacity={0.4}
                  animate={{ rotate: -360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                  style={{ transformOrigin: `${C}px ${C}px` }}
                />
              </>
            )}
          </svg>
        </motion.div>
      </motion.div>
    </div>
  );
}
