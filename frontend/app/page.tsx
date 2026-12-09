import { SessionAlert } from "@/components/session-alert";

export default function HomePage() {
  return (
    <>
      <SessionAlert />

      <section className="mt-10 grid gap-8 lg:ml-[19%] lg:mr-4 lg:grid-cols-[minmax(0,1fr)_180px] lg:gap-10">
        <div>
          <div className="space-y-1.5">
            {[1, 2].map((banner) => (
              <div
                key={banner}
                role="img"
                aria-label={`배너 이미지 ${banner}`}
                className="aspect-[8/1] min-h-16 overflow-hidden border border-foreground/60"
              >
                <svg
                  aria-hidden="true"
                  className="h-full w-full stroke-foreground/60"
                  preserveAspectRatio="none"
                  viewBox="0 0 100 20"
                >
                  <path d="M0 0 100 20M100 0 0 20" fill="none" strokeWidth="0.2" />
                </svg>
              </div>
            ))}
          </div>

          <div className="mt-6 grid min-h-60 grid-cols-1 gap-1 sm:grid-cols-3">
            {[1, 2, 3].map((card) => (
              <div key={card} className="min-h-60 border border-foreground/60" />
            ))}
          </div>
        </div>

        <aside
          aria-label="사이드 콘텐츠"
          className="aspect-[7/6] border border-foreground/60 lg:mt-20"
        />
      </section>

      <footer
        aria-label="페이지 하단"
        className="mt-auto min-h-[72px] border border-foreground/60"
      />
    </>
  );
}
