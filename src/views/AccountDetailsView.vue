<script setup lang="ts">
import { computed, ref, shallowRef, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '@nuxt/ui/composables/useToast'
import type { Account } from '@/api/finance'
import { useAccountsStore } from '@/stores/accounts'
import { useAuthStore } from '@/stores/auth'
import { buttonUi, dangerButtonUi, ghostButtonUi } from '@/styles/button'
import { formatAmount } from '@/utils/finance-format'

const route = useRoute()
const router = useRouter()
const accountsStore = useAccountsStore()
const auth = useAuthStore()
const toast = useToast()
const detail = shallowRef<Account>()
const loading = ref(false)
const loadError = ref('')
const deleteOpen = ref(false)
const deleteError = ref('')
let loadSequence = 0

const accountId = computed(() => {
  const param = route.params.id
  if (typeof param !== 'string' || !/^[1-9]\d*$/.test(param)) return undefined
  const id = Number(param)
  return Number.isSafeInteger(id) ? id : undefined
})

watch(
  [accountId, () => auth.user?.id],
  () => {
    detail.value = undefined
    deleteOpen.value = false
    void loadDetails()
  },
  { immediate: true },
)

watch(deleteOpen, (open) => {
  if (open) deleteError.value = ''
})

async function loadDetails() {
  const request = ++loadSequence
  const id = accountId.value
  loadError.value = ''
  loading.value = id !== undefined
  if (id === undefined) {
    loadError.value = '無效的帳戶編號。'
    return
  }

  try {
    const account = await accountsStore.show(id)
    if (request === loadSequence && account) detail.value = account
  } catch (error) {
    if (request === loadSequence) {
      loadError.value = error instanceof Error ? error.message : '無法載入帳戶，請稍後再試。'
    }
  } finally {
    if (request === loadSequence) loading.value = false
  }
}

async function removeAccount() {
  const account = detail.value
  if (!account || auth.isUpdatingDefaultAccount || accountsStore.isDeleting) return
  const currentRoute = router.currentRoute.value
  deleteError.value = ''

  try {
    if (!(await accountsStore.remove(account.id))) return
  } catch (error) {
    if (detail.value === account) {
      deleteError.value = error instanceof Error ? error.message : '無法刪除帳戶，請稍後再試。'
    }
    return
  }

  auth.clearDeletedDefaultAccount(account.id)
  toast.add({ title: '帳戶已刪除', color: 'success' })
  if (router.currentRoute.value === currentRoute) {
    deleteOpen.value = false
    await router.replace({ name: 'Accounts' })
  }
}
</script>

<template>
  <section aria-labelledby="account-details-title">
    <header class="page-heading mb-4 flex flex-wrap items-center justify-between gap-2">
      <h1 id="account-details-title" class="page-title">帳戶明細</h1>
      <UButton
        :to="{ name: 'Accounts' }"
        color="neutral"
        variant="ghost"
        icon="i-lucide-arrow-left"
        :ui="ghostButtonUi"
      >
        返回帳戶列表
      </UButton>
    </header>

    <p v-if="loading" class="text-muted" role="status">載入帳戶明細中…</p>
    <div v-else-if="loadError" class="grid justify-items-start gap-3">
      <p class="error-alert whitespace-pre-line wrap-anywhere" role="alert">{{ loadError }}</p>
      <UButton
        v-if="accountId !== undefined"
        type="button"
        color="neutral"
        variant="outline"
        @click="loadDetails"
      >
        重新載入帳戶明細
      </UButton>
    </div>
    <UCard v-else-if="detail" class="max-w-xl">
      <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 wrap-anywhere">
        <dt class="text-muted">帳戶名稱</dt>
        <dd>{{ detail.name }}</dd>
        <dt class="text-muted">幣別</dt>
        <dd>{{ detail.currency }}</dd>
        <dt class="text-muted">期初餘額</dt>
        <dd class="tabular-nums">
          {{ formatAmount(detail.opening_balance, detail.display_decimal_places) }}
        </dd>
        <dt class="text-muted">目前餘額</dt>
        <dd class="tabular-nums">
          {{ formatAmount(detail.balance, detail.display_decimal_places) }}
        </dd>
        <dt class="text-muted">顯示小數位數</dt>
        <dd>{{ detail.display_decimal_places }} 位</dd>
        <dt class="text-muted">狀態</dt>
        <dd>{{ detail.archived_at ? '已封存' : '使用中' }}</dd>
      </dl>

      <template #footer>
        <div class="flex flex-wrap justify-end gap-2">
          <UButton
            :to="{ name: 'Transactions', query: { account_id: String(detail.id) } }"
            color="neutral"
            :ui="buttonUi"
          >
            查看交易
          </UButton>
          <UModal
            v-model:open="deleteOpen"
            title="刪除帳戶"
            :close="!accountsStore.isDeleting"
            :dismissible="!accountsStore.isDeleting"
            :ui="{
              overlay: 'bg-transparent backdrop-blur-[2px] scrollbar-gutter-stable',
              footer: 'flex-wrap justify-end gap-2',
            }"
            portal="#dashboard"
            scrollable
          >
            <UButton
              type="button"
              color="error"
              variant="soft"
              icon="i-lucide-trash-2"
              :ui="dangerButtonUi"
            >
              刪除帳戶
            </UButton>

            <template #body>
              <div class="grid gap-4">
                <p
                  v-if="deleteError"
                  class="error-alert whitespace-pre-line wrap-anywhere"
                  role="alert"
                >
                  {{ deleteError }}
                </p>
                <p>確定要永久刪除「{{ detail.name }}」？此操作無法復原。</p>
                <p class="text-muted">仍有交易或轉帳的帳戶無法刪除。</p>
                <p v-if="auth.user?.default_account_id === detail.id" class="text-muted">
                  刪除後，預設帳戶將變更為「不設定」。
                </p>
              </div>
            </template>

            <template #footer>
              <UButton
                type="button"
                color="neutral"
                variant="ghost"
                :ui="ghostButtonUi"
                :disabled="accountsStore.isDeleting"
                @click="deleteOpen = false"
              >
                取消
              </UButton>
              <UButton
                type="button"
                color="error"
                icon="i-lucide-trash-2"
                :ui="dangerButtonUi"
                :loading="accountsStore.isDeleting"
                :disabled="auth.isUpdatingDefaultAccount"
                @click="removeAccount"
              >
                確認刪除
              </UButton>
            </template>
          </UModal>
        </div>
      </template>
    </UCard>
  </section>
</template>
