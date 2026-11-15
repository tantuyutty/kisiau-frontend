export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegistrationDetails extends LoginCredentials {
  name: string;
  password_confirmation: string;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

interface ApiError {
  message?: string;
  errors?: Record<string, string[]>;
}

async function submitAuth(
  action: "login" | "register" | "logout",
  payload?: LoginCredentials | RegistrationDetails,
): Promise<void> {
  const csrfResponse = await fetch("/sanctum/csrf-cookie", {
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  if (!csrfResponse.ok) {
    throw new Error("無法初始化登入驗證，請稍後再試。");
  }

  const csrfCookie = document.cookie
    .split("; ")
    .find((cookie) => cookie.startsWith("XSRF-TOKEN="));

  if (!csrfCookie) {
    throw new Error("無法取得驗證 Cookie，請確認瀏覽器允許 Cookie。");
  }

  const response = await fetch(`/api/v1/auth/${action}`, {
    method: "POST",
    credentials: "include",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "X-XSRF-TOKEN": decodeURIComponent(csrfCookie.slice("XSRF-TOKEN=".length)),
    },
    body: JSON.stringify(payload),
  });

  // An expired session is already logged out.
  if (action === "logout" && response.status === 401) return;

  if (!response.ok) {
    const fallback = {
      login: "登入失敗，請稍後再試。",
      register: "註冊失敗，請稍後再試。",
      logout: "登出失敗，請稍後再試。",
    }[action];
    const error: ApiError = await response.json().catch(() => ({}));
    const messages = Object.values(error.errors ?? {}).flat();
    throw new Error(messages.join("\n") || error.message || fallback);
  }
}

export function login(credentials: LoginCredentials): Promise<void> {
  return submitAuth("login", credentials);
}

export function register(details: RegistrationDetails): Promise<void> {
  return submitAuth("register", details);
}

export function logout(): Promise<void> {
  return submitAuth("logout");
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await fetch("/api/user", {
    credentials: "include",
    headers: { Accept: "application/json" },
    cache: "no-store",
  });

  if (response.status === 401) return null;

  if (!response.ok) {
    throw new Error("無法確認登入狀態，請稍後再試。");
  }

  return response.json();
}
