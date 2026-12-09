import { create } from "zustand";
import { getApiBaseUrl } from "@/lib/api";

type LoginResponse = {
  approved: boolean;
  access_token?: string;
  user?: { id?: string; email?: string };
  detail?: string;
};

type SessionResponse = {
  approved: boolean;
  user?: { id?: string; email?: string };
};

const MISSING_API_MESSAGE =
  "백엔드 서버 주소(NEXT_PUBLIC_API_BASE_URL)가 설정되지 않았습니다.";

type AuthState = {
  authenticated: boolean;
  checkingSession: boolean;
  loggingIn: boolean;
  loginError: string | null;
  sessionError: string | null;
  restoreSession: () => Promise<void>;
  login: (credentials: { email: string; password: string }) => Promise<boolean>;
  logout: () => void;
  clearErrors: () => void;
};

export const useAuthStore = create<AuthState>()((set) => ({
  authenticated: false,
  checkingSession: false,
  loggingIn: false,
  loginError: null,
  sessionError: null,

  async restoreSession() {
    let accessToken: string | null;
    try {
      accessToken = sessionStorage.getItem("access_token");
    } catch {
      set({ sessionError: "로그인 상태를 불러올 수 없습니다." });
      return;
    }

    if (!accessToken) return;
    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      set({ sessionError: MISSING_API_MESSAGE });
      return;
    }
    set({ checkingSession: true });

    try {
      const response = await fetch(`${apiBaseUrl}/session`, {
        method: "POST",
        headers: { Authorization: `Bearer ${accessToken}` },
      });

      if (response.status === 401) {
        sessionStorage.removeItem("access_token");
        set({ sessionError: "로그인 상태가 만료되었습니다. 다시 로그인해 주세요." });
        return;
      }
      if (!response.ok) throw new Error("세션 확인 실패");

      const data: SessionResponse = await response.json();
      if (!data.approved || !data.user?.id) {
        sessionStorage.removeItem("access_token");
        set({ sessionError: "로그인 상태를 확인할 수 없습니다. 다시 로그인해 주세요." });
        return;
      }

      set({ authenticated: true });
    } catch {
      set({ sessionError: "로그인 상태를 확인할 수 없습니다. 다시 로그인해 주세요." });
    } finally {
      set({ checkingSession: false });
    }
  },

  async login({ email, password }) {
    set({ loginError: null });
    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      set({ loginError: MISSING_API_MESSAGE });
      return false;
    }
    set({ loggingIn: true });

    try {
      const response = await fetch(`${apiBaseUrl}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data: LoginResponse = await response.json().catch(() => ({
        approved: false,
      }));

      if (!response.ok || !data.approved || !data.access_token || !data.user) {
        set({ loginError: data.detail || "로그인에 실패했습니다." });
        return false;
      }

      try {
        sessionStorage.setItem("access_token", data.access_token);
      } catch {
        set({ loginError: "로그인 상태를 저장할 수 없습니다." });
        return false;
      }

      set({ authenticated: true, sessionError: null });
      return true;
    } catch {
      set({ loginError: "백엔드 서버에 연결할 수 없습니다." });
      return false;
    } finally {
      set({ loggingIn: false });
    }
  },

  logout() {
    try {
      sessionStorage.removeItem("access_token");
    } catch {
      set({ sessionError: "로그아웃 상태를 저장할 수 없습니다." });
      return;
    }
    set({ authenticated: false, loginError: null, sessionError: null });
  },

  clearErrors() {
    set({ loginError: null, sessionError: null });
  },
}));
