<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from '@nuxt/ui/composables/useToast'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { getLocalTimeZone, today } from '@internationalized/date'
import type { CreateTransaction, Transaction, UpdateTransaction } from '@/api/finance'
import TransactionForm from '@/components/TransactionForm.vue'
import { useAccountsStore } from '@/stores/accounts'
import { useAuthStore } from '@/stores/auth'
import { useTransactionsStore } from '@/stores/transactions'
import { buttonUi } from '@/styles/button'
import { formatLocalDateTime } from '@/utils/date-time'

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
const selected = shallowRef<{ id: number; trigger: HTMLButtonElement }>()
const detail = shallowRef<Transaction>()
const detailMode = ref<'show' | 'edit' | 'delete'>('show')
const detailLoading = ref(false)
const detailError = ref('')
const transactionsHeading = useTemplateRef<HTMLElement>('transactionsHeading')
let closingTrigger: HTMLButtonElement | undefined

const timeZone = getLocalTimeZone()
const selectedMonth = shallowRef(today(timeZone).set({ day: 1 }))
const monthLabel = computed(() => `${selectedMonth.value.year} 年 ${selectedMonth.value.month} 月`)
const monthlyTransactions = computed(() => {
  const start = selectedMonth.value.toDate(timeZone).getTime()
  const end = selectedMonth.value.add({ months: 1 }).toDate(timeZone).getTime()
  return transactions.value.filter(({ occurred_at }) => {
    const timestamp = Date.parse(occurred_at)
    return timestamp >= start && timestamp < end
  })
})

const accountsById = computed(() => new Map(accounts.value.map((account) => [account.id, account])))
const transactionKinds = { income: '收入', expense: '支出', transfer: '轉帳' }
const allAccountsFilter = 'all'
const detailTitle = computed(() =>
  detailMode.value === 'edit'
    ? '編輯交易'
    : detailMode.value === 'delete'
      ? '刪除交易'
      : '交易明細',
)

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
watch(() => auth.user?.id, closeDetails)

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

function transactionTitle(transaction: Transaction) {
  return transaction.title || '無標題'
}

async function openDetails(transaction: Transaction, event: MouseEvent) {
  if (!(event.currentTarget instanceof HTMLButtonElement)) return
  selected.value = { id: transaction.id, trigger: event.currentTarget }
  detail.value = undefined
  detailMode.value = 'show'
  await loadDetails()
}

async function loadDetails() {
  const current = selected.value
  if (!current) return
  detailLoading.value = true
  detailError.value = ''
  try {
    const result = await transactionsStore.show(current.id)
    if (selected.value === current && result) detail.value = result
  } catch (error) {
    if (selected.value === current) detailError.value = errorText(error)
  } finally {
    if (selected.value === current) detailLoading.value = false
  }
}

function closeDetails() {
  if (!selected.value) return
  closingTrigger = selected.value.trigger
  selected.value = undefined
}

function restoreFocus(event: Event) {
  event.preventDefault()
  if (selected.value) return
  if (closingTrigger?.isConnected) closingTrigger.focus()
  else transactionsHeading.value?.focus()
  closingTrigger = undefined
}

function changeDetailMode(mode: typeof detailMode.value) {
  detailMode.value = mode
  detailError.value = ''
}

async function saveDetails(changes: UpdateTransaction) {
  const current = selected.value
  if (!current) return
  if (Object.keys(changes).length === 0) {
    changeDetailMode('show')
    return
  }
  detailError.value = ''
  try {
    const result = await transactionsStore.update(current.id, changes)
    if (selected.value !== current || !result) return
    detail.value = result
    changeDetailMode('show')
    toast.add({ title: '交易已更新。', color: 'success' })
  } catch (error) {
    if (selected.value === current) detailError.value = errorText(error)
  }
}

