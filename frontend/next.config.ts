import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // 예전 한글 주소로 들어온 방문자를 새 영문 주소로 보낸다.
  async redirects() {
    return [
      { source: encodeURI("/타이타닉"), destination: "/titanic", permanent: true },
      { source: encodeURI("/사주풀이"), destination: "/saju", permanent: true },
    ];
  },
};

export default nextConfig;
