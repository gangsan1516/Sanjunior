import type { Metadata } from "next";
import { CctvProfileReport } from "@/components/cctv-profile-report";
import { CrimeProfileReport } from "@/components/crime-profile-report";
import { SeoulMap } from "@/components/seoul-map";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const metadata: Metadata = {
  title: "CCTV 프로파일링 · sanjunior",
};

const SECTIONS = [
  { id: "map", number: "01", title: "서울 지도", content: <SeoulMap /> },
  { id: "cctv", number: "02", title: "CCTV·인구", content: <CctvProfileReport /> },
  { id: "crime", number: "03", title: "5대 범죄", content: <CrimeProfileReport /> },
];

export default function CctvPage() {
  return (
    <Tabs defaultValue="map">
      <TabsList
        aria-label="CCTV 목차"
        className="mx-auto mt-6 w-full max-w-[1180px] overflow-x-auto rounded-2xl border bg-card p-2 text-card-foreground shadow-md"
      >
        {SECTIONS.map((section) => (
          <TabsTrigger key={section.id} value={section.id} className="flex-1">
            <span>{section.number}</span>
            {section.title}
          </TabsTrigger>
        ))}
      </TabsList>
      {SECTIONS.map((section) => (
        <TabsContent key={section.id} value={section.id}>
          {section.content}
        </TabsContent>
      ))}
    </Tabs>
  );
}
