<script setup lang="ts">
import KSNavbar from "@/components/shared/KSNavbar.vue";
import KSFooter from "@/components/shared/KSFooter.vue";
</script>

<template>
  <KSNavbar />
  <main>
    <RouterView />
  </main>
  <KSFooter />
</template>

<style></style>
