<script setup lang="ts">
import { computed, shallowRef } from 'vue'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import { getLocalTimeZone, today } from '@internationalized/date'
import type { Transaction } from '@/api/finance'
import { buttonUi } from '@/styles/button'
import { useAccountsStore } from '@/stores/accounts'
import { formatAmount } from '@/utils/finance-format'
import { categoryStickerByLabel } from '@/utils/transaction-categories'

const accountsStore = useAccountsStore()
const decimalPlacesByAccountId = computed(
  () =>
    new Map(
      accountsStore.accounts.map(({ id, display_decimal_places }) => [id, display_decimal_places]),
    ),
)

const props = defineProps<{
  transactions: Transaction[]
  loading: boolean
  hasLoaded: boolean
  error: string
  accountOptions: { label: string; value: string }[]
  accountLabel: (id: number) => string
}>()
const filterAccount = defineModel<string>('filterAccount', { required: true })
const emit = defineEmits<{
  reload: []
  select: [id: number, trigger: HTMLButtonElement]
}>()

const timeZone = getLocalTimeZone()
const selectedMonth = shallowRef(today(timeZone).set({ day: 1 }))
const monthLabel = computed(() => `${selectedMonth.value.year} 年 ${selectedMonth.value.month} 月`)
const monthlyTransactions = computed(() => {
  const start = selectedMonth.value.toDate(timeZone).getTime()
  const end = selectedMonth.value.add({ months: 1 }).toDate(timeZone).getTime()
  return props.transactions.filter(({ occurred_at }) => {
    const timestamp = Date.parse(occurred_at)
    return timestamp >= start && timestamp < end
  })
})

function selectTransaction(id: number, event: MouseEvent) {
  if (event.currentTarget instanceof HTMLButtonElement) {
    emit('select', id, event.currentTarget)
  }
}
</script>

<template>
  <div class="mb-4 flex flex-row items-center justify-between gap-3">
    <nav aria-label="交易月份" class="inline-flex justify-between items-center gap-2">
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
    <UFormField class="">
      <USelect
        v-model="filterAccount"
        class="w-full"
        portal="#dashboard"
        :content="{ align: 'end' }"
        :items="accountOptions"
      />
    </UFormField>
  </div>
  <p v-if="loading || (!hasLoaded && !error)" class="text-muted" role="status">載入交易中…</p>
  <div v-else-if="error" class="error-alert" role="alert">
    {{ error }}
    <button type="button" class="ks-btn" @click="emit('reload')">重新載入交易</button>
  </div>
  <UEmpty
    v-else-if="monthlyTransactions.length === 0"
    variant="naked"
    title="這個月沒有交易紀錄 OAO"
    description="試著新增一筆交易！"
  />
  <ul v-else class="flex flex-col gap-2">
    <li v-for="transaction in monthlyTransactions" :key="transaction.id">
      <UButton
        type="button"
        class="flex w-full items-center gap-2 text-left"
        :aria-label="`查看交易：${transaction.title || transaction.category}`"
        :aria-description="
          transaction.title && transaction.category ? `分類：${transaction.category}` : undefined
        "
        aria-haspopup="dialog"
        :ui="buttonUi"
        @click="selectTransaction(transaction.id, $event)"
      >
        <span class="inline-flex shrink-0 rounded-full bg-muted p-2" aria-hidden="true">
          <component
            :is="categoryStickerByLabel.get(transaction.category)"
            v-if="transaction.category && categoryStickerByLabel.has(transaction.category)"
            :size="20"
          />
          <UIcon v-else name="i-lucide-dollar-sign" class="size-5" />
        </span>
        <span class="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
          <span class="min-w-0 wrap-anywhere">{{ transaction.title || transaction.category }}</span>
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
              >{{
                formatAmount(
                  transaction.amount,
                  decimalPlacesByAccountId.get(transaction.account_id),
                )
              }}</span
            >
          </span>
        </span>
      </UButton>
    </li>
  </ul>
</template>
