<template>
  <div class="login-box">
    <h2>註冊帳號</h2>

    <div v-if="errorMessage" class="error-alert" role="alert">
      {{ errorMessage }}
    </div>

    <form @submit.prevent="handleRegister">
      <div class="form-group">
        <label for="name">姓名</label>
        <input
          id="name"
          v-model.trim="form.name"
          type="text"
          autocomplete="name"
          maxlength="255"
          required
          :disabled="isLoading"
        />
      </div>

      <div class="form-group">
        <label for="email">Email</label>
        <input
          id="email"
          v-model.trim="form.email"
          type="email"
          autocomplete="email"
          maxlength="255"
          required
          :disabled="isLoading"
        />
      </div>

      <div class="form-group">
        <label for="password">密碼（至少 8 個字元）</label>
        <input
          id="password"
          v-model="form.password"
          type="password"
          autocomplete="new-password"
          minlength="8"
          required
          :disabled="isLoading"
        />
      </div>

      <div class="form-group">
        <label for="password_confirmation">確認密碼</label>
        <input
          id="password_confirmation"
          v-model="form.password_confirmation"
          type="password"
          autocomplete="new-password"
          minlength="8"
          required
          :disabled="isLoading"
        />
      </div>

      <button type="submit" :disabled="isLoading">
        {{ isLoading ? "註冊中..." : "註冊" }}
      </button>
    </form>

    <div class="auth-footer">
      已經有帳號？
      <RouterLink :to="{ name: 'Login' }">立即登入</RouterLink>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { register } from "@/api/auth";

const router = useRouter();
const form = reactive({
  name: "",
  email: "",
  password: "",
  password_confirmation: "",
});
const isLoading = ref(false);
const errorMessage = ref("");

const handleRegister = async () => {
  if (isLoading.value) return;

  errorMessage.value = "";

  if (form.password !== form.password_confirmation) {
    errorMessage.value = "兩次輸入的密碼不一致。";
    return;
  }

  isLoading.value = true;

  try {
    await register(form);
    await router.push({ name: "Login", query: { registered: "1" } });
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "註冊失敗，請稍後再試。";
  } finally {
    isLoading.value = false;
  }
};
</script>

<style scoped src="./auth.css"></style>