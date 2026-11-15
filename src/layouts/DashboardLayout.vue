<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
const router = useRouter();
const isLoggingOut = ref(false);
const errorMessage = ref("");

const handleLogout = async () => {
  if (isLoggingOut.value) return;

  isLoggingOut.value = true;
  errorMessage.value = "";

  try {
    await auth.signOut();
    await router.replace({ name: "Login", query: { logged_out: "1" } });
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "登出失敗，請稍後再試。";
  } finally {
    isLoggingOut.value = false;
  }
};
</script>

<template>
  <div class="dashboard-layout">
    <aside>
      <nav aria-label="後台導覽">
        <div class=""></div>
        <div class="nav-footer" aria-label="個人設置">
          <RouterLink :to="{ name: 'Profile' }">
            <button class="nav-button">個人資料</button>
          </RouterLink>
          <button class="nav-button" type="button" :disabled="isLoggingOut" @click="handleLogout">
            {{ isLoggingOut ? "登出中..." : "登出" }}
          </button>
          <p v-if="errorMessage" class="logout-error" role="alert">{{ errorMessage }}</p>
          <RouterLink :to="{ name: 'Landing' }">
            <button class="nav-button">回首頁</button>
          </RouterLink>
        </div>
      </nav>
    </aside>
    <main>
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.dashboard-layout {
  display: grid;
  padding: 8px;
  grid-template-columns: 220px minmax(0, 1fr);
  min-height: 100svh;
}

aside {
  padding-inline-end: 8px;
}

nav {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.nav-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-button {
  width: 100%;
  padding: 8px;
  border: 2px solid #000000;
  border-radius: 8px;
  background-color: #ffffff;
  font-weight: 700;
}

.logout-error {
  padding: 0.6rem;
  border-radius: 4px;
  background-color: #fee2e2;
  color: #b91c1c;
  font-size: 0.9rem;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

main {
  padding: 24px;
  border: 2px solid #000000;
  border-radius: 8px;
}
</style>
