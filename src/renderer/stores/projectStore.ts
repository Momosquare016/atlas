import { create } from 'zustand';
import { Project, ProjectTimeLog, Priority, TrackingScope } from '../../shared/types';

interface ProjectStore {
  projects: Project[];
  timeLogs: Record<string, ProjectTimeLog[]>;  // projectId -> logs
  loading: boolean;
  loadProjects: () => Promise<void>;
  setProjects: (projects: Project[]) => void;
  createProject: (data: {
    name: string;
    color: string;
    priority: Priority;
    trackingScopes: TrackingScope[];
    dailyHourGoal: number;
    weeklyHourGoal: number;
    monthlyHourGoal: number;
  }) => Promise<Project>;
  updateProject: (project: Project) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;
  logHours: (projectId: string, hours: number) => Promise<void>;
  loadLogs: (projectId: string) => Promise<void>;
  loadAllLogs: () => Promise<void>;
}

export const useProjectStore = create<ProjectStore>((set, get) => ({
  projects: [],
  timeLogs: {},
  loading: false,

  loadProjects: async () => {
    set({ loading: true });
    const projects = await window.atlas.projects.list();
    set({ projects, loading: false });
  },

  setProjects: (projects) => set({ projects }),

  createProject: async (data) => {
    const project = await window.atlas.projects.create(data);
    // Don't optimistically add — the projects:changed broadcast will update the list
    return project;
  },

  updateProject: async (project) => {
    await window.atlas.projects.update(project);
    set({ projects: get().projects.map((p) => (p.id === project.id ? project : p)) });
  },

  deleteProject: async (id) => {
    await window.atlas.projects.delete(id);
    const { [id]: _, ...remainingLogs } = get().timeLogs;
    set({
      projects: get().projects.filter((p) => p.id !== id),
      timeLogs: remainingLogs,
    });
  },

  logHours: async (projectId, hours) => {
    await window.atlas.projects.logHours(projectId, hours);
    // Reload logs for this project
    await get().loadLogs(projectId);
  },

  loadLogs: async (projectId) => {
    const logs = await window.atlas.projects.getLogs(projectId);
    set({ timeLogs: { ...get().timeLogs, [projectId]: logs } });
  },

  loadAllLogs: async () => {
    const projects = get().projects;
    const allLogs: Record<string, ProjectTimeLog[]> = {};
    for (const project of projects) {
      allLogs[project.id] = await window.atlas.projects.getLogs(project.id);
    }
    set({ timeLogs: allLogs });
  },
}));
