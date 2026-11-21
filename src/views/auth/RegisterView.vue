<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { useToast } from "@nuxt/ui/composables/useToast";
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
const toast = useToast();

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
    await router.push({ name: "Login" });

    toast.add({
      title: "註冊成功，請使用 Email 和密碼登入。",
      description: "",
      color: "success",
      progress: false,
    });
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "註冊失敗，請稍後再試。";
  } finally {
    isLoading.value = false;
  }
};
</script>

<template>
  <h2>註冊 kisiau，開始記帳</h2>

  <div v-if="errorMessage" class="error-alert" role="alert">
    {{ errorMessage }}
  </div>

  <form @submit.prevent="handleRegister">
    <div class="form-container">
      <div class="form-group">
        <label for="name">姓名</label>
        <input
          class="ks-input"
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
          class="ks-input"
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
          class="ks-input"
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
          class="ks-input"
          id="password_confirmation"
          v-model="form.password_confirmation"
          type="password"
          autocomplete="new-password"
          minlength="8"
          required
          :disabled="isLoading"
        />
      </div>
    </div>
    <button class="ks-btn register-btn" type="submit" :disabled="isLoading">
      {{ isLoading ? "註冊中..." : "註冊" }}
    </button>
  </form>

  <div class="auth-footer">
    <span class="muted">已經有帳號？</span>
    <RouterLink :to="{ name: 'Login' }">立即登入</RouterLink>
  </div>
</template>

<style scoped src="./auth.css"></style>
<style>
.register-btn {
  width: 100%;
}
</style>
