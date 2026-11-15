<script setup lang="ts">
import AppNavbar from "@/components/shared/AppNavbar.vue";
import AppFooter from "@/components/shared/AppFooter.vue";
</script>

<template>
  <AppNavbar />
  <main>
    <RouterView />
  </main>
  <AppFooter />
</template>

<style></style>
