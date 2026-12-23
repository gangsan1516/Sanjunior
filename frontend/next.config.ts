import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 예전 한글 주소와 없앤 화면 주소로 들어온 방문자를 지금 주소로 보낸다.
  async redirects() {
    return [
      { source: encodeURI("/피처작업"), destination: "/titanic", permanent: true },
      { source: encodeURI("/사주풀이"), destination: "/saju", permanent: true },
      { source: "/saju/four-pillars", destination: "/saju", permanent: false },
    ];
  },
};

export default nextConfig;
