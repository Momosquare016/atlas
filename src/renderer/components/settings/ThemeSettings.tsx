import React from 'react';
import { useSettingsStore } from '../../stores/settingsStore';

export default function ThemeSettings() {
  const { settings, updateSettings } = useSettingsStore();
  if (!settings) return null;

  const handleColorChange = (key: string, value: string) => {
    updateSettings({ theme: { ...settings.theme, [key]: value } });
  };

  const colorFields: { key: string; label: string }[] = [
    { key: 'primary', label: 'Primary Color' },
    { key: 'accent', label: 'Accent Color' },
    { key: 'waterBackground', label: 'Water Mode Background' },
    { key: 'iceBackground', label: 'Ice Mode Background' },
  ];

  return (
    <div className="settings-section">
      <h2>Theme</h2>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {colorFields.map(({ key, label }) => (
          <div className="form-group" key={key}>
            <label className="form-label">{label}</label>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <input
                type="color"
                value={(settings.theme as any)[key] || '#000000'}
                onChange={(e) => handleColorChange(key, e.target.value)}
                style={{ width: 40, height: 36, border: 'none', cursor: 'pointer', background: 'none' }}
              />
              <input
                className="form-input form-input-small"
                value={(settings.theme as any)[key] || ''}
                onChange={(e) => handleColorChange(key, e.target.value)}
                style={{ maxWidth: 120 }}
              />
              <div style={{
                width: 60,
                height: 36,
                borderRadius: 6,
                background: (settings.theme as any)[key] || '#000',
                border: '1px solid rgba(255,255,255,0.15)',
              }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
