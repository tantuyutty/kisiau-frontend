<script setup lang="ts">
import { computed, onMounted, reactive, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { useToast } from '@nuxt/ui/composables/useToast'
import type { Account, DisplayDecimalPlaces } from '@/api/finance'
import { useAccountsStore } from '@/stores/accounts'
import { useAuthStore } from '@/stores/auth'
import { buttonUi } from '@/styles/button'
import { formatAmount } from '@/utils/finance-format'

const accountsStore = useAccountsStore()
const auth = useAuthStore()
const displayDecimalOptions = ([0, 1, 2] as const).map((value) => ({
  label: `${value} 位`,
  value,
}))
const {
  accounts,
  activeAccounts,
  hasLoaded,
  isLoading,
  isCreating: isSubmitting,
  isUpdatingDisplay,
  isDeleting,
  loadError,
} = storeToRefs(accountsStore)
const createDisabled = computed(
  () => !hasLoaded.value || isLoading.value || isSubmitting.value || isUpdatingDisplay.value,
)
const form = reactive({
  name: '',
  currency: 'TWD',
  opening_balance: '0.00',
  display_decimal_places: 2 as DisplayDecimalPlaces,
})
const defaultAccountId = computed(() => auth.user?.default_account_id ?? 0)
const defaultAccountOptions = computed(() => {
  const options = activeAccounts.value.map(({ id, name, currency }) => ({
    label: `${name} (${currency})`,
    value: id,
    disabled: false,
  }))
  if (
    defaultAccountId.value !== 0 &&
    !options.some(({ value }) => value === defaultAccountId.value)
  ) {
    options.unshift({
      label: '目前的預設帳戶已無法使用',
      value: defaultAccountId.value,
      disabled: true,
    })
  }
  options.unshift({ label: '不設定', value: 0, disabled: false })
  return options
})
const toast = useToast()

watch(loadError, (description) => {
  if (description) toast.add({ title: '載入帳戶失敗', description, color: 'error' })
})

async function handleCreate() {
  if (createDisabled.value) return
  try {
    const account = await accountsStore.create({
      name: form.name.trim(),
      currency: form.currency.toUpperCase(),
      opening_balance: form.opening_balance,
      display_decimal_places: form.display_decimal_places,
    })
    if (!account) return
    form.name = ''
    form.opening_balance = '0.00'
    form.display_decimal_places = 2
    toast.add({ title: '帳戶已建立', color: 'success' })
  } catch (error) {
    toast.add({
      title: '無法建立帳戶',
      description: error instanceof Error ? error.message : undefined,
      color: 'error',
    })
  }
}

async function changeDisplayDecimalPlaces(account: Account, digits: DisplayDecimalPlaces) {
  if (digits === account.display_decimal_places) return
  try {
    if (await accountsStore.setDisplayDecimalPlaces(account.id, digits)) {
      toast.add({
        title: '小數位數已更新',
        description: `已設定為 ${digits} 位小數。`,
        color: 'success',
        icon: 'i-lucide-decimals-arrow-right',
      })
    }
  } catch (error) {
    toast.add({
      title: '無法更新顯示小數位數',
      description: error instanceof Error ? error.message : undefined,
      color: 'error',
    })
  }
}

async function changeDefaultAccount(value: number) {
  if (value === defaultAccountId.value) return
  const accountId = value === 0 ? null : value
  try {
    if (await auth.setDefaultAccount(accountId)) {
      const name = activeAccounts.value.find(({ id }) => id === accountId)?.name
      toast.add({
        title: accountId === null ? '已清除預設帳戶' : '已變更預設帳戶',
        description: name ? `預設帳戶已設為「${name}」。` : undefined,
        color: 'success',
      })
    }
  } catch (error) {
    toast.add({
      title: '無法更新預設帳戶',
      description: error instanceof Error ? error.message : undefined,
      color: 'error',
    })
  }
}

function updateCurrency(event: Event) {
  const input = event.target as HTMLInputElement
  form.currency = input.value.toUpperCase()
  input.value = form.currency
}

onMounted(() => {
  void accountsStore.load()
})
</script>

<template>
  <section class="finance-page" aria-labelledby="accounts-title">
    <header class="page-heading">
      <h1 id="accounts-title" class="page-title">帳戶</h1>
    </header>

    <section class="mb-6 max-w-80" aria-labelledby="default-account-title">
      <h2 id="default-account-title">預設帳戶</h2>
      <p id="default-account-description" class="text-muted">新增交易時會自動預選這個帳戶。</p>
      <USelect
        class="mt-2 w-full"
        aria-labelledby="default-account-title"
        aria-describedby="default-account-description"
        portal="#dashboard"
        :items="defaultAccountOptions"
        :model-value="defaultAccountId"
        :disabled="
          !hasLoaded || isLoading || !!loadError || auth.isUpdatingDefaultAccount || isDeleting
        "
        :loading="auth.isUpdatingDefaultAccount"
        @update:model-value="changeDefaultAccount"
      />
    </section>

    <div class="finance-columns">
      <section class="finance-panel" aria-labelledby="create-account-title">
        <!-- <UForm
          class="finance-form"
          :state="form"
          :disabled="createDisabled"
          :validate-on="[]"
          @submit="handleCreate"
        >
          <UFormField label="帳戶名稱" name="name">
            <UInput v-model.trim="form.name" class="w-full" maxlength="255" required />
          </UFormField>
          <UFormField label="幣別" name="currency">
            <UInput
              :model-value="form.currency"
              class="w-full"
              maxlength="3"
              pattern="[A-Z]{3}"
              required
              @input="updateCurrency"
            />
          </UFormField>
          <UFormField label="期初餘額" name="opening_balance" help="可輸入負數，最多兩位小數。">
            <UInput
              v-model="form.opening_balance"
              class="w-full"
              inputmode="decimal"
              pattern="-?[0-9]{1,13}(\.[0-9]{1,2})?"
              required
            />
          </UFormField>
          <UFormField label="顯示小數位數" name="display_decimal_places">
            <USelect
              id="new-account-decimal-places"
              v-model="form.display_decimal_places"
              class="w-full"
              portal="#dashboard"
              :items="displayDecimalOptions"
            />
          </UFormField>
          <div class="form-actions">
            <UButton type="submit" color="neutral" :ui="buttonUi" :disabled="createDisabled">
              {{ isSubmitting ? '建立中…' : '建立帳戶' }}
            </UButton>
          </div>
        </UForm> -->
      </section>

      <section class="finance-panel" aria-labelledby="account-list-title">
        <h2 id="account-list-title">帳戶列表</h2>
        <p v-if="isUpdatingDisplay" class="text-muted" role="status">儲存顯示小數位數中…</p>
        <p v-if="isLoading && !hasLoaded" class="text-muted" role="status">載入帳戶中…</p>
        <p v-else-if="hasLoaded && accounts.length === 0 && !loadError" class="empty-state">
          尚無帳戶，請先建立帳戶再記錄交易。
        </p>
        <div v-if="accounts.length" class="table-scroll">
          <!-- <table class="finance-table">
            <thead>
              <tr>
                <th scope="col">帳戶名稱</th>
                <th scope="col">幣別</th>
                <th scope="col" class="amount">目前餘額</th>
                <th scope="col">顯示小數位數</th>
                <th scope="col">狀態</th>
                <th scope="col">交易</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="account in accounts" :key="account.id">
                <td>{{ account.name }}</td>
                <td>{{ account.currency }}</td>
                <td class="amount">
                  {{ formatAmount(account.balance, account.display_decimal_places) }}
                </td>
                <td>
                  <USelect
                    :aria-label="`${account.name}的顯示小數位數`"
                    portal="#dashboard"
                    :ui="{ content: 'w-max min-w-(--reka-select-trigger-width)' }"
                    :items="displayDecimalOptions"
                    :model-value="account.display_decimal_places"
                    :disabled="isLoading || isSubmitting || isUpdatingDisplay"
                    @update:model-value="changeDisplayDecimalPlaces(account, $event)"
                  />
                </td>
                <td>
                  <UBadge
                    variant="outline"
                    :icon="account.archived_at ? 'i-lucide-archive' : 'i-lucide-check-circle'"
                    :label="account.archived_at ? '已封存' : '使用中'"
                  />
                </td>
                <td>
                  <RouterLink
                    :to="{ name: 'Transactions', query: { account_id: String(account.id) } }"
                    >查看交易</RouterLink
                  >
                </td>
              </tr>
            </tbody>
          </table> -->

          <div class="grid grid-cols-3 gap-1">
            <UCard
              v-for="account in accounts"
              :key="account.id"
              :ui="{ root: 'min-w-48 ks-shadow rounded-2xl', body: 'p-0 sm:p-0' }"
              variant="soft"
            >
              <RouterLink
                :to="{ name: 'AccountDetails', params: { id: account.id } }"
                class="flex w-full flex-col gap-1 rounded-2xl px-5 py-4 no-underline! focus-visible:outline-2 focus-visible:-outline-offset-2"
              >
                <span class="font-semibold">{{ account.name }}</span>
                <span class="text-sm text-muted">{{ account.currency }}</span>
                <span class="text-sm text-muted">
                  餘額：{{ formatAmount(account.balance, account.display_decimal_places) }}
                </span>
                <span class="text-sm text-muted">
                  狀態：{{ account.archived_at ? '已封存' : '使用中' }}
                </span>
              </RouterLink>
            </UCard>
          </div>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped src="./finance.css"></style>
