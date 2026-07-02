import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useProjectStore } from '../../stores/projectStore';
import { Project, ProjectTimeLog } from '../../../shared/types';
import ProjectForm from './ProjectForm';

function getWeekDates(): string[] {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const dates: string[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - dayOfWeek + i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

function getMonthDates(): string[] {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const dates: string[] = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  for (let i = 1; i <= daysInMonth; i++) {
    const d = new Date(year, month, i);
    dates.push(d.toISOString().split('T')[0]);
  }
  return dates;
}

function sumHours(logs: ProjectTimeLog[], dates: string[]): number {
  return logs
    .filter((l) => dates.includes(l.date))
    .reduce((sum, l) => sum + l.hoursLogged, 0);
}

// Mini HUD circle for the bar+circle combo
function MiniCircle({ pct, color, size = 44 }: { pct: number; color: string; size?: number }) {
  const center = size / 2;
  const r = center - 5;
  const circ = 2 * Math.PI * r;
  const tickCount = 24;

  return (
    <svg width={size} height={size} style={{ flexShrink: 0, filter: `drop-shadow(0 0 4px ${color}44)` }}>
      {/* Tick ring */}
      {Array.from({ length: tickCount }, (_, i) => {
        const angle = (i / tickCount) * 360;
        const rad = (angle - 90) * (Math.PI / 180);
        const filled = i / tickCount <= pct;
        return (
          <line
            key={i}
            x1={center + Math.cos(rad) * (r - 2)}
            y1={center + Math.sin(rad) * (r - 2)}
            x2={center + Math.cos(rad) * (r + 1)}
            y2={center + Math.sin(rad) * (r + 1)}
            stroke={filled ? color : 'rgba(224,232,255,0.1)'}
            strokeWidth={i % 6 === 0 ? 1.5 : 0.8}
            opacity={filled ? 1 : 0.4}
          />
        );
      })}
      {/* Background ring */}
      <circle cx={center} cy={center} r={r - 4} fill="none" stroke="rgba(224,232,255,0.06)" strokeWidth={3} />
      {/* Progress ring */}
      <motion.circle
        cx={center} cy={center} r={r - 4}
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeDasharray={2 * Math.PI * (r - 4)}
        style={{ transform: 'rotate(-90deg)', transformOrigin: 'center' }}
        initial={{ strokeDashoffset: 2 * Math.PI * (r - 4) }}
        animate={{ strokeDashoffset: 2 * Math.PI * (r - 4) * (1 - pct) }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
      />
      {/* Center fill */}
      <circle cx={center} cy={center} r={r - 8} fill="rgba(0, 2, 4, 0.9)" />
      {/* Percentage text */}
      <text
        x={center}
        y={center + 1}
        textAnchor="middle"
        dominantBaseline="central"
        fill={color}
        fontSize={10}
        fontWeight={700}
        fontFamily="Consolas, monospace"
      >
        {Math.round(pct * 100)}%
      </text>
    </svg>
  );
}

// Segmented HUD progress bar
function HudProgressBar({ pct, color, label, current, goal }: {
  pct: number;
  color: string;
  label: string;
  current: number;
  goal: number;
}) {
  const segmentCount = 20;
  const filledSegments = Math.round(pct * segmentCount);

  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'baseline',
        marginBottom: 1,
      }}>
        <span style={{
          fontSize: 8,
          fontFamily: 'Consolas, monospace',
          color: 'rgba(224,232,255,0.5)',
          letterSpacing: 1,
          textTransform: 'uppercase',
          textShadow: '0 0 6px rgba(0,0,0,1)',
        }}>
          {label}
        </span>
        <span style={{
          fontSize: 9,
          fontFamily: 'Consolas, monospace',
          color: pct >= 1 ? '#e0e8ff' : 'rgba(224,232,255,0.6)',
          textShadow: '0 0 6px rgba(0,0,0,1)',
        }}>
          {current.toFixed(1)}h / {goal}h
        </span>
      </div>
      {/* Segmented bar */}
      <div style={{
        display: 'flex',
        gap: 1,
        height: 7,
        padding: '1px 3px',
        background: 'rgba(224,232,255,0.03)',
        border: '1px solid rgba(224,232,255,0.1)',
        borderRadius: 2,
      }}>
        {Array.from({ length: segmentCount }, (_, i) => (
          <div
            key={i}
            style={{
              flex: 1,
              height: '100%',
              background: i < filledSegments
                ? (pct >= 1 ? '#e0e8ff' : color)
                : 'rgba(224,232,255,0.06)',
              borderRadius: 1,
              transition: 'background 0.3s ease',
              boxShadow: i < filledSegments ? `0 0 4px ${color}44` : 'none',
            }}
          />
        ))}
      </div>
    </div>
  );
}

interface ProjectHudCardProps {
  project: Project;
  logs: ProjectTimeLog[];
  onEdit: (project: Project) => void;
  onDelete: (id: string) => void;
  onLogHours: (id: string) => void;
}

