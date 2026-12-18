import { create } from "zustand";

// 시뮬레이션 설정의 배분 결과를 아래 서울 지도와 함께 쓰기 위한 상태입니다.
type AllocationState = {
  // 자치구 이름 → 신규 배분 대수(백엔드 allocated_cctv)입니다. 결과가 없으면 null입니다.
  allocations: Record<string, number> | null;
  // 새 결과가 올 때마다 1씩 늘어, 지도가 배분 결과 지표로 다시 전환할 때 씁니다.
  resultId: number;
  setAllocations: (items: { district: string; allocated_cctv: number }[]) => void;
  clearAllocations: () => void;
};

export const useAllocationStore = create<AllocationState>()((set) => ({
  allocations: null,
  resultId: 0,
  setAllocations: (items) =>
    set((state) => ({
      allocations: Object.fromEntries(items.map((item) => [item.district, item.allocated_cctv])),
      resultId: state.resultId + 1,
    })),
  clearAllocations: () => set({ allocations: null }),
}));
