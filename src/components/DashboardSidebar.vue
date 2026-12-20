<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from '@nuxt/ui/composables/useToast'
import { useAuthStore } from '@/stores/auth'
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
  <div ref="mobileNav" class="px-2 flex items-center min-h-13 md:hidden">
    <UDashboardSidebarToggle
      size="lg"
      aria-label="導覽選單"
      aria-haspopup="dialog"
      :aria-expanded="mobileNavOpen"
      :icon="Menu"
    />
    <h1 class="px-2 text-2xl tracking-tighter font-extrabold">kisiau</h1>
  </div>
  <UDashboardSidebar
    v-model:open="mobileNavOpen"
    id="navigation"
    collapsible
    resizable
    :default-size="220"
    :min-size="168"
    :max-size="360"
    :collapsed-size="52"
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
      root: 'ml-1 my-1 col-start-1 row-start-1 flex min-h-0 min-w-0 border-0 pe-2 lg:flex [&>[data-slot=header]]:hidden [@media(max-width:768px)]:hidden',
      header: 'h-auto justify-between border-b border-default p-0 pb-4 sm:px-0',
      body: 'flex-none overflow-visible p-0 sm:px-0 gap-2',
      footer: 'mt-auto block p-0 sm:px-0',
      handle:
        'z-1 col-start-1 row-start-1 grid w-2 place-items-center justify-self-end before:hidden after:h-full after:w-px after:rounded-xs after:bg-(--ui-border-accented) lg:grid [&:hover]:after:bg-(--ui-text-muted) [@media(max-width:768px)]:hidden',
      content:
        'max-w-72 sm:max-w-72 gap-4 overflow-y-auto divide-y-0 border-e-1 border-default p-4 motion-reduce:animate-none',
      overlay: 'bg-black/40 motion-reduce:animate-none',
    }"
  >
    <template #header>
      <h2 class="text-lg font-bold">目錄</h2>
    </template>

    <template #toggle>
      <UDashboardSidebarToggle :icon="X" />
    </template>

    <template #default="{ collapsed }">
      <UNavigationMenu
        :collapsed="collapsed"
        :items="navItems"
        orientation="vertical"
        :ui="{
          list: 'flex flex-col',
          link: `before:inset-y-0 p-2.5 border-2 border-transparent data-active:border-black rounded-xl before:rounded-xl focus-visible:before:outline-none data-active:before:bg-primary data-active:text-black data-active:font-semibold${collapsed ? ' justify-center' : ''}`,
          linkLeadingIcon: 'group-data-active:text-black',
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
          class="min-h-10 w-full"
          :class="{ 'justify-center': collapsed }"
          color="neutral"
          variant="ghost"
          :ui="{ label: collapsed ? 'sr-only' : undefined }"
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
              @click="close"
            />
            <UButton
              :to="{ name: 'Landing' }"
              icon="i-lucide-arrow-left"
              label="回首頁"
              color="neutral"
              variant="ghost"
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
              @click="handleLogout"
            />
          </div>
        </template>
      </UPopover>
    </template>
  </UDashboardSidebar>
</template>
