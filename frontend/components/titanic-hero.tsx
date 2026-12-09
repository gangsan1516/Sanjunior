import Image from "next/image";

export function TitanicHero() {
  return (
    <section
      aria-label="타이타닉 영화 포스터"
      className="relative min-h-[420px] overflow-hidden rounded-2xl border bg-black shadow-xl"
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
      <Image
        src="/titanic-poster.png"
        alt="타이타닉 영화 포스터"
        width={426}
        height={601}
        preload
        className="relative mx-auto h-full max-h-[760px] w-auto max-w-[90%] object-contain drop-shadow-2xl"
      />
    </section>
  );
}
