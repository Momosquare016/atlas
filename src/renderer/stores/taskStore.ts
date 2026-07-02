import { create } from 'zustand';
import { Task, Priority } from '../../shared/types';

interface TaskStore {
  tasks: Task[];
  selectedTaskId: string | null;
  loading: boolean;
  loadTasks: () => Promise<void>;
  setTasks: (tasks: Task[]) => void;
  createTask: (data: { name: string; priority: Priority; color: string; isRepetitive?: boolean; projectId?: string }) => Promise<Task>;
  updateTask: (task: Task) => Promise<void>;
  deleteTask: (id: string) => Promise<void>;
  selectTask: (id: string | null) => void;
  logHours: (taskId: string, hours: number) => Promise<any>;
}

export const useTaskStore = create<TaskStore>((set, get) => ({
  tasks: [],
  selectedTaskId: null,
  loading: false,

  loadTasks: async () => {
    set({ loading: true });
    const tasks = await window.atlas.tasks.list();
    set({ tasks, loading: false });
  },

  setTasks: (tasks) => set({ tasks }),

  createTask: async (data) => {
    const task = await window.atlas.tasks.create(data);
    // Don't optimistically add — the tasks:changed broadcast will update the list
    return task;
  },

  updateTask: async (task) => {
    await window.atlas.tasks.update(task);
    set({ tasks: get().tasks.map((t) => (t.id === task.id ? task : t)) });
  },

  deleteTask: async (id) => {
    await window.atlas.tasks.delete(id);
    set({
      tasks: get().tasks.filter((t) => t.id !== id),
      selectedTaskId: get().selectedTaskId === id ? null : get().selectedTaskId,
    });
  },

  selectTask: (id) => set({ selectedTaskId: id }),

  logHours: async (taskId, hours) => {
    const result = await window.atlas.tasks.logHours(taskId, hours);
    return result;
  },
}));
