<!-- src/views/auth/LoginView.vue -->
<template>
  <div class="login-box">
    <h2>系統登入</h2>

    <p v-if="route.query.registered === '1'" class="success-alert" role="status">
      註冊成功，請使用 Email 和密碼登入。
    </p>
    <p v-if="route.query.logged_out === '1'" class="success-alert" role="status">已登出。</p>

    <!-- 錯誤訊息提示區 -->
    <div v-if="errorMessage || route.query.session_error === '1'" class="error-alert" role="alert">
      {{ errorMessage || "無法確認登入狀態，請稍後再試。" }}
    </div>

    <form @submit.prevent="handleLogin">
      <div class="form-group">
        <label for="email">Email</label>
        <input
          id="email"
          v-model.trim="form.email"
          type="email"
          autocomplete="email"
          placeholder="請輸入 Email"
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
          placeholder="請輸入密碼"
          required
          :disabled="isLoading"
        />
      </div>

      <button type="submit" :disabled="isLoading">
        {{ isLoading ? "登入中..." : "登入" }}
      </button>
    </form>

    <div class="auth-footer">
      還沒有帳號？
      <RouterLink :to="{ name: 'Register' }">立即註冊</RouterLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import { login } from "@/api/auth";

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
    const redirectPath = typeof route.query.redirect === "string" ? route.query.redirect : "/";
    router.push(redirectPath);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "登入失敗，請檢查帳號密碼";
  } finally {
    isLoading.value = false;
  }
};
</script>

<style scoped src="./auth.css"></style>
