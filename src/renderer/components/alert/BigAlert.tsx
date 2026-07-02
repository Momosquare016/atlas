import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  message: string;
  onDismiss: () => void;
}

export default function BigAlert({ message, onDismiss }: Props) {
  return (
    <div
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(0, 0, 0, 0.85)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10000,
        backdropFilter: 'blur(8px)',
      }}
    >
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        style={{
          background: 'var(--bg-dark)',
          border: '2px solid var(--danger)',
          borderRadius: 20,
          padding: '48px 64px',
          textAlign: 'center',
          maxWidth: 500,
          boxShadow: '0 0 60px rgba(255, 68, 68, 0.3)',
        }}
      >
        <div style={{ fontSize: 48, marginBottom: 16 }}>⚠</div>
        <h1
          style={{
            fontSize: 24,
            fontWeight: 700,
            color: 'var(--accent)',
            marginBottom: 12,
          }}
        >
          Atlas Alert
        </h1>
        <p
          style={{
            fontSize: 16,
            color: 'var(--text-muted)',
            marginBottom: 32,
            lineHeight: 1.5,
          }}
        >
          {message}
        </p>
        <button
          onClick={onDismiss}
          style={{
            padding: '14px 48px',
            fontSize: 16,
            fontWeight: 600,
            background: 'var(--primary)',
            color: '#000000',
            border: 'none',
            borderRadius: 12,
            cursor: 'pointer',
            transition: 'background 0.2s',
          }}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--primary-light)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--primary)')}
        >
          I'm Back
        </button>
      </motion.div>
    </div>
  );
}
