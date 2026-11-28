<script setup lang="ts">
import { computed, ref, useTemplateRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '@nuxt/ui/composables/useToast'
import { useDashboardColorMode } from '@/composables/dashboard-color-mode'
import { useAuthStore } from '@/stores/auth'
import { buttonUi } from '@/styles/button'
import { fieldThemeProps, fieldThemeUi } from '@/styles/field'
import { SelectUi } from '@/styles/select'
import { ArrowLeftRight, House, Menu, PanelLeftClose, PanelLeftOpen, Wallet, X } from '@lucide/vue'

const overview = { name: 'Overview', label: '總覽', icon: House } as const
const navItems = [
  overview,
  { name: 'Accounts', label: '帳戶', icon: Wallet },
  { name: 'Transactions', label: '交易', icon: ArrowLeftRight },
] as const

const settingsPopoverContent = { side: 'top', align: 'start', 'aria-label': '個人設置' } as const
const dashboardUi = { ...fieldThemeUi, select: SelectUi }

const { state: dashboardColorMode } = useDashboardColorMode()
const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const mobileNavOpen = ref(false)
const mobileNav = useTemplateRef<HTMLElement>('mobileNav')
const isLoggingOut = ref(false)
const toast = useToast()

watch(mobileNavOpen, (open, _, onCleanup) => {
  if (!open) return

  const viewport = window.matchMedia('(max-width: 768px)')
  const closeOnDesktop = ({ matches }: MediaQueryListEvent) => {
    if (!matches) mobileNavOpen.value = false
  }
  viewport.addEventListener('change', closeOnDesktop)
  onCleanup(() => viewport.removeEventListener('change', closeOnDesktop))
})

function restoreMobileNavFocus(event: Event) {
  const button = mobileNav.value?.querySelector('button')
  if (!button?.getClientRects().length) return

  event.preventDefault()
  button.focus()
}

const handleLogout = async () => {
  if (isLoggingOut.value) return

  isLoggingOut.value = true

  try {
    await auth.signOut()
    await router.replace({ name: 'Login' })

    toast.add({ title: '已成功登出', description: '', color: 'success', progress: false })
  } catch (error) {
    toast.add({
      title: '登出失敗',
      description: error instanceof Error ? error.message : '請稍後再試。',
      color: 'error',
    })
  } finally {
    isLoggingOut.value = false
  }
}
</script>

<template>
  <UDashboardGroup
    id="dashboard"
    class="static dashboard-layout"
    :class="{ dark: dashboardColorMode === 'dark' }"
    unit="px"
    storage="local"
  >
    <div ref="mobileNav" class="dashboard-mobile-nav">
      <UDashboardSidebarToggle
        class="mobile-nav-toggle text-base"
        variant="solid"
        :ui="buttonUi"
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
        <UDashboardSidebarToggle
          variant="solid"
          :ui="buttonUi"
          :icon="X"
          aria-label="關閉導覽選單"
        />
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
        <UPopover
          :content="settingsPopoverContent"
          :portal="false"
          :ui="{ content: 'z-10 rounded-2xl min-w-64 ring-2' }"
        >
          <UButton
            icon="i-lucide-menu"
            label="個人設置"
            :title="collapsed ? '個人設置' : undefined"
            class="nav-btn"
            color="neutral"
            :ui="{ ...buttonUi, label: collapsed ? 'sr-only' : undefined }"
          />

          <template #content="{ close }">
            <div class="grid gap-1 border-default p-1">
              <UButton
                :to="{ name: 'Settings' }"
                icon="i-lucide-settings"
                label="設置"
                exact
                color="neutral"
                variant="ghost"
                class="rounded-xl"
                @click="close"
              />
              <UButton
                :to="{ name: 'Landing' }"
                icon="i-lucide-arrow-left"
                label="回首頁"
                color="neutral"
                variant="ghost"
                class="rounded-xl"
                @click="close"
              />
            </div>
            <div class="grid border-t border-default p-1">
              <UButton
                icon="i-lucide-log-out"
                :label="isLoggingOut ? '登出中...' : '登出'"
                :loading="isLoggingOut"
                color="error"
                variant="ghost"
                class="rounded-xl"
                @click="handleLogout"
              />
            </div>
          </template>
        </UPopover>
      </template>
    </UDashboardSidebar>
    <main>
      <UTheme :ui="dashboardUi" :props="fieldThemeProps">
        <RouterView />
      </UTheme>
    </main>
  </UDashboardGroup>
</template>

<style scoped>
@reference '../styles/globals.css';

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
  content: '';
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

.nav-btn {
  display: inline-flex;
  gap: 8px;
  text-align: center;
  align-items: center;
  height: 44px;
  width: 100%;
}

main {
  @apply md:ks-shadow;

  grid-area: 1 / 2;
  min-height: 0;
  overflow: auto;
  padding: 24px 32px;
  border-radius: 16px;
  scrollbar-width: thin;
  scrollbar-gutter: stable;
}

@media (width > 768px) {
  .dashboard-layout > :deep(.dashboard-sidebar[data-collapsed='true']) {
    .nav-btn,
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
  }
}

@media (max-width: 768px) {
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
    padding: 0;
  }
}
</style>
