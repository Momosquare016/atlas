import React, { useEffect, useState } from 'react';
import { Project, Priority, TrackingScope } from '../../../shared/types';
import { useProjectStore } from '../../stores/projectStore';

const COLORS = ['#e0e8ff', '#ff2244', '#e0e8ff', '#FFD700', '#9C27B0', '#FF8C00', '#06b6d4', '#ec4899'];

interface ProjectSettingsFormProps {
  project?: Project | null;
  onSave: (data: Omit<Project, 'id' | 'createdAt' | 'isActive'>) => void;
  onCancel: () => void;
}

function ProjectSettingsForm({ project, onSave, onCancel }: ProjectSettingsFormProps) {
  const [name, setName] = useState(project?.name || '');
  const [color, setColor] = useState(project?.color || COLORS[0]);
  const [priority, setPriority] = useState<Priority>(project?.priority || 'medium');
  const [scopes, setScopes] = useState<TrackingScope[]>(project?.trackingScopes || ['daily']);
  const [dailyGoal, setDailyGoal] = useState(project?.dailyHourGoal || 0);
  const [weeklyGoal, setWeeklyGoal] = useState(project?.weeklyHourGoal || 0);
  const [monthlyGoal, setMonthlyGoal] = useState(project?.monthlyHourGoal || 0);

  const toggleScope = (scope: TrackingScope) => {
    setScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || scopes.length === 0) return;
    onSave({
      name: name.trim(),
      color,
      priority,
      trackingScopes: scopes,
      dailyHourGoal: scopes.includes('daily') ? dailyGoal : 0,
      weeklyHourGoal: scopes.includes('weekly') ? weeklyGoal : 0,
      monthlyHourGoal: scopes.includes('monthly') ? monthlyGoal : 0,
    });
  };

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal animate-slide-up" onClick={(e) => e.stopPropagation()}>
        <h2>{project ? 'Edit Project' : 'New Project'}</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Project Name</label>
            <input
              className="form-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter project name..."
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

          <div className="form-group">
            <label className="form-label">Track Hours By</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {(['daily', 'weekly', 'monthly'] as TrackingScope[]).map((scope) => (
                <button
                  key={scope}
                  type="button"
                  className={`priority-option ${scopes.includes(scope) ? 'selected medium' : ''}`}
                  onClick={() => toggleScope(scope)}
                  style={{ flex: 1, textTransform: 'capitalize' }}
                >
                  {scope}
                </button>
              ))}
            </div>
          </div>

          <div className="form-row">
            {scopes.includes('daily') && (
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Daily Goal (hours)</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  max="24"
                  step="0.5"
                  value={dailyGoal}
                  onChange={(e) => setDailyGoal(Number(e.target.value))}
                />
              </div>
            )}
            {scopes.includes('weekly') && (
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Weekly Goal (hours)</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  max="168"
                  step="1"
                  value={weeklyGoal}
                  onChange={(e) => setWeeklyGoal(Number(e.target.value))}
                />
              </div>
            )}
            {scopes.includes('monthly') && (
              <div className="form-group" style={{ flex: 1 }}>
                <label className="form-label">Monthly Goal (hours)</label>
                <input
                  className="form-input"
                  type="number"
                  min="0"
                  max="744"
                  step="1"
                  value={monthlyGoal}
                  onChange={(e) => setMonthlyGoal(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="btn btn-ghost" onClick={onCancel}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={!name.trim() || scopes.length === 0}>
              {project ? 'Save Changes' : 'Create Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ProjectSettingsCard({ project, onEdit, onDelete }: { project: Project; onEdit: (p: Project) => void; onDelete: (id: string) => void }) {
  return (
    <div className={`task-card priority-${project.priority}`}>
      <div className="task-color-dot" style={{ background: project.color }} />
      <div className="task-info">
        <div className="task-name">{project.name}</div>
        <div className="task-meta">
          {project.trackingScopes.join(' + ')} tracking
          {project.trackingScopes.includes('daily') && ` | ${project.dailyHourGoal}h/day`}
          {project.trackingScopes.includes('weekly') && ` | ${project.weeklyHourGoal}h/week`}
          {project.trackingScopes.includes('monthly') && ` | ${project.monthlyHourGoal}h/month`}
          {' | '}{project.priority} priority
        </div>
      </div>
      <div className="task-actions">
        <button className="task-action-btn" onClick={() => onEdit(project)} title="Edit">
          &#9998;
        </button>
        <button className="task-action-btn delete" onClick={() => onDelete(project.id)} title="Delete">
          &#10005;
        </button>
      </div>
    </div>
  );
}

export default function ProjectList() {
  const { projects, loadProjects, createProject, updateProject, deleteProject } = useProjectStore();
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleSave = async (data: Omit<Project, 'id' | 'createdAt' | 'isActive'>) => {
    if (editingProject) {
      await updateProject({ ...editingProject, ...data });
    } else {
      await createProject(data);
    }
    setShowForm(false);
    setEditingProject(null);
  };

  const handleEdit = (project: Project) => {
    setEditingProject(project);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    await deleteProject(id);
  };

  return (
    <div className="settings-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <h2>Projects</h2>
        <button className="btn btn-primary" onClick={() => { setEditingProject(null); setShowForm(true); }}>
          + New Project
        </button>
      </div>

      {projects.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-dim)' }}>
          No projects yet. Create one to get started!
        </div>
      ) : (
        <div className="task-list">
          {projects.map((project) => (
            <ProjectSettingsCard
              key={project.id}
              project={project}
              onEdit={handleEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}

      {showForm && (
        <ProjectSettingsForm
          project={editingProject}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditingProject(null); }}
        />
      )}
    </div>
  );
}
