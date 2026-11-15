<script setup lang="ts">
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
</script>

<template>
  <nav class="" aria-label="頁面導覽">
    <RouterLink :to="{ name: 'Landing' }" id="site-title">
      <h2>kisiau</h2>
    </RouterLink>
    <ul class="menu-list">
      <li v-if="auth.user" class="menu-item">
        <RouterLink :to="{ name: 'Profile' }">
          <button>去記帳！</button>
        </RouterLink>
      </li>
      <li v-if="!auth.user" class="menu-item">
        <RouterLink :to="{ name: 'Login' }">
          <button>登入</button>
        </RouterLink>
      </li>
    </ul>
  </nav>
</template>

<style scoped>
nav {
  position: sticky;
  background-color: var(--background);
  top: 0px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: space-between;
  padding: 8px 40px;
  color: var(--foreground);
}

nav a {
  text-decoration: none;
}

nav a:visited {
  color: var(--foreground);
  text-decoration: none;
}

#site-title {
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

.menu-item button {
  display: inline-block;
  white-space: nowrap;
  background-color: var(--background);
  border: 0;
  font-size: 1rem;
  padding: 8px 12px;
  font-weight: 700;
  transition: ease-in-out all;
  transition-duration: 120ms;
  border-radius: 16px;
  cursor: pointer;
  user-select: none;
  outline: none;
  border: 2px solid #1a1a1a;
  box-shadow: 0px 2px 0px 0px #1a1a1a;
}

.menu-item button:hover {
}

.menu-item button:active {
  transform: translate(0px, 2px);
  box-shadow: 0px 0px 0px 0px #1a1a1a;
}
</style>
