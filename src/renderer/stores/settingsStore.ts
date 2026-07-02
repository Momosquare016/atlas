import { create } from 'zustand';
import { AtlasSettings } from '../../shared/types';

interface SettingsStore {
  settings: AtlasSettings | null;
  loading: boolean;
  loadSettings: () => Promise<void>;
  updateSettings: (partial: Partial<AtlasSettings>) => Promise<void>;
}

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: null,
  loading: false,

  loadSettings: async () => {
    set({ loading: true });
    const settings = await window.atlas.settings.get();
    set({ settings, loading: false });
  },

  updateSettings: async (partial) => {
    const updated = await window.atlas.settings.set(partial);
    set({ settings: updated });
  },
}));
