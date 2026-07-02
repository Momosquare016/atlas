import React, { useRef, useState, useEffect, useCallback } from 'react';
import { ElementPosition, HudLayoutConfig } from '../../../shared/types';
import { useSettingsStore } from '../../stores/settingsStore';

interface Props {
  layoutKey: keyof HudLayoutConfig;
  isIce: boolean;
  defaultPos: { x: number; y: number };
  children: React.ReactNode;
  resizable?: boolean;
  minWidth?: number;
  minHeight?: number;
  style?: React.CSSProperties;
  className?: string;
  alwaysInteractive?: boolean;  // If true, clickable in both Water and Ice modes
}

export default function DraggablePanel({
  layoutKey,
  isIce,
  defaultPos,
  children,
  resizable = true,
  minWidth = 120,
  minHeight = 60,
  style,
  className,
  alwaysInteractive = false,
}: Props) {
  const settings = useSettingsStore((s) => s.settings);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const saved = settings?.hudLayout?.[layoutKey];
  const initialX = saved ? saved.x : defaultPos.x;
  const initialY = saved ? saved.y : defaultPos.y;
  const initialW = saved && saved.width > 0 ? saved.width : minWidth;
  const initialH = saved && saved.height > 0 ? saved.height : minHeight;

  const [pos, setPos] = useState({ x: initialX, y: initialY });
  const [size, setSize] = useState({ width: initialW, height: initialH });

  // Keep refs in sync with latest state to avoid stale closures in event handlers
  const posRef = useRef(pos);
  const sizeRef = useRef(size);
  posRef.current = pos;
  sizeRef.current = size;

  const dragging = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);
  const resizing = useRef<{
    startX: number; startY: number;
    origX: number; origY: number;
    origW: number; origH: number;
    edge: string;
  } | null>(null);
  const isOverInteractive = useRef(false);

  // Sync from settings when they load or change externally
  useEffect(() => {
    if (saved && !dragging.current && !resizing.current) {
      setPos({ x: saved.x, y: saved.y });
      if (saved.width > 0 && saved.height > 0) setSize({ width: saved.width, height: saved.height });
    }
  }, [saved?.x, saved?.y, saved?.width, saved?.height]);

  const persist = useCallback((p: { x: number; y: number }, s: { width: number; height: number }) => {
    const currentSettings = useSettingsStore.getState().settings;
    if (!currentSettings?.hudLayout) return;
    const updated: HudLayoutConfig = {
      ...currentSettings.hudLayout,
      [layoutKey]: { x: p.x, y: p.y, width: s.width, height: s.height },
    };
    updateSettings({ hudLayout: updated });
  }, [layoutKey, updateSettings]);

  const handleDragStart = useCallback((e: React.MouseEvent) => {
    if (!isIce) return;
    const el = e.target as HTMLElement;
    if (el.tagName === 'INPUT' || el.tagName === 'BUTTON' || el.tagName === 'SELECT' || el.closest('input, button, select')) return;
    dragging.current = { startX: e.clientX, startY: e.clientY, origX: posRef.current.x, origY: posRef.current.y };
    e.preventDefault();
  }, [isIce]);

  const handleResizeStart = useCallback((e: React.MouseEvent, edge: string) => {
    if (!isIce) return;
    resizing.current = {
      startX: e.clientX, startY: e.clientY,
      origX: posRef.current.x, origY: posRef.current.y,
      origW: sizeRef.current.width, origH: sizeRef.current.height,
      edge,
    };
    e.preventDefault();
    e.stopPropagation();
  }, [isIce]);

  useEffect(() => {
    if (!isIce) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (resizing.current) {
        const r = resizing.current;
        const dx = e.clientX - r.startX;
        const dy = e.clientY - r.startY;
        const edge = r.edge;
        let newW = r.origW;
        let newH = r.origH;
        let newX = r.origX;
        let newY = r.origY;

        if (edge.includes('right')) {
          newW = Math.max(minWidth, r.origW + dx);
        }
        if (edge.includes('left')) {
          const proposed = r.origW - dx;
          if (proposed >= minWidth) {
            newW = proposed;
            newX = r.origX + dx;
          }
        }
        if (edge.includes('bottom')) {
          newH = Math.max(minHeight, r.origH + dy);
        }
        if (edge.includes('top')) {
          const proposed = r.origH - dy;
          if (proposed >= minHeight) {
            newH = proposed;
            newY = r.origY + dy;
          }
        }

        setSize({ width: newW, height: newH });
        setPos({ x: newX, y: newY });
        return;
      }
      if (dragging.current) {
        const dx = e.clientX - dragging.current.startX;
        const dy = e.clientY - dragging.current.startY;
        setPos({ x: dragging.current.origX + dx, y: dragging.current.origY + dy });
        return;
      }

      // Dynamic click-through for ice mode
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const overPanel = el?.closest('.hud-interactive') !== null;
      if (overPanel && !isOverInteractive.current) {
        isOverInteractive.current = true;
        window.atlas.setClickThrough(false);
      } else if (!overPanel && isOverInteractive.current) {
        isOverInteractive.current = false;
        window.atlas.setClickThrough(true);
      }
    };

    const handleMouseUp = () => {
      if (resizing.current) {
        // Use refs for latest values (React batches state updates, closures can be stale)
        persist(posRef.current, sizeRef.current);
        resizing.current = null;
        return;
      }
      if (dragging.current) {
        persist(posRef.current, sizeRef.current);
        dragging.current = null;
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isIce, persist, minWidth, minHeight]);

  // Water mode: make alwaysInteractive panels clickable by toggling click-through on hover
  const panelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isIce || !alwaysInteractive) return;

    const handleMouseMove = (e: MouseEvent) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const overThis = panelRef.current?.contains(el) ?? false;
      if (overThis && !isOverInteractive.current) {
        isOverInteractive.current = true;
        window.atlas.setClickThrough(false);
      } else if (!overThis && isOverInteractive.current) {
        isOverInteractive.current = false;
        window.atlas.setClickThrough(true);
      }
    };

    document.addEventListener('mousemove', handleMouseMove);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      if (isOverInteractive.current) {
        isOverInteractive.current = false;
        window.atlas.setClickThrough(true);
      }
    };
  }, [isIce, alwaysInteractive]);

  const edge = 5; // resize handle thickness

  return (
    <div
      ref={panelRef}
      className={`hud-interactive ${className ?? ''}`}
      style={{
        position: 'fixed',
        left: pos.x,
        top: pos.y,
        width: size.width,
        height: isIce ? size.height : 'auto',
        background: isIce ? 'rgba(2, 8, 18, 0.85)' : 'transparent',
        borderRadius: isIce ? 12 : 0,
        border: isIce ? '1px solid rgba(224, 232, 255, 0.15)' : 'none',
        overflow: isIce ? 'hidden' : 'visible',
        ...style,
        cursor: isIce ? 'default' : undefined,
        zIndex: 10,
        pointerEvents: 'auto',
      }}
    >
      {/* Drag handle - Ice mode only: minimal two lines + center dot */}
      {isIce && (
        <div
          onMouseDown={handleDragStart}
          style={{
            padding: '3px 0',
            cursor: 'grab',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 3,
            userSelect: 'none',
          }}
        >
          <div style={{ width: 16, height: 1.5, background: 'rgba(0, 224, 255, 0.45)' }} />
          <div style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(0, 224, 255, 0.5)' }} />
          <div style={{ width: 16, height: 1.5, background: 'rgba(0, 224, 255, 0.45)' }} />
        </div>
      )}

      {/* Content area */}
      <div style={{ height: isIce ? 'calc(100% - 10px)' : 'auto', overflow: 'visible', width: '100%' }}>
        {children}
      </div>

      {/* ===== RESIZE HANDLES - all edges + all corners ===== */}
      {isIce && resizable && (
        <>
          {/* Edges */}
          <div onMouseDown={(e) => handleResizeStart(e, 'top')}
            style={{ position: 'absolute', top: -edge / 2, left: edge, right: edge, height: edge, cursor: 'ns-resize', zIndex: 10 }} />
          <div onMouseDown={(e) => handleResizeStart(e, 'bottom')}
            style={{ position: 'absolute', bottom: -edge / 2, left: edge, right: edge, height: edge, cursor: 'ns-resize', zIndex: 10 }} />
          <div onMouseDown={(e) => handleResizeStart(e, 'left')}
            style={{ position: 'absolute', left: -edge / 2, top: edge, bottom: edge, width: edge, cursor: 'ew-resize', zIndex: 10 }} />
          <div onMouseDown={(e) => handleResizeStart(e, 'right')}
            style={{ position: 'absolute', right: -edge / 2, top: edge, bottom: edge, width: edge, cursor: 'ew-resize', zIndex: 10 }} />

          {/* Corners */}
          <div onMouseDown={(e) => handleResizeStart(e, 'top-left')}
            style={{ position: 'absolute', top: -edge / 2, left: -edge / 2, width: edge * 2, height: edge * 2, cursor: 'nwse-resize', zIndex: 11 }} />
          <div onMouseDown={(e) => handleResizeStart(e, 'top-right')}
            style={{ position: 'absolute', top: -edge / 2, right: -edge / 2, width: edge * 2, height: edge * 2, cursor: 'nesw-resize', zIndex: 11 }} />
          <div onMouseDown={(e) => handleResizeStart(e, 'bottom-left')}
            style={{ position: 'absolute', bottom: -edge / 2, left: -edge / 2, width: edge * 2, height: edge * 2, cursor: 'nesw-resize', zIndex: 11 }} />
          <div onMouseDown={(e) => handleResizeStart(e, 'bottom-right')}
            style={{ position: 'absolute', bottom: -edge / 2, right: -edge / 2, width: edge * 2, height: edge * 2, cursor: 'nwse-resize', zIndex: 11 }} />
        </>
      )}
    </div>
  );
}