async function removeDetails() {
  const current = selected.value
  if (!current) return
  detailError.value = ''
  try {
    const removed = await transactionsStore.remove(current.id)
    if (selected.value !== current || !removed) return
    closeDetails()
    toast.add({ title: '交易已刪除。', color: 'success' })
  } catch (error) {
    if (selected.value === current) detailError.value = errorText(error)
  }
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
        <div class="filter-row">
          <UFormField label="篩選帳戶" class="min-w-40 flex-1">
            <USelect
              id="transaction-filter"
              v-model="filterAccount"
              class="w-full"
              portal="#dashboard"
              :items="filterOptions"
            />
          </UFormField>
        </div>
        <nav
          aria-label="交易月份"
          class="w-full mb-4 inline-flex justify-between items-center gap-2"
        >
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            aria-label="上一個月"
            @click="selectedMonth = selectedMonth.subtract({ months: 1 })"
          >
            <ChevronLeft :size="18" aria-hidden="true" />
          </UButton>
          <span class="min-w-28 text-center whitespace-nowrap tabular-nums" aria-live="polite">
            {{ monthLabel }}
          </span>
          <UButton
            type="button"
            color="neutral"
            variant="ghost"
            aria-label="下一個月"
            @click="selectedMonth = selectedMonth.add({ months: 1 })"
          >
            <ChevronRight :size="18" aria-hidden="true" />
          </UButton>
        </nav>
        <p
          v-if="transactionsLoading || (!transactionsHasLoaded && !transactionsError)"
          class="text-muted"
          role="status"
        >
          載入交易中…
        </p>
        <div v-else-if="transactionsError" class="error-alert" role="alert">
          {{ transactionsError }}
          <button type="button" class="ks-btn" @click="transactionsStore.load(filteredAccountId)">
            重新載入交易
          </button>
        </div>
        <UEmpty
          v-else-if="monthlyTransactions.length === 0"
          variant="naked"
          title="這個月沒有交易紀錄 OAO"
          description="試著新增一筆交易！"
        ></UEmpty>
        <ul v-else class="flex flex-col gap-2">
          <li v-for="transaction in monthlyTransactions" :key="transaction.id">
            <UButton
              type="button"
              class="ks-shadow flex w-full cursor-pointer items-center gap-2 rounded-2xl px-3 py-2 text-left"
              :aria-label="`查看交易：${transactionTitle(transaction)}`"
              aria-haspopup="dialog"
              @click="openDetails(transaction, $event)"
              :ui="{ ...buttonUi }"
            >
              <span class="rounded-full bg-muted p-2" aria-hidden="true">
                <UIcon name="i-lucide-dollar-sign" />
              </span>
              <span class="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
                <span class="min-w-0 wrap-anywhere">{{ transactionTitle(transaction) }}</span>
                <span>
                  {{ accountLabel(transaction.account_id) }}
                  <span
                    class="tabular-nums"
                    :class="
                      transaction.type === 'expense'
                        ? 'text-red-700 dark:text-red-300'
                        : transaction.type === 'income'
                          ? 'text-green-700 dark:text-green-300'
                          : 'text-primary'
                    "
                    >{{ transaction.amount }}</span
                  >
                </span>
              </span>
            </UButton>
          </li>
        </ul>
      </section>
    </div>
    <UModal
      :open="!!selected"
      :title="detailTitle"
      :close="!isChanging"
      :dismissible="!isChanging"
      :content="{ onCloseAutoFocus: restoreFocus }"
      portal="#dashboard"
      scrollable
      @update:open="(open: boolean) => !open && closeDetails()"
    >
      <template #body>
        <p v-if="detailLoading" class="text-muted" role="status">載入交易明細中…</p>
        <div v-else class="grid gap-4">
          <p v-if="detailError" class="error-alert whitespace-pre-line" role="alert">
            {{ detailError }}
          </p>
          <UButton
            v-if="!detail"
            type="button"
            color="neutral"
            variant="outline"
            class="justify-self-start"
            @click="loadDetails"
          >
            重新載入交易明細
          </UButton>
          <TransactionForm
            v-else-if="detailMode === 'edit'"
            :accounts="activeAccounts"
            :account-label="accountLabel"
            :transaction="detail"
            :disabled="accountsUnavailable || submitting || isChanging"
            :submitting="isChanging"
            @update="saveDetails"
            @cancel="changeDetailMode('show')"
          />
          <template v-else-if="detailMode === 'delete'">
            <p>確定要永久刪除「{{ transactionTitle(detail) }}」？此操作無法復原。</p>
            <div class="flex flex-wrap gap-2">
              <UButton
                type="button"
                color="neutral"
                variant="ghost"
                :disabled="isChanging"
                @click="changeDetailMode('show')"
              >
                取消
              </UButton>
              <UButton
                type="button"
                color="error"
                :loading="isChanging"
                :disabled="submitting"
                @click="removeDetails"
              >
                確認刪除
              </UButton>
            </div>
          </template>
          <template v-else>
            <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 wrap-anywhere">
              <dt class="text-muted">標題</dt>
              <dd>{{ transactionTitle(detail) }}</dd>
              <dt class="text-muted">交易類型</dt>
              <dd>{{ transactionKinds[detail.type] }}</dd>
              <dt class="text-muted">{{ detail.type === 'transfer' ? '轉出帳戶' : '帳戶' }}</dt>
              <dd>{{ accountLabel(detail.account_id) }}</dd>
              <template v-if="detail.destination_account_id !== null">
                <dt class="text-muted">轉入帳戶</dt>
                <dd>{{ accountLabel(detail.destination_account_id) }}</dd>
              </template>
              <dt class="text-muted">金額</dt>
              <dd class="tabular-nums">{{ detail.amount }}</dd>
              <dt class="text-muted">分類</dt>
              <dd>{{ detail.category || '—' }}</dd>
              <dt class="text-muted">描述</dt>
              <dd class="whitespace-pre-wrap">{{ detail.description || '—' }}</dd>
              <dt class="text-muted">交易時間</dt>
              <dd>{{ formatLocalDateTime(detail.occurred_at) }}</dd>
            </dl>
            <div class="flex flex-wrap gap-2">
              <UButton
                type="button"
                color="neutral"
                :ui="buttonUi"
                @click="changeDetailMode('edit')"
                >編輯交易</UButton
              >
              <UButton
                type="button"
                color="error"
                variant="outline"
                @click="changeDetailMode('delete')"
                >刪除交易</UButton
              >
            </div>
          </template>
        </div>
      </template>
    </UModal>
  </section>
</template>

<style scoped src="./finance.css"></style>
