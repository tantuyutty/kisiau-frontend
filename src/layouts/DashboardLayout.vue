<script setup lang="ts">
import { ref, useTemplateRef, watch } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "@nuxt/ui/composables/useToast";
import { useAuthStore } from "@/stores/auth";
import {
  ArrowLeft,
  ArrowLeftRight,
  House,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  UserRound,
  Wallet,
  X,
} from "@lucide/vue";

const navItems = [
  { name: "Overview", label: "總覽", icon: House },
  { name: "Accounts", label: "帳戶", icon: Wallet },
  { name: "Transactions", label: "交易", icon: ArrowLeftRight },
] as const;

const dashboardThemeKey = "kisiau-dashboard-theme";

function readDashboardTheme(): boolean {
  try {
    return window.localStorage.getItem(dashboardThemeKey) === "dark";
  } catch {
    return false;
  }
}

const auth = useAuthStore();
const router = useRouter();
const mobileNavOpen = ref(false);
const mobileNav = useTemplateRef<HTMLElement>("mobileNav");
const isLoggingOut = ref(false);
const errorMessage = ref("");
const isDark = ref(readDashboardTheme());
const toast = useToast();

function toggleDashboardTheme(): void {
  isDark.value = !isDark.value;
  try {
    window.localStorage.setItem(dashboardThemeKey, isDark.value ? "dark" : "light");
  } catch {
    // Keep the in-memory preference when browser storage is unavailable.
  }
}

watch(mobileNavOpen, (open, _, onCleanup) => {
  if (!open) return;

  const viewport = window.matchMedia("(max-width: 700px)");
  const closeOnDesktop = ({ matches }: MediaQueryListEvent) => {
    if (!matches) mobileNavOpen.value = false;
  };
  viewport.addEventListener("change", closeOnDesktop);
  onCleanup(() => viewport.removeEventListener("change", closeOnDesktop));
});

function restoreMobileNavFocus(event: Event) {
  const button = mobileNav.value?.querySelector("button");
  if (!button?.getClientRects().length) return;

  event.preventDefault();
  button.focus();
}

const handleLogout = async () => {
  if (isLoggingOut.value) return;

  isLoggingOut.value = true;
  errorMessage.value = "";

  try {
    await auth.signOut();
    await router.replace({ name: "Login" });

    toast.add({ title: "登出", description: "", color: "success", progress: false });
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "登出失敗，請稍後再試。";
  } finally {
    isLoggingOut.value = false;
  }
};
</script>

<template>
  <UDashboardGroup
    id="dashboard"
    class="static dashboard-layout"
    :class="{ dark: isDark }"
    unit="px"
    storage="local"
  >
    <div ref="mobileNav" class="dashboard-mobile-nav">
      <UDashboardSidebarToggle
        class="ks-btn mobile-nav-toggle text-base"
        label="導覽選單"
        aria-label="導覽選單"
        aria-haspopup="dialog"
        :aria-expanded="mobileNavOpen"
        :icon="Menu"
      />
    </div>
    <UDashboardSidebar
      v-model:open="mobileNavOpen"
      id="navigation"
      collapsible
      resizable
      :default-size="220"
      :min-size="168"
      :max-size="360"
      :collapsed-size="64"
      class="dashboard-sidebar"
      role="navigation"
      aria-label="後台導覽"
      mode="slideover"
      toggle-side="right"
      :menu="{
        side: 'left',
        title: '後台導覽',
        portal: '#dashboard',
        content: { onCloseAutoFocus: restoreMobileNavFocus },
      }"
      :ui="{
        root: 'flex lg:flex min-h-0 min-w-0 border-0',
        header:
          'dashboard-mobile-header h-auto justify-between border-b border-default p-0 pb-4 sm:px-0',
        body: 'flex-none overflow-visible p-0 sm:px-0',
        footer: 'mt-auto block p-0 sm:px-0',
        handle: 'dashboard-resize-handle before:hidden',
        content:
          'max-w-72 sm:max-w-72 gap-4 overflow-y-auto divide-y-0 border-e-2 border-default p-4 motion-reduce:animate-none',
        overlay: 'bg-black/40 motion-reduce:animate-none',
      }"
    >
      <template #header>
        <h2 class="text-lg font-bold">後台導覽</h2>
      </template>

      <template #toggle>
        <UDashboardSidebarToggle class="ks-btn" :icon="X" aria-label="關閉導覽選單" />
      </template>

      <template #default="{ collapsed }">
        <div class="nav-primary">
          <RouterLink
            v-for="item in navItems"
            :key="item.name"
            class="ks-btn nav-btn"
            :to="{ name: item.name }"
            :title="collapsed ? item.label : undefined"
          >
            <component :is="item.icon" class="nav-icon" :size="20" aria-hidden="true" />
            <span class="nav-label">{{ item.label }}</span>
          </RouterLink>
        </div>
      </template>

      <template #footer="{ collapsed, collapse }">
        <button
          class="ks-btn sidebar-collapse"
          type="button"
          :aria-expanded="!collapsed"
          :aria-label="collapsed ? '展開側欄' : '收合側欄'"
          :title="collapsed ? '展開側欄' : '收合側欄'"
          @click="collapse(!collapsed)"
        >
          <PanelLeftOpen v-if="collapsed" :size="20" aria-hidden="true" />
          <PanelLeftClose v-else :size="20" aria-hidden="true" />
        </button>
        <div class="nav-footer" role="group" aria-label="個人設置">
          <button
            class="ks-btn nav-btn theme-toggle"
            type="button"
            :aria-pressed="isDark"
            :title="collapsed ? '深色模式' : undefined"
            @click="toggleDashboardTheme"
          >
            <Moon class="nav-icon" :size="20" aria-hidden="true" />
            <span class="nav-label">深色模式</span>
          </button>
          <RouterLink
            class="ks-btn nav-btn"
            :to="{ name: 'Profile' }"
            :title="collapsed ? '個人資料' : undefined"
          >
            <UserRound class="nav-icon" :size="20" aria-hidden="true" />
            <span class="nav-label">個人資料</span>
          </RouterLink>
          <div class="back-logout">
            <RouterLink
              class="ks-btn nav-btn"
              :to="{ name: 'Landing' }"
              :title="collapsed ? '回首頁' : undefined"
            >
              <ArrowLeft class="nav-icon" :size="20" aria-hidden="true" />
              <span class="nav-label">回首頁</span>
            </RouterLink>
            <button
              class="ks-btn logout-btn"
              type="button"
              :disabled="isLoggingOut"
              :title="collapsed ? '登出' : undefined"
              @click="handleLogout"
            >
              <LogOut class="nav-icon" :size="20" aria-hidden="true" />
              <span class="nav-label">{{ isLoggingOut ? "登出中..." : "登出" }}</span>
            </button>
          </div>
          <p v-if="errorMessage" class="logout-error" role="alert">{{ errorMessage }}</p>
        </div>
      </template>
    </UDashboardSidebar>
    <main id="dashboard-content">
      <RouterView />
    </main>
  </UDashboardGroup>
