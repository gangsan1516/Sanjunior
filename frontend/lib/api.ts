const LOCAL_API_BASE_URL = "http://localhost:8080";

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

/** 백엔드 API를 호출해 JSON을 반환합니다. 실패하면 백엔드의 detail 메시지로 오류를 발생시킵니다. */
export function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const apiBaseUrl = getApiBaseUrl();
  if (!apiBaseUrl) {
    return Promise.reject(
      new Error(
        "백엔드 서버 주소(NEXT_PUBLIC_API_BASE_URL)가 설정되지 않았습니다."
      )
    );
  }
  return fetch(`${apiBaseUrl}${path}`, init).then(async (response) => {
    if (!response.ok) {
      const body: unknown = await response.json().catch(() => null);
      const detail =
        body && typeof body === "object" && "detail" in body
          ? body.detail
          : null;
      throw new Error(
        typeof detail === "string" ? detail : "요청을 처리하지 못했습니다."
      );
    }
    return response.json() as Promise<T>;
  });
}