function ProjectHudCard({ project, logs, onEdit, onDelete, onLogHours }: ProjectHudCardProps) {
  const today = new Date().toISOString().split('T')[0];
  const weekDates = useMemo(() => getWeekDates(), []);
  const monthDates = useMemo(() => getMonthDates(), []);

  const dailyHours = sumHours(logs, [today]);
  const weeklyHours = sumHours(logs, weekDates);
  const monthlyHours = sumHours(logs, monthDates);

  const scopes = project.trackingScopes;
  const color = project.color || '#e0e8ff';

  // Pick the "primary" scope for the circle
  let primaryPct = 0;
  if (scopes.includes('weekly') && project.weeklyHourGoal > 0) {
    primaryPct = Math.min(weeklyHours / project.weeklyHourGoal, 1);
  } else if (scopes.includes('daily') && project.dailyHourGoal > 0) {
    primaryPct = Math.min(dailyHours / project.dailyHourGoal, 1);
  } else if (scopes.includes('monthly') && project.monthlyHourGoal > 0) {
    primaryPct = Math.min(monthlyHours / project.monthlyHourGoal, 1);
  }

  return (
    <div style={{
      background: 'rgba(0, 2, 4, 0.65)',
      border: '1px solid rgba(224,232,255,0.1)',
      borderLeft: `2px solid ${color}`,
      borderRadius: 2,
      padding: '5px 8px',
      marginBottom: 4,
    }}>
      {/* Header row */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 4,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            fontSize: 12,
            fontWeight: 700,
            fontFamily: 'Consolas, monospace',
            color: '#e0e8ff',
            letterSpacing: 1,
            textShadow: '0 0 8px rgba(0,0,0,1)',
          }}>
            {project.name.toUpperCase()}
          </span>
          {project.priority === 'hot' && (
            <span style={{
              fontSize: 8,
              color: '#ff2244',
              fontWeight: 700,
              fontFamily: 'Consolas, monospace',
              border: '1px solid rgba(255,34,68,0.3)',
              padding: '1px 4px',
              borderRadius: 2,
            }}>
              HOT
            </span>
          )}
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            onClick={() => onLogHours(project.id)}
            style={{
              background: 'rgba(224,232,255,0.1)',
              border: '1px solid rgba(224,232,255,0.2)',
              color: '#e0e8ff',
              borderRadius: 2,
              padding: '2px 8px',
              cursor: 'pointer',
              fontSize: 10,
              fontWeight: 600,
              fontFamily: 'Consolas, monospace',
            }}
          >
            +LOG
          </button>
          <button
            onClick={() => onEdit(project)}
            style={{ background: 'none', border: 'none', color: 'rgba(224,232,255,0.3)', cursor: 'pointer', fontSize: 12, padding: '0 3px' }}
          >
            &#9998;
          </button>
          <button
            onClick={() => onDelete(project.id)}
            style={{ background: 'none', border: 'none', color: 'rgba(255,34,68,0.3)', cursor: 'pointer', fontSize: 12, padding: '0 3px' }}
          >
            &#10005;
          </button>
        </div>
      </div>

      {/* Circle + bars row */}
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <MiniCircle pct={primaryPct} color={color} size={38} />
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
          {scopes.includes('daily') && project.dailyHourGoal > 0 && (
            <HudProgressBar
              pct={project.dailyHourGoal > 0 ? Math.min(dailyHours / project.dailyHourGoal, 1) : 0}
              color={color}
              label="DAILY"
              current={dailyHours}
              goal={project.dailyHourGoal}
            />
          )}
          {scopes.includes('weekly') && project.weeklyHourGoal > 0 && (
            <HudProgressBar
              pct={project.weeklyHourGoal > 0 ? Math.min(weeklyHours / project.weeklyHourGoal, 1) : 0}
              color={color}
              label="WEEKLY"
              current={weeklyHours}
              goal={project.weeklyHourGoal}
            />
          )}
          {scopes.includes('monthly') && project.monthlyHourGoal > 0 && (
            <HudProgressBar
              pct={project.monthlyHourGoal > 0 ? Math.min(monthlyHours / project.monthlyHourGoal, 1) : 0}
              color={color}
              label="MONTHLY"
              current={monthlyHours}
              goal={project.monthlyHourGoal}
            />
          )}
        </div>
      </div>
    </div>
  );
}

interface LogModalProps {
  projectName: string;
  onSubmit: (hours: number) => void;
  onClose: () => void;
}

