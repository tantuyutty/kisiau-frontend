<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <header class="page-heading">
    <h1 class="page-title">
      你好！<span v-if="auth.user">{{ auth.user.name }}</span>
    </h1>
  </header>

  <AccountsOverview />
  <TransactionChart />
</template>
