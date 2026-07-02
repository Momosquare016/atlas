import React, { useState } from 'react';
import { HudMode } from '../../../shared/types';
import ModeIndicator from './ModeIndicator';
import DraggablePanel from './DraggablePanel';
import HudFrame from './HudFrame';
import XpCircleGroup from '../xp/XpCircleGroup';
import PomodoroTimer from '../timer/PomodoroTimer';
import TaskHudBadge from '../tasks/TaskHudBadge';
import BreakOverlay from '../timer/BreakOverlay';
import DailyHoursPanel from './DailyHoursPanel';
import { useTaskStore } from '../../stores/taskStore';
import { useTimerStore } from '../../stores/timerStore';
import { useSettingsStore } from '../../stores/settingsStore';

interface Props {
  mode: HudMode;
}

export default function HudOverlay({ mode }: Props) {
  const tasks = useTaskStore((s) => s.tasks);
  const selectedTaskId = useTaskStore((s) => s.selectedTaskId);
  const updateTask = useTaskStore((s) => s.updateTask);
  const timerPhase = useTimerStore((s) => s.phase);
  const settings = useSettingsStore((s) => s.settings);
  const [showTaskPicker, setShowTaskPicker] = useState(false);

  const activeTasks = tasks.filter((t) => t.isActive);

  // Tasks visible in HUD: those with showInHud === true, or if none have it set, default to first 3
  const hasAnyHudFlag = activeTasks.some((t) => t.showInHud === true);
  const hudTasks = hasAnyHudFlag
    ? activeTasks.filter((t) => t.showInHud)
    : activeTasks.slice(0, 3);

  const isIce = mode === 'ice';
  const accent = isIce ? '#d0d8f0' : '#e0e8ff';
  const vis = settings?.hudVisibility ?? { tasks: true, timer: true, xpCircles: true, projects: true, chat: true, jarvis: true };

  const toggleHudTask = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    // If no tasks have showInHud set yet, initialize all active tasks
    if (!hasAnyHudFlag) {
      // Set the first 3 as showInHud=true, rest as false, then toggle the clicked one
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

  return (
    <>
      <BreakOverlay phase={timerPhase} />
      <div className="hud-overlay" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 1 }}>
        <ModeIndicator mode={mode} />
      </div>

      {/* Tasks Panel — LEFT side, top */}
      {vis.tasks && (
        <DraggablePanel
          layoutKey="tasks"
          isIce={isIce}
          defaultPos={{ x: 15, y: 35 }}
          minWidth={280}
          minHeight={100}
        >
          <HudFrame title="Active Tasks" accentColor={accent} variant="notch">
            {hudTasks.map((task) => (
              <TaskHudBadge key={task.id} task={task} isSelected={task.id === selectedTaskId} />
            ))}
            {hudTasks.length === 0 && (
              <div style={{ fontSize: 11, color: 'rgba(224, 232, 255, 0.3)', fontFamily: 'Consolas, monospace', padding: '8px 0' }}>
                No tasks in HUD view
              </div>
            )}

            {/* Add/Remove button */}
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

              {/* Task picker dropdown */}
              {showTaskPicker && (
                <div style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: 4,
                  background: 'rgba(0, 2, 6, 0.95)',
                  border: '1px solid rgba(224, 232, 255, 0.15)',
                  borderRadius: 4,
                  padding: 6,
                  zIndex: 100,
                  maxHeight: 200,
                  overflowY: 'auto',
                }}>
                  {activeTasks.length === 0 && (
                    <div style={{ fontSize: 10, color: 'rgba(224, 232, 255, 0.3)', fontFamily: 'Consolas, monospace', padding: 4 }}>
                      No active tasks
                    </div>
                  )}
                  {activeTasks.map((task) => {
                    const isInHud = hasAnyHudFlag
                      ? task.showInHud === true
                      : activeTasks.indexOf(task) < 3;
                    return (
                      <button
                        key={task.id}
                        onClick={() => toggleHudTask(task.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          width: '100%',
                          padding: '5px 8px',
                          background: isInHud ? 'rgba(224, 232, 255, 0.08)' : 'transparent',
                          border: 'none',
                          borderRadius: 3,
                          cursor: 'pointer',
                          textAlign: 'left',
                          marginBottom: 2,
                        }}
                      >
                        <div style={{
                          width: 14,
                          height: 14,
                          borderRadius: 2,
                          border: `1px solid ${isInHud ? accent : 'rgba(224, 232, 255, 0.2)'}`,
                          background: isInHud ? accent : 'transparent',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 10,
                          color: '#000',
                          fontWeight: 700,
                          flexShrink: 0,
                        }}>
                          {isInHud ? '✓' : ''}
                        </div>
                        <div
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            background: task.color,
                            boxShadow: `0 0 4px ${task.color}`,
                            flexShrink: 0,
                          }}
                        />
                        <span style={{
                          fontSize: 11,
                          fontFamily: 'Consolas, monospace',
                          color: isInHud ? '#d0d8e8' : 'rgba(224, 232, 255, 0.35)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}>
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
        </DraggablePanel>
      )}

      {/* Daily Hours Panel */}
      {vis.dailyHours && (
        <DraggablePanel
          layoutKey="dailyHours"
          isIce={isIce}
          defaultPos={{ x: 15, y: 230 }}
          minWidth={140}
          minHeight={120}
        >
          <HudFrame title="Daily Hours" accentColor={accent} variant="screen">
            <DailyHoursPanel />
          </HudFrame>
        </DraggablePanel>
      )}

      {/* Timer Panel — LEFT side, middle */}
      {vis.timer && (
        <DraggablePanel
          layoutKey="timer"
          isIce={isIce}
          defaultPos={{ x: 15, y: 415 }}
          minWidth={200}
          minHeight={200}
        >
          <HudFrame title="Timer" accentColor={accent} variant="step">
            <PomodoroTimer />
          </HudFrame>
        </DraggablePanel>
      )}

      {/* XP Circles Panel — bottom center */}
      {vis.xpCircles && (
        <DraggablePanel
          layoutKey="xpCircles"
          isIce={isIce}
          defaultPos={{ x: 1260, y: 390 }}
          minWidth={280}
          minHeight={120}
        >
          <HudFrame title="Task Performance" accentColor={accent} variant="open">
            <XpCircleGroup taskIds={hudTasks.map((t) => t.id)} />
          </HudFrame>
        </DraggablePanel>
      )}
    </>
  );
}
