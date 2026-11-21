<script setup lang="ts">
import { reactive, ref } from "vue";
import { useRouter, useRoute } from "vue-router";
import { useAuthStore } from "@/stores/auth";
import * as z from "zod";
import type { FormSubmitEvent } from "@nuxt/ui";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const schema = z.object({
  email: z.string().trim().pipe(z.email("請輸入有效的 Email")),
  password: z.string().min(1, "請輸入密碼"),
});

type Schema = z.output<typeof schema>;

const state = reactive<z.input<typeof schema>>({
  email: "",
  password: "",
});

const errorMessage = ref("");

async function handleLogin(event: FormSubmitEvent<Schema>) {
  errorMessage.value = "";

  try {
    await auth.signIn(event.data);

    const redirectPath =
      typeof route.query.redirect === "string" ? route.query.redirect : "/dashboard";
    await router.replace(redirectPath);
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : "登入失敗，請檢查帳號密碼";
  }
}
</script>

<template>
  <h2 class="text-2xl font-bold">登入 kisiau</h2>

  <!-- 錯誤訊息提示區 -->
  <div v-if="errorMessage || route.query.session_error === '1'" class="error-alert" role="alert">
    {{ errorMessage || "無法確認登入狀態，請稍後再試。" }}
  </div>

  <UForm
    v-slot="{ loading }"
    :schema="schema"
    :state="state"
    :validate-on="[]"
    novalidate
    class="space-y-4"
    @submit="handleLogin"
  >
    <UFormField label="Email" name="email">
      <UInput
        v-model="state.email"
        type="email"
        autocomplete="email"
        class="w-full"
        :ui="{ base: 'ks-input' }"
      />
    </UFormField>

    <UFormField label="密碼" name="password">
      <UInput
        v-model="state.password"
        type="password"
        autocomplete="current-password"
        class="w-full"
        :ui="{ base: 'ks-input' }"
      />
    </UFormField>

    <UButton class="login-btn" type="submit" :loading="loading" block :ui="{ base: 'ks-btn' }">
      {{ loading ? "登入中..." : "登入" }}
    </UButton>
  </UForm>

  <div class="auth-footer">
    <span class="muted">還沒有帳號？</span>
    <RouterLink class="link" :to="{ name: 'Register' }">立即註冊</RouterLink>
  </div>
</template>

<style scoped src="./auth.css"></style>
<style scoped>
.login-btn {
  display: inline-flex;
}
</style>
<style>
.link {
  display: flex;
  gap: 0.25em;
  align-items: center;
}
</style>
