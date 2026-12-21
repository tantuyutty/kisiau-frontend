<script setup lang="ts">
import { computed, ref, shallowRef, useTemplateRef, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from '@nuxt/ui/composables/useToast'
import type { Account, Transaction, UpdateTransaction } from '@/api/finance'
import TransactionForm from '@/components/transaction/TransactionForm.vue'
import { useAccountsStore } from '@/stores/accounts'
import { useTransactionsStore } from '@/stores/transactions'
import { formatLocalDateTime } from '@/utils/date-time'
import { formatAmount } from '@/utils/finance-format'
import { categoryStickerByLabel } from '@/utils/transaction-categories'

const props = defineProps<{
  accounts: Account[]
  accountsUnavailable: boolean
  accountLabel: (id: number) => string
}>()
const selection = defineModel<{ id: number } | undefined>({ required: true })
const emit = defineEmits<{ closeAutoFocus: [event: Event] }>()
const accountsStore = useAccountsStore()
const transactionsStore = useTransactionsStore()
const { isCreating, isChanging } = storeToRefs(transactionsStore)
const toast = useToast()
const detail = shallowRef<Transaction>()
const mode = ref<'show' | 'edit' | 'delete'>('show')
const loading = ref(false)
const errorText = ref('')
const transactionKinds = { income: '收入', expense: '支出', transfer: '轉帳' }
const dialogTitles = { show: '交易明細', edit: '編輯交易', delete: '刪除交易' }
const transactionTitle = computed(() => detail.value?.title || '無標題')
const categorySticker = computed(() => {
  const category = detail.value?.category
  return category ? categoryStickerByLabel.get(category) : undefined
})
const displayedAmount = computed(() => {
  const transaction = detail.value
  if (!transaction) return ''
  const account = accountsStore.accounts.find(({ id }) => id === transaction.account_id)
  return formatAmount(transaction.amount, account?.display_decimal_places)
})
const editForm = useTemplateRef('editForm')

watch(selection, (current) => {
  if (!current) return
  detail.value = undefined
  changeMode('show')
  void loadDetails()
})

function reportError(error: unknown) {
  errorText.value = error instanceof Error ? error.message : '請稍後再試。'
}

async function loadDetails() {
  const current = selection.value
  if (!current) return
  loading.value = true
  errorText.value = ''
  try {
    const result = await transactionsStore.show(current.id)
    if (selection.value === current && result) detail.value = result
  } catch (error) {
    if (selection.value === current) reportError(error)
  } finally {
    if (selection.value === current) loading.value = false
  }
}

function changeMode(nextMode: typeof mode.value) {
  mode.value = nextMode
  errorText.value = ''
}

async function saveDetails(changes: UpdateTransaction) {
  const current = selection.value
  if (!current) return
  if (Object.keys(changes).length === 0) {
    changeMode('show')
    return
  }
  errorText.value = ''
  try {
    const result = await transactionsStore.update(current.id, changes)
    if (selection.value !== current || !result) return
    detail.value = result
    changeMode('show')
    toast.add({ title: '交易已更新。', color: 'success' })
  } catch (error) {
    if (selection.value === current) reportError(error)
  }
}

async function removeDetails() {
  const current = selection.value
  if (!current) return
  errorText.value = ''
  try {
    const removed = await transactionsStore.remove(current.id)
    if (selection.value !== current || !removed) return
    selection.value = undefined
    toast.add({ title: '交易已刪除。', color: 'success' })
  } catch (error) {
    if (selection.value === current) reportError(error)
  }
}

function updateOpen(open: boolean) {
  if (!open) selection.value = undefined
}

const content = { onCloseAutoFocus: (event: Event) => emit('closeAutoFocus', event) }
</script>

<template>
  <UModal
    :open="!!selection"
    :title="dialogTitles[mode]"
    :close="!isChanging"
    :dismissible="!isChanging"
    :content="content"
    portal="#dashboard"
    scrollable
    @update:open="updateOpen"
  >
    <template v-if="loading" #body>
      <div class="text-muted" role="status">
        <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 wrap-anywhere">
          <dt class="text-muted">標題</dt>
          <dd></dd>
          <dt class="text-muted">交易類型</dt>
          <dd></dd>
          <dt class="text-muted">帳戶</dt>
          <dd></dd>
          <dt class="text-muted">金額</dt>
          <dd></dd>
          <dt class="text-muted">分類</dt>
          <dd></dd>
          <dt class="text-muted">描述</dt>
          <dd></dd>
          <dt class="text-muted">交易時間</dt>
          <dd></dd>
        </dl>
      </div>
    </template>

    <template v-else #body>
      <div class="grid gap-4">
        <p v-if="errorText" class="error-alert whitespace-pre-line" role="alert">
          {{ errorText }}
        </p>
        <TransactionForm
          v-if="detail && mode === 'edit'"
          ref="editForm"
          :accounts="props.accounts"
          :transaction="detail"
          :disabled="props.accountsUnavailable || isCreating || isChanging"
          @update="saveDetails"
        />
        <p v-else-if="detail && mode === 'delete'">
          確定要永久刪除「{{ transactionTitle }}」？此操作無法復原。
        </p>
        <dl
          v-else-if="detail"
          class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 wrap-anywhere"
        >
          <dt class="text-muted">標題</dt>
          <dd>{{ transactionTitle }}</dd>
          <dt class="text-muted">交易類型</dt>
          <dd>{{ transactionKinds[detail.type] }}</dd>
          <dt class="text-muted">{{ detail.type === 'transfer' ? '轉出帳戶' : '帳戶' }}</dt>
          <dd>{{ props.accountLabel(detail.account_id) }}</dd>
          <template v-if="detail.destination_account_id !== null">
            <dt class="text-muted">轉入帳戶</dt>
            <dd>{{ props.accountLabel(detail.destination_account_id) }}</dd>
          </template>
          <dt class="text-muted">金額</dt>
          <dd class="tabular-nums">{{ displayedAmount }}</dd>
          <dt class="text-muted">分類</dt>
          <dd class="flex items-center gap-2">
            <component :is="categorySticker" v-if="categorySticker" :size="20" class="shrink-0" />
            <span>{{ detail.category || '—' }}</span>
          </dd>
          <dt class="text-muted">描述</dt>
          <dd class="whitespace-pre-wrap">{{ detail.description || '—' }}</dd>
          <dt class="text-muted">交易時間</dt>
          <dd>{{ formatLocalDateTime(detail.occurred_at) }}</dd>
        </dl>
      </div>
    </template>

    <template #footer>
      <template v-if="mode === 'show'">
        <UButton
          type="button"
          color="neutral"
          size="lg"
          :disabled="loading"
          @click="changeMode('edit')"
        >
          編輯
        </UButton>
        <UButton
          type="button"
          color="error"
          variant="soft"
          size="lg"
          :disabled="loading"
          @click="changeMode('delete')"
        >
          刪除
        </UButton>
      </template>
      <template v-else>
        <UButton
          type="button"
          color="neutral"
          variant="ghost"
          size="lg"
          :disabled="isChanging"
          @click="changeMode('show')"
        >
          取消
        </UButton>
        <UButton
          v-if="mode === 'delete'"
          type="button"
          color="error"
          variant="solid"
          size="lg"
          :loading="isChanging"
          :disabled="isCreating"
          @click="removeDetails"
        >
          確認刪除
        </UButton>
        <UButton
          v-else
          type="submit"
          color="neutral"
          size="lg"
          :form="editForm?.formId"
          :disabled="editForm?.submitDisabled ?? true"
        >
          {{ isChanging ? '儲存中…' : '儲存變更' }}
        </UButton>
      </template>
    </template>
  </UModal>
</template>
