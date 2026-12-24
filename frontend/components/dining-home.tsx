"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CCTV_PATH, SAJU_PATH, TITANIC_PATH } from "@/lib/routes";
import { useUiStore } from "@/stores/ui-store";

type Room = {
  number: string;
  title: string;
  state: string;
  description: string;
  staff: string;
  greeting: string;
  image: string;
  glow: string;
  href?: string;
};

// href가 없는 방은 아직 준비 중이라 들어갈 수 없습니다.
const ROOMS: Room[] = [
  {
    number: "01",
    title: "타이타닉",
    state: "영업 중",
    description: "승객 명단을 재료로 데이터를 손질하고 생존자를 예측해 보는 방입니다.",
    staff: "AI 셰프",
    greeting: "기록 노트를 펼쳐 두었습니다, 고객님.",
    image: "/dining/kitchen.webp",
    glow: "hover:shadow-[0_0_46px_rgba(180,70,60,0.45)]",
    href: TITANIC_PATH,
  },
  {
    number: "02",
    title: "사주풀이",
    state: "점 불 켜짐",
    description: "촛불과 수정구슬이 켜진 테이블에서 생년월일시로 사주를 살펴봅니다.",
    staff: "AI 점쟁이",
    greeting: "수정구슬에 점 불을 켜 두었습니다.",
    image: "/dining/fortune.webp",
    glow: "hover:shadow-[0_0_46px_rgba(140,110,200,0.45)]",
    href: SAJU_PATH,
  },
  {
    number: "03",
    title: "CCTV",
    state: "REC",
    description: "서울 25개 자치구의 범죄와 CCTV 데이터를 모니터 벽 앞에서 분석합니다.",
    staff: "AI 관제 담당",
    greeting: "모니터로 지켜보고 있습니다.",
    image: "/dining/control.webp",
    glow: "hover:shadow-[0_0_46px_rgba(70,170,125,0.45)]",
    href: CCTV_PATH,
  },
  {
    number: "04",
    title: "다음 실험",
    state: "준비 중",
    description: "아직 단장 중인 방입니다. 덮어 둔 테이블 위에 다음 메뉴가 올라갑니다.",
    staff: "AI 스태프",
    greeting: "아직 메뉴를 고르는 중입니다.",
    image: "/dining/workshop.webp",
    glow: "",
  },
];

// index.css의 dining-door 애니메이션 길이와 맞춥니다.
const DOOR_MS = 2000;
const DOOR_COVERED_MS = 400;

function Divider() {
  return (
    <div aria-hidden="true" className="my-4 flex items-center justify-center gap-3.5">
      <span className="h-px w-20 bg-gradient-to-r from-transparent to-primary" />
      <span className="size-1.5 rotate-45 bg-primary" />
      <span className="h-px w-20 bg-gradient-to-l from-transparent to-primary" />
    </div>
  );
}

function Doors() {
  return (
    <div aria-hidden="true" className="dining-doors fixed inset-0 z-50 overflow-hidden">
      <div className="dining-bloom absolute inset-0" />
      <p className="absolute inset-0 flex items-center justify-center indent-[0.3em] font-noto-serif text-[clamp(1.75rem,5vw,3rem)] font-medium tracking-[0.3em] whitespace-nowrap text-[#3a2810]">
        어서 오십시오
      </p>
      <div className="dining-leaf dining-leaf-left" />
      <div className="dining-leaf dining-leaf-right" />
    </div>
  );
}

function RoomCard({ room }: { room: Room }) {
  const body = (
    <>
      <span className="flex items-center justify-between gap-3">
        <span className="font-playfair text-sm tracking-[0.2em] text-ring">PRIVATE ROOM {room.number}</span>
        <span className="rounded-full border px-3 py-1 text-[11px] tracking-[0.16em] text-muted-foreground">
          {room.state}
        </span>
      </span>
      <span className="relative mt-4 block aspect-[16/10] overflow-hidden rounded-t-[170px] rounded-b-sm border border-[#8f713c]">
        <Image
          src={room.image}
          alt=""
          fill
          sizes="(min-width: 768px) 540px, 100vw"
          className="object-cover transition-transform duration-700 group-hover:scale-110 group-focus-visible:scale-110 motion-reduce:transition-none"
        />
        <span className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/80" />
        <span className="absolute inset-x-3 bottom-4 text-center font-noto-serif text-sm text-[#fdf3d7]">
          “{room.greeting}”
        </span>
      </span>
      <span className="mt-5 flex items-end justify-between gap-4">
        <span className="min-w-0">
          <span className="block font-noto-serif text-2xl">{room.title}</span>
          <span className="mt-2 block text-sm leading-6 break-keep text-muted-foreground">{room.description}</span>
          <span className="mt-3 block text-xs tracking-[0.16em] text-primary">담당 · {room.staff}</span>
        </span>
        {room.href && (
          <span className="flex shrink-0 items-center gap-1.5 rounded-xs border px-4 py-2.5 text-sm transition-colors group-hover:bg-primary group-hover:text-primary-foreground group-focus-visible:bg-primary group-focus-visible:text-primary-foreground">
            입장 <ArrowRight aria-hidden="true" className="size-4" />
          </span>
        )}
      </span>
    </>
  );
  const className = "block h-full rounded-md border bg-[#16110b]/90 p-5";
  if (!room.href) return <div className={className}>{body}</div>;
  return (
    <Link
      href={room.href}
      className={`group ${className} transition duration-300 hover:-translate-y-1.5 hover:border-primary focus-visible:outline-2 focus-visible:outline-ring motion-reduce:transition-none ${room.glow}`}
    >
      {body}
    </Link>
  );
}

