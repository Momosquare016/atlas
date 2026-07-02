import React, { useEffect, useState } from 'react';
import { useSettingsStore } from '../../stores/settingsStore';

interface DisplayInfo {
  id: number;
  label: string;
  width: number;
  height: number;
  isPrimary: boolean;
}

export default function DisplaySettings() {
  const { settings, updateSettings } = useSettingsStore();
  const [displays, setDisplays] = useState<DisplayInfo[]>([]);

  useEffect(() => {
    window.atlas.display.list().then(setDisplays).catch(console.error);
  }, []);

  if (!settings) return null;

  const currentDisplay = settings.displayId ?? 0;

  const handleDisplayChange = (displayId: number) => {
    window.atlas.display.set(displayId).catch(console.error);
  };

  return (
    <div className="settings-section">
      <h2>Display</h2>
      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 16 }}>
        Choose which monitor the HUD overlay appears on.
      </p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {displays.map((d) => (
          <div
            key={d.id}
            onClick={() => handleDisplayChange(d.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '14px 16px',
              background: currentDisplay === d.id ? 'rgba(224, 232, 255, 0.08)' : 'rgba(0, 0, 0, 0.2)',
              border: `1px solid ${currentDisplay === d.id ? 'rgba(224, 232, 255, 0.3)' : 'rgba(255,255,255,0.05)'}`,
              borderRadius: 4,
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            <div>
              <div style={{ fontSize: 14, fontWeight: 500, color: currentDisplay === d.id ? 'var(--primary)' : 'var(--text-muted)' }}>
                {d.label}
              </div>
            </div>
            <div
              style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                border: `2px solid ${currentDisplay === d.id ? 'var(--primary)' : 'rgba(255,255,255,0.15)'}`,
                background: currentDisplay === d.id ? 'var(--primary)' : 'transparent',
                flexShrink: 0,
                marginLeft: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {currentDisplay === d.id && (
                <div style={{ width: 8, height: 8, borderRadius: '50%', background: '#000' }} />
              )}
            </div>
          </div>
        ))}
        {displays.length === 0 && (
          <div style={{ color: 'var(--text-dim)', fontSize: 13 }}>
            Loading displays...
          </div>
        )}
        {displays.length === 1 && (
          <div style={{ color: 'var(--text-dim)', fontSize: 12, marginTop: 8 }}>
            Only one display detected. Connect an external monitor to see multiple options.
          </div>
        )}
      </div>
    </div>
  );
}
