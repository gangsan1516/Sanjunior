import { create } from "zustand";

type ToolPanel = "ai" | "dev" | null;

type UiState = {
  isDarkMode: boolean;
  openPanel: ToolPanel;
  emailComposerOpen: boolean;
  toggleTheme: () => void;
  togglePanel: (panel: Exclude<ToolPanel, null>) => void;
  setEmailComposerOpen: (open: boolean) => void;
};

export const useUiStore = create<UiState>()((set) => ({
  isDarkMode: false,
  openPanel: null,
  emailComposerOpen: false,
  toggleTheme: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
  togglePanel: (panel) =>
    set((state) => ({ openPanel: state.openPanel === panel ? null : panel })),
  setEmailComposerOpen: (open) => set({ emailComposerOpen: open }),
}));
