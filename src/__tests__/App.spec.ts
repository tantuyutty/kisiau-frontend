import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";

const user = { id: 7, name: "Session User", email: "session@example.test" };
const fetchMock = vi.fn<typeof fetch>();
const cleanup: Array<() => void> = [];

beforeEach(() => {
  vi.resetModules();
  window.history.replaceState({}, "", "/dashboard/profile");
  document.cookie = "XSRF-TOKEN=test-csrf; path=/";
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  cleanup.splice(0).forEach((dispose) => dispose());
  document.cookie = "XSRF-TOKEN=; Max-Age=0; path=/";
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("App", () => {
  it("renders the landing page instead of the auth layout at /", async () => {
    window.history.replaceState({}, "", "/");
    fetchMock.mockImplementation(async () => new Response(null, { status: 401 }));

    const [{ default: App }, { default: router }, { createPinia }] = await Promise.all([
      import("@/App.vue"),
      import("@/router"),
      import("pinia"),
    ]);
    const wrapper = mount(App, {
      global: { plugins: [createPinia(), router] },
    });
    cleanup.push(() => {
      wrapper.unmount();
      router.options.history.destroy();
    });
    await router.isReady();
    await flushPromises();

    expect(wrapper.get("main h1").text()).toBe("kisiau");
    expect(wrapper.get("main").text()).toContain("把錢存起來！");
    expect(wrapper.text()).not.toContain("Go Back");
  });

  it("keeps the profile visible and shows an error toast when logout fails", async () => {
    fetchMock.mockImplementation(async (input) => {
      switch (String(input)) {
        case "/api/user":
          return Response.json(user);
        case "/sanctum/csrf-cookie":
          return new Response(null, { status: 204 });
        case "/api/v1/auth/logout":
          return Response.json({ message: "暫時無法登出，請稍後再試。" }, { status: 503 });
        default:
          throw new Error(`Unexpected request: ${String(input)}`);
      }
    });

    const [{ default: App }, { default: router }, { createPinia }, { useAuthStore }] =
      await Promise.all([
        import("@/App.vue"),
        import("@/router"),
        import("pinia"),
        import("@/stores/auth"),
      ]);
    const pinia = createPinia();
    const wrapper = mount(App, {
      global: { plugins: [pinia, router] },
    });
    cleanup.push(() => {
      wrapper.unmount();
      router.options.history.destroy();
    });
    await router.isReady();
    await flushPromises();

    expect(wrapper.get("main").text()).toContain(user.email);
    const logout = wrapper.get("button.logout-btn");
    await logout.trigger("click");
    await flushPromises();

    await vi.waitFor(() => {
      const toast = document.querySelector('[data-slot="viewport"]');
      expect(toast?.querySelector('[data-slot="title"]')?.textContent).toBe("登出失敗");
      expect(toast?.querySelector('[data-slot="description"]')?.textContent).toBe(
        "暫時無法登出，請稍後再試。",
      );
    });
    expect(wrapper.get("main").text()).toContain(user.email);
    expect(router.currentRoute.value.name).toBe("Profile");
    expect(useAuthStore(pinia).user).toEqual(user);
    expect(logout.attributes("disabled")).toBeUndefined();
  });
});
