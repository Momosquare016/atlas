import React from 'react';
import { Task } from '../../../shared/types';
import { useProjectStore } from '../../stores/projectStore';

interface Props {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
}

export default function TaskCard({ task, onEdit, onDelete }: Props) {
  const projects = useProjectStore((s) => s.projects);
  const linkedProject = task.projectId ? projects.find((p) => p.id === task.projectId) : null;

  return (
    <div className={`task-card priority-${task.priority}`}>
      <div className="task-color-dot" style={{ background: task.color }} />
      <div className="task-info">
        <div className="task-name">{task.name}</div>
        <div className="task-meta">
          {task.priority} priority
          {linkedProject && (
            <span style={{ color: linkedProject.color, marginLeft: 6, fontWeight: 600 }}>
              | {linkedProject.name}
            </span>
          )}
        </div>
      </div>
      <div className="task-actions">
        <button className="task-action-btn" onClick={() => onEdit(task)} title="Edit">
          ✎
        </button>
        <button className="task-action-btn delete" onClick={() => onDelete(task.id)} title="Delete">
          ✕
        </button>
      </div>
    </div>
  );
}