</template>

<style scoped>
.dashboard-layout {
  display: grid;
  padding: 8px;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  height: 100dvh;
  overflow: hidden;
  color-scheme: light;
  background-color: var(--ui-bg);
  color: var(--ui-text);
}

.dashboard-layout.dark {
  color-scheme: dark;
}

.dashboard-layout > :deep(.dashboard-sidebar) {
  grid-area: 1 / 1;
  padding-inline-end: 8px;
}

.dashboard-mobile-nav,
.dashboard-layout > :deep(.dashboard-sidebar > .dashboard-mobile-header) {
  display: none;
}

.dashboard-layout > :deep(.dashboard-resize-handle) {
  display: grid;
  grid-area: 1 / 1;
  justify-self: end;
  place-items: center;
  width: 8px;
  z-index: 1;
}

.dashboard-layout > :deep(.dashboard-resize-handle)::after {
  content: "";
  width: 2px;
  height: 32px;
  border-radius: 2px;
  background: var(--ui-border-accented);
}

.dashboard-layout > :deep(.dashboard-resize-handle:hover)::after {
  background: var(--ui-text-muted);
}

.sidebar-collapse {
  margin: 0 0 8px auto;
}

.nav-primary {
  display: grid;
  gap: 12px;
}

.nav-primary .router-link-active {
  background-color: light-dark(lightgoldenrodyellow, #3d391d);
}

.nav-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-btn {
  display: inline-flex;
  gap: 8px;
  text-align: center;
  align-items: center;
  height: 44px;
  width: 100%;
}

.nav-footer .nav-btn {
  text-align: center;
}

.theme-toggle[aria-pressed="true"] {
  background-color: var(--ui-bg-elevated);
}

.logout-btn {
  display: flex;
  gap: 8px;
  flex: 0 0 auto;
  width: auto;
  white-space: nowrap;
  background-color: light-dark(pink, #4c1c2b);
  &:hover,
  &:active {
    background-color: light-dark(lightpink, #652337);
  }
}

.back-logout {
  display: flex;
  gap: 8px;
}

.back-logout > a {
  flex: 1;
  min-width: 0;
}

.logout-error {
  padding: 0.6rem;
  border-radius: 4px;
  background-color: light-dark(#fee2e2, #450a0a);
  color: light-dark(#b91c1c, #fecaca);
  font-size: 0.9rem;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

main {
  grid-area: 1 / 2;
  min-height: 0;
  overflow: auto;
  padding: 24px;
  border-radius: 16px;
  scrollbar-width: thin;
  scrollbar-gutter: stable;
}

@media (width > 700px) {
  .dashboard-layout > :deep(.dashboard-sidebar[data-collapsed="true"]) {
    .nav-btn,
    .logout-btn,
    .sidebar-collapse {
      display: grid;
      width: 100%;
      place-items: center;
    }

    .nav-icon {
      display: block;
    }

    .nav-label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }

    .back-logout {
      flex-direction: column;
    }

    .logout-error {
      position: absolute;
      inset-inline-start: 100%;
      inset-block-end: 0;
      z-index: 2;
      width: max-content;
      max-width: 14rem;
    }
  }
}

@media (max-width: 700px) {
  .dashboard-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 16px;
  }

  .dashboard-mobile-nav {
    display: block;
    grid-area: 1 / 1;
  }

  .mobile-nav-toggle {
    display: flex;
    width: 100%;
    align-items: center;
  }

  .dashboard-layout > :deep(.dashboard-resize-handle),
  .dashboard-layout > :deep(.dashboard-sidebar),
  .sidebar-collapse {
    display: none;
  }

  main {
    grid-area: 2 / 1;
    padding: 12px 12px;
  }
}
</style>
