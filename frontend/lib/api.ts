const LOCAL_API_BASE_URL = "http://127.0.0.1:8080";

function isLocalHostname(hostname: string): boolean {
  return hostname === "127.0.0.1" || hostname === "localhost";
}

/**
 * 백엔드 API 기본 URL을 반환합니다.
 * 배포 환경에서 NEXT_PUBLIC_API_BASE_URL이 누락되거나 유효하지 않으면 null을 반환합니다.
 */
export function getApiBaseUrl(): string | null {
  const configured = process.env.NEXT_PUBLIC_API_BASE_URL?.trim().replace(
    /\/+$/,
    ""
  );
  if (configured) {
    if (
      configured.startsWith("http://") ||
      configured.startsWith("https://") ||
      configured.startsWith("/")
    ) {
      return configured;
    }
    return null;
  }

  if (
    process.env.NODE_ENV === "development" ||
    (typeof window !== "undefined" && isLocalHostname(window.location.hostname))
  ) {
    return LOCAL_API_BASE_URL;
  }

  return null;
}
