import React from 'react';
import { Task } from '../../../shared/types';

interface Props {
  task: Task;
  isSelected: boolean;
}

export default function TaskHudBadge({ task, isSelected }: Props) {
  return (
    <div
      className={`task-hud-badge priority-${task.priority}`}
      style={{
        borderColor: isSelected ? 'var(--primary)' : undefined,
        background: isSelected ? 'rgba(224, 232, 255, 0.1)' : 'rgba(0, 2, 4, 0.6)',
      }}
    >
      <div
        className="task-color-dot"
        style={{ background: task.color, boxShadow: `0 0 4px ${task.color}` }}
      />
      <span style={{ fontSize: 12, fontWeight: isSelected ? 600 : 400, textShadow: '0 0 6px rgba(0,0,0,1)' }}>
        {task.name}
      </span>
      {task.priority === 'hot' && (
        <span style={{ fontSize: 10, color: 'var(--danger)', textShadow: '0 0 6px rgba(0,0,0,1)' }}>HOT</span>
      )}
    </div>
  );
}
