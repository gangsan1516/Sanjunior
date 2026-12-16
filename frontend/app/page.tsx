import Link from "next/link";
import { SessionAlert } from "@/components/session-alert";
import { Button } from "@/components/ui/button";
import { SAJU_PATH, TITANIC_PATH } from "@/lib/routes";

export default function HomePage() {
  return (
    <>
      <SessionAlert />

      <section className="mx-auto mt-10 flex w-full max-w-[830px] flex-wrap items-center gap-8">
        <div className="flex min-w-0 flex-[1_1_340px] flex-col gap-4">
          <span className="text-xs font-bold tracking-[0.12em] text-emerald-700 dark:text-emerald-400">
            SAN · JUNIOR
          </span>
          <h1 className="text-4xl font-black leading-tight sm:text-[42px]">
            한 걸음씩 오르는
            <br />
            주니어의 산.
          </h1>
          <p className="leading-7 text-muted-foreground">
            프로젝트 하나가 깃발 하나예요.
            <br />
            타이타닉, 사주풀이를 지나 다음 봉우리로 올라가요.
          </p>
          <div className="mt-1 flex flex-wrap gap-2.5">
            <Button asChild size="lg" className="h-11 rounded-full px-5 font-bold">
              <Link href={TITANIC_PATH}>타이타닉 시작하기</Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="h-11 rounded-full px-5 font-bold">
              <Link href={SAJU_PATH}>사주풀이 보기</Link>
            </Button>
          </div>
        </div>

        <div className="min-w-0 flex-[1_1_400px]">
          <svg
            role="img"
            aria-label="산을 오르는 길 위에 프로젝트 깃발이 꽂힌 그림"
            viewBox="0 0 440 330"
            className="h-auto w-full text-foreground"
          >
            <circle cx="330" cy="80" r="38" fill="#f2b84b" />
            <path d="M0 330 L120 150 L190 230 L290 70 L440 330Z" fill="#cfe3d6" />
            <path
              d="M0 330 L90 220 L160 280 L250 170 L360 260 L440 210 V330Z"
              fill="#2f7a57"
            />
            <path d="M290 70 L264 112 L280 104 L292 116 L304 102 L318 112Z" fill="#ffffff" />
            <path
              d="M40 320 C120 300 150 270 200 262 S270 220 250 180 S280 120 290 74"
              stroke="currentColor"
              strokeWidth="3"
              strokeDasharray="6 7"
              strokeLinecap="round"
              fill="none"
            />
            <line x1="150" y1="276" x2="150" y2="224" stroke="currentColor" strokeWidth="3" />
            <path d="M150 224 h76 l-8 12 l8 12 h-76Z" fill="#457b9d" />
            <line x1="256" y1="192" x2="256" y2="152" stroke="currentColor" strokeWidth="3" />
            <path d="M256 152 h76 l-8 12 l8 12 h-76Z" fill="#e76f51" />
            <line x1="290" y1="74" x2="290" y2="12" stroke="currentColor" strokeWidth="3" />
            <path
              d="M290 12 h94 l-8 12 l8 12 h-94Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="4 3"
            />
            <text
              x="184"
              y="240.5"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="#ffffff"
            >
              타이타닉
            </text>
            <text
              x="290"
              y="168.5"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="#ffffff"
            >
              사주풀이
            </text>
            <text
              x="333"
              y="28.5"
              textAnchor="middle"
              fontSize="13"
              fontWeight="700"
              fill="currentColor"
            >
              다음 봉우리
            </text>
          </svg>
        </div>
      </section>
    </>
  );
}
