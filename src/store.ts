import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

interface ProjectState {
  canvasWidth: number;
  canvasHeight: number;
  setCanvasSize: (w: number, h: number) => void;
}

export const useProjectStore = create<ProjectState>()(
  immer((set) => ({
    canvasWidth: 800,
    canvasHeight: 600,
    setCanvasSize: (w, h) =>
      set((state) => {
        state.canvasWidth = w;
        state.canvasHeight = h;
      }),
  }))
);
