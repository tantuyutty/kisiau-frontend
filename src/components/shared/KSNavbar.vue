<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { SelectUi } from '@/styles/select'

const auth = useAuthStore()
</script>

<template>
  <nav aria-label="頁面導覽">
    <RouterLink :to="{ name: 'Landing' }" id="site-title">
      <img src="/icon-light.svg" alt="" width="40" height="40" class="dark:hidden" />
      <img src="/icon-dark.svg" alt="" width="40" height="40" class="hidden dark:block" />
      <h2 class="px-2 text-xl tracking-tighter">kisiau</h2>
    </RouterLink>
    <ul class="menu-list">
      <li class="menu-item flex items-center">
        <UColorModeSelect
          aria-label="主題"
          :trailing="false"
          :ui="{
            ...SelectUi,
            base: `ks-btn size-[44px]! rounded-lg ring-0`,
            leading: 'static ps-0',
            leadingIcon: 'text-default',
            value: 'sr-only',
            content: `${SelectUi.content} w-max min-w-36`,
          }"
          class="size-10 justify-center p-0"
        />
      </li>
      <li v-if="auth.user" class="menu-item">
        <RouterLink class="ks-btn block" :to="{ name: 'Overview' }">去記帳！</RouterLink>
      </li>
      <li v-if="!auth.user" class="menu-item">
        <RouterLink class="ks-btn block" :to="{ name: 'Login' }">登入</RouterLink>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
nav {
  position: fixed;
  background-color: color-mix(in srgb, var(--ui-bg) 30%, transparent);
  width: 100dvw;
  top: 0px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: space-between;
  padding: 16px 40px;
  color: var(--ui-text);
  backdrop-filter: blur(4px);
}

nav a {
  text-decoration: none;
}

nav a:visited {
  color: var(--ui-text);
  text-decoration: none;
}

#site-title {
  display: flex;
  align-items: center;
  font-weight: 900;
  align-self: center;
}

.menu-list {
  margin: 0;
  padding: 0;
  display: flex;
  flex-wrap: wrap;
  list-style: none;
  gap: 8px;
}
</style>
