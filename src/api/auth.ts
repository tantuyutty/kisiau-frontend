import { apiRequest } from "./http";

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
  default_account_id: number | null;
}

export async function login(credentials: LoginCredentials): Promise<void> {
  await apiRequest("/api/v1/auth/login", {
    method: "POST",
    body: credentials,
    errorMessage: "登入失敗，請稍後再試。",
  });
}

export async function register(details: RegistrationDetails): Promise<void> {
  await apiRequest("/api/v1/auth/register", {
    method: "POST",
    body: details,
    errorMessage: "註冊失敗，請稍後再試。",
  });
}

export async function logout(): Promise<void> {
  await apiRequest("/api/v1/auth/logout", {
    method: "POST",
    errorMessage: "登出失敗，請稍後再試。",
    // An expired session is already logged out.
    allowUnauthorized: true,
  });
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const response = await apiRequest("/api/user", {
    errorMessage: "無法確認登入狀態，請稍後再試。",
    allowUnauthorized: true,
  });

  if (response.status === 401) return null;

  return response.json();
}

export async function updateDefaultAccount(accountId: number | null): Promise<number | null> {
  const response = await apiRequest("/api/v1/user/default-account", {
    method: "PATCH",
    body: { default_account_id: accountId },
    errorMessage: "無法更新預設帳戶，請稍後再試。",
  });
  const settings: Pick<AuthUser, "default_account_id"> = await response.json();
  return settings.default_account_id;
}
