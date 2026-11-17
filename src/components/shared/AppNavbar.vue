<script setup lang="ts">
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
</script>

<template>
  <nav aria-label="頁面導覽">
    <RouterLink :to="{ name: 'Landing' }" id="site-title">
      <picture>
        <source srcset="/icon-dark.svg" media="(prefers-color-scheme: dark)" />
        <img src="/icon-light.svg" alt="" width="40" height="40" />
      </picture>
      <h2>kisiau</h2>
    </RouterLink>
    <ul class="menu-list">
      <li v-if="auth.user" class="menu-item">
        <RouterLink :to="{ name: 'Profile' }">
          <button class="ks-btn">去記帳！</button>
        </RouterLink>
      </li>
      <li v-if="!auth.user" class="menu-item">
        <RouterLink :to="{ name: 'Login' }">
          <button class="ks-btn">登入</button>
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
nav {
  position: fixed;
  background-color: color-mix(in srgb, var(--background) 30%, transparent);
  width: 100dvw;
  top: 0px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: space-between;
  padding: 16px 40px;
  color: var(--foreground);
  backdrop-filter: blur(4px);
}

nav a {
  text-decoration: none;
}

nav a:visited {
  color: var(--foreground);
  text-decoration: none;
}

#site-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-weight: 900;
  align-self: center;
}

#site-title h2 {
  margin: 0;
  letter-spacing: -0.05em;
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
