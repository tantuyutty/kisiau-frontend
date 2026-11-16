<script setup lang="ts">
import { MoveLeft } from "@lucide/vue";
</script>

<template>
  <div class="auth-container">
    <div class="auth-card">
      <div class="back-link">
        <RouterLink class="link" :to="{ name: 'Landing' }">
          <MoveLeft :size="12" />
          回到首頁
        </RouterLink>
      </div>

      <RouterView />
    </div>
  </div>
</template>

<style scoped>
.auth-container {
  width: 100%;
  max-width: 450px;
  height: 100dvh;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.auth-card {
  width: 100%;
  padding: 2rem;
  /*max-width: 450px;/*/
}

.back-link {
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: 0.5rem;
  color: var(--muted-foreground);
  margin-bottom: 20px;
  font-size: 14px;
}
</style>
