import type { Metadata } from "next";
import {
  ArchitectureSection,
  DataCollectionSection,
  DataExplorationSection,
  DesignPatternSection,
  DistrictComparisonSection,
  GeocodingSection,
  PreprocessingSection,
  StrategyAlgorithmSection,
} from "@/components/cctv-guide-sections";
import { AllocationSettings } from "@/components/allocation-settings";
import { CctvReport, type CctvSectionGroup } from "@/components/cctv-report";
import { SeoulMap } from "@/components/seoul-map";
import { SeoulCorrelation } from "@/components/seoul-correlation";
import { SeoulHeatmap } from "@/components/seoul-heatmap";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = {
  title: "CCTV 프로파일링 · sanjunior",
};

const SECTION_GROUPS: CctvSectionGroup[] = [
  {
    title: "데이터 준비",
    sections: [
      { id: "collection", number: "01", title: "데이터 수집", content: <DataCollectionSection /> },
      { id: "exploration", number: "02", title: "데이터 탐색", content: <DataExplorationSection /> },
      { id: "geocoding", number: "03", title: "Geocoding API 실습 (선택)", content: <GeocodingSection /> },
    ],
  },
  {
    title: "데이터 분석 및 설계",
    sections: [
      { id: "preprocessing", number: "04", title: "데이터 진단 및 전처리", content: <PreprocessingSection /> },
      {
        id: "district_metrics",
        number: "05",
        title: "자치구별 지표 비교",
        content: <DistrictComparisonSection />,
      },
      { id: "architecture", number: "06", title: "프로젝트 아키텍처", content: <ArchitectureSection /> },
    ],
  },
  {
    title: "최적화 및 시각화",
    sections: [
      { id: "design_pattern", number: "07", title: "추천 디자인 패턴", content: <DesignPatternSection /> },
      {
        id: "strategy_algorithm",
        number: "08",
        title: "Strategy 패턴에 추가할 최적화 알고리즘",
        content: <StrategyAlgorithmSection />,
      },
      {
        id: "folium_map",
        number: "09",
        title: "Folium 지도 시각화",
        content: (
          <>
            <AllocationSettings />
            <Tabs defaultValue="district_map" className="mt-6">
              <TabsList className="border-b">
                <TabsTrigger value="district_map">자치구 지도</TabsTrigger>
                <TabsTrigger value="crime_correlation">범죄 상관관계</TabsTrigger>
                <TabsTrigger value="crime_heatmap">유형별 히트맵</TabsTrigger>
              </TabsList>
              <TabsContent value="district_map">
                <SeoulMap />
              </TabsContent>
              <TabsContent value="crime_correlation">
                <SeoulCorrelation />
              </TabsContent>
              <TabsContent value="crime_heatmap">
                <SeoulHeatmap />
              </TabsContent>
            </Tabs>
          </>
        ),
      },
    ],
  },
];

export default function CctvPage() {
  return <CctvReport groups={SECTION_GROUPS} />;
}
