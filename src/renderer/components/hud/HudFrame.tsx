import React, { useRef, useState, useEffect } from 'react';

export type HudVariant = 'notch' | 'angular' | 'screen' | 'step' | 'open' | 'pill';

interface Props {
  children: React.ReactNode;
  title?: string;
  accentColor?: string;
  variant?: HudVariant;
  style?: React.CSSProperties;
}

/**
 * Sci-fi HUD frames matching reference design:
 * - Thick edges on some sides, completely open on others
 * - Tab-like indents, angled corners, extending connector lines
 * - Left-side panels have thick left + top borders, open right
 * - Right-side panels have thick right + top borders, open left
 */
export default function HudFrame({ children, title, accentColor = '#e0e8ff', variant = 'notch', style }: Props) {
  const c = accentColor;
  const ref = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 0, h: 0 });

  useEffect(() => {
    if (!ref.current) return;
    const obs = new ResizeObserver(() => {
      if (!ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setDims({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    });
    obs.observe(ref.current);
    return () => obs.disconnect();
  }, []);

  const { w, h } = dims;

  // Pill variant — simple CSS
  if (variant === 'pill') {
    return (
      <div style={{
        position: 'relative',
        background: 'rgba(0, 2, 4, 0.7)',
        border: `1px solid ${c}30`,
        borderRadius: 50,
        padding: '8px 22px',
        ...style,
      }}>
        {children}
      </div>
    );
  }

  let elements: React.ReactNode[] = [];

  if (w > 0 && h > 0) {
    switch (variant) {
      case 'notch': {
        // LEFT-ALIGNED panel style (like top panel in reference)
        // Thick left edge (full height), thick top edge, angled top-right corner cut
        // Open right side (just a short thick bar at top-right), open bottom
        const cut = 18;
        elements = [
          // THICK left edge — full height
          <line key="left" x1={0} y1={0} x2={0} y2={h} stroke={c} strokeWidth="3" opacity="0.7" />,

          // THICK top edge — runs to angled cut
          <line key="top" x1={0} y1={0} x2={w - cut} y2={0} stroke={c} strokeWidth="3" opacity="0.7" />,
          // Angled cut at top-right
          <line key="topcut" x1={w - cut} y1={0} x2={w} y2={cut} stroke={c} strokeWidth="2.5" opacity="0.6" />,

          // Right edge — just a short thick bar near top
          <line key="rbar" x1={w} y1={cut} x2={w} y2={cut + 30} stroke={c} strokeWidth="2.5" opacity="0.5" />,

          // Bottom edge — partial, from left going ~60%
          <line key="bot" x1={0} y1={h} x2={w * 0.6} y2={h} stroke={c} strokeWidth="2" opacity="0.4" />,

          // Horizontal extending line from bottom-right area outward
          <line key="ext" x1={w * 0.6} y1={h} x2={w * 0.6 + 20} y2={h} stroke={c} strokeWidth="1" opacity="0.2" />,
        ];
        break;
      }

      case 'angular': {
        // RIGHT-ALIGNED panel style
        // Thick right edge (full height), thick top with angled top-left cut
        // Open left side, partial bottom
        const cut = 18;
        elements = [
          // THICK right edge — full height
          <line key="right" x1={w} y1={0} x2={w} y2={h} stroke={c} strokeWidth="3" opacity="0.7" />,

          // THICK top edge — from angled cut to right
          <line key="top" x1={cut} y1={0} x2={w} y2={0} stroke={c} strokeWidth="3" opacity="0.7" />,
          // Angled cut at top-left
          <line key="topcut" x1={0} y1={cut} x2={cut} y2={0} stroke={c} strokeWidth="2.5" opacity="0.6" />,

          // Left edge — short thick bar near top
          <line key="lbar" x1={0} y1={cut} x2={0} y2={cut + 30} stroke={c} strokeWidth="2.5" opacity="0.5" />,

          // Bottom edge — partial, from right going ~60% left
          <line key="bot" x1={w * 0.4} y1={h} x2={w} y2={h} stroke={c} strokeWidth="2" opacity="0.4" />,

          // Horizontal extending line from bottom-left outward
          <line key="ext" x1={w * 0.4} y1={h} x2={w * 0.4 - 20} y2={h} stroke={c} strokeWidth="1" opacity="0.2" />,
        ];
        break;
      }

      case 'screen': {
        // CHAT DISPLAY — rounded corner brackets, thicker, more enclosed feel
        // Thick top + right edges with rounded corners, open bottom-left
        const r = 10;
        elements = [
          // Top-right rounded corner + thick top + thick right
          <path key="main" d={`M 0,0 L ${w - r},0 Q ${w},0 ${w},${r} L ${w},${h}`}
            fill="none" stroke={c} strokeWidth="2.5" opacity="0.65" />,

          // Top-left — short vertical stub
          <line key="tlv" x1={0} y1={0} x2={0} y2={35} stroke={c} strokeWidth="2.5" opacity="0.55" />,

          // Bottom-right — short horizontal stub going left
          <line key="brh" x1={w} y1={h} x2={w - 40} y2={h} stroke={c} strokeWidth="2" opacity="0.45" />,

          // Bottom-left area — just a corner dot
          <circle key="bl" cx={0} cy={h} r="2" fill={c} opacity="0.35" />,

          // Status dots near top-right
          <circle key="d1" cx={w - 12} cy={10} r="2.5" fill={c} opacity="0.4" />,
          <circle key="d2" cx={w - 20} cy={10} r="2" fill={c} opacity="0.2" />,
        ];
        break;
      }

      case 'step': {
        // LEFT-ALIGNED with tab indent on left side (like stacked panels in reference)
        // Thick left edge with indent/tab bump, top partial, right open, bottom partial
        const tabY = h * 0.35;
        const tabD = 12;
        elements = [
          // THICK left edge — top section
          <line key="l1" x1={0} y1={0} x2={0} y2={tabY - 14} stroke={c} strokeWidth="3" opacity="0.7" />,
          // Tab indent bump
          <path key="tab" d={`M 0,${tabY - 14} L ${tabD},${tabY - 7} L ${tabD},${tabY + 7} L 0,${tabY + 14}`}
            fill="none" stroke={c} strokeWidth="2.5" opacity="0.7" />,
          // THICK left edge — bottom section
          <line key="l2" x1={0} y1={tabY + 14} x2={0} y2={h} stroke={c} strokeWidth="3" opacity="0.7" />,

          // Extending horizontal connector from tab
          <line key="tabext" x1={tabD} y1={tabY} x2={tabD + 20} y2={tabY} stroke={c} strokeWidth="1.5" opacity="0.35" />,
          <circle key="tabdot" cx={tabD + 20} cy={tabY} r="2" fill={c} opacity="0.4" />,

          // Top edge — partial, from left to ~50%
          <line key="top" x1={0} y1={0} x2={w * 0.5} y2={0} stroke={c} strokeWidth="2.5" opacity="0.55" />,

          // Bottom edge — thick, full width, with angled right end
          <line key="bot" x1={0} y1={h} x2={w - 14} y2={h} stroke={c} strokeWidth="2.5" opacity="0.55" />,
          <line key="botang" x1={w - 14} y1={h} x2={w} y2={h - 14} stroke={c} strokeWidth="2" opacity="0.4" />,

          // Right side — completely open, just a thin tick
          <line key="rtick" x1={w} y1={0} x2={w} y2={12} stroke={c} strokeWidth="1" opacity="0.2" />,
        ];
        break;
      }

      case 'open': {
        // BOTTOM panel — wide, horizontal emphasis
        // Thick bottom edge, partial left + right, open top mostly
        // Like the bottom bar panels in the reference
        elements = [
          // THICK bottom edge — full width with angled ends
          <line key="bot" x1={14} y1={h} x2={w - 14} y2={h} stroke={c} strokeWidth="3" opacity="0.65" />,
          // Angled ends on bottom
          <line key="bl" x1={0} y1={h - 14} x2={14} y2={h} stroke={c} strokeWidth="2.5" opacity="0.55" />,
          <line key="br" x1={w - 14} y1={h} x2={w} y2={h - 14} stroke={c} strokeWidth="2.5" opacity="0.55" />,

          // Left edge — partial, bottom half only
          <line key="left" x1={0} y1={h * 0.5} x2={0} y2={h - 14} stroke={c} strokeWidth="2" opacity="0.45" />,

          // Right edge — partial, bottom half only
          <line key="right" x1={w} y1={h * 0.5} x2={w} y2={h - 14} stroke={c} strokeWidth="2" opacity="0.45" />,

          // Top — just two small corner marks
          <line key="tl" x1={0} y1={0} x2={25} y2={0} stroke={c} strokeWidth="1.5" opacity="0.35" />,
          <line key="tlv" x1={0} y1={0} x2={0} y2={18} stroke={c} strokeWidth="1.5" opacity="0.35" />,
          <line key="tr" x1={w - 25} y1={0} x2={w} y2={0} stroke={c} strokeWidth="1.5" opacity="0.35" />,
          <line key="trv" x1={w} y1={0} x2={w} y2={18} stroke={c} strokeWidth="1.5" opacity="0.35" />,

          // Corner dots
          <circle key="c1" cx={0} cy={0} r="2" fill={c} opacity="0.3" />,
          <circle key="c2" cx={w} cy={0} r="2" fill={c} opacity="0.3" />,
        ];
        break;
      }
    }
  }

  const ovf = 24;

  const titleContent = title ? (
    <div style={{
      padding: '7px 14px 5px',
      display: 'flex',
      alignItems: 'center',
      gap: 6,
      position: 'relative',
      zIndex: 5,
    }}>
      <span style={{
        fontSize: 13,
        fontWeight: 700,
        color: c,
        letterSpacing: 3,
        textTransform: 'uppercase',
        textShadow: `0 0 12px ${c}90, 0 0 24px ${c}40, 0 0 4px rgba(255,255,255,0.6)`,
        fontFamily: '"Consolas", "Courier New", monospace',
        background: 'rgba(0, 2, 4, 0.7)',
        padding: '3px 8px',
        borderRadius: 2,
      }}>
        {title}
      </span>
      <div style={{ flex: 1, height: 1, background: `linear-gradient(90deg, ${c}40, transparent)`, marginLeft: 6 }} />
    </div>
  ) : null;

  return (
    <div
      ref={ref}
      style={{
        position: 'relative',
        background: 'transparent',
        padding: 0,
        overflow: 'visible',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        ...style,
      }}
    >
      {/* SVG Frame */}
      {w > 0 && h > 0 && (
        <svg
          style={{
            position: 'absolute',
            top: -ovf,
            left: -ovf,
            width: w + ovf * 2,
            height: h + ovf * 2,
            pointerEvents: 'none',
            zIndex: 10,
            overflow: 'visible',
          }}
        >
          <defs>
            <filter id={`hf-glow-${variant}`}>
              <feGaussianBlur stdDeviation="2.5" result="b" />
              <feMerge>
                <feMergeNode in="b" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g transform={`translate(${ovf},${ovf})`} filter={`url(#hf-glow-${variant})`}>
            {elements}
          </g>
        </svg>
      )}

      {/* Title */}
      {titleContent}

      {/* Content */}
      <div style={{ position: 'relative', zIndex: 5, padding: '8px 14px 12px', flex: 1, overflow: 'auto', minHeight: 0 }}>
        {children}
      </div>
    </div>
  );
}