function LogHoursModal({ projectName, onSubmit, onClose }: LogModalProps) {
  const [hours, setHours] = useState('');

  return (
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0, width: '100vw', height: '100vh',
        background: 'rgba(0,0,0,0.8)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        zIndex: 9999,
      }}
      onClick={onClose}
    >
      <div
        style={{
          background: '#000a0c',
          borderRadius: 4,
          padding: 20,
          minWidth: 280,
          border: '1px solid rgba(224,232,255,0.2)',
          boxShadow: '0 0 30px rgba(224,232,255,0.1)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{
          fontSize: 12,
          fontWeight: 600,
          fontFamily: 'Consolas, monospace',
          color: '#e0e8ff',
          marginBottom: 12,
          letterSpacing: 1,
        }}>
          LOG HOURS — {projectName.toUpperCase()}
        </div>
        <input
          type="number"
          step="0.25"
          min="0"
          placeholder="Hours (e.g. 1.5)"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hours) onSubmit(parseFloat(hours));
            else if (e.key === 'Escape') onClose();
          }}
          style={{
            width: '100%',
            padding: '8px 10px',
            background: 'rgba(224,232,255,0.04)',
            border: '1px solid rgba(224,232,255,0.15)',
            borderRadius: 2,
            color: '#d0d8e8',
            fontSize: 14,
            fontFamily: 'Consolas, monospace',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
        <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-end' }}>
          <button
            onClick={onClose}
            style={{
              background: 'rgba(224,232,255,0.06)',
              border: '1px solid rgba(224,232,255,0.1)',
              color: '#7a8298',
              borderRadius: 2,
              padding: '6px 14px',
              cursor: 'pointer',
              fontSize: 11,
              fontFamily: 'Consolas, monospace',
            }}
          >
            CANCEL
          </button>
          <button
            onClick={() => hours && onSubmit(parseFloat(hours))}
            disabled={!hours || parseFloat(hours) <= 0}
            style={{
              background: 'rgba(224,232,255,0.15)',
              border: '1px solid rgba(224,232,255,0.3)',
              color: '#e0e8ff',
              borderRadius: 2,
              padding: '6px 14px',
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: 600,
              fontFamily: 'Consolas, monospace',
            }}
          >
            LOG
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ProjectPanel() {
  const projects = useProjectStore((s) => s.projects);
  const timeLogs = useProjectStore((s) => s.timeLogs);
  const loadProjects = useProjectStore((s) => s.loadProjects);
  const loadAllLogs = useProjectStore((s) => s.loadAllLogs);
  const deleteProject = useProjectStore((s) => s.deleteProject);
  const logHours = useProjectStore((s) => s.logHours);

  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [loggingProjectId, setLoggingProjectId] = useState<string | null>(null);

  useEffect(() => {
    loadProjects().then(() => loadAllLogs());
  }, [loadProjects, loadAllLogs]);

  useEffect(() => {
    if (projects.length > 0) loadAllLogs();
  }, [projects, loadAllLogs]);

  const activeProjects = projects.filter((p) => p.isActive);
  const loggingProject = activeProjects.find((p) => p.id === loggingProjectId);

  const handleLogSubmit = async (hours: number) => {
    if (loggingProjectId && hours > 0) {
      await logHours(loggingProjectId, hours);
      setLoggingProjectId(null);
    }
  };

  if (activeProjects.length === 0 && !showForm) {
    return (
      <div style={{ textAlign: 'center', padding: '16px 12px' }}>
        <div style={{ fontSize: 10, fontFamily: 'Consolas, monospace', color: 'rgba(224,232,255,0.3)', marginBottom: 8 }}>
          NO ACTIVE PROJECTS
        </div>
        <button
          onClick={() => setShowForm(true)}
          style={{
            background: 'rgba(224,232,255,0.1)',
            border: '1px solid rgba(224,232,255,0.2)',
            color: '#e0e8ff',
            borderRadius: 2,
            padding: '6px 16px',
            cursor: 'pointer',
            fontSize: 11,
            fontWeight: 600,
            fontFamily: 'Consolas, monospace',
            letterSpacing: 1,
          }}
        >
          + NEW PROJECT
        </button>
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', minHeight: 40 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 3 }}>
        <button
          onClick={() => { setShowForm(true); setEditingProject(null); }}
          style={{
            background: 'none',
            border: '1px solid rgba(224,232,255,0.15)',
            color: '#e0e8ff',
            cursor: 'pointer',
            fontSize: 14,
            fontWeight: 700,
            lineHeight: 1,
            padding: '2px 8px',
            borderRadius: 2,
            fontFamily: 'Consolas, monospace',
          }}
          title="Add project"
        >
          +
        </button>
      </div>

      {activeProjects.map((project) => (
        <ProjectHudCard
          key={project.id}
          project={project}
          logs={timeLogs[project.id] || []}
          onEdit={(p) => { setEditingProject(p); setShowForm(true); }}
          onDelete={(id) => deleteProject(id)}
          onLogHours={(id) => setLoggingProjectId(id)}
        />
      ))}

      {showForm && (
        <ProjectForm
          project={editingProject}
          onClose={() => { setShowForm(false); setEditingProject(null); }}
        />
      )}

      {loggingProject && (
        <LogHoursModal
          projectName={loggingProject.name}
          onSubmit={handleLogSubmit}
          onClose={() => setLoggingProjectId(null)}
        />
      )}
    </div>
  );
}
