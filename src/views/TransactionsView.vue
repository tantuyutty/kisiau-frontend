<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from '@nuxt/ui/composables/useToast'
import type { CreateTransaction } from '@/api/finance'
import TransactionDetailsDialog from '@/components/TransactionDetailsDialog.vue'
import TransactionForm from '@/components/TransactionForm.vue'
import TransactionList from '@/components/TransactionList.vue'
import { useAccountsStore } from '@/stores/accounts'
import { useAuthStore } from '@/stores/auth'
import { useTransactionsStore } from '@/stores/transactions'

const route = useRoute()
const accountsStore = useAccountsStore()
const auth = useAuthStore()
const transactionsStore = useTransactionsStore()
const {
  accounts,
  activeAccounts,
  hasLoaded: accountsHasLoaded,
  isLoading: accountsLoading,
  loadError: accountsError,
} = storeToRefs(accountsStore)
const {
  transactions,
  hasLoaded: transactionsHasLoaded,
  isLoading: transactionsLoading,
  loadError: transactionsError,
  isCreating: submitting,
  isChanging,
} = storeToRefs(transactionsStore)
const createFormKey = ref(0)
const toast = useToast()
const selected = shallowRef<{ id: number }>()
const transactionsHeading = useTemplateRef<HTMLElement>('transactionsHeading')
let detailsTrigger: HTMLButtonElement | undefined

const accountsById = computed(() => new Map(accounts.value.map((account) => [account.id, account])))
const allAccountsFilter = 'all'

function queryAccountId(value: unknown) {
  return typeof value === 'string' &&
    /^[1-9]\d*$/.test(value) &&
    Number.isSafeInteger(Number(value))
    ? value
    : allAccountsFilter
}

const filterAccount = ref(queryAccountId(route.query.account_id))
const filteredAccountId = computed(() =>
  filterAccount.value === allAccountsFilter ? undefined : Number(filterAccount.value),
)
const filterOptions = computed(() => {
  const options = [{ label: '所有帳戶', value: allAccountsFilter }]
  const id = filteredAccountId.value
  if (id !== undefined && !accountsById.value.has(id)) {
    options.push({ label: accountLabel(id), value: filterAccount.value })
  }
  for (const account of accounts.value) {
    options.push({ label: accountLabel(account.id), value: String(account.id) })
  }
  return options
})
const accountsUnavailable = computed(
  () =>
    !accountsHasLoaded.value ||
    accountsLoading.value ||
    !!accountsError.value ||
    activeAccounts.value.length === 0,
)
watch(
  () => route.query.account_id,
  (value) => {
    filterAccount.value = queryAccountId(value)
  },
)
watch(filterAccount, () => {
  void transactionsStore.load(filteredAccountId.value)
})
watch(
  () => auth.user?.id,
  () => {
    selected.value = undefined
  },
)

function errorText(error: unknown) {
  return error instanceof Error ? error.message : '請稍後再試。'
}

onMounted(() => {
  void accountsStore.load()
  void transactionsStore.load(filteredAccountId.value)
})

async function submit(details: CreateTransaction) {
  try {
    const transaction = await transactionsStore.create(details)
    if (!transaction) return
    createFormKey.value++
    toast.add({ title: '交易已新增。', color: 'success' })
  } catch (error) {
    toast.add({
      title: '無法新增交易',
      description: errorText(error),
      color: 'error',
    })
  }
}

function openDetails(id: number, trigger: HTMLButtonElement) {
  detailsTrigger = trigger
  selected.value = { id }
}

function restoreFocus(event: Event) {
  event.preventDefault()
  if (selected.value) return
  if (detailsTrigger?.isConnected) detailsTrigger.focus()
  else transactionsHeading.value?.focus()
  detailsTrigger = undefined
}

function accountLabel(id: number) {
  const account = accountsById.value.get(id)
  return account
    ? `${account.name} (${account.currency})${account.archived_at ? '（已封存）' : ''}`
    : `帳戶 #${id}`
}
</script>

<template>
  <section class="finance-page">
    <header class="page-heading">
      <h1 class="page-title">交易</h1>
    </header>

    <div v-if="accountsError" class="error-alert" role="alert">
      {{ accountsError }}
      <button type="button" class="ks-btn" @click="accountsStore.load()">重新載入帳戶</button>
    </div>
    <p
      v-if="accountsHasLoaded && !accountsLoading && !accountsError && accounts.length === 0"
      class="empty-state"
    >
      尚未建立帳戶。<RouterLink :to="{ name: 'Accounts' }">前往建立帳戶</RouterLink>
    </p>

    <div class="finance-columns">
      <section class="finance-panel" aria-labelledby="new-transaction-title">
        <h2 id="new-transaction-title">新增交易</h2>
        <p
          v-if="
            accountsHasLoaded &&
            !accountsLoading &&
            !accountsError &&
            accounts.length > 0 &&
            activeAccounts.length === 0
          "
          class="text-muted"
        >
          沒有可用的帳戶，請先建立帳戶。
          <RouterLink :to="{ name: 'Accounts' }">管理帳戶</RouterLink>
        </p>
        <TransactionForm
          :key="createFormKey"
          class="finance-form"
          :accounts="activeAccounts"
          :account-label="accountLabel"
          :default-account-id="auth.user?.default_account_id"
          :disabled="accountsUnavailable || submitting || isChanging"
          :submitting="submitting"
          @create="submit"
        />
      </section>

      <section class="finance-panel" aria-labelledby="transactions-title">
        <h2 id="transactions-title" ref="transactionsHeading" tabindex="-1">交易紀錄</h2>
        <TransactionList
          v-model:filter-account="filterAccount"
          :transactions="transactions"
          :account-options="filterOptions"
          :account-label="accountLabel"
          :loading="transactionsLoading"
          :has-loaded="transactionsHasLoaded"
          :error="transactionsError"
          @reload="transactionsStore.load(filteredAccountId)"
          @select="openDetails"
        />
      </section>
    </div>
    <TransactionDetailsDialog
      v-model="selected"
      :accounts="activeAccounts"
      :account-label="accountLabel"
      :accounts-unavailable="accountsUnavailable"
      @close-auto-focus="restoreFocus"
    />
  </section>
</template>

<style scoped src="./finance.css"></style>
