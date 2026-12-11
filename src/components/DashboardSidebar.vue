<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from '@nuxt/ui/composables/useToast'
import { useAuthStore } from '@/stores/auth'
import { buttonUi, ghostButtonUi } from '@/styles/button'
import { ArrowLeftRight, House, Menu, Wallet, X } from '@lucide/vue'
import type { NavigationMenuItem } from '@nuxt/ui'
import { SelectUi } from '@/styles/select'

const navItems: NavigationMenuItem[] = [
  { label: '總覽', icon: House, to: '/dashboard/overview' },
  { label: '帳戶', icon: Wallet, to: '/dashboard/accounts' },
  { label: '交易', icon: ArrowLeftRight, to: '/dashboard/transactions' },
]

const auth = useAuthStore()
const router = useRouter()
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
    :collapsed-size="54"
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
      body: 'flex-none overflow-visible p-0 sm:px-0 gap-2',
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
      <UDashboardSidebarToggle variant="solid" :ui="buttonUi" :icon="X" aria-label="關閉導覽選單" />
    </template>

    <template #default="{ collapsed }">
      <UNavigationMenu
        :collapsed="collapsed"
        :items="navItems"
        orientation="vertical"
        :ui="{
          list: 'flex flex-col gap-2',
          link: `${buttonUi.base} focus-visible:before:outline-none`,
        }"
      />
    </template>

    <template #footer="{ collapsed }">
      <UPopover
        :content="{ side: 'top', align: 'end' }"
        :portal="false"
        :ui="{ content: `${SelectUi.content} z-10 min-w-40 p-1 ` }"
      >
        <UButton
          icon="i-lucide-menu"
          label="個人設置"
          :title="collapsed ? '個人設置' : undefined"
          class="nav-btn"
          :class="{ 'nav-btn-collapsed': collapsed }"
          color="neutral"
          :ui="{ ...buttonUi, label: collapsed ? 'sr-only' : undefined }"
        />

        <template #content="{ close }">
          <div class="flex flex-col">
            <UButton
              :to="{ name: 'Settings' }"
              icon="i-lucide-settings"
              label="設置"
              exact
              color="neutral"
              variant="ghost"
              :ui="ghostButtonUi"
              @click="close"
            />
            <UButton
              :to="{ name: 'Landing' }"
              icon="i-lucide-arrow-left"
              label="回首頁"
              color="neutral"
              variant="ghost"
              :ui="ghostButtonUi"
              @click="close"
            />
          </div>
          <USeparator class="my-1 border-accented" />
          <div class="flex flex-col">
            <UButton
              icon="i-lucide-log-out"
              :label="isLoggingOut ? '登出中...' : '登出'"
              :loading="isLoggingOut"
              color="error"
              variant="ghost"
              :ui="ghostButtonUi"
              @click="handleLogout"
            />
          </div>
        </template>
      </UPopover>
    </template>
  </UDashboardSidebar>
</template>

<style scoped>
.nav-btn {
  display: inline-flex;
  gap: 8px;
  text-align: center;
  align-items: center;
  height: 44px;
  width: 100%;
}

.nav-btn-collapsed {
  display: grid;
  place-items: center;
}

@media (max-width: 768px) {
  .mobile-nav-toggle {
    display: flex;
    width: 100%;
    align-items: center;
  }
}
</style>
