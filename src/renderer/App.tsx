import React, { useEffect, useState, useCallback } from 'react';
import { HudMode } from '../shared/types';
import ModeIndicator from './components/hud/ModeIndicator';
import BreakOverlay from './components/timer/BreakOverlay';
import LevelUpAnimation from './components/xp/LevelUpAnimation';
import MeditateOverlay from './components/meditate/MeditateOverlay';
import { useTimerStore } from './stores/timerStore';
import { useSettingsStore } from './stores/settingsStore';
import { playTimerChime } from './utils/audioPlayer';
import './styles/animations.css';

export default function App() {
  const [mode, setMode] = useState<HudMode>('water');
  const [meditating, setMeditating] = useState(false);
  const [levelUp, setLevelUp] = useState<{ show: boolean; level: number; taskName: string }>({
    show: false,
    level: 0,
    taskName: '',
  });

  const loadSettings = useSettingsStore((s) => s.loadSettings);
  const updateTimerFromState = useTimerStore((s) => s.updateFromState);
  const timerPhase = useTimerStore((s) => s.phase);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // Listen for IPC events
  useEffect(() => {
    const cleanups: Array<() => void> = [];

    cleanups.push(
      window.atlas.on.modeChanged((newMode) => setMode(newMode))
    );

    cleanups.push(
      window.atlas.on.timerTick((state) => updateTimerFromState(state))
    );

    cleanups.push(
      window.atlas.on.timerPhaseChange((state) => {
        updateTimerFromState(state);
        playTimerChime();
      })
    );

    cleanups.push(
      window.atlas.on.meditate(() => setMeditating((prev) => !prev))
    );

    cleanups.push(
      window.atlas.on.levelUp((data) => {
        setLevelUp({ show: true, level: data.newLevel, taskName: data.taskName });
      })
    );

    cleanups.push(
      window.atlas.on.settingsChanged(() => loadSettings())
    );

    return () => {
      cleanups.forEach((fn) => fn());
    };
  }, [updateTimerFromState, loadSettings]);

  const handleLevelUpComplete = useCallback(() => {
    setLevelUp({ show: false, level: 0, taskName: '' });
  }, []);

  return (
    <>
      {/* Fullscreen overlays only — panels are now in separate windows */}
      <div className="hud-overlay" style={{ position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 1 }}>
        <ModeIndicator mode={mode} />
      </div>
      <BreakOverlay phase={timerPhase} />
      <MeditateOverlay active={meditating} onClose={() => setMeditating(false)} />
      <LevelUpAnimation
        show={levelUp.show}
        level={levelUp.level}
        taskName={levelUp.taskName}
        onComplete={handleLevelUpComplete}
      />
    </>
  );
}
