import React from 'react';
import { useSettingsStore } from '../../stores/settingsStore';

export default function EmailSettings() {
  const { settings, updateSettings } = useSettingsStore();
  if (!settings) return null;

  const update = (key: string, value: string | number | boolean) => {
    updateSettings({
      email: { ...settings.email, [key]: value },
    });
  };

  return (
    <div className="settings-section">
      <h2>Email Notifications</h2>
      <div className="form-group">
        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            checked={settings.email.enabled}
            onChange={(e) => update('enabled', e.target.checked)}
          />
          Enable email notifications
        </label>
      </div>

      {settings.email.enabled && (
        <>
          <div className="form-row">
            <div className="form-group" style={{ flex: 2 }}>
              <label className="form-label">SMTP Host</label>
              <input
                className="form-input"
                value={settings.email.smtpHost}
                onChange={(e) => update('smtpHost', e.target.value)}
                placeholder="smtp.gmail.com"
              />
            </div>
            <div className="form-group" style={{ flex: 1 }}>
              <label className="form-label">Port</label>
              <input
                className="form-input"
                type="number"
                value={settings.email.smtpPort}
                onChange={(e) => update('smtpPort', Number(e.target.value))}
              />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Email / Username</label>
            <input
              className="form-input"
              value={settings.email.user}
              onChange={(e) => update('user', e.target.value)}
              placeholder="your@email.com"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password / App Password</label>
            <input
              className="form-input"
              type="password"
              value={settings.email.pass}
              onChange={(e) => update('pass', e.target.value)}
              placeholder="App-specific password"
            />
          </div>
          <div className="form-group">
            <label className="form-label">Send Notifications To</label>
            <input
              className="form-input"
              value={settings.email.to}
              onChange={(e) => update('to', e.target.value)}
              placeholder="recipient@email.com"
            />
          </div>
        </>
      )}

      <h3 style={{ marginTop: 24 }}>Inactivity Detection</h3>
      <div className="form-group">
        <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            type="checkbox"
            checked={settings.inactivity.enabled}
            onChange={(e) =>
              updateSettings({
                inactivity: { ...settings.inactivity, enabled: e.target.checked },
              })
            }
          />
          Enable inactivity detection
        </label>
      </div>
      <div className="form-group">
        <label className="form-label">
          Inactivity Threshold: {Math.floor(settings.inactivity.thresholdSeconds / 60)} minutes
        </label>
        <input
          className="form-slider"
          type="range"
          min="60"
          max="1800"
          step="60"
          value={settings.inactivity.thresholdSeconds}
          onChange={(e) =>
            updateSettings({
              inactivity: { ...settings.inactivity, thresholdSeconds: Number(e.target.value) },
            })
          }
        />
      </div>

      <h3 style={{ marginTop: 24 }}>Pomodoro Durations</h3>
      <div className="form-row">
        <div className="form-group" style={{ flex: 1 }}>
          <label className="form-label">Work (min)</label>
          <input
            className="form-input"
            type="number"
            min="1"
            max="120"
            value={settings.pomodoro.workMinutes}
            onChange={(e) =>
              updateSettings({
                pomodoro: { ...settings.pomodoro, workMinutes: Number(e.target.value) },
              })
            }
          />
        </div>
        <div className="form-group" style={{ flex: 1 }}>
          <label className="form-label">Short Break (min)</label>
          <input
            className="form-input"
            type="number"
            min="1"
            max="30"
            value={settings.pomodoro.shortBreakMinutes}
            onChange={(e) =>
              updateSettings({
                pomodoro: { ...settings.pomodoro, shortBreakMinutes: Number(e.target.value) },
              })
            }
          />
        </div>
        <div className="form-group" style={{ flex: 1 }}>
          <label className="form-label">Long Break (min)</label>
          <input
            className="form-input"
            type="number"
            min="1"
            max="60"
            value={settings.pomodoro.longBreakMinutes}
            onChange={(e) =>
              updateSettings({
                pomodoro: { ...settings.pomodoro, longBreakMinutes: Number(e.target.value) },
              })
            }
          />
        </div>
      </div>
    </div>
  );
}
