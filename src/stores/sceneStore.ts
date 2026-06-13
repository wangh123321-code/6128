import { defineStore } from 'pinia';
import type { ViewMode } from '../types';

export const useSceneStore = defineStore('scene', {
  state: () => ({
    mode: 'birdseye' as ViewMode,
    isPointerLocked: false,
    fps: 0
  }),
  actions: {
    setMode(mode: ViewMode) {
      this.mode = mode;
    },
    toggleMode() {
      this.mode = this.mode === 'birdseye' ? 'firstperson' : 'birdseye';
    },
    setPointerLock(locked: boolean) {
      this.isPointerLocked = locked;
    },
    setFps(fps: number) {
      this.fps = fps;
    }
  }
});
