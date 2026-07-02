import React, { useState, useEffect } from 'react';
import { useSettingsStore } from '../../stores/settingsStore';
import { ShortcutConfig } from '../../../shared/types';

const SHORTCUT_LABELS: Record<keyof ShortcutConfig, string> = {
  toggleMode: 'Toggle Water/Ice Mode',
  openSettings: 'Open Settings',
  startPomodoro: 'Start/Pause Pomodoro',
  toggleHud: 'Toggle HUD Visibility',
  pushToTalk: 'Push to Talk (AI)',
  meditate: 'Toggle Meditate Mode',
  moveDisplay: 'Move HUD to Next Display (via Settings > Display)',
};

export default function ShortcutSettings() {
  const { settings, updateSettings } = useSettingsStore();
  const [recording, setRecording] = useState<keyof ShortcutConfig | null>(null);
  const [draft, setDraft] = useState<ShortcutConfig | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  // Initialize draft from settings
  useEffect(() => {
    if (settings) {
      setDraft({ ...settings.shortcuts });
    }
  }, [settings]);

  if (!settings || !draft) return null;

  const hasChanges = Object.keys(SHORTCUT_LABELS).some(
    (key) => draft[key as keyof ShortcutConfig] !== settings.shortcuts[key as keyof ShortcutConfig]
  );

  const handleKeyDown = (e: React.KeyboardEvent, key: keyof ShortcutConfig) => {
    e.preventDefault();
    const parts: string[] = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    if (e.metaKey) parts.push('Super');

    const keyName = e.key;
    if (!['Control', 'Alt', 'Shift', 'Meta'].includes(keyName)) {
      parts.push(keyName.length === 1 ? keyName.toUpperCase() : keyName);
      const accelerator = parts.join('+');
      setDraft({ ...draft, [key]: accelerator });
      setRecording(null);
      setSaved(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setSaved(false);

    try {
      // Re-register each changed shortcut with Electron
      for (const key of Object.keys(SHORTCUT_LABELS) as Array<keyof ShortcutConfig>) {
        if (draft[key] !== settings.shortcuts[key]) {
          const success = await window.atlas.shortcuts.register(key, draft[key]);
          if (!success) {
            console.error(`Failed to register shortcut: ${key} = ${draft[key]}`);
          }
        }
      }

      // Save all shortcuts to settings
      await updateSettings({ shortcuts: { ...draft } });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save shortcuts:', err);
    }

    setSaving(false);
  };

  const handleReset = () => {
    setDraft({ ...settings.shortcuts });
    setSaved(false);
  };

  return (
    <div className="settings-section">
      <h2>Keyboard Shortcuts</h2>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
        Click a field and press your desired key combination. Then click Save to apply.
      </p>
      {(Object.keys(SHORTCUT_LABELS) as Array<keyof ShortcutConfig>).map((key) => (
        <div className="form-group" key={key}>
          <label className="form-label">{SHORTCUT_LABELS[key]}</label>
          <input
            className="form-input"
            readOnly
            value={recording === key ? 'Press keys...' : draft[key]}
            onFocus={() => setRecording(key)}
            onBlur={() => setRecording(null)}
            onKeyDown={(e) => recording === key && handleKeyDown(e, key)}
            style={{
              cursor: 'pointer',
              textAlign: 'center',
              maxWidth: 250,
              borderColor: recording === key
                ? 'var(--primary)'
                : draft[key] !== settings.shortcuts[key]
                  ? 'var(--warning)'
                  : undefined,
            }}
          />
          {draft[key] !== settings.shortcuts[key] && (
            <span style={{ fontSize: 11, color: 'var(--warning)', marginLeft: 8 }}>
              (unsaved)
            </span>
          )}
        </div>
      ))}

      <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
        <button
          className="btn btn-primary"
          onClick={handleSave}
          disabled={!hasChanges || saving}
          style={{
            padding: '10px 28px',
            background: hasChanges ? 'var(--primary)' : 'rgba(255,255,255,0.1)',
            color: '#fff',
            borderRadius: 8,
            fontSize: 14,
            fontWeight: 600,
            opacity: hasChanges ? 1 : 0.5,
            cursor: hasChanges ? 'pointer' : 'default',
          }}
        >
          {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Shortcuts'}
        </button>
        {hasChanges && (
          <button
            onClick={handleReset}
            style={{
              padding: '10px 20px',
              background: 'rgba(255,255,255,0.08)',
              color: 'var(--text-muted)',
              borderRadius: 8,
              fontSize: 14,
              border: '1px solid rgba(255,255,255,0.1)',
              cursor: 'pointer',
            }}
          >
            Reset
          </button>
        )}
      </div>
    </div>
  );
}
