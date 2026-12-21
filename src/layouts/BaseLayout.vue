<script setup lang="ts">
import KSNavbar from '@/components/shared/Navbar.vue'
import KSFooter from '@/components/shared/Footer.vue'
</script>

<template>
  <KSNavbar />
  <main>
    <RouterView />
  </main>
  <KSFooter />
</template>

<style></style>