function Entrance({ onEnter, disabled }: { onEnter: () => void; disabled: boolean }) {
  return (
    <section
      aria-labelledby="welcome-title"
      className="mx-auto flex w-full max-w-[1180px] flex-1 flex-col justify-between gap-10 py-10"
    >
      <div className="text-center drop-shadow-[0_4px_24px_rgba(0,0,0,0.9)]">
        <p className="indent-[0.5em] font-playfair text-xs tracking-[0.5em] text-ring">AI FINE DINING</p>
        <p className="bg-gradient-to-b from-[#fdf3d7] via-[#ecd09a] to-[#a9823f] bg-clip-text indent-[0.15em] font-playfair text-[clamp(2.2rem,7.4vw,5.2rem)] leading-tight tracking-[0.15em] text-transparent">
          SANJUNIOR
        </p>
        <Divider />
        <p className="indent-[0.42em] text-xs tracking-[0.42em]">PRIVATE ROOMS</p>
      </div>

      <div className="grid items-end gap-10 md:grid-cols-[minmax(0,1.3fr)_minmax(0,300px)]">
        <div className="[text-shadow:0_2px_16px_#000]">
          <p className="text-xs tracking-[0.3em] text-ring">AI 메트르 도텔의 인사</p>
          <h1 id="welcome-title" className="mt-3 text-[clamp(2.1rem,5.2vw,3.5rem)] leading-tight">
            환영합니다, <span className="text-ring">고객님.</span>
          </h1>
          <p className="mt-4 max-w-xl leading-8 break-keep">
            요리 대신 AI 실험을 코스로 대접합니다. AI 에이전트가 운영하는 파인 다이닝 콘셉트의 프로젝트
            공간입니다.
          </p>
          <Button
            type="button"
            size="lg"
            onClick={onEnter}
            disabled={disabled}
            className="mt-7 h-13 rounded-xs px-8 text-base font-bold tracking-[0.08em] disabled:opacity-100"
          >
            프라이빗 룸으로 입장하기 <ArrowRight aria-hidden="true" />
          </Button>
        </div>
        <figure className="relative mx-auto h-[400px] w-full max-w-[300px] overflow-hidden rounded-t-[170px] rounded-b-md border border-primary shadow-2xl">
          <Image
            src="/dining/maitre.webp"
            alt="턱시도를 입고 은쟁반을 든 채 손님을 맞이하는 AI 메트르 도텔"
            fill
            sizes="300px"
            className="object-cover object-[center_18%]"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 to-transparent px-4 pt-12 pb-4 text-center font-noto-serif">
            AI 메트르 도텔 · 산주니어
          </figcaption>
        </figure>
      </div>
    </section>
  );
}

function Corridor({ onExit }: { onExit: () => void }) {
  const titleRef = useRef<HTMLHeadingElement>(null);

  // 화면이 바뀌면 맨 위에서 시작하고, 화면 낭독기도 복도 제목부터 읽게 합니다.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <section aria-labelledby="corridor-title" className="mx-auto w-full max-w-[1180px] py-10">
      <div aria-hidden="true" className="fixed inset-0 -z-10 bg-[#0b0908]">
        <Image src="/dining/corridor.webp" alt="" fill sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-b from-black/35 to-black/60" />
      </div>
      <div className="flex min-h-[260px] flex-wrap items-end justify-between gap-6 [text-shadow:0_2px_16px_#000]">
        <div>
          <p className="font-playfair text-xs tracking-[0.3em] text-ring">AI FINE DINING · PRIVATE ROOMS</p>
          <h1
            id="corridor-title"
            ref={titleRef}
            tabIndex={-1}
            className="mt-3 text-[clamp(1.9rem,4.8vw,3rem)] leading-tight outline-none"
          >
            프라이빗 룸 복도에
            <br />
            <span className="text-ring">오신 것을 환영합니다</span>
          </h1>
          <p className="mt-4 max-w-xl leading-7 break-keep">
            방마다 AI 실험과 프로젝트가 코스처럼 준비되어 있습니다. 명패를 보고 들어갈 방을 골라 주세요.
          </p>
        </div>
        <Button type="button" variant="outline" size="lg" onClick={onExit}>
          <ArrowLeft aria-hidden="true" /> 입구로 나가기
        </Button>
      </div>
      <ul className="mt-10 grid gap-6 md:grid-cols-2">
        {ROOMS.map((room) => (
          <li key={room.number}>
            <RoomCard room={room} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function DiningHome() {
  const [inside, setInside] = useState(() => useUiStore.getState().returnToCorridor);
  const [opening, setOpening] = useState(false);

  useEffect(() => useUiStore.getState().setReturnToCorridor(false), []);

  // 문이 화면을 가린 사이에 입구를 복도로 바꿉니다.
  useEffect(() => {
    if (!opening) return;
    const enter = window.setTimeout(() => setInside(true), DOOR_COVERED_MS);
    const finish = window.setTimeout(() => setOpening(false), DOOR_MS);
    return () => {
      window.clearTimeout(enter);
      window.clearTimeout(finish);
    };
  }, [opening]);

  function handleEnter() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setInside(true);
    else setOpening(true);
  }

  return (
    <>
      {inside ? <Corridor onExit={() => setInside(false)} /> : <Entrance onEnter={handleEnter} disabled={opening} />}
      {opening && <Doors />}
    </>
  );
}
