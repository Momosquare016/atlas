import React, { useState, useEffect } from 'react';
import { Task, Priority, Project } from '../../../shared/types';
import { useProjectStore } from '../../stores/projectStore';

interface Props {
  task?: Task | null;
  onSave: (data: { name: string; priority: Priority; color: string; isRepetitive?: boolean; projectId?: string }) => void;
  onCancel: () => void;
}

const COLORS = ['#e0e8ff', '#ff2244', '#e0e8ff', '#FFD700', '#9C27B0', '#FF8C00', '#06b6d4', '#ec4899'];

export default function TaskForm({ task, onSave, onCancel }: Props) {
  const [name, setName] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [color, setColor] = useState('#e0e8ff');
  const [isRepetitive, setIsRepetitive] = useState(false);
  const [projectId, setProjectId] = useState<string | undefined>(undefined);

  const projects = useProjectStore((s) => s.projects);
  const loadProjects = useProjectStore((s) => s.loadProjects);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (task) {
      setName(task.name);
      setPriority(task.priority);
      setColor(task.color);
      setIsRepetitive(task.isRepetitive ?? false);
      setProjectId(task.projectId);
    }
  }, [task]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({ name: name.trim(), priority, color, isRepetitive, projectId });
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <h2>{task ? 'Edit Task' : 'New Task'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Task Name</label>
            <input
              className="form-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter task name..."
              autoFocus
            />
          </div>

          <div className="form-group">
            <label className="form-label">Priority</label>
            <div className="priority-selector">
              {(['hot', 'medium', 'low'] as Priority[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`priority-option ${priority === p ? `selected ${p}` : ''}`}
                  onClick={() => setPriority(p)}
                >
                  {p.charAt(0).toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Color</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  style={{
                    width: 28,
                    height: 28,
                    borderRadius: '50%',
                    background: c,
                    border: color === c ? '2px solid white' : '2px solid transparent',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </div>
          </div>

          {/* Project selector */}
          <div className="form-group">
            <label className="form-label">Project (optional)</label>
            <select
              className="form-input"
              value={projectId || ''}
              onChange={(e) => setProjectId(e.target.value || undefined)}
              style={{ cursor: 'pointer' }}
            >
              <option value="">No project</option>
              {projects.filter((p) => p.isActive).map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 4 }}>
              Hours logged to this task will also count toward the selected project
            </div>
          </div>

          <div className="form-group">
            <div
              onClick={() => setIsRepetitive(!isRepetitive)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '10px 14px',
                background: isRepetitive ? 'rgba(224, 232, 255, 0.06)' : 'rgba(0, 0, 0, 0.15)',
                border: `1px solid ${isRepetitive ? 'rgba(224, 232, 255, 0.2)' : 'rgba(255,255,255,0.05)'}`,
                borderRadius: 4,
                cursor: 'pointer',
              }}
            >
              <div>
                <div style={{ fontSize: 13, fontWeight: 500, color: isRepetitive ? 'var(--primary)' : 'var(--text-muted)' }}>
                  Repetitive Task
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
                  Track completion times for planning (e.g. attendance, sales mails)
                </div>
              </div>
              <div style={{
                width: 36,
                height: 20,
                borderRadius: 10,
                background: isRepetitive ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                position: 'relative',
                transition: 'background 0.2s',
                flexShrink: 0,
                marginLeft: 12,
              }}>
                <div style={{
                  width: 14,
                  height: 14,
                  borderRadius: '50%',
                  background: isRepetitive ? '#000' : '#555',
                  position: 'absolute',
                  top: 3,
                  left: isRepetitive ? 19 : 3,
                  transition: 'left 0.2s',
                }} />
              </div>
            </div>
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {task ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
