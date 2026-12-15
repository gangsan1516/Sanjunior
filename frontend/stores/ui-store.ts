import { create } from "zustand";

type UiState = {
  isDarkMode: boolean;
  emailComposerOpen: boolean;
  toggleTheme: () => void;
  setEmailComposerOpen: (open: boolean) => void;
};

export const useUiStore = create<UiState>()((set) => ({
  isDarkMode: false,
  emailComposerOpen: false,
  toggleTheme: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
  setEmailComposerOpen: (open) => set({ emailComposerOpen: open }),
}));
