import React, { useEffect, useState, useCallback, useRef } from 'react';
import { HudMode } from '../shared/types';
import HudFrame from './components/hud/HudFrame';
import DailyHoursPanel from './components/hud/DailyHoursPanel';
import TaskHudBadge from './components/tasks/TaskHudBadge';
import XpCircleGroup from './components/xp/XpCircleGroup';
import PomodoroTimer from './components/timer/PomodoroTimer';
import ProjectPanel from './components/projects/ProjectPanel';
import ChatPanel from './components/ai/ChatPanel';
import JarvisOrb from './components/ai/JarvisOrb';
import VoiceInput from './components/ai/VoiceInput';
import { useTaskStore } from './stores/taskStore';
import { useProjectStore } from './stores/projectStore';
import { useXpStore } from './stores/xpStore';
import { useTimerStore } from './stores/timerStore';
import { useSettingsStore } from './stores/settingsStore';
import { useAIStore } from './stores/aiStore';
import { playPcmAudio, playTimerChime } from './utils/audioPlayer';

// Read panel type from URL query param
const params = new URLSearchParams(window.location.search);
const panelType = params.get('panel') || 'tasks';

export default function PanelApp() {
  const [mode, setMode] = useState<HudMode>('water');

  const loadTasks = useTaskStore((s) => s.loadTasks);
  const setTasks = useTaskStore((s) => s.setTasks);
  const tasks = useTaskStore((s) => s.tasks);
  const selectedTaskId = useTaskStore((s) => s.selectedTaskId);
  const updateTask = useTaskStore((s) => s.updateTask);
  const loadXpData = useXpStore((s) => s.loadXpData);
  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const loadProjects = useProjectStore((s) => s.loadProjects);
  const setProjects = useProjectStore((s) => s.setProjects);
  const updateTimerFromState = useTimerStore((s) => s.updateFromState);
  const aiAddMessage = useAIStore((s) => s.addMessage);
  const aiSetState = useAIStore((s) => s.setState);
  const aiState = useAIStore((s) => s.state);

  // Load initial data
  useEffect(() => {
    loadSettings();
    loadTasks();
    if (panelType === 'xpCircles') loadXpData();
    if (panelType === 'projects') loadProjects();
  }, []);

  // Listen for IPC events
  useEffect(() => {
    const cleanups: Array<() => void> = [];

    cleanups.push(
      window.atlas.on.modeChanged((newMode) => setMode(newMode))
    );

    cleanups.push(
      window.atlas.on.tasksChanged((t) => setTasks(t))
    );

    cleanups.push(
      window.atlas.on.projectsChanged((p) => setProjects(p))
    );

    cleanups.push(
      window.atlas.on.settingsChanged(() => loadSettings())
    );

    if (panelType === 'timer') {
      cleanups.push(
        window.atlas.on.timerTick((state) => updateTimerFromState(state))
      );
      cleanups.push(
        window.atlas.on.timerPhaseChange((state) => {
          updateTimerFromState(state);
          loadXpData();
          playTimerChime();
        })
      );
    }

    // AI state changes — needed by jarvis (animation) and chat (state indicator)
    if (panelType === 'jarvis' || panelType === 'chat') {
      cleanups.push(
        window.atlas.on.aiStateChange((newState) => aiSetState(newState as any))
      );

      if (panelType === 'chat') {
        // Track whether real TTS audio arrived (to suppress fallback)
        let gotRealAudio = false;

        // Only chat panel plays audio (jarvis window has no user gesture so AudioContext fails)
        cleanups.push(
          window.atlas.on.aiTtsReady((audioBase64) => {
            console.log('[Chat Panel] TTS audio received, length:', audioBase64?.length);
            gotRealAudio = true;
            // Cancel any fallback browser speech that might be playing
            speechSynthesis.cancel();
            aiSetState('speaking');
            playPcmAudio(audioBase64, () => {
              console.log('[Chat Panel] Audio playback finished');
              gotRealAudio = false;
              aiSetState('idle');
              window.atlas.notifyPlaybackDone?.();
            });
          })
        );

        // Fallback: if Gemini TTS fails, use browser speechSynthesis
        // Only fires if real audio hasn't already arrived
        cleanups.push(
          window.atlas.on.aiTtsFallback((text) => {
            if (gotRealAudio) {
              console.log('[Chat Panel] Skipping fallback — real TTS audio already received');
              return;
            }
            console.log('[Chat Panel] Using browser speechSynthesis fallback');
            aiSetState('speaking');
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.rate = 1.0;
            utterance.pitch = 1.0;
            utterance.volume = 1.0;
            const voices = speechSynthesis.getVoices();
            const preferred = voices.find(v =>
              v.name.includes('Microsoft David') || v.name.includes('Microsoft Mark') || v.name.includes('Google')
            );
            if (preferred) utterance.voice = preferred;
            utterance.onend = () => {
              aiSetState('idle');
              window.atlas.notifyPlaybackDone?.();
            };
            utterance.onerror = () => {
              aiSetState('idle');
              window.atlas.notifyPlaybackDone?.();
            };
            speechSynthesis.cancel();
            speechSynthesis.speak(utterance);
          })
        );

        // Reset the flag when a new message starts (thinking state)
        cleanups.push(
          window.atlas.on.aiStateChange((newState) => {
            if (newState === 'thinking') gotRealAudio = false;
          })
        );
      }

      // Listen for AI chat messages broadcast from main (e.g. post-meditation welcome)
      // This listener is for messages that originate from main (meditation welcome, etc.)
      cleanups.push(
        window.atlas.on.aiChatMessage?.((data) => {
          aiAddMessage(data.role as any, data.text);
        }) ?? (() => {})
      );
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);

  const isIce = mode === 'ice';
  const accent = isIce ? '#d0d8f0' : '#e0e8ff';

  // Water mode: transparent, no chrome — just raw HUD content floating
  // Ice mode: dark background, border, drag handle — interactive panel
  const wrapperStyle: React.CSSProperties = {
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    background: isIce ? 'rgba(2, 8, 18, 0.92)' : 'transparent',
    border: isIce ? '1px solid rgba(224, 232, 255, 0.15)' : 'none',
    borderRadius: isIce ? 10 : 0,
    display: 'flex',
    flexDirection: 'column',
  };

  const contentStyle: React.CSSProperties = {
    flex: 1,
    overflow: 'auto',
    padding: isIce ? 8 : 4,
    // Hide scrollbar but keep scrollable
    scrollbarWidth: isIce ? 'thin' : 'none',
    // @ts-ignore
    WebkitAppRegion: 'no-drag',
  };

  // Chat panel is always interactive (never click-through) in both modes
  const isAlwaysInteractive = panelType === 'chat';

  // Water mode: temporarily disable click-through when mouse is over content so scrolling works
  // Chat panel skips this — it's never click-through
  const contentRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (isAlwaysInteractive) {
      // Chat is always interactive — ensure click-through is off
      window.atlas.setClickThrough(false);
      return;
    }
    if (mode !== 'water') return;
    const el = contentRef.current;
    if (!el) return;

    const onEnter = () => window.atlas.setClickThrough(false);
    const onLeave = () => window.atlas.setClickThrough(true);

    el.addEventListener('mouseenter', onEnter);
    el.addEventListener('mouseleave', onLeave);
    return () => {
      el.removeEventListener('mouseenter', onEnter);
      el.removeEventListener('mouseleave', onLeave);
    };
  }, [mode, isAlwaysInteractive]);

  // Voice transcript handler for chat
  const handleVoiceTranscript = useCallback(async (text: string) => {
    aiAddMessage('user', text);
    aiSetState('thinking');
    try {
      const response = await window.atlas.ai.send(text);
      aiAddMessage('atlas', response.text);
      // State transitions (thinking → speaking → idle) and audio playback
      // are handled by aiTtsReady or aiTtsFallback listeners — no manual timeout needed
    } catch {
      aiAddMessage('atlas', 'Something went wrong.');
      aiSetState('idle');
    }
  }, [aiAddMessage, aiSetState]);

  // HUD task visibility logic
  const activeTasks = tasks.filter((t) => t.isActive);
  const hasAnyHudFlag = activeTasks.some((t) => t.showInHud === true);
  const hudTasks = hasAnyHudFlag
    ? activeTasks.filter((t) => t.showInHud)
    : activeTasks.slice(0, 3);

  const [showTaskPicker, setShowTaskPicker] = useState(false);

  const toggleHudTask = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    if (!hasAnyHudFlag) {
      activeTasks.forEach((t, i) => {
        const shouldShow = i < 3;
        if (t.id === taskId) {
          updateTask({ ...t, showInHud: !shouldShow });
        } else {
          updateTask({ ...t, showInHud: shouldShow });
        }
      });
    } else {
      updateTask({ ...task, showInHud: !task.showInHud });
    }
  };

  // Resize handles for Ice mode (transparent frameless windows can't resize natively on Windows)
  // DRAG_HANDLE_H must clear the drag bar so resize zones don't block dragging
  const RESIZE_EDGE = 6;
  const DRAG_HANDLE_H = 20; // approx height of the drag handle bar
  const resizeHandleBase: React.CSSProperties = {
    position: 'absolute',
    // @ts-ignore
    WebkitAppRegion: 'no-drag',
    zIndex: 999,
  };
  const resizeHandles = isIce ? [
    // Top edge sits above the drag handle (very top strip only)
    { cursor: 'n-resize',  top: 0, left: RESIZE_EDGE * 2, right: RESIZE_EDGE * 2, height: RESIZE_EDGE },
    { cursor: 's-resize',  bottom: 0, left: RESIZE_EDGE, right: RESIZE_EDGE, height: RESIZE_EDGE },
    { cursor: 'w-resize',  top: DRAG_HANDLE_H, left: 0, bottom: RESIZE_EDGE, width: RESIZE_EDGE },
    { cursor: 'e-resize',  top: DRAG_HANDLE_H, right: 0, bottom: RESIZE_EDGE, width: RESIZE_EDGE },
    // Corner handles: top corners are small and only at the very edge
    { cursor: 'nw-resize', top: 0, left: 0, width: RESIZE_EDGE * 2, height: RESIZE_EDGE },
    { cursor: 'ne-resize', top: 0, right: 0, width: RESIZE_EDGE * 2, height: RESIZE_EDGE },
    { cursor: 'sw-resize', bottom: 0, left: 0, width: RESIZE_EDGE * 2, height: RESIZE_EDGE * 2 },
    { cursor: 'se-resize', bottom: 0, right: 0, width: RESIZE_EDGE * 2, height: RESIZE_EDGE * 2 },
  ] : [];

  const handleResizeMouseDown = useCallback((e: React.MouseEvent, cursor: string) => {
    e.preventDefault();
    e.stopPropagation();
    const startX = e.screenX;
    const startY = e.screenY;
    const startW = window.outerWidth;
    const startH = window.outerHeight;
    const startWinX = window.screenX;
    const startWinY = window.screenY;

    const resizeN = cursor.includes('n');
    const resizeS = cursor.includes('s');
    const resizeW = cursor.includes('w');
    const resizeE = cursor.includes('e');

    const onMouseMove = (ev: MouseEvent) => {
      const dx = ev.screenX - startX;
      const dy = ev.screenY - startY;
      let x = startWinX, y = startWinY, w = startW, h = startH;

      if (resizeE) w = Math.max(100, startW + dx);
      if (resizeS) h = Math.max(80, startH + dy);
      if (resizeW) { w = Math.max(100, startW - dx); x = startWinX + (startW - w); }
      if (resizeN) { h = Math.max(80, startH - dy); y = startWinY + (startH - h); }

      window.atlas.setWindowBounds?.({ x, y, width: w, height: h });
    };

    const onMouseUp = () => {
      document.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseup', onMouseUp);
    };

    document.addEventListener('mousemove', onMouseMove);
    document.addEventListener('mouseup', onMouseUp);
  }, []);

  return (
    <div style={{ ...wrapperStyle, position: 'relative' }}>
      {/* Resize handles — Ice mode only */}
      {resizeHandles.map((h, i) => (
        <div
          key={i}
          style={{ ...resizeHandleBase, ...h, cursor: h.cursor } as React.CSSProperties}
          onMouseDown={(e) => handleResizeMouseDown(e, h.cursor)}
        />
      ))}
      {/* Drag handle — Ice mode only (manual drag via IPC, -webkit-app-region unreliable on transparent windows) */}
      {isIce && (
        <div
          style={{
            padding: '6px 0',
            cursor: 'grab',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 3,
            userSelect: 'none',
            flexShrink: 0,
            position: 'relative',
            zIndex: 1000,
          }}
          onMouseDown={(e) => {
            e.preventDefault();
            const startX = e.screenX;
            const startY = e.screenY;
            const startWinX = window.screenX;
            const startWinY = window.screenY;
            const w = window.outerWidth;
            const h = window.outerHeight;

            const onMove = (ev: MouseEvent) => {
              const dx = ev.screenX - startX;
              const dy = ev.screenY - startY;
              window.atlas.setWindowBounds?.({ x: startWinX + dx, y: startWinY + dy, width: w, height: h });
            };
            const onUp = () => {
              document.removeEventListener('mousemove', onMove);
              document.removeEventListener('mouseup', onUp);
            };
            document.addEventListener('mousemove', onMove);
            document.addEventListener('mouseup', onUp);
          }}
        >
          <div style={{ width: 16, height: 1.5, background: 'rgba(0, 224, 255, 0.45)' }} />
          <div style={{ width: 3, height: 3, borderRadius: '50%', background: 'rgba(0, 224, 255, 0.5)' }} />
          <div style={{ width: 16, height: 1.5, background: 'rgba(0, 224, 255, 0.45)' }} />
        </div>
      )}

      <div ref={contentRef} className={isIce ? '' : 'water-scroll'} style={contentStyle}>
      {panelType === 'tasks' && (
        <HudFrame title="Active Tasks" accentColor={accent} variant="notch">
          {hudTasks.map((task) => (
            <TaskHudBadge key={task.id} task={task} isSelected={task.id === selectedTaskId} />
          ))}
          {hudTasks.length === 0 && (
            <div style={{ fontSize: 11, color: 'rgba(224, 232, 255, 0.3)', fontFamily: 'Consolas, monospace', padding: '8px 0' }}>
              No tasks in HUD view
            </div>
          )}
          <div style={{ position: 'relative', marginTop: 6 }}>
            <button
              onClick={() => setShowTaskPicker(!showTaskPicker)}
              style={{
                background: 'rgba(224, 232, 255, 0.06)',
                border: '1px solid rgba(224, 232, 255, 0.15)',
                borderRadius: 3,
                color: 'rgba(224, 232, 255, 0.5)',
                fontSize: 10,
                fontFamily: 'Consolas, monospace',
                letterSpacing: 1,
                padding: '4px 10px',
                cursor: 'pointer',
                textTransform: 'uppercase',
                width: '100%',
              }}
            >
              {showTaskPicker ? '× Close' : '+ Edit HUD Tasks'}
            </button>
            {showTaskPicker && (
              <div style={{
                position: 'absolute', top: '100%', left: 0, right: 0, marginTop: 4,
                background: 'rgba(0, 2, 6, 0.95)', border: '1px solid rgba(224, 232, 255, 0.15)',
                borderRadius: 4, padding: 6, zIndex: 100, maxHeight: 200, overflowY: 'auto',
              }}>
                {activeTasks.map((task) => {
                  const isInHud = hasAnyHudFlag ? task.showInHud === true : activeTasks.indexOf(task) < 3;
                  return (
                    <button key={task.id} onClick={() => toggleHudTask(task.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: 8, width: '100%', padding: '5px 8px',
                        background: isInHud ? 'rgba(224, 232, 255, 0.08)' : 'transparent',
                        border: 'none', borderRadius: 3, cursor: 'pointer', textAlign: 'left', marginBottom: 2,
                      }}
                    >
                      <div style={{
                        width: 14, height: 14, borderRadius: 2,
                        border: `1px solid ${isInHud ? accent : 'rgba(224, 232, 255, 0.2)'}`,
                        background: isInHud ? accent : 'transparent',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 10, color: '#000', fontWeight: 700, flexShrink: 0,
                      }}>
                        {isInHud ? '✓' : ''}
                      </div>
                      <div style={{ width: 8, height: 8, borderRadius: '50%', background: task.color, boxShadow: `0 0 4px ${task.color}`, flexShrink: 0 }} />
                      <span style={{ fontSize: 11, fontFamily: 'Consolas, monospace', color: isInHud ? '#d0d8e8' : 'rgba(224, 232, 255, 0.35)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {task.name}
                      </span>
                      {task.priority === 'hot' && (
                        <span style={{ fontSize: 9, color: 'var(--danger)', marginLeft: 'auto', flexShrink: 0 }}>HOT</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </HudFrame>
      )}

      {panelType === 'dailyHours' && (
        <HudFrame title="Daily Hours" accentColor={accent} variant="screen">
          <DailyHoursPanel />
        </HudFrame>
      )}

      {panelType === 'timer' && (
        <HudFrame title="Timer" accentColor={accent} variant="step">
          <PomodoroTimer />
        </HudFrame>
      )}

      {panelType === 'projects' && (
        <HudFrame title="Projects" accentColor={accent} variant="angular">
          <ProjectPanel />
        </HudFrame>
      )}

      {panelType === 'xpCircles' && (
        <HudFrame title="Task Performance" accentColor={accent} variant="open">
          <XpCircleGroup taskIds={hudTasks.map((t) => t.id)} />
        </HudFrame>
      )}

      {panelType === 'jarvis' && (
        <JarvisOrb state={aiState} size="auto" />
      )}

      {panelType === 'chat' && (
        <>
          <ChatPanel />
          <VoiceInput onTranscript={handleVoiceTranscript} />
        </>
      )}
      </div>
    </div>
  );
}
