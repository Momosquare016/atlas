import React from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import { HudVisibility } from '../../../shared/types';

const HUD_ELEMENTS: { key: keyof HudVisibility; label: string; description: string }[] = [
  { key: 'tasks', label: 'Active Tasks', description: 'Task badges showing current active tasks' },
  { key: 'timer', label: 'Pomodoro Timer', description: 'Work/break timer with session tracking' },
  { key: 'xpCircles', label: 'Task Performance', description: 'Weekly progress rings for each task' },
  { key: 'dailyHours', label: 'Daily Hours', description: 'Total hours worked today with progress ring' },
  { key: 'projects', label: 'Projects', description: 'Project tracking panel' },
  { key: 'chat', label: 'Chat', description: 'AI chat input panel' },
  { key: 'jarvis', label: 'Atlas Orb', description: 'AI assistant orb' },
];

export default function HudElementsSettings() {
  const { settings, updateSettings } = useSettingsStore();
  if (!settings) return null;

  const visibility = settings.hudVisibility ?? {
    tasks: true, timer: true, xpCircles: true,
    projects: true, chat: true, jarvis: true, dailyHours: true,
  };

  const dayStartHour = settings.dayStartHour ?? 6;

  const toggle = (key: keyof HudVisibility) => {
    updateSettings({
      hudVisibility: { ...visibility, [key]: !visibility[key] },
    });
  };

  return (
    <div className="settings-section">
      <h2>HUD Elements</h2>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
        Toggle which elements appear on your HUD overlay.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {HUD_ELEMENTS.map(({ key, label, description }) => (
          <div
            key={key}
            onClick={() => toggle(key)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '12px 16px',
              background: visibility[key] ? 'rgba(224, 232, 255, 0.06)' : 'rgba(0, 0, 0, 0.2)',
              border: `1px solid ${visibility[key] ? 'rgba(224, 232, 255, 0.2)' : 'rgba(255,255,255,0.05)'}`,
              borderRadius: 4,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <div>
              <div style={{ fontSize: 14, fontWeight: 500, color: visibility[key] ? 'var(--primary)' : 'var(--text-muted)' }}>
                {label}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-dim)', marginTop: 2 }}>
                {description}
              </div>
            </div>
            <div
              style={{
                width: 40,
                height: 22,
                borderRadius: 11,
                background: visibility[key] ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
                position: 'relative',
                transition: 'background 0.2s',
                flexShrink: 0,
                marginLeft: 16,
              }}
            >
              <div
                style={{
                  width: 16,
                  height: 16,
                  borderRadius: '50%',
                  background: visibility[key] ? '#000' : '#555',
                  position: 'absolute',
                  top: 3,
                  left: visibility[key] ? 21 : 3,
                  transition: 'left 0.2s',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Day Start Hour setting */}
      <div style={{ marginTop: 24 }}>
        <h3 style={{ fontSize: 14, marginBottom: 8 }}>Day Start Time</h3>
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 12 }}>
          When does your work day begin? Daily hours tracking resets at this time.
        </p>
        <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <select
            className="form-input"
            value={dayStartHour}
            onChange={(e) => updateSettings({ dayStartHour: parseInt(e.target.value) })}
            style={{ maxWidth: 180, padding: '8px 12px' }}
          >
            {Array.from({ length: 24 }, (_, i) => (
              <option key={i} value={i}>
                {i === 0 ? '12:00 AM' : i < 12 ? `${i}:00 AM` : i === 12 ? '12:00 PM' : `${i - 12}:00 PM`}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
