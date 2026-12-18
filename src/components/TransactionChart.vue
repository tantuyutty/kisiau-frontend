<script setup lang="ts">
import { ChevronDown, ChevronLeft, ChevronRight } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { listTransactions, type TransactionRange } from '@/api/finance'

const categoryError = ref('')

const income = ref<{ category: string; amount: number }[]>([])
const expense = ref<{ category: string; amount: number }[]>([])
const incomeTotal = computed(() => income.value.reduce((total, item) => total + item.amount, 0))
const expenseTotal = computed(() => expense.value.reduce((total, item) => total + item.amount, 0))
const isLoading = ref(false)
const now = new Date()
const selectedMonth = ref(new Date(now.getFullYear(), now.getMonth(), 1))
const pickerYear = ref(selectedMonth.value.getFullYear())
const pickerOpen = ref(false)
const months = Array.from({ length: 12 }, (_, index) => index + 1)
const range = ref<TransactionRange>(monthRange(selectedMonth.value))

function monthStart(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  return `${date.getFullYear()}-${month}-01T00:00:00+08:00`
}

function monthRange(date: Date): TransactionRange {
  const nextMonth = new Date(date.getFullYear(), date.getMonth() + 1, 1)
  return { from: monthStart(date), to: monthStart(nextMonth) }
}

function selectMonth(year: number, month: number) {
  selectedMonth.value = new Date(year, month - 1, 1)
  range.value = monthRange(selectedMonth.value)
  pickerOpen.value = false
}

function moveMonth(offset: number) {
  const current = selectedMonth.value
  selectMonth(current.getFullYear(), current.getMonth() + 1 + offset)
}

function chartColors(count: number, startHue: number) {
  return Array.from({ length: count }, (_, index) => {
    const hue = (startHue + index * 137.5) % 360
    return `hsl(${hue}, 70%, 55%)`
  })
}

watch(pickerOpen, (open) => {
  if (open) pickerYear.value = selectedMonth.value.getFullYear()
})

watch(
  range,
  async (selectedRange, _, onCleanup) => {
    let outdated = false
    onCleanup(() => {
      outdated = true
      isLoading.value = true
      categoryError.value = ''
      income.value = []
      expense.value = []
    })

    categoryError.value = ''
    income.value = []
    expense.value = []

    try {
      const transactions = await listTransactions(undefined, selectedRange)
      if (outdated) return

      const incometotalsInCents = new Map<string, number>()
      const expenseTotalsInCents = new Map<string, number>()

      for (const transaction of transactions) {
        if (transaction.type !== 'income') continue

        const category = transaction.category?.trim()
        if (!category) continue

        const amountInCents = Math.round(Number(transaction.amount) * 100)
        incometotalsInCents.set(category, (incometotalsInCents.get(category) ?? 0) + amountInCents)
      }
      income.value = Array.from(incometotalsInCents, ([category, total]) => ({
        category,
        amount: total / 100,
      }))

      for (const transaction of transactions) {
        if (transaction.type !== 'expense') continue

        const category = transaction.category?.trim()
        if (!category) continue

        const cents = Math.round(Math.abs(Number(transaction.amount)) * 100)
        expenseTotalsInCents.set(category, (expenseTotalsInCents.get(category) ?? 0) + cents)
      }
      expense.value = Array.from(expenseTotalsInCents, ([category, total]) => ({
        category,
        amount: total / 100,
      }))
    } catch {
      if (!outdated) {
        categoryError.value = '無法載入該月交易，請稍後再試。'
      }
    } finally {
      if (!outdated) {
        isLoading.value = false
      }
    }
  },
  { immediate: true },
)
</script>

<template>
  <div class="mt-8 flex items-center justify-center gap-3">
    <UButton
      :icon="ChevronLeft"
      color="neutral"
      variant="ghost"
      aria-label="上個月"
      @click="moveMonth(-1)"
    />

    <UPopover v-model:open="pickerOpen" mode="click">
      <UButton color="neutral" variant="subtle" :trailing-icon="ChevronDown">
        {{ selectedMonth.getFullYear() }} 年 {{ selectedMonth.getMonth() + 1 }} 月
      </UButton>

      <template #content>
        <div class="p-3">
          <div class="mb-3 flex items-center justify-between">
            <UButton
              :icon="ChevronLeft"
              color="neutral"
              variant="ghost"
              aria-label="上一年"
              @click="pickerYear--"
            />
            <span class="font-semibold">{{ pickerYear }} 年</span>
            <UButton
              :icon="ChevronRight"
              color="neutral"
              variant="ghost"
              aria-label="下一年"
              @click="pickerYear++"
            />
          </div>

          <div class="grid grid-cols-4 gap-2">
            <UButton
              v-for="month in months"
              :key="month"
              color="neutral"
              variant="outline"
              class="justify-center"
              :class="{
                'bg-yellow-300 text-zinc-900 hover:bg-yellow-400':
                  pickerYear === selectedMonth.getFullYear() &&
                  month === selectedMonth.getMonth() + 1,
              }"
              @click="selectMonth(pickerYear, month)"
            >
              {{ month }} 月
            </UButton>
          </div>
        </div>
      </template>
    </UPopover>

    <UButton
      :icon="ChevronRight"
      color="neutral"
      variant="ghost"
      aria-label="下個月"
      @click="moveMonth(1)"
    />
  </div>
  <p v-if="categoryError" role="alert" class="text-error">{{ categoryError }}</p>
  <p v-else-if="isLoading" class="mt-12 text-center text-muted" role="status">載入中…</p>
  <p
    v-else-if="!income.length && !expense.length"
    class="mt-12 text-center text-muted"
    role="status"
  >
    目前暫無數據
  </p>
  <div v-else class="grid grid-cols-2 gap-6 mt-8">
    <section v-if="income.length" class="min-w-0">
      <h2 class="mb-3 text-center text-lg font-semibold">收入</h2>
      <UChart
        v-if="income.length"
        type="donut"
        :data="income"
        index="category"
        :categories="['amount']"
        legend
        aria-label="各收入分類的總金額"
      >
        <template #center>
          <span class="text-2xl font-semibold text-highlighted">{{ incomeTotal }}</span>
        </template>
      </UChart>
    </section>
    <section v-if="expense.length" class="min-w-0">
      <h2 class="mb-3 text-center text-lg font-semibold">支出</h2>
      <UChart
        v-if="expense.length"
        type="donut"
        :data="expense"
        index="category"
        :categories="['amount']"
        legend
        aria-label="各支出分類的總金額"
      >
        <template #center>
          <span class="text-2xl font-semibold text-highlighted">{{ expenseTotal }}</span>
        </template>
      </UChart>
    </section>
  </div>
</template>
