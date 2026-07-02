import React, { useState } from 'react';
import { Project, Priority, TrackingScope } from '../../../shared/types';
import { useProjectStore } from '../../stores/projectStore';

const COLORS = ['#e0e8ff', '#ff2244', '#e0e8ff', '#FFD700', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

interface Props {
  project: Project | null;  // null = create mode
  onClose: () => void;
}

export default function ProjectForm({ project, onClose }: Props) {
  const createProject = useProjectStore((s) => s.createProject);
  const updateProject = useProjectStore((s) => s.updateProject);

  const [name, setName] = useState(project?.name || '');
  const [color, setColor] = useState(project?.color || COLORS[0]);
  const [priority, setPriority] = useState<Priority>(project?.priority || 'medium');
  const [scopes, setScopes] = useState<TrackingScope[]>(project?.trackingScopes || ['daily']);
  const [dailyGoal, setDailyGoal] = useState(project?.dailyHourGoal?.toString() || '');
  const [weeklyGoal, setWeeklyGoal] = useState(project?.weeklyHourGoal?.toString() || '');
  const [monthlyGoal, setMonthlyGoal] = useState(project?.monthlyHourGoal?.toString() || '');

  const toggleScope = (scope: TrackingScope) => {
    setScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const handleSubmit = async () => {
    if (!name.trim() || scopes.length === 0) return;

    const data = {
      name: name.trim(),
      color,
      priority,
      trackingScopes: scopes,
      dailyHourGoal: scopes.includes('daily') ? parseFloat(dailyGoal) || 0 : 0,
      weeklyHourGoal: scopes.includes('weekly') ? parseFloat(weeklyGoal) || 0 : 0,
      monthlyHourGoal: scopes.includes('monthly') ? parseFloat(monthlyGoal) || 0 : 0,
    };

    if (project) {
      await updateProject({ ...project, ...data });
    } else {
      await createProject(data);
    }
    onClose();
  };

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '6px 8px',
    background: 'rgba(255,255,255,0.06)',
    border: '1px solid rgba(255,255,255,0.15)',
    borderRadius: 6,
    color: '#fff',
    fontSize: 12,
    outline: 'none',
    boxSizing: 'border-box',
  };

  const labelStyle: React.CSSProperties = {
    fontSize: 10,
    opacity: 0.6,
    marginBottom: 3,
    display: 'block',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  };

  return (
    <div
      className="modal-overlay"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '100vw',
        height: '100vh',
        background: 'rgba(0,0,0,0.7)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 9999,
      }}
      onClick={onClose}
    >
      <div
        className="modal animate-slide-up"
        style={{
          background: '#1a2a4a',
          borderRadius: 12,
          padding: 20,
          width: 360,
          maxHeight: '80vh',
          overflowY: 'auto',
          border: '1px solid rgba(0,112,243,0.3)',
          boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ fontSize: 14, fontWeight: 600, marginBottom: 14 }}>
          {project ? 'Edit Project' : 'New Project'}
        </div>

        {/* Name */}
        <div style={{ marginBottom: 10 }}>
          <label style={labelStyle}>Name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name"
            style={inputStyle}
            autoFocus
          />
        </div>

        {/* Color */}
        <div style={{ marginBottom: 10 }}>
          <label style={labelStyle}>Color</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {COLORS.map((c) => (
              <div
                key={c}
                onClick={() => setColor(c)}
                style={{
                  width: 20,
                  height: 20,
                  borderRadius: '50%',
                  background: c,
                  cursor: 'pointer',
                  border: c === color ? '2px solid #fff' : '2px solid transparent',
                  transition: 'border-color 0.15s',
                }}
              />
            ))}
          </div>
        </div>

        {/* Priority */}
        <div style={{ marginBottom: 10 }}>
          <label style={labelStyle}>Priority</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['low', 'medium', 'hot'] as Priority[]).map((p) => (
              <button
                key={p}
                onClick={() => setPriority(p)}
                style={{
                  flex: 1,
                  padding: '4px 0',
                  fontSize: 11,
                  fontWeight: p === priority ? 700 : 400,
                  background: p === priority ? 'rgba(0,112,243,0.2)' : 'rgba(255,255,255,0.04)',
                  border: p === priority ? '1px solid rgba(0,112,243,0.4)' : '1px solid rgba(255,255,255,0.1)',
                  color: p === 'hot' && p === priority ? '#ef4444' : '#fff',
                  borderRadius: 6,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        {/* Tracking Scopes */}
        <div style={{ marginBottom: 10 }}>
          <label style={labelStyle}>Track Hours By</label>
          <div style={{ display: 'flex', gap: 6 }}>
            {(['daily', 'weekly', 'monthly'] as TrackingScope[]).map((scope) => (
              <button
                key={scope}
                onClick={() => toggleScope(scope)}
                style={{
                  flex: 1,
                  padding: '4px 0',
                  fontSize: 11,
                  fontWeight: scopes.includes(scope) ? 700 : 400,
                  background: scopes.includes(scope) ? 'rgba(34,197,94,0.15)' : 'rgba(255,255,255,0.04)',
                  border: scopes.includes(scope) ? '1px solid rgba(34,197,94,0.3)' : '1px solid rgba(255,255,255,0.1)',
                  color: '#fff',
                  borderRadius: 6,
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {scope}
              </button>
            ))}
          </div>
        </div>

        {/* Hour Goals - only show for selected scopes */}
        {scopes.includes('daily') && (
          <div style={{ marginBottom: 8 }}>
            <label style={labelStyle}>Daily Goal (hours)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={dailyGoal}
              onChange={(e) => setDailyGoal(e.target.value)}
              placeholder="e.g. 2"
              style={inputStyle}
            />
          </div>
        )}
        {scopes.includes('weekly') && (
          <div style={{ marginBottom: 8 }}>
            <label style={labelStyle}>Weekly Goal (hours)</label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={weeklyGoal}
              onChange={(e) => setWeeklyGoal(e.target.value)}
              placeholder="e.g. 10"
              style={inputStyle}
            />
          </div>
        )}
        {scopes.includes('monthly') && (
          <div style={{ marginBottom: 8 }}>
            <label style={labelStyle}>Monthly Goal (hours)</label>
            <input
              type="number"
              step="1"
              min="0"
              value={monthlyGoal}
              onChange={(e) => setMonthlyGoal(e.target.value)}
              placeholder="e.g. 40"
              style={inputStyle}
            />
          </div>
        )}

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, marginTop: 14, justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(255,255,255,0.08)',
              border: 'none',
              color: '#fff',
              borderRadius: 6,
              padding: '6px 16px',
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={!name.trim() || scopes.length === 0}
            style={{
              background: 'rgba(0,112,243,0.3)',
              border: '1px solid rgba(0,112,243,0.4)',
              color: '#60a5fa',
              borderRadius: 6,
              padding: '6px 16px',
              cursor: 'pointer',
              fontSize: 12,
              fontWeight: 600,
              opacity: !name.trim() || scopes.length === 0 ? 0.4 : 1,
            }}
          >
            {project ? 'Update' : 'Create'}
          </button>
        </div>
      </div>
    </div>
  );
}
