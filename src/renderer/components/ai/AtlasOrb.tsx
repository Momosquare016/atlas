import React from 'react';
import { motion, type Easing } from 'framer-motion';
import { AIState } from '../../stores/aiStore';

interface Props {
  state: AIState;
  onClick: () => void;
  size?: number;
}

export default function AtlasOrb({ state, onClick, size = 56 }: Props) {
  const isListening = state === 'listening';
  const color = '#e0e8ff';

  return (
    <div
      style={{ position: 'relative', width: size, height: size, cursor: 'pointer' }}
      onClick={onClick}
      title={isListening ? 'Listening...' : 'Atlas'}
    >
      {/* Ripple ring - only when listening */}
      {isListening && (
        <motion.div
          animate={{ opacity: [0.5, 0, 0.5], scale: [1, 1.5, 1] }}
          transition={{ duration: 3, repeat: Infinity }}
          style={{
            position: 'absolute',
            top: -4,
            left: -4,
            width: size + 8,
            height: size + 8,
            borderRadius: '50%',
            border: `2px solid ${color}`,
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Main orb */}
      <motion.div
        animate={
          isListening
            ? { scale: [1, 1.05, 0.98, 1.05, 1] }
            : { scale: 1 }
        }
        transition={
          isListening
            ? { duration: 2.8, repeat: Infinity, ease: 'easeInOut' as Easing }
            : { duration: 0.3 }
        }
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          background: `radial-gradient(circle at 35% 35%, ${color}ee, ${color}88, ${color}44)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          border: `2px solid ${color}90`,
          position: 'relative',
          overflow: 'hidden',
          boxShadow: isListening ? `0 0 20px ${color}50` : `0 0 10px ${color}30`,
        }}
      >
        {/* Inner content */}
        <div style={{
          fontSize: isListening ? 10 : 12,
          fontWeight: 700,
          color: '#fff',
          textShadow: '0 1px 3px rgba(0,0,0,0.5)',
          letterSpacing: isListening ? 0 : 1,
          textTransform: 'uppercase',
        }}>
          {isListening ? '~' : 'A'}
        </div>

        {/* Waveform bars for listening */}
        {isListening && (
          <div style={{
            position: 'absolute',
            bottom: 8,
            display: 'flex',
            gap: 2,
            alignItems: 'flex-end',
          }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <motion.div
                key={i}
                animate={{ height: [4, 12 + i * 2, 4] }}
                transition={{
                  duration: 0.8 + i * 0.1,
                  repeat: Infinity,
                  delay: i * 0.15,
                }}
                style={{
                  width: 3,
                  background: '#fff',
                  borderRadius: 1,
                }}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* State label - only show on larger orbs to avoid overflow */}
      {size > 48 && (
        <div style={{
          position: 'absolute',
          bottom: -16,
          left: '50%',
          transform: 'translateX(-50%)',
          fontSize: 9,
          color: color,
          whiteSpace: 'nowrap',
          fontWeight: 600,
          letterSpacing: 0.5,
        }}>
          {isListening ? 'Listening...' : 'Atlas'}
        </div>
      )}
    </div>
  );
}
