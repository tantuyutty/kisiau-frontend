<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from '@nuxt/ui/composables/useToast'
import type { CreateTransaction } from '@/api/finance'
import TransactionForm from '@/components/transaction/TransactionForm.vue'
import { useAccountsStore } from '@/stores/accounts'
import { useAuthStore } from '@/stores/auth'
import { useTransactionsStore } from '@/stores/transactions'
import { buttonUi, ghostButtonUi } from '@/styles/button'

const route = useRoute()
const toast = useToast()
const auth = useAuthStore()
const accountsStore = useAccountsStore()
const transactionsStore = useTransactionsStore()
const {
  activeAccounts,
  hasLoaded: accountsHasLoaded,
  isLoading: accountsLoading,
  loadError: accountsError,
} = storeToRefs(accountsStore)
const { isCreating, isChanging } = storeToRefs(transactionsStore)
const open = ref(false)
const submitError = ref('')
const form = useTemplateRef('form')

watch([() => route.path, () => auth.user?.id], () => {
  open.value = false
})

watch(open, (shown) => {
  if (!shown) return
  submitError.value = ''
  if (!accountsLoading.value && (!accountsHasLoaded.value || accountsError.value)) {
    void accountsStore.load()
  }
})

async function submit(details: CreateTransaction) {
  submitError.value = ''
  try {
    const transaction = await transactionsStore.create(details)
    if (!transaction) return
    open.value = false
    toast.add({ title: '交易已新增。', color: 'success' })
  } catch (error) {
    submitError.value = error instanceof Error ? error.message : '無法新增交易，請稍後再試。'
  }
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="新增交易"
    :close="!isCreating"
    :dismissible="!isCreating"
    :ui="{
      overlay: 'bg-transparent backdrop-blur-[2px] scrollbar-gutter-stable',
      footer: 'justify-end',
    }"
    portal="#dashboard"
    scrollable
  >
    <UButton
      type="button"
      color="neutral"
      size="lg"
      icon="i-lucide-plus"
      :ui="buttonUi"
      :disabled="isCreating"
    >
      新增交易
    </UButton>

    <template #body>
      <div v-if="accountsError" class="error-alert" role="alert">
        <p>{{ accountsError }}</p>
        <UButton
          class="mt-2"
          type="button"
          color="neutral"
          :ui="buttonUi"
          @click="accountsStore.load()"
        >
          重新載入帳戶
        </UButton>
      </div>
      <p v-else-if="accountsLoading && !activeAccounts.length" class="text-muted" role="status">
        載入帳戶中…
      </p>
      <p v-else-if="accountsHasLoaded && !activeAccounts.length" class="text-muted">
        新增交易前，請先建立帳戶。
        <RouterLink :to="{ name: 'Accounts' }" class="text-default underline" @click="open = false">
          前往建立帳戶
        </RouterLink>
      </p>
      <p v-if="submitError" class="error-alert" role="alert">{{ submitError }}</p>
      <TransactionForm
        v-if="activeAccounts.length"
        ref="form"
        :accounts="activeAccounts"
        :default-account-id="auth.user?.default_account_id"
        :disabled="accountsLoading || !!accountsError || isCreating || isChanging"
        @create="submit"
      />
    </template>

    <template #footer>
      <UButton
        type="button"
        color="neutral"
        variant="ghost"
        :ui="ghostButtonUi"
        :disabled="isCreating"
        @click="open = false"
      >
        取消
      </UButton>
      <UButton
        v-if="activeAccounts.length"
        type="submit"
        color="neutral"
        :ui="buttonUi"
        :form="form?.formId"
        :disabled="form?.submitDisabled ?? true"
        :loading="isCreating"
      >
        {{ isCreating ? '新增中…' : '新增交易' }}
      </UButton>
    </template>
  </UModal>
</template>
