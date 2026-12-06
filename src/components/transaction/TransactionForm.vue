<script setup lang="ts">
import {
  type DateValue,
  Time,
  fromDate,
  getLocalTimeZone,
  toCalendarDate,
  toCalendarDateTime,
} from '@internationalized/date'
import type { InputTimeProps } from '@nuxt/ui'
import { computed, ref, shallowReactive, watch } from 'vue'
import type { Account, CreateTransaction, Transaction, UpdateTransaction } from '@/api/finance'
import { buttonUi } from '@/styles/button'
import { SelectUi } from '@/styles/select'
import { categoryStickerByLabel, categoryStickers } from '@/utils/transaction-categories'

const props = defineProps<{
  accounts: Account[]
  defaultAccountId?: number | null
  transaction?: Transaction
  disabled: boolean
}>()
const emit = defineEmits<{
  create: [details: CreateTransaction]
  update: [details: UpdateTransaction]
}>()

const original = props.transaction
const timeZone = getLocalTimeZone()
const initialOccurredAt = fromDate(original ? new Date(original.occurred_at) : new Date(), timeZone)
const initialDate = toCalendarDate(initialOccurredAt)
const initialTime = new Time(
  initialOccurredAt.hour,
  initialOccurredAt.minute,
  initialOccurredAt.second,
)
const idPrefix = original ? 'edit-transaction' : 'transaction'
const formId = `${idPrefix}-form`
const transactionKinds = [
  { label: '收入', value: 'income' },
  { label: '支出', value: 'expense' },
  { label: '轉帳', value: 'transfer' },
] satisfies { label: string; value: Transaction['type'] }[]
const originalCategory = original?.category ?? null
const categoryItems =
  originalCategory && !categoryStickerByLabel.has(originalCategory)
    ? [...categoryStickers, { label: originalCategory, sticker: undefined }]
    : categoryStickers
// Keep menus above later fields without portalling them outside the dialog.
const accountSelectUi = { content: 'z-10' }
const categorySelectUi = {
  ...SelectUi,
  content: `${SelectUi.content} z-10 max-h-[min(18rem,var(--reka-combobox-content-available-height,18rem))]`,
  group: 'grid grid-cols-4 gap-2',
  item: `${SelectUi.item} min-w-0 min-h-14 flex-col items-center justify-center gap-1 text-center text-xs data-[state=checked]:bg-primary/15`,
}
const formError = ref('')
const form = shallowReactive({
  kind: original?.type ?? 'expense',
  accountId: original ? String(original.account_id) : '',
  destinationId: original?.destination_account_id ? String(original.destination_account_id) : '',
  amount: original?.amount.replace(/^-/, '') ?? '',
  category: originalCategory,
  title: original?.title ?? '',
  description: original?.description ?? '',
  occurredDate: initialDate as DateValue,
  occurredTime: initialTime as InputTimeProps['modelValue'],
})
const occurredDateLabel = computed(() => form.occurredDate.toString().replaceAll('-', ' / '))
const selectedAccountId = computed({
  get: () => {
    if (form.accountId) return form.accountId
    const defaultId = props.defaultAccountId
    return props.accounts.some((account) => account.id === defaultId) ? String(defaultId) : ''
  },
  set: (value: string) => {
    form.accountId = value
  },
})
const source = computed(() =>
  props.accounts.find(({ id }) => String(id) === selectedAccountId.value),
)
const destinations = computed(() =>
  props.accounts.filter(
    (account) =>
      source.value && account.id !== source.value.id && account.currency === source.value.currency,
  ),
)
function accountOption({ id, name, currency }: Account) {
  return { label: `${name} (${currency})`, value: String(id) }
}

const sourceOptions = computed(() => props.accounts.map(accountOption))
const destinationOptions = computed(() => destinations.value.map(accountOption))
const submitDisabled = computed(
  () =>
    props.disabled ||
    (form.kind === 'transfer' && (!source.value || destinations.value.length === 0)),
)
defineExpose({ formId, submitDisabled })

watch([() => form.kind, selectedAccountId], () => {
  if (
    form.kind !== 'transfer' ||
    !destinations.value.some(({ id }) => String(id) === form.destinationId)
  ) {
    form.destinationId = ''
  }
})

function submit() {
  if (props.disabled) return
  formError.value = ''
  const amount = form.amount.trim()
  if (!/^\d{1,13}(?:\.\d{1,2})?$/.test(amount) || !/[1-9]/.test(amount)) {
    formError.value = '請輸入大於零的金額，整數最多 13 位，小數最多 2 位。'
    return
  }
  const isTransfer = form.kind === 'transfer'
  const destination = isTransfer
    ? destinations.value.find(({ id }) => String(id) === form.destinationId)
    : undefined
  if (!source.value || (isTransfer && !destination)) {
    formError.value = '請選擇有效的帳戶。'
    return
  }
  const category = form.category?.trim() || null
  if (!isTransfer && !category) {
    formError.value = '請選擇分類。'
    return
  }
  const { occurredDate, occurredTime } = form
  if (!occurredTime) {
    formError.value = '請選擇有效的交易時間。'
    return
  }

  const accountId = source.value.id
  const destinationId = destination?.id ?? null
  const signedAmount = form.kind === 'income' ? amount : `-${amount}`
  const title = form.title.trim() || null
  const description = form.description.trim() || null
  const occurredAt = toCalendarDateTime(occurredDate, occurredTime)
    .toDate(timeZone)
    .toISOString()
    .replace(/\.000Z$/, 'Z')
  if (original) {
    const changes: UpdateTransaction = {}
    if (accountId !== original.account_id) changes.account_id = accountId
    if (destinationId !== original.destination_account_id)
      changes.destination_account_id = destinationId
    if (signedAmount !== original.amount) changes.amount = signedAmount
    if (form.category !== originalCategory) changes.category = category
    if (form.title !== (original.title ?? '')) changes.title = title
    if (form.description !== (original.description ?? '')) changes.description = description
    if (initialDate.compare(occurredDate) !== 0 || initialTime.compare(occurredTime) !== 0) {
      changes.occurred_at = occurredAt
    }
    emit('update', changes)
  } else {
    emit('create', {
      account_id: accountId,
      amount: signedAmount,
      occurred_at: occurredAt,
      ...(destinationId !== null && { destination_account_id: destinationId }),
      ...(category !== null && { category }),
      ...(title !== null && { title }),
      ...(description !== null && { description }),
    })
  }
}
</script>

