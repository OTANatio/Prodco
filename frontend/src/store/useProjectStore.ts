import { create } from 'zustand';

export interface Project {
  id: string;
  name: string;
  prompt: string;
  cameraProfile: string;
  status: 'PENDING' | 'ANALYZING' | 'COLORING' | 'EDITING' | 'EXPORTING' | 'COMPLETED' | 'FAILED';
  videoPath: string | null;
  outputPath: string | null;
  createdAt: string;
  updatedAt: string;
  directions: CreativeDirection[];
  luts: LutPreset[];
  jobs: Job[];
}

export interface CreativeDirection {
  id: string;
  projectId: string;
  title: string;
  description: string;
  mood: string;
  promptInterpretation: string;
}

export interface LutPreset {
  id: string;
  projectId: string;
  name: string;
  cubePath: string;
  createdAt: string;
}

export interface Job {
  id: string;
  projectId: string;
  step: 'ANALYSIS' | 'COLORING' | 'CLEANUP' | 'EXPORT';
  status: 'QUEUED' | 'RUNNING' | 'COMPLETED' | 'FAILED';
  logContent: string | null;
  error: string | null;
}

interface ProjectState {
  projects: Project[];
  currentProject: Project | null;
  loading: boolean;
  error: string | null;
  fetchProjects: () => Promise<void>;
  fetchProject: (id: string) => Promise<void>;
  createProject: (name: string, prompt: string, videoFile: File) => Promise<Project>;
  applyDirection: (projectId: string, directionId: string, options: { removePauses: boolean; trimSilence: boolean }) => Promise<void>;
  exportProject: (projectId: string, formats: string[]) => Promise<void>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  currentProject: null,
  loading: false,
  error: null,

  fetchProjects: async () => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_URL}/projects`);
      if (!res.ok) throw new Error('Failed to fetch projects');
      const data = await res.json();
      set({ projects: data, loading: false });
    } catch (err: any) {
      set({ error: err.message, loading: false });
    }
  },

  fetchProject: async (id: string) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_URL}/projects/${id}`);
      if (!res.ok) throw new Error(`Failed to fetch project ${id}`);
      const data = await res.json();
      set({ currentProject: data, loading: false });
    } catch (err: any) {
      set({ error: err.message, loading: false });
    }
  },

  createProject: async (name: string, prompt: string, videoFile: File) => {
    set({ loading: true, error: null });
    try {
      const formData = new FormData();
      formData.append('name', name);
      formData.append('prompt', prompt);
      formData.append('video', videoFile);

      const res = await fetch(`${API_URL}/projects`, {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to create project');
      }

      const data = await res.json();
      set((state) => ({
        projects: [data, ...state.projects],
        currentProject: data,
        loading: false,
      }));
      return data;
    } catch (err: any) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  applyDirection: async (projectId: string, directionId: string, options: { removePauses: boolean; trimSilence: boolean }) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_URL}/projects/${projectId}/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ directionId, ...options }),
      });

      if (!res.ok) throw new Error('Failed to apply creative direction');
      const data = await res.json();
      set({ currentProject: data, loading: false });
      get().fetchProjects(); // Refresh project list status
    } catch (err: any) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },

  exportProject: async (projectId: string, formats: string[]) => {
    set({ loading: true, error: null });
    try {
      const res = await fetch(`${API_URL}/projects/${projectId}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ formats }),
      });

      if (!res.ok) throw new Error('Failed to start export');
      const data = await res.json();
      set({ currentProject: data, loading: false });
      get().fetchProjects();
    } catch (err: any) {
      set({ error: err.message, loading: false });
      throw err;
    }
  },
}));
