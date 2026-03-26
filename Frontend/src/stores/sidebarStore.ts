import { create } from 'zustand';
import apiClient from '@/lib/apiClient';

export interface Video {
  id: string;
  title: string;
  duration_seconds: number;
  is_completed: boolean;
  is_locked: boolean;
  order: number;
}

export interface Section {
  id: string;
  title: string;
  order: number;
  videos: Video[];
}

export interface SubjectTree {
  id: string;
  title: string;
  description: string;
  sections: Section[];
}

interface SidebarState {
  tree: SubjectTree | null;
  loading: boolean;
  error: string | null;
  fetchTree: (subjectId: string) => Promise<void>;
  markVideoCompleted: (videoId: string) => void;
}

export const useSidebarStore = create<SidebarState>((set, get) => ({
  tree: null,
  loading: false,
  error: null,

  fetchTree: async (subjectId) => {
    set({ loading: true, error: null });
    try {
      const { data } = await apiClient.get(`/subjects/${subjectId}/tree`);
      set({ tree: data, loading: false });
    } catch (err: any) {
      set({ error: err.response?.data?.message || 'Failed to load subject', loading: false });
    }
  },

  markVideoCompleted: (videoId) => {
    const tree = get().tree;
    if (!tree) return;
    const newTree = {
      ...tree,
      sections: tree.sections.map((s) => ({
        ...s,
        videos: s.videos.map((v, i, arr) => {
          if (String(v.id) === String(videoId)) return { ...v, is_completed: true };
          // Unlock next video in same section
          const prevIdx = arr.findIndex((x) => String(x.id) === String(videoId));
          if (prevIdx >= 0 && i === prevIdx + 1) return { ...v, is_locked: false };
          return v;
        }),
      })),
    };
    set({ tree: newTree });
  },
}));
