<script setup lang="ts">
import { ref } from "vue";
import { useAuthStore } from "@/stores/auth";

const auth = useAuthStore();
const errorMessage = ref("");
</script>

<template>
  <section v-if="auth.user" class="login-box" aria-labelledby="member-title">
    <h1 id="member-title" class="text-4xl font-bold">個人資料</h1>

    <dl>
      <dt>姓名</dt>
      <dd>{{ auth.user.name }}</dd>
      <dt>Email</dt>
      <dd>{{ auth.user.email }}</dd>
    </dl>

    <p v-if="errorMessage" class="error-alert" role="alert">{{ errorMessage }}</p>
  </section>
</template>

<style scoped src="./auth/auth.css"></style>
<style scoped>
dt {
  font-weight: bold;
}
dd {
  margin: 0.25rem 0 1rem;
  overflow-wrap: anywhere;
}
</style>
