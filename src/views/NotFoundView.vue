<script setup lang="ts">
import idkImg from '@/assets/idk.jpeg'
import { buttonUi } from '@/styles/button'
</script>

<template>
  <UError
    :error="{
      status: 404,
      statusText: 'Page not found',
      message: '你要找的頁面似乎不存在，請重新檢查網址',
    }"
  >
    <template #leading>
      <img :src="idkImg" alt="idk" />
    </template>
    <template #links>
      <UButton to="/" size="lg" icon="i-lucide-arrow-left" label="回到首頁" :ui="buttonUi" />
    </template>
  </UError>
</template>
