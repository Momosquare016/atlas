import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  show: boolean;
  level: number;
  taskName: string;
  onComplete: () => void;
}

export default function LevelUpAnimation({ show, level, taskName, onComplete }: Props) {
  const [particles, setParticles] = useState<Array<{ id: number; x: number; color: string }>>([]);

  useEffect(() => {
    if (show) {
      // Generate confetti particles
      const newParticles = Array.from({ length: 20 }, (_, i) => ({
        id: i,
        x: Math.random() * 200 - 100,
        color: ['#e0e8ff', '#FFD700', '#e0e8ff', '#ff2244', '#33f5ff'][Math.floor(Math.random() * 5)],
      }));
      setParticles(newParticles);

      const timer = setTimeout(onComplete, 2500);
      return () => clearTimeout(timer);
    }
  }, [show, onComplete]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            zIndex: 9999,
            pointerEvents: 'none',
            textAlign: 'center',
          }}
        >
          {/* Confetti particles */}
          {particles.map((p) => (
            <motion.div
              key={p.id}
              initial={{ y: 0, x: 0, opacity: 1, scale: 1 }}
              animate={{
                y: [0, -80, 120],
                x: [0, p.x],
                opacity: [1, 1, 0],
                scale: [1, 1.2, 0.5],
                rotate: [0, 360, 720],
              }}
              transition={{ duration: 2, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                width: 8,
                height: 8,
                borderRadius: 2,
                background: p.color,
              }}
            />
          ))}

          {/* Level up text */}
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: [0.5, 1.3, 1], opacity: [0, 1, 1] }}
            transition={{ duration: 0.6 }}
            style={{
              background: 'rgba(0, 0, 0, 0.8)',
              borderRadius: 16,
              padding: '16px 32px',
              backdropFilter: 'blur(10px)',
              border: '2px solid var(--primary)',
              boxShadow: '0 0 30px rgba(0, 112, 243, 0.5)',
            }}
          >
            <div style={{ fontSize: 32, fontWeight: 700, color: '#FFD700' }}>LEVEL UP!</div>
            <div style={{ fontSize: 48, fontWeight: 800, color: 'var(--primary-light)' }}>
              {level}
            </div>
            <div style={{ fontSize: 14, color: 'var(--text-muted)' }}>{taskName}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
