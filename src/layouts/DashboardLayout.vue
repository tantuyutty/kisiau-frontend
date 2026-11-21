<script setup lang="ts">
import { ref } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "@nuxt/ui/composables/useToast";
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
const router = useRouter();
const isLoggingOut = ref(false);
const errorMessage = ref("");
const toast = useToast();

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
  <div class="dashboard-layout">
    <aside>
      <nav aria-label="後台導覽">
        <div class="nav-primary">
          <RouterLink class="ks-btn nav-btn" :to="{ name: 'Overview' }">總覽</RouterLink>
          <RouterLink class="ks-btn nav-btn" :to="{ name: 'Accounts' }">帳戶</RouterLink>
          <RouterLink class="ks-btn nav-btn" :to="{ name: 'Transactions' }">交易</RouterLink>
        </div>
        <div class="nav-footer" aria-label="個人設置">
          <RouterLink :to="{ name: 'Profile' }">
            <button class="ks-btn nav-btn">個人資料</button>
          </RouterLink>
          <div class="back-logout">
            <RouterLink :to="{ name: 'Landing' }">
              <button class="ks-btn nav-btn back-btn">回首頁</button>
            </RouterLink>
            <button
              class="ks-btn logout-btn"
              type="button"
              :disabled="isLoggingOut"
              @click="handleLogout"
            >
              {{ isLoggingOut ? "登出中..." : "登出" }}
            </button>
          </div>
          <p v-if="errorMessage" class="logout-error" role="alert">{{ errorMessage }}</p>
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
  grid-template-rows: minmax(0, 1fr);
  height: 100dvh;
  overflow: hidden;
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

.nav-primary {
  display: grid;
  gap: 12px;
}

.nav-primary .router-link-active {
  background-color: lightgoldenrodyellow;
}

.nav-footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.nav-btn {
  width: 100%;
}

.back-btn {
  width: 100%;
}

.logout-btn {
  flex: 0 0 auto;
  width: auto;
  white-space: nowrap;
  background-color: pink;
  &:hover,
  &:active {
    background-color: lightpink;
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
  background-color: #fee2e2;
  color: #b91c1c;
  font-size: 0.9rem;
  white-space: pre-line;
  overflow-wrap: anywhere;
}

main {
  min-height: 0;
  overflow: auto;
  padding: 24px;
  border: 2px solid #000000;
  border-radius: 16px;
  scrollbar-width: thin;
  scrollbar-gutter: stable;
  box-shadow: 0px 2px 0px 0px #1a1a1a;
}

@media (max-width: 700px) {
  .dashboard-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
    gap: 16px;
  }

  aside {
    padding: 0;
  }

  nav {
    gap: 20px;
  }

  .nav-primary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  main {
    padding: 20px 12px;
  }
}
</style>
