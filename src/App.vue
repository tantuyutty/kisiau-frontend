<script setup lang="ts"></script>

<template>
  <UApp :toaster="{ position: 'top-center' }">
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
