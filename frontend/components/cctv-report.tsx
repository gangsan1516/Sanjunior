"use client";

import { useState, type ReactNode } from "react";
import { Cctv, List, X } from "lucide-react";
import { CorridorLink } from "@/components/corridor-link";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export type CctvSection = {
  id: string;
  number: string;
  title: string;
  content: ReactNode;
};

export type CctvSectionGroup = { title: string; sections: CctvSection[] };

// 목차 보기 버튼으로 목차를 열고, 고른 단계 하나만 본문에 보여 줍니다.
export function CctvReport({ groups }: { groups: CctvSectionGroup[] }) {
  const sections = groups.flatMap((group) => group.sections);
  const [activeSection, setActiveSection] = useState(sections[0].id);
  const [isOpen, setIsOpen] = useState(false);
  const Icon = isOpen ? X : List;

  return (
    <Tabs
      value={activeSection}
      onValueChange={(value) => {
        setActiveSection(value);
        setIsOpen(false);
      }}
      className="mx-auto mt-6 flex w-full max-w-[1180px] flex-col gap-3"
    >
      <div>
        <CorridorLink />
      </div>
      <div className="relative flex h-48 items-center justify-between overflow-hidden rounded-2xl bg-linear-to-br from-[#06120c] via-[#0e2a1e] to-[#1d5a42] px-8 sm:h-64">
        <div>
          <p className="text-sm text-primary">Seoul CCTV</p>
          <p className="mt-1 text-2xl font-bold sm:text-3xl">
            서울 25개 자치구 데이터 분석
          </p>
        </div>
        <Cctv aria-hidden="true" className="size-28 text-primary/80 sm:size-40" />
      </div>

      <div className="flex justify-end">
        <Button
          type="button"
          aria-expanded={isOpen}
          aria-controls="cctv-contents"
          onClick={() => setIsOpen((previous) => !previous)}
          className="h-10 rounded-xl px-4 font-bold shadow-md"
        >
          <Icon aria-hidden="true" />
          {isOpen ? "목차 닫기" : "목차 보기"}
        </Button>
      </div>

      <TabsList
        id="cctv-contents"
        aria-label="CCTV 목차"
        hidden={!isOpen}
        className="grid gap-4 rounded-2xl border bg-card p-2 text-card-foreground shadow-md sm:grid-cols-3"
      >
        {groups.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <p className="px-2 pb-1 text-xs font-bold">{group.title}</p>
            {group.sections.map((section) => (
              <TabsTrigger
                key={section.id}
                value={section.id}
                className="justify-start"
              >
                <span>{section.number}</span>
                {section.title}
              </TabsTrigger>
            ))}
          </div>
        ))}
      </TabsList>

      <article className="rounded-2xl border bg-card p-4 text-card-foreground sm:p-5">
        <header className="flex items-center gap-3 border-b pb-4">
          <Cctv aria-hidden="true" className="size-10 shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-bold leading-tight sm:text-2xl">
              내가 서울시장이라면 CCTV 1,000대를 어디에 배분할까?
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Seoul CCTV · Data Analysis Project
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-muted px-3 py-1 text-xs">
            실습 프로젝트 02
          </span>
        </header>
        {sections.map((section) => (
          <TabsContent key={section.id} value={section.id} className="pt-4">
            <h2 className="text-lg font-bold">
              {section.number} {section.title}
            </h2>
            {section.content}
          </TabsContent>
        ))}
      </article>
    </Tabs>
  );
}
