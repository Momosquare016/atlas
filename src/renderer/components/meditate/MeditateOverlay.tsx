import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { playTimerChime, startMeditationAmbient, stopMeditationAmbient } from '../../utils/audioPlayer';

interface Props {
  active: boolean;
  onClose: () => void;
}

const PRESETS = [1, 3, 5, 10, 15, 20, 30];

const FADE_OUT_DURATION = 3; // seconds — slow cinematic fade

export default function MeditateOverlay({ active, onClose }: Props) {
  const [minutes, setMinutes] = useState(5);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [running, setRunning] = useState(false);
  const [phase, setPhase] = useState<'setup' | 'active' | 'done' | 'fading'>('setup');
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const fadingRef = useRef(false);

  const totalSeconds = minutes * 60;

  const cleanup = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  // Start the timer
  const startMeditation = () => {
    setSecondsLeft(minutes * 60);
    setRunning(true);
    setPhase('active');
    didMeditateRef.current = true;
    startMeditationAmbient();
  };

  // Begin the slow fade-out exit
  const beginFadeOut = useCallback(() => {
    if (fadingRef.current) return; // prevent double-trigger
    fadingRef.current = true;
    cleanup();
    stopMeditationAmbient();
    setRunning(false);
    setPhase('fading');

    // Fire the AI welcome message NOW so it arrives during the fade
    if (didMeditateRef.current) {
      didMeditateRef.current = false;
      (async () => {
        try { await window.atlas.ai.send('__MEDITATE_ENDED__'); } catch {}
      })();
    }

    // Start fading cover windows on other monitors
    window.atlas.meditate?.restore?.();

    // After the fade animation finishes, fully close
    setTimeout(() => {
      fadingRef.current = false;
      onClose();
    }, FADE_OUT_DURATION * 1000 + 200); // slight buffer after CSS transition
  }, [cleanup, onClose]);

  // Tick
  useEffect(() => {
    if (!running) {
      cleanup();
      return;
    }
    intervalRef.current = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          setPhase('done');
          stopMeditationAmbient();
          playTimerChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return cleanup;
  }, [running, cleanup]);

  const prevActiveRef = useRef(false);
  const didMeditateRef = useRef(false);

  // Reset when fully closed (after fade completes)
  useEffect(() => {
    if (!active && prevActiveRef.current) {
      // If somehow closed without fading (shouldn't happen), still restore
      if (!fadingRef.current) {
        window.atlas.meditate?.restore?.();
      }
      stopMeditationAmbient();
      cleanup();
      setRunning(false);
      setPhase('setup');
      setSecondsLeft(0);
    }
    prevActiveRef.current = active;
    if (!active) {
      cleanup();
      setRunning(false);
      setPhase('setup');
      setSecondsLeft(0);
    }
  }, [active, cleanup]);

  // Expand overlay to cover ALL displays when meditate is active
  useEffect(() => {
    if (active) {
      window.atlas.meditate?.goFullscreen?.();
    }
  }, [active]);

  // Escape to close — both local keydown and global shortcut from main process
  useEffect(() => {
    if (!active) return;
    const handleEsc = () => {
      beginFadeOut();
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleEsc();
    };
    window.addEventListener('keydown', handleKey);
    const removeGlobalEsc = window.atlas.on.meditateEsc?.(handleEsc);
    return () => {
      window.removeEventListener('keydown', handleKey);
      removeGlobalEsc?.();
    };
  }, [active, beginFadeOut]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  };

  const progress = totalSeconds > 0 ? 1 - secondsLeft / totalSeconds : 0;

  // Breathing animation timing
  const breathDuration = 8; // 4s in, 4s out

  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: phase === 'fading' ? 0 : 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: phase === 'fading' ? FADE_OUT_DURATION : 0.8, ease: 'easeInOut' }}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            width: '100vw',
            height: '100vh',
            background: '#000000',
            zIndex: 99999,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: 'default',
          }}
        >
          {/* Setup phase — pick duration */}
          {phase === 'setup' && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              style={{ textAlign: 'center' }}
            >
              <div style={{
                fontSize: 16,
                fontFamily: 'Consolas, monospace',
                color: 'rgba(224, 232, 255, 0.6)',
                letterSpacing: 5,
                textTransform: 'uppercase',
                marginBottom: 32,
                textShadow: '0 0 20px rgba(224, 232, 255, 0.15)',
              }}>
                Meditate
              </div>

              {/* Duration presets */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 32, justifyContent: 'center' }}>
                {PRESETS.map((m) => (
                  <button
                    key={m}
                    onClick={() => setMinutes(m)}
                    style={{
                      width: 48,
                      height: 48,
                      borderRadius: '50%',
                      background: minutes === m ? 'rgba(224, 232, 255, 0.15)' : 'rgba(224, 232, 255, 0.03)',
                      border: `1px solid ${minutes === m ? 'rgba(224, 232, 255, 0.4)' : 'rgba(224, 232, 255, 0.1)'}`,
                      color: minutes === m ? '#e0e8ff' : 'rgba(224, 232, 255, 0.4)',
                      fontSize: 14,
                      fontFamily: 'Consolas, monospace',
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                    }}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div style={{
                fontSize: 12,
                fontFamily: 'Consolas, monospace',
                color: 'rgba(224, 232, 255, 0.45)',
                marginBottom: 24,
              }}>
                {minutes} minute{minutes !== 1 ? 's' : ''}
              </div>

              {/* Custom input */}
              <div style={{ marginBottom: 32 }}>
                <input
                  type="range"
                  min={1}
                  max={60}
                  value={minutes}
                  onChange={(e) => setMinutes(parseInt(e.target.value))}
                  style={{
                    width: 240,
                    appearance: 'none',
                    height: 2,
                    background: 'rgba(224, 232, 255, 0.15)',
                    borderRadius: 1,
                    outline: 'none',
                  }}
                />
              </div>

              <button
                onClick={startMeditation}
                style={{
                  padding: '12px 40px',
                  background: 'rgba(224, 232, 255, 0.08)',
                  border: '1px solid rgba(224, 232, 255, 0.25)',
                  borderRadius: 4,
                  color: '#e0e8ff',
                  fontSize: 13,
                  fontFamily: 'Consolas, monospace',
                  fontWeight: 600,
                  letterSpacing: 3,
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                }}
              >
                Begin
              </button>

              <div style={{
                marginTop: 20,
                fontSize: 9,
                fontFamily: 'Consolas, monospace',
                color: 'rgba(224, 232, 255, 0.3)',
              }}>
                ESC to exit
              </div>
            </motion.div>
          )}

          {/* Active meditation phase */}
          {phase === 'active' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 1 }}
              style={{ textAlign: 'center', position: 'relative' }}
            >
              {/* Breathing circle */}
              <div style={{ position: 'relative', width: 200, height: 200, margin: '0 auto 40px' }}>
                {/* Outer ring progress */}
                <svg width={200} height={200} style={{ position: 'absolute', top: 0, left: 0 }}>
                  <circle
                    cx={100} cy={100} r={90}
                    fill="none"
                    stroke="rgba(224, 232, 255, 0.12)"
                    strokeWidth={1.5}
                  />
                  <motion.circle
                    cx={100} cy={100} r={90}
                    fill="none"
                    stroke="rgba(224, 232, 255, 0.4)"
                    strokeWidth={1.5}
                    strokeDasharray={2 * Math.PI * 90}
                    strokeDashoffset={2 * Math.PI * 90 * (1 - progress)}
                    strokeLinecap="round"
                    style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
                  />
                </svg>

                {/* Breathing orb */}
                <motion.div
                  animate={{ scale: [1, 1.3, 1] }}
                  transition={{ duration: breathDuration, repeat: Infinity, ease: 'easeInOut' }}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    width: 70,
                    height: 70,
                    borderRadius: '50%',
                    background: 'radial-gradient(circle, rgba(224, 232, 255, 0.3) 0%, rgba(224, 232, 255, 0.08) 55%, transparent 100%)',
                    boxShadow: '0 0 50px rgba(224, 232, 255, 0.18), 0 0 100px rgba(224, 232, 255, 0.08)',
                  }}
                />

                {/* Breathing text */}
                <motion.div
                  animate={{ opacity: [0.4, 0.8, 0.4] }}
                  transition={{ duration: breathDuration, repeat: Infinity, ease: 'easeInOut' }}
                  style={{
                    position: 'absolute',
                    top: '50%',
                    left: '50%',
                    transform: 'translate(-50%, -50%)',
                    fontSize: 11,
                    fontFamily: 'Consolas, monospace',
                    color: 'rgba(224, 232, 255, 0.6)',
                    letterSpacing: 4,
                    textShadow: '0 0 12px rgba(224, 232, 255, 0.15)',
                    textTransform: 'uppercase',
                  }}
                >
                  <motion.span
                    animate={{ opacity: [1, 0, 0, 1] }}
                    transition={{ duration: breathDuration, repeat: Infinity, times: [0, 0.45, 0.55, 1] }}
                  >
                    breathe
                  </motion.span>
                </motion.div>
              </div>

              {/* Timer */}
              <div style={{
                fontSize: 34,
                fontFamily: 'Consolas, monospace',
                fontWeight: 300,
                color: 'rgba(224, 232, 255, 0.55)',
                letterSpacing: 8,
                marginBottom: 20,
                textShadow: '0 0 16px rgba(224, 232, 255, 0.1)',
              }}>
                {formatTime(secondsLeft)}
              </div>

              <button
                onClick={() => { beginFadeOut(); }}
                style={{
                  padding: '8px 24px',
                  background: 'none',
                  border: '1px solid rgba(224, 232, 255, 0.18)',
                  borderRadius: 2,
                  color: 'rgba(224, 232, 255, 0.35)',
                  fontSize: 10,
                  fontFamily: 'Consolas, monospace',
                  letterSpacing: 2,
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                }}
              >
                End
              </button>
            </motion.div>
          )}

          {/* Fading out phase — slow reveal */}
          {phase === 'fading' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 0.6, 0] }}
              transition={{ duration: FADE_OUT_DURATION, ease: 'easeInOut' }}
              style={{
                textAlign: 'center',
                pointerEvents: 'none',
              }}
            >
              <div style={{
                fontSize: 14,
                fontFamily: 'Consolas, monospace',
                color: 'rgba(224, 232, 255, 0.65)',
                letterSpacing: 6,
                textTransform: 'uppercase',
                textShadow: '0 0 20px rgba(224, 232, 255, 0.12)',
              }}>
                Welcome Back
              </div>
            </motion.div>
          )}

          {/* Done phase */}
          {phase === 'done' && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              style={{ textAlign: 'center' }}
            >
              <div style={{
                fontSize: 16,
                fontFamily: 'Consolas, monospace',
                color: 'rgba(224, 232, 255, 0.65)',
                letterSpacing: 5,
                textTransform: 'uppercase',
                marginBottom: 16,
                textShadow: '0 0 16px rgba(224, 232, 255, 0.12)',
              }}>
                Session Complete
              </div>
              <div style={{
                fontSize: 12,
                fontFamily: 'Consolas, monospace',
                color: 'rgba(224, 232, 255, 0.45)',
                marginBottom: 32,
              }}>
                {minutes} minute{minutes !== 1 ? 's' : ''} of meditation
              </div>
              <button
                onClick={() => { beginFadeOut(); }}
                style={{
                  padding: '10px 32px',
                  background: 'rgba(224, 232, 255, 0.08)',
                  border: '1px solid rgba(224, 232, 255, 0.2)',
                  borderRadius: 4,
                  color: '#e0e8ff',
                  fontSize: 12,
                  fontFamily: 'Consolas, monospace',
                  fontWeight: 600,
                  letterSpacing: 3,
                  cursor: 'pointer',
                  textTransform: 'uppercase',
                }}
              >
                Return
              </button>
            </motion.div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
