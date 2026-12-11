import Image from "next/image";

export function TitanicHero() {
  return (
    <section
      aria-label="타이타닉 영화 포스터"
      className="relative flex min-h-[420px] items-center justify-center overflow-hidden rounded-2xl bg-black shadow-xl"
    >
      <Image
        src="/titanic-poster.png"
        alt=""
        aria-hidden="true"
        fill
        sizes="(min-width: 1024px) 480px, 100vw"
        className="scale-110 object-cover opacity-60 blur-xl"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-r from-black/50 via-black/10 to-black/50"
      />
      {/* 포스터 하단 글자 영역(약 400px 아래)은 잘라내고, 가장자리 흰 테두리는 마스크로 배경에 녹입니다. */}
      <div className="relative aspect-[426/400] w-[90%] max-w-[480px] mask-x-from-85% mask-t-from-92% mask-b-from-55%">
        <Image
          src="/titanic-poster.png"
          alt="타이타닉 영화 포스터"
          fill
          sizes="(min-width: 1024px) 480px, 90vw"
          preload
          className="object-cover object-top"
        />
      </div>
    </section>
  );
}
