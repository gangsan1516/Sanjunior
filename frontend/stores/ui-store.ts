import { create } from "zustand";

type UiState = {
  isDarkMode: boolean;
  emailComposerOpen: boolean;
  // 방에서 나온 직후 홈이 입구 대신 복도부터 보여 주게 합니다. 홈이 열리면 다시 꺼집니다.
  returnToCorridor: boolean;
  toggleTheme: () => void;
  setEmailComposerOpen: (open: boolean) => void;
  setReturnToCorridor: (value: boolean) => void;
};

export const useUiStore = create<UiState>()((set) => ({
  isDarkMode: false,
  emailComposerOpen: false,
  returnToCorridor: false,
  toggleTheme: () => set((state) => ({ isDarkMode: !state.isDarkMode })),
  setEmailComposerOpen: (open) => set({ emailComposerOpen: open }),
  setReturnToCorridor: (value) => set({ returnToCorridor: value }),
}));
