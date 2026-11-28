<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { provideDashboardColorMode } from '@/composables/dashboard-color-mode'

const { state: dashboardColorMode } = provideDashboardColorMode()
const route = useRoute()
const toastViewportTheme = computed(() =>
  route.meta.requiresAuth && dashboardColorMode.value === 'dark'
    ? 'dark scheme-dark'
    : 'scheme-light',
)
</script>

<template>
  <UApp :toaster="{ position: 'top-center', ui: { viewport: toastViewportTheme } }">
    <RouterView />
  </UApp>
</template>

<style>
html,
body {
  scrollbar-width: thin;
  scrollbar-color: gray transparent;
}
</style>
