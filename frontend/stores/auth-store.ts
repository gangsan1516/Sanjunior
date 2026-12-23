import { create } from "zustand";
import { getApiBaseUrl } from "@/lib/api";

type LoginResponse = {
  approved: boolean;
  access_token?: string;
  user?: { id?: string; email?: string; is_admin?: boolean };
  detail?: string;
};

type SessionResponse = {
  approved: boolean;
  user?: { id?: string; email?: string; is_admin?: boolean };
};

type GoogleSessionResponse = {
  approved: boolean;
  user: {
    id: string;
    email: string | null;
    name: string | null;
    is_admin: boolean;
  } | null;
};

const MISSING_API_MESSAGE =
  "백엔드 서버 주소(NEXT_PUBLIC_API_BASE_URL)가 설정되지 않았습니다.";

type AuthState = {
  authenticated: boolean;
  isAdmin: boolean;
  userName: string | null;
  checkingSession: boolean;
  loggingIn: boolean;
  loginError: string | null;
  sessionError: string | null;
  restoreSession: () => Promise<void>;
  login: (credentials: { email: string; password: string }) => Promise<boolean>;
  logout: () => Promise<void>;
  clearErrors: () => void;
};

export const useAuthStore = create<AuthState>()((set) => ({
  authenticated: false,
  isAdmin: false,
  userName: null,
  // 첫 확인이 끝나기 전에 로그아웃 상태로 판단하지 않도록 true로 시작합니다.
  checkingSession: true,
  loggingIn: false,
  loginError: null,
  sessionError: null,

  async restoreSession() {
    let accessToken: string | null;
    try {
      accessToken = sessionStorage.getItem("access_token");
    } catch {
      set({
        checkingSession: false,
        sessionError: "로그인 상태를 불러올 수 없습니다.",
      });
      return;
    }

    const apiBaseUrl = getApiBaseUrl();
    if (!apiBaseUrl) {
      set({ checkingSession: false, sessionError: MISSING_API_MESSAGE });
      return;
    }
    set({ checkingSession: true });

    try {
      // 이메일 로그인 토큰이 없으면 구글 로그인 쿠키를 백엔드에 확인합니다.
      if (!accessToken) {
        const response = await fetch(`${apiBaseUrl}/auth/session`, {
          credentials: "include",
        });
        if (!response.ok) throw new Error("세션 확인 실패");
        const data: GoogleSessionResponse = await response.json();
        if (data.approved && data.user) {
          set({
            authenticated: true,
            isAdmin: data.user.is_admin,
            userName: data.user.name ?? data.user.email,
          });
        }
        return;
      }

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

      set({
        authenticated: true,
        isAdmin: data.user.is_admin === true,
        userName: data.user.email ?? null,
      });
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

      set({
        authenticated: true,
        isAdmin: data.user.is_admin === true,
        userName: data.user.email ?? null,
        sessionError: null,
      });
      return true;
    } catch {
      set({ loginError: "백엔드 서버에 연결할 수 없습니다." });
      return false;
    } finally {
      set({ loggingIn: false });
    }
  },

  async logout() {
    let accessToken: string | null;
    try {
      accessToken = sessionStorage.getItem("access_token");
      sessionStorage.removeItem("access_token");
    } catch {
      set({ sessionError: "로그아웃 상태를 저장할 수 없습니다." });
      return;
    }

    try {
      const response = await fetch(`${getApiBaseUrl() ?? ""}/auth/logout`, {
        method: "POST",
        // 백엔드가 이 토큰으로 본인 캐릭터를 작업실에서 없앱니다.
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
        credentials: "include",
      });
      if (!response.ok) throw new Error("로그아웃 실패");
    } catch {
      set({ sessionError: "로그아웃하지 못했습니다. 다시 시도해 주세요." });
      return;
    }
    set({
      authenticated: false,
      isAdmin: false,
      userName: null,
      loginError: null,
      sessionError: null,
    });
  },

  clearErrors() {
    set({ loginError: null, sessionError: null });
  },
}));
