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
  it("keeps the profile visible and explains a failed logout", async () => {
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
    await wrapper.get('button[type="button"]').trigger("click");
    await flushPromises();

    expect(wrapper.get('[role="alert"]').text()).toBe("暫時無法登出，請稍後再試。");
    expect(wrapper.get("main").text()).toContain(user.email);
    expect(router.currentRoute.value.name).toBe("Profile");
    expect(useAuthStore(pinia).user).toEqual(user);
    expect(wrapper.get('button[type="button"]').attributes("disabled")).toBeUndefined();
  });
});
