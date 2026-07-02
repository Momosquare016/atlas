import { create } from 'zustand';
import { TimerState, TimerPhase } from '../../shared/types';

interface TimerStore {
  phase: TimerPhase;
  remaining: number;
  totalDuration: number;
  sessionCount: number;
  isRunning: boolean;
  linkedTaskId?: string;
  start: (taskId?: string) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  updateFromState: (state: TimerState) => void;
}

export const useTimerStore = create<TimerStore>((set) => ({
  phase: 'idle',
  remaining: 0,
  totalDuration: 0,
  sessionCount: 0,
  isRunning: false,
  linkedTaskId: undefined,

  start: async (taskId) => {
    const state = await window.atlas.timer.start(taskId);
    set(state);
  },

  pause: async () => {
    const state = await window.atlas.timer.pause();
    set(state);
  },

  resume: async () => {
    const state = await window.atlas.timer.resume();
    set(state);
  },

  stop: async () => {
    const state = await window.atlas.timer.stop();
    set(state);
  },

  updateFromState: (state) => set(state),
}));
