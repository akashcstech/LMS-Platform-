import { create } from 'zustand';

interface VideoState {
  currentVideoId: string | null;
  subjectId: string | null;
  currentTime: number;
  duration: number;
  isCompleted: boolean;
  nextVideoId: string | null;
  prevVideoId: string | null;
  setVideo: (data: Partial<VideoState>) => void;
  reset: () => void;
}

export const useVideoStore = create<VideoState>((set) => ({
  currentVideoId: null,
  subjectId: null,
  currentTime: 0,
  duration: 0,
  isCompleted: false,
  nextVideoId: null,
  prevVideoId: null,
  setVideo: (data) => set(data),
  reset: () => set({ currentVideoId: null, subjectId: null, currentTime: 0, duration: 0, isCompleted: false, nextVideoId: null, prevVideoId: null }),
}));
