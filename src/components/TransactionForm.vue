<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import type { Account, CreateTransaction, Transaction, UpdateTransaction } from '@/api/finance'
import { buttonUi } from '@/styles/button'
import { toLocalDateTimeInputValue } from '@/utils/date-time'

const props = defineProps<{
  accounts: Account[]
  accountLabel: (id: number) => string
  defaultAccountId?: number | null
  transaction?: Transaction
  disabled: boolean
  submitting?: boolean
}>()
const emit = defineEmits<{
  create: [details: CreateTransaction]
  update: [details: UpdateTransaction]
}>()

const original = props.transaction
const originalTime = original ? toLocalDateTimeInputValue(new Date(original.occurred_at)) : ''
const idPrefix = original ? 'edit-transaction' : 'transaction'
const formId = `${idPrefix}-form`
const portal = original ? false : '#dashboard'
const transactionKinds = [
  { label: '收入', value: 'income' },
  { label: '支出', value: 'expense' },
  { label: '轉帳', value: 'transfer' },
] satisfies { label: string; value: Transaction['type'] }[]
const formError = ref('')
const form = reactive({
  kind: original?.type ?? 'expense',
  accountId: original ? String(original.account_id) : '',
  destinationId: original?.destination_account_id ? String(original.destination_account_id) : '',
  amount: original?.amount.replace(/^-/, '') ?? '',
  category: original?.category ?? '',
  title: original?.title ?? '',
  description: original?.description ?? '',
  occurredAt: originalTime || toLocalDateTimeInputValue(new Date()),
})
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
const sourceOptions = computed(() =>
  props.accounts.map(({ id }) => ({ label: props.accountLabel(id), value: String(id) })),
)
const destinationOptions = computed(() =>
  destinations.value.map(({ id }) => ({ label: props.accountLabel(id), value: String(id) })),
)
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
  const category = form.category.trim() || null
  if (!isTransfer && !category) {
    formError.value = '請輸入分類。'
    return
  }
  const date = new Date(form.occurredAt)
  if (Number.isNaN(date.getTime())) {
    formError.value = '請選擇有效的交易時間。'
    return
  }

  const accountId = source.value.id
  const destinationId = destination?.id ?? null
  const signedAmount = form.kind === 'income' ? amount : `-${amount}`
  const title = form.title.trim() || null
  const description = form.description.trim() || null
  const occurredAt = date.toISOString().replace(/\.000Z$/, 'Z')
  if (original) {
    const changes: UpdateTransaction = {}
    if (accountId !== original.account_id) changes.account_id = accountId
    if (destinationId !== original.destination_account_id)
      changes.destination_account_id = destinationId
    if (signedAmount !== original.amount) changes.amount = signedAmount
    if (form.category !== (original.category ?? '')) changes.category = category
    if (form.title !== (original.title ?? '')) changes.title = title
    if (form.description !== (original.description ?? '')) changes.description = description
    if (form.occurredAt !== originalTime && `${form.occurredAt}:00` !== originalTime) {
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
        :portal="portal"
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
          :portal="portal"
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
        :ui="{ base: 'min-h-20 resize-y' }"
        maxlength="255"
      />
    </UFormField>
    <UFormField label="交易時間" name="occurredAt">
      <UInput v-model="form.occurredAt" class="w-full" type="datetime-local" step="1" required />
    </UFormField>
    <div v-if="!original" class="mb-4 flex flex-wrap items-center gap-3">
      <UButton type="submit" color="neutral" :ui="buttonUi" :disabled="submitDisabled">
        {{ submitting ? '新增中…' : '新增交易' }}
      </UButton>
    </div>
  </UForm>
</template>
