import { create } from 'zustand';

export type ActionType = 'draw' | 'square' | 'circle' | 'line';

type ActionStore = {
    currentAction: ActionType | null;
    setAction: (action: ActionType) => void;
    clearAction: () => void;
}

export const useActionStore = create<ActionStore>((set) => ({
  currentAction: null,
  setAction: (action) => set({ currentAction: action }),
  clearAction: () => set({ currentAction: null }),
}));