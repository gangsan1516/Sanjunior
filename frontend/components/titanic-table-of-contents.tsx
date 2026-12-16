"use client";

import { useState } from "react";
import Link from "next/link";
import { List, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TITANIC_PATH } from "@/lib/routes";
import {
  TITANIC_CONTENT_ID,
  TITANIC_SECTIONS,
  type TitanicSectionId,
} from "@/lib/titanic-sections";
import { useTitanicStore } from "@/stores/titanic-store";

const GROUPS = [...new Set(TITANIC_SECTIONS.map((section) => section.group))];

// 스크롤해도 화면 위에 고정됩니다. 고정 범위는 부모 요소이므로 본문과 같은 부모 안에 두어야 합니다.
export function TitanicTableOfContents({
  activeSection,
}: {
  activeSection: TitanicSectionId;
}) {
  const [isOpen, setIsOpen] = useState(true);
  const setActiveSection = useTitanicStore((state) => state.setActiveSection);
  const Icon = isOpen ? X : List;

  return (
    <div className="pointer-events-none sticky top-2 z-20 flex items-start justify-end gap-2">
      <nav
        id="titanic-contents"
        aria-label="타이타닉 목차"
        hidden={!isOpen}
        className="pointer-events-auto min-w-0 flex-1 overflow-x-auto rounded-2xl border bg-card p-2 text-card-foreground shadow-md"
      >
        <div className="flex w-max min-w-full gap-4">
          {GROUPS.map((group) => (
            <div key={group} className="flex-1">
              <p className="px-2 pb-1 text-xs font-bold">{group}</p>
              <ol className="flex gap-1">
                {TITANIC_SECTIONS.filter(
                  (section) => section.group === group
                ).map((section) => {
                  const isActive = section.id === activeSection;
                  return (
                    <li key={section.id}>
                      <Button
                        asChild
                        variant="ghost"
                        className={`h-9 gap-2 rounded-xl px-2 ${
                          isActive
                            ? "bg-muted font-bold"
                            : "font-normal text-muted-foreground"
                        }`}
                      >
                        <Link
                          href={`${TITANIC_PATH}#${TITANIC_CONTENT_ID}`}
                          aria-current={isActive ? "step" : undefined}
                          onClick={() => setActiveSection(section.id)}
                        >
                          <span>{section.number}</span>
                          {section.title}
                        </Link>
                      </Button>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      </nav>
      <Button
        type="button"
        aria-expanded={isOpen}
        aria-controls="titanic-contents"
        onClick={() => setIsOpen((previous) => !previous)}
        className="pointer-events-auto h-10 rounded-xl border-white/40 px-3 font-bold shadow-md sm:px-4"
      >
        <Icon aria-hidden="true" />
        <span className="max-sm:sr-only">
          {isOpen ? "목차 닫기" : "목차 열기"}
        </span>
      </Button>
    </div>
  );
}
