<script setup lang="ts">
import { computed, onMounted, reactive, ref, shallowRef, watch } from 'vue'
import { useRoute } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useToast } from '@nuxt/ui/composables/useToast'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { getLocalTimeZone, today } from '@internationalized/date'
import { type CreateTransaction, type Transaction } from '@/api/finance'
import { useAccountsStore } from '@/stores/accounts'
import { useAuthStore } from '@/stores/auth'
import { useTransactionsStore } from '@/stores/transactions'
import { buttonUi } from '@/styles/button'
import { fieldThemeUi } from '@/styles/field'
import { toLocalDateTimeInputValue } from '@/utils/date-time'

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
} = storeToRefs(transactionsStore)
const createError = ref('')
const toast = useToast()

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
const transactionKinds = [
  { label: '收入', value: 'income' },
  { label: '支出', value: 'expense' },
  { label: '轉帳', value: 'transfer' },
] satisfies { label: string; value: Transaction['type'] }[]
const allAccountsFilter = 'all'
const sourceOptions = computed(() =>
  activeAccounts.value.map(({ id }) => ({ label: accountLabel(id), value: String(id) })),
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
const formDisabled = computed(
  () =>
    !accountsHasLoaded.value ||
    accountsLoading.value ||
    !!accountsError.value ||
    submitting.value ||
    activeAccounts.value.length === 0,
)
const form = reactive({
  kind: 'expense' as Transaction['type'],
  accountId: '',
  destinationId: '',
  amount: '',
  category: '',
  title: '',
  description: '',
  occurredAt: toLocalDateTimeInputValue(new Date()),
})

const selectedAccountId = computed({
  get: () => {
    if (form.accountId) return form.accountId
    const defaultId = auth.user?.default_account_id
    return activeAccounts.value.some((account) => account.id === defaultId) ? String(defaultId) : ''
  },
  set: (value: string) => {
    form.accountId = value
  },
})

const source = computed(() =>
  activeAccounts.value.find((account) => String(account.id) === selectedAccountId.value),
)
const destinations = computed(() =>
  activeAccounts.value.filter(
    (account) =>
      source.value && account.id !== source.value.id && account.currency === source.value.currency,
  ),
)
const destinationOptions = computed(() =>
  destinations.value.map(({ id }) => ({ label: accountLabel(id), value: String(id) })),
)

watch([() => form.kind, selectedAccountId, destinations], () => {
  if (
    form.kind !== 'transfer' ||
    !destinations.value.some((account) => String(account.id) === form.destinationId)
  ) {
    form.destinationId = ''
  }
})
watch(
  () => route.query.account_id,
  (value) => {
    filterAccount.value = queryAccountId(value)
  },
)
watch(filterAccount, () => {
  void transactionsStore.load(filteredAccountId.value)
})

function errorText(error: unknown) {
  return error instanceof Error ? error.message : '請稍後再試。'
}

onMounted(() => {
  void accountsStore.load()
  void transactionsStore.load(filteredAccountId.value)
})

async function submit() {
  if (formDisabled.value) return
  createError.value = ''
  const amount = form.amount.trim()
  if (!/^\d{1,13}(?:\.\d{1,2})?$/.test(amount) || !/[1-9]/.test(amount)) {
    createError.value = '請輸入大於零的金額，整數最多 13 位，小數最多 2 位。'
    return
  }
  if (
    !source.value ||
    (form.kind === 'transfer' &&
      !destinations.value.some((account) => String(account.id) === form.destinationId))
  ) {
    createError.value = '請選擇有效的帳戶。'
    return
  }
  if (form.kind !== 'transfer' && !form.category.trim()) {
    createError.value = '請輸入分類。'
    return
  }
  const date = new Date(form.occurredAt)
  if (Number.isNaN(date.getTime())) {
    createError.value = '請選擇有效的交易時間。'
    return
  }
  const details: CreateTransaction = {
    account_id: source.value.id,
    amount: form.kind === 'income' ? amount : `-${amount}`,
    occurred_at: date.toISOString(),
  }
  if (form.kind === 'transfer') details.destination_account_id = Number(form.destinationId)
  if (form.category.trim()) details.category = form.category.trim()
  if (form.title.trim()) details.title = form.title.trim()
  if (form.description.trim()) details.description = form.description.trim()

  try {
    const transaction = await transactionsStore.create(details)
    if (!transaction) return
    Object.assign(form, {
      kind: 'expense',
      accountId: '',
      destinationId: '',
      amount: '',
      category: '',
      title: '',
      description: '',
      occurredAt: toLocalDateTimeInputValue(new Date()),
    })
    toast.add({ title: '交易已新增。', color: 'success' })
  } catch (error) {
    toast.add({
      title: '無法新增交易',
      description: errorText(error),
      color: 'error',
    })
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
        <p v-if="createError" class="error-alert" role="alert">{{ createError }}</p>
        <UForm
          class="finance-form"
          :state="form"
          :disabled="formDisabled"
          :validate-on="[]"
          @submit="submit"
        >
          <UFormField label="交易類型" name="kind">
            <!-- <USelect
              id="transaction-kind"
              v-model="form.kind"
              class="w-full"
              portal="#dashboard"
              :items="transactionKinds"
            /> -->
            <URadioGroup
              id="transaction-kind"
              v-model="form.kind"
              :items="transactionKinds"
              orientation="horizontal"
              variant="card"
              indicator="hidden"
              :ui="{
                fieldset: 'flex-nowrap',
                item: 'cursor-pointer min-w-0 flex-1 ks-btn rounded-2xl has-data-[state=checked]:shadow-primary/50',
              }"
              class="w-full"
            ></URadioGroup>
          </UFormField>
          <UFormField :label="form.kind === 'transfer' ? '轉出帳戶' : '帳戶'" name="accountId">
            <USelect
              id="transaction-source"
              v-model="selectedAccountId"
              class="w-full"
              portal="#dashboard"
              :items="sourceOptions"
              placeholder="選擇帳戶"
              required
            />
          </UFormField>
          <template v-if="form.kind === 'transfer'">
            <UFormField label="轉入帳戶" name="destinationId">
              <USelect
                id="transaction-destination"
                v-model="form.destinationId"
                class="w-full"
                portal="#dashboard"
                :items="destinationOptions"
                :disabled="!source || destinations.length === 0"
                placeholder="選擇轉入帳戶"
                required
              />
            </UFormField>
            <p v-if="!source" class="text-muted">請先選擇轉出帳戶。</p>
            <p v-else-if="destinations.length === 0" class="text-muted">
              沒有其他同幣別的可用帳戶，請先建立帳戶。
            </p>
          </template>
          <UFormField label="金額（正數）" name="amount">
            <UInput
              v-model="form.amount"
              class="w-full"
              inputmode="decimal"
              required
              pattern="[0-9]{1,13}(\.[0-9]{1,2})?"
              placeholder="0.00"
            />
          </UFormField>
          <UFormField :label="form.kind === 'transfer' ? '分類（選填）' : '分類'" name="category">
            <UInput
              v-model="form.category"
              class="w-full"
              maxlength="255"
              :required="form.kind !== 'transfer'"
            />
          </UFormField>
          <UFormField label="標題（選填）" name="title">
            <UInput v-model="form.title" class="w-full" maxlength="255" />
          </UFormField>
          <UFormField label="描述（選填）" name="description">
            <UTextarea
              v-model="form.description"
              class="w-full"
              :ui="{ base: `${fieldThemeUi.textarea.base} min-h-20 resize-y` }"
              maxlength="255"
            />
          </UFormField>
          <UFormField label="交易時間" name="occurredAt">
            <UInput
              v-model="form.occurredAt"
              class="w-full"
              type="datetime-local"
              step="1"
              required
            />
          </UFormField>
          <div class="form-actions">
            <UButton
              type="submit"
              color="neutral"
              :ui="buttonUi"
              :disabled="
                formDisabled || (form.kind === 'transfer' && (!source || destinations.length === 0))
              "
            >
              {{ submitting ? '新增中…' : '新增交易' }}
            </UButton>
          </div>
        </UForm>
      </section>

      <section class="finance-panel" aria-labelledby="transactions-title">
        <h2 id="transactions-title">交易紀錄</h2>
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
        <template v-else>
          <div class="flex flex-col gap-2">
            <div
              role="list"
              class="w-full ks-shadow rounded-2xl px-3 py-2 flex items-center gap-2"
              v-for="transaction in monthlyTransactions"
              :key="transaction.id"
            >
              <div class="p-2 rounded-full bg-muted">
                <UIcon name="i-lucide-dollar-sign" />
              </div>
              <div class="flex justify-between w-full">
                <span>{{ transaction.title ? transaction.title : '無標題' }}</span>

                <div>
                  {{ accountLabel(transaction.account_id) }}
                  <span
                    class="tabular-nums"
                    :class="
                      transaction.type == 'expense'
                        ? 'text-red-700 dark:text-red-300'
                        : transaction.type == 'income'
                          ? 'text-green-700 dark:text-green-300'
                          : 'text-primary'
                    "
                    >{{ transaction.amount }}</span
                  >
                </div>
              </div>
            </div>
          </div>
        </template>
      </section>
    </div>
  </section>
</template>

<style scoped src="./finance.css"></style>
