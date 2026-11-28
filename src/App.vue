<script setup lang="ts">
import { provideDashboardColorMode } from '@/composables/dashboard-color-mode'

const { state: dashboardColorMode } = provideDashboardColorMode()
</script>

<template>
  <UApp :toaster="{ position: 'top-center' }">
    <RouterView v-slot="{ Component, route }">
      <component
        :is="Component"
        v-bind="
          route.meta.requiresAuth ? { class: dashboardColorMode === 'dark' ? 'dark' : '' } : {}
        "
      />
    </RouterView>
  </UApp>
</template>

<style>
html,
body {
  scrollbar-width: thin;
  scrollbar-color: gray transparent;
}
</style>
