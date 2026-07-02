import React from 'react';
import { HudMode } from '../../../shared/types';

interface Props {
  mode: HudMode;
}

export default function ModeIndicator({ mode }: Props) {
  const isIce = mode === 'ice';
  const color = isIce ? '#d0d8f0' : '#e0e8ff';

  return (
    <div style={{
      position: 'fixed',
      top: 10,
      right: 10,
      padding: '7px 20px 7px 14px',
      fontSize: 13,
      fontWeight: 700,
      textTransform: 'uppercase',
      letterSpacing: 3,
      color,
      background: 'rgba(8, 12, 28, 0.85)',
      border: `1px solid ${color}40`,
      clipPath: 'polygon(10px 0%, 100% 0%, calc(100% - 10px) 100%, 0% 100%)',
      boxShadow: `0 0 14px ${color}25`,
      textShadow: `0 0 10px ${color}50`,
      pointerEvents: 'auto',
      zIndex: 100,
      display: 'flex',
      alignItems: 'center',
      gap: 8,
    }}>
      <div style={{
        width: 7,
        height: 7,
        background: color,
        boxShadow: `0 0 8px ${color}`,
        transform: 'rotate(45deg)',
      }} />
      {isIce ? 'Ice' : 'Water'}
    </div>
  );
}
