import { create } from "zustand";
import type { TitanicSectionId } from "@/lib/titanic-sections";

type TitanicState = {
  activeSection: TitanicSectionId;
  setActiveSection: (section: TitanicSectionId) => void;
};

export const useTitanicStore = create<TitanicState>()((set) => ({
  activeSection: "exploration",
  setActiveSection: (activeSection) => set({ activeSection }),
}));
