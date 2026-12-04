<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { SelectUi } from '@/styles/select'

const auth = useAuthStore()
</script>

<template>
  <header class="page-heading">
    <h1 class="page-title">設定</h1>
  </header>

  <div class="flex flex-col gap-4">
    <fieldset>
      <legend>帳號</legend>
      <UCard
        :ui="{
          root: 'md:-mx-4 mt-2 rounded-3xl ring-0 bg-muted',
          body: 'p-4 sm:p-4 flex flex-col gap-2',
        }"
      >
        <UFormField orientation="horizontal" label="顯示名稱">
          {{ auth.user?.name }}
        </UFormField>
        <UFormField orientation="horizontal" label="Email">
          {{ auth.user?.email }}
        </UFormField>
      </UCard>
    </fieldset>
    <fieldset>
      <legend>偏好設置</legend>
      <UCard
        :ui="{
          root: 'md:-mx-4 mt-2 rounded-3xl ring-0 bg-muted',
          body: 'p-4 sm:p-4 flex flex-col gap-2',
        }"
      >
        <UFormField orientation="horizontal" label="主題">
          <UColorModeSelect :ui="SelectUi" class="w-48 ps-9" />
        </UFormField>
      </UCard>
    </fieldset>
  </div>
</template>
