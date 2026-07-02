import React, { useEffect, useState } from 'react';
import { useTaskStore } from '../../stores/taskStore';
import { TaskCompletionLog } from '../../../shared/types';

interface TaskStats {
  taskId: string;
  taskName: string;
  taskColor: string;
  totalCompletions: number;
  avgMinutes: number;
  minMinutes: number;
  maxMinutes: number;
  last7Days: TaskCompletionLog[];
  last30Days: TaskCompletionLog[];
}

function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export default function StatisticsSettings() {
  const tasks = useTaskStore((s) => s.tasks);
  const [stats, setStats] = useState<TaskStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [logModalTask, setLogModalTask] = useState<{ id: string; name: string } | null>(null);
  const [logDuration, setLogDuration] = useState('');
  const [logNotes, setLogNotes] = useState('');

  const repetitiveTasks = tasks.filter(t => t.isRepetitive && t.isActive);

  useEffect(() => {
    loadStats();
  }, [tasks]);

  const loadStats = async () => {
    setLoading(true);
    const results: TaskStats[] = [];
    for (const task of repetitiveTasks) {
      try {
        const s = await window.atlas.tasks.getCompletionStats(task.id);
        results.push({
          taskId: task.id,
          taskName: task.name,
          taskColor: task.color,
          ...s,
        });
      } catch (err) {
        console.error('Failed to load stats for', task.name, err);
      }
    }
    setStats(results);
    setLoading(false);
  };

  const handleLogCompletion = async () => {
    if (!logModalTask || !logDuration) return;
    const duration = parseFloat(logDuration);
    if (isNaN(duration) || duration <= 0) return;

    const now = new Date();
    await window.atlas.tasks.logCompletion({
      taskId: logModalTask.id,
      date: now.toISOString().split('T')[0],
      startedAt: new Date(now.getTime() - duration * 60000).toISOString(),
      completedAt: now.toISOString(),
      durationMinutes: duration,
      notes: logNotes || undefined,
    });

    setLogModalTask(null);
    setLogDuration('');
    setLogNotes('');
    loadStats();
  };

  return (
    <div className="settings-section">
      <h2>Task Statistics</h2>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
        Track how long repetitive tasks take. Mark tasks as "repetitive" in the Tasks tab to see them here.
      </p>

      {repetitiveTasks.length === 0 ? (
        <div style={{
          padding: 24,
          textAlign: 'center',
          color: 'var(--text-dim)',
          background: 'rgba(0,0,0,0.2)',
          borderRadius: 4,
          fontSize: 13,
        }}>
          No repetitive tasks found. Go to the Tasks tab and enable "Repetitive" on tasks you want to track.
        </div>
      ) : loading ? (
        <div style={{ color: 'var(--text-dim)', fontSize: 13 }}>Loading stats...</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {stats.map((s) => (
            <div
              key={s.taskId}
              style={{
                background: 'rgba(0, 0, 0, 0.25)',
                border: '1px solid rgba(255,255,255,0.06)',
                borderRadius: 6,
                padding: 16,
                borderLeft: `3px solid ${s.taskColor}`,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--primary)' }}>
                  {s.taskName}
                </div>
                <button
                  onClick={() => setLogModalTask({ id: s.taskId, name: s.taskName })}
                  style={{
                    padding: '4px 12px',
                    background: 'rgba(224, 232, 255, 0.1)',
                    border: '1px solid rgba(224, 232, 255, 0.2)',
                    borderRadius: 4,
                    color: 'var(--primary)',
                    fontSize: 12,
                    cursor: 'pointer',
                  }}
                >
                  + Log Completion
                </button>
              </div>

              {s.totalCompletions === 0 ? (
                <div style={{ fontSize: 12, color: 'var(--text-dim)' }}>
                  No completions logged yet. Click "+ Log Completion" after finishing this task.
                </div>
              ) : (
                <>
                  {/* Stats grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 12 }}>
                    <StatBox label="Total Done" value={String(s.totalCompletions)} />
                    <StatBox label="Average" value={formatDuration(s.avgMinutes)} />
                    <StatBox label="Fastest" value={formatDuration(s.minMinutes)} />
                    <StatBox label="Slowest" value={formatDuration(s.maxMinutes)} />
                  </div>

                  {/* Recent completions */}
                  <div style={{ fontSize: 11, color: 'var(--text-dim)', marginBottom: 6 }}>
                    Last 7 days: {s.last7Days.length} completions
                    {s.last7Days.length > 0 && ` (avg ${formatDuration(
                      Math.round(s.last7Days.reduce((sum, l) => sum + l.durationMinutes, 0) / s.last7Days.length * 10) / 10
                    )})`}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--text-dim)' }}>
                    Last 30 days: {s.last30Days.length} completions
                    {s.last30Days.length > 0 && ` (avg ${formatDuration(
                      Math.round(s.last30Days.reduce((sum, l) => sum + l.durationMinutes, 0) / s.last30Days.length * 10) / 10
                    )})`}
                  </div>

                  {/* Recent history */}
                  {s.last7Days.length > 0 && (
                    <div style={{ marginTop: 10 }}>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Recent:</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                        {s.last7Days.slice(-10).map((log, i) => (
                          <div
                            key={i}
                            title={`${log.date}${log.notes ? ': ' + log.notes : ''}`}
                            style={{
                              padding: '2px 8px',
                              background: 'rgba(224, 232, 255, 0.06)',
                              border: '1px solid rgba(224, 232, 255, 0.1)',
                              borderRadius: 3,
                              fontSize: 11,
                              color: 'var(--text-muted)',
                            }}
                          >
                            {formatDuration(log.durationMinutes)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Log completion modal */}
      {logModalTask && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.7)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            background: '#0a1015',
            border: '1px solid rgba(224, 232, 255, 0.2)',
            borderRadius: 8,
            padding: 24,
            width: 340,
          }}>
            <h3 style={{ color: 'var(--primary)', margin: '0 0 16px 0', fontSize: 16 }}>
              Log Completion: {logModalTask.name}
            </h3>

            <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              Duration (minutes)
            </label>
            <input
              type="number"
              value={logDuration}
              onChange={(e) => setLogDuration(e.target.value)}
              placeholder="e.g. 45"
              min="1"
              style={{
                width: '100%',
                padding: '8px 12px',
                background: 'rgba(0,0,0,0.4)',
                border: '1px solid rgba(224, 232, 255, 0.15)',
                borderRadius: 4,
                color: 'var(--text)',
                fontSize: 14,
                marginBottom: 12,
                boxSizing: 'border-box',
              }}
            />

            <label style={{ fontSize: 12, color: 'var(--text-muted)', display: 'block', marginBottom: 4 }}>
              Notes (optional)
            </label>
            <input
              type="text"
              value={logNotes}
              onChange={(e) => setLogNotes(e.target.value)}
              placeholder="e.g. Had many entries today"
              style={{
                width: '100%',
                padding: '8px 12px',
                background: 'rgba(0,0,0,0.4)',
                border: '1px solid rgba(224, 232, 255, 0.15)',
                borderRadius: 4,
                color: 'var(--text)',
                fontSize: 14,
                marginBottom: 16,
                boxSizing: 'border-box',
              }}
            />

            <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
              <button
                onClick={() => { setLogModalTask(null); setLogDuration(''); setLogNotes(''); }}
                style={{
                  padding: '6px 16px',
                  background: 'rgba(255,255,255,0.05)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 4,
                  color: 'var(--text-muted)',
                  fontSize: 13,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleLogCompletion}
                disabled={!logDuration || parseFloat(logDuration) <= 0}
                style={{
                  padding: '6px 16px',
                  background: logDuration ? 'rgba(224, 232, 255, 0.15)' : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${logDuration ? 'rgba(224, 232, 255, 0.3)' : 'rgba(255,255,255,0.05)'}`,
                  borderRadius: 4,
                  color: logDuration ? 'var(--primary)' : 'var(--text-dim)',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: logDuration ? 'pointer' : 'default',
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div style={{
      padding: '8px 10px',
      background: 'rgba(224, 232, 255, 0.04)',
      border: '1px solid rgba(224, 232, 255, 0.08)',
      borderRadius: 4,
      textAlign: 'center',
    }}>
      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--primary)', marginBottom: 2 }}>
        {value}
      </div>
      <div style={{ fontSize: 10, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
        {label}
      </div>
    </div>
  );
}
