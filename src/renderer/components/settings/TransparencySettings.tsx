import React from 'react';
import { useSettingsStore } from '../../stores/settingsStore';

export default function TransparencySettings() {
  const { settings, updateSettings } = useSettingsStore();
  if (!settings) return null;

  return (
    <div className="settings-section">
      <h2>Transparency</h2>
      <div className="form-group">
        <label className="form-label">
          Water Mode Opacity: {Math.round(settings.transparency.water * 100)}%
        </label>
        <input
          className="form-slider"
          type="range"
          min="0.1"
          max="1"
          step="0.05"
          value={settings.transparency.water}
          onChange={(e) =>
            updateSettings({
              transparency: { ...settings.transparency, water: Number(e.target.value) },
            })
          }
        />
      </div>
      <div className="form-group">
        <label className="form-label">
          Ice Mode Opacity: {Math.round(settings.transparency.ice * 100)}%
        </label>
        <input
          className="form-slider"
          type="range"
          min="0.1"
          max="1"
          step="0.05"
          value={settings.transparency.ice}
          onChange={(e) =>
            updateSettings({
              transparency: { ...settings.transparency, ice: Number(e.target.value) },
            })
          }
        />
      </div>
    </div>
  );
}
