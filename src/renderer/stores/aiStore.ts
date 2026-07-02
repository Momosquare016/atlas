import { create } from 'zustand';

export type AIState = 'idle' | 'listening' | 'thinking' | 'speaking';

export interface ChatMessage {
  id: string;
  role: 'user' | 'atlas';
  text: string;
  timestamp: number;
}

interface AIStore {
  state: AIState;
  messages: ChatMessage[];
  isInitialized: boolean;
  dailyRequestsRemaining: number;
  chatOpen: boolean;
  setState: (state: AIState) => void;
  addMessage: (role: 'user' | 'atlas', text: string) => void;
  deleteMessage: (id: string) => void;
  setInitialized: (val: boolean) => void;
  setDailyRemaining: (val: number) => void;
  toggleChat: () => void;
  setChatOpen: (open: boolean) => void;
  clearMessages: () => void;
}

let messageCounter = 0;

export const useAIStore = create<AIStore>((set, get) => ({
  state: 'idle',
  messages: [],
  isInitialized: false,
  dailyRequestsRemaining: 1400,
  chatOpen: false,

  setState: (state) => set({ state }),
  addMessage: (role, text) => {
    // Dedup: skip if last message has same role and text (within 3s)
    const msgs = get().messages;
    const last = msgs[msgs.length - 1];
    if (last && last.role === role && last.text === text && Date.now() - last.timestamp < 3000) {
      return;
    }
    const msg: ChatMessage = {
      id: `msg-${++messageCounter}`,
      role,
      text,
      timestamp: Date.now(),
    };
    set({ messages: [...msgs, msg] });
  },
  deleteMessage: (id) => {
    set({ messages: get().messages.filter((m) => m.id !== id) });
  },
  setInitialized: (val) => set({ isInitialized: val }),
  setDailyRemaining: (val) => set({ dailyRequestsRemaining: val }),
  toggleChat: () => set({ chatOpen: !get().chatOpen }),
  setChatOpen: (open) => set({ chatOpen: open }),
  clearMessages: () => set({ messages: [] }),
}));
