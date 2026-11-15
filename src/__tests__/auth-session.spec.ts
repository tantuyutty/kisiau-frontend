import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const user = { id: 7, name: "Session User", email: "session@example.test" };
const fetchMock = vi.fn<typeof fetch>();
const cleanup: Array<() => void> = [];

async function openPage(path: string) {
  const [{ createPinia, setActivePinia }, { default: router }, { useAuthStore }] =
    await Promise.all([
      import("pinia"),
      import("@/router"),
      import("@/stores/auth"),
    ]);

  setActivePinia(createPinia());
  const auth = useAuthStore();
  expect(auth.user).toBeNull();
  cleanup.push(() => router.options.history.destroy());
  await router.push(path);
  return { router, auth };
}

beforeEach(() => {
  vi.resetModules();
  window.history.replaceState({}, "", "/");
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup.splice(0).forEach((destroy) => destroy());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("cookie-backed session restoration", () => {
  it.each(["/", "/login", "/register"])(
    "restores the user after reloading the public page %s",
    async (path) => {
      fetchMock.mockImplementation(async () => Response.json(user));
      const first = await openPage(path);
      expect(first.auth.user).toEqual(user);

      first.router.options.history.destroy();
      vi.resetModules();
      const reloaded = await openPage(path);
      expect(reloaded.auth.user).toEqual(user);
      expect(reloaded.router.currentRoute.value.path).toBe(path);
    },
  );

  it("keeps an anonymous visitor on the public page", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 401 }));
    const { router, auth } = await openPage("/");
    expect(auth.user).toBeNull();
    expect(router.currentRoute.value.path).toBe("/");
  });

  it("restores a session on a protected page and rejects it once expired", async () => {
    fetchMock.mockImplementation(async () => Response.json(user));
    const { router, auth } = await openPage("/dashboard/profile");
    expect(auth.user).toEqual(user);
    expect(router.currentRoute.value.name).toBe("Profile");

    await router.push("/");
    fetchMock.mockImplementation(async () => new Response(null, { status: 401 }));
    await router.push("/dashboard/profile");
    expect(auth.user).toBeNull();
    expect(router.currentRoute.value.name).toBe("Login");
    expect(router.currentRoute.value.query.redirect).toBe("/dashboard/profile");
  });

  it("keeps public pages usable when session verification fails", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 503 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { router, auth } = await openPage("/");
    expect(auth.user).toBeNull();
    expect(router.currentRoute.value.path).toBe("/");
  });

  it("denies protected pages when session verification fails", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 503 }));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { router, auth } = await openPage("/dashboard/profile");
    expect(auth.user).toBeNull();
    expect(router.currentRoute.value.name).toBe("Login");
    expect(router.currentRoute.value.query).toEqual({
      redirect: "/dashboard/profile",
      session_error: "1",
    });
  });
});
