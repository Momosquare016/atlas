import { create } from 'zustand';
import { XpData } from '../../shared/types';

interface XpStore {
  xpData: XpData[];
  loading: boolean;
  loadXpData: () => Promise<void>;
  getXpForTask: (taskId: string) => XpData | undefined;
}

export const useXpStore = create<XpStore>((set, get) => ({
  xpData: [],
  loading: false,

  loadXpData: async () => {
    set({ loading: true });
    const data = await window.atlas.xp.getAll();
    set({ xpData: data, loading: false });
  },

  getXpForTask: (taskId) => {
    return get().xpData.find((x) => x.taskId === taskId);
  },
}));
