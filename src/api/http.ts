interface ApiError {
  message?: string;
  errors?: Record<string, string[]>;
}

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH";
  body?: unknown;
  errorMessage: string;
  allowUnauthorized?: boolean;
}

async function csrfToken(): Promise<string> {
  const response = await fetch("/sanctum/csrf-cookie", {
    credentials: "include",
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error("無法初始化安全驗證，請稍後再試。");
  }

  const cookie = document.cookie
    .split("; ")
    .find((value) => value.startsWith("XSRF-TOKEN="));

  if (!cookie) {
    throw new Error("無法取得驗證 Cookie，請確認瀏覽器允許 Cookie。");
  }

  return decodeURIComponent(cookie.slice("XSRF-TOKEN=".length));
}

export async function apiRequest(path: string, options: RequestOptions): Promise<Response> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json" };

  if (method !== "GET") {
    headers["X-XSRF-TOKEN"] = await csrfToken();
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(path, {
    method,
    credentials: "include",
    cache: "no-store",
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  });

  if (response.ok || (options.allowUnauthorized && response.status === 401)) return response;

  if (response.status === 401) throw new Error("登入已失效，請重新登入。");
  if (response.status === 419) throw new Error("安全驗證已失效，請重新整理頁面後再試。");

  const error: ApiError = await response.json().catch(() => ({}));
  const messages = Object.values(error.errors ?? {}).flat();
  throw new Error(messages.join("\n") || error.message || options.errorMessage);
}