<template>
  <UForm
    :id="formId"
    class="grid gap-4"
    :state="form"
    :disabled="disabled"
    :validate-on="[]"
    @submit="submit"
  >
    <p v-if="formError" class="error-alert" role="alert">{{ formError }}</p>
    <UFormField label="交易類型" name="kind">
      <URadioGroup
        :id="`${idPrefix}-kind`"
        v-model="form.kind"
        :items="transactionKinds"
        orientation="horizontal"
        variant="card"
        indicator="hidden"
        :ui="{
          fieldset: 'flex-nowrap',
          item:
            `${buttonUi.base} cursor-pointer min-w-0 flex-1 transition-all duration-120` +
            ' has-data-[state=checked]:shadow-primary/50 not-has-disabled:has-focus-visible:shadow-primary' +
            ' hover:not-has-disabled:not-has-aria-disabled:not-has-focus-visible:not-has-data-[state=checked]:shadow-[color:var(--ui-border-accented)]',
        }"
        class="w-full"
      />
    </UFormField>
    <UFormField :label="form.kind === 'transfer' ? '轉出帳戶' : '帳戶'" name="accountId">
      <USelect
        :id="`${idPrefix}-source`"
        v-model="selectedAccountId"
        class="w-full"
        :portal="false"
        :ui="accountSelectUi"
        :items="sourceOptions"
        placeholder="選擇帳戶"
        required
      />
    </UFormField>
    <template v-if="form.kind === 'transfer'">
      <UFormField label="轉入帳戶" name="destinationId">
        <USelect
          :id="`${idPrefix}-destination`"
          v-model="form.destinationId"
          class="w-full"
          :portal="false"
          :ui="accountSelectUi"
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
    <UFormField label="金額" name="amount" required>
      <UInput
        v-model="form.amount"
        class="w-full"
        inputmode="decimal"
        required
        pattern="[0-9]{1,13}(\.[0-9]{1,2})?"
        placeholder="0.00"
      />
    </UFormField>
    <UFormField
      :label="form.kind === 'transfer' ? '分類（選填）' : '分類'"
      name="category"
      required
    >
      <USelectMenu
        v-model="form.category"
        :items="categoryItems"
        value-key="label"
        class="w-full"
        :portal="false"
        :ui="categorySelectUi"
        :search-input="{ placeholder: '搜尋分類', ui: { base: 'ring-0 transition-colors' } }"
        :clear="form.kind === 'transfer'"
        :required="form.kind !== 'transfer'"
      >
        <template #default="{ item }">
          <span v-if="item" class="flex min-w-0 items-center gap-2">
            <component :is="item.sticker" v-if="item.sticker" :size="24" class="shrink-0" />
            <span class="truncate">{{ item.label }}</span>
          </span>
          <span v-else class="text-dimmed">選擇分類</span>
        </template>
        <template #item="{ item }">
          <component :is="item.sticker" v-if="item.sticker" :size="32" />
          <span class="w-full truncate">{{ item.label }}</span>
        </template>
      </USelectMenu>
    </UFormField>
    <UFormField label="標題" name="title">
      <UInput v-model="form.title" class="w-full" maxlength="255" />
    </UFormField>
    <UFormField label="備註" name="description">
      <UTextarea
        v-model="form.description"
        class="w-full"
        :ui="{ base: 'min-h-20 resize-y' }"
        maxlength="255"
      />
    </UFormField>
    <div class="grid grid-cols-1 gap-4 min-[420px]:grid-cols-2">
      <UFormField label="交易日期" name="occurredDate" required>
        <UPopover
          :content="{ align: 'start' }"
          :portal="false"
          :ui="{ content: `${SelectUi.content} z-10 p-2` }"
        >
          <UButton
            type="button"
            color="neutral"
            variant="outline"
            size="lg"
            class="w-full justify-between"
            trailing-icon="i-lucide-calendar"
            :ui="{ base: SelectUi.base }"
            :label="occurredDateLabel"
            :aria-label="`交易日期：${occurredDateLabel}`"
            :disabled="disabled"
          />
          <template #content="{ close }">
            <UCalendar
              :model-value="form.occurredDate"
              :range="false"
              :multiple="false"
              locale="zh-TW"
              initial-focus
              @update:model-value="
                (date) => {
                  form.occurredDate = date ?? form.occurredDate
                  close()
                }
              "
            />
          </template>
        </UPopover>
      </UFormField>
      <UFormField label="交易時間" name="occurredTime" required>
        <UInputTime
          v-model="form.occurredTime"
          class="w-full"
          :hour-cycle="24"
          granularity="second"
          :ui="{ segment: 'not-data-[segment=literal]:flex-1 text-center tabular-nums' }"
          required
        />
      </UFormField>
    </div>
  </UForm>
</template>
