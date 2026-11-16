<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { login } from "@/api/auth";
import { MoveRight } from "@lucide/vue";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const form = reactive({
  email: "",
  password: "",
});

const isLoading = ref(false);
const errorMessage = ref("");

const handleLogin = async () => {
  if (isLoading.value) return;

  errorMessage.value = "";
  isLoading.value = true;

  try {
    await login(form);
    await auth.refreshUser();

    // 判斷網址上是否有 redirect 參數，有的話跳回原頁面，沒有則回首頁
    const redirectPath =
      typeof route.query.redirect === "string" ? route.query.redirect : "/dashboard";
    router.push(redirectPath);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "登入失敗，請檢查帳號密碼";
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <h2>登入 kisiau</h2>

  <p v-if="route.query.registered === '1'" class="success-alert" role="status">
    註冊成功，請使用 Email 和密碼登入。
  </p>
  <p v-if="route.query.logged_out === '1'" class="success-alert" role="status">已登出。</p>

  <!-- 錯誤訊息提示區 -->
  <div v-if="errorMessage || route.query.session_error === '1'" class="error-alert" role="alert">
    {{ errorMessage || "無法確認登入狀態，請稍後再試。" }}
  </div>

  <form @submit.prevent="handleLogin">
    <div class="form-container">
      <div class="form-group">
        <label for="email">Email</label>
        <input
          id="email"
          v-model.trim="form.email"
          type="email"
          autocomplete="email"
          required
          :disabled="isLoading"
        />
      </div>

      <div class="form-group">
        <label for="password">密碼</label>
        <input
          id="password"
          v-model="form.password"
          type="password"
          autocomplete="current-password"
          required
          :disabled="isLoading"
        />
      </div>
    </div>

    <button class="ks-btn login-btn" type="submit" :disabled="isLoading">
      {{ isLoading ? "登入中..." : "登入" }}
    </button>
  </form>

  <div class="auth-footer">
    <span class="muted">還沒有帳號？</span>
    <RouterLink class="link" :to="{ name: 'Register' }">立即註冊</RouterLink>
  </div>
</template>

<style scoped src="./auth.css"></style>
<style>
.link {
  display: flex;
  gap: 0.25em;
  align-items: center;
}

.login-btn {
  width: 100%;
}
</style>
