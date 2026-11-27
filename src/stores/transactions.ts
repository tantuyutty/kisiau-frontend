import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  createTransaction,
  listTransactions,
  type CreateTransaction,
  type Transaction,
} from '@/api/finance'
import { useAccountsStore } from '@/stores/accounts'

export const useTransactionsStore = defineStore('transactions', () => {
  const accountsStore = useAccountsStore()
  const transactions = ref<Transaction[]>([])
  const filterAccountId = ref<number | undefined>(undefined)
  const hasLoaded = ref(false)
  const isLoading = ref(false)
  const loadError = ref('')
  const isCreating = ref(false)
  let generation = 0
  let loadSequence = 0

  async function load(accountId?: number): Promise<void> {
    const request = ++loadSequence
    filterAccountId.value = accountId
    isLoading.value = true
    loadError.value = ''
    try {
      const result = await listTransactions(accountId)
      if (request !== loadSequence) return
      transactions.value = result
      hasLoaded.value = true
    } catch (error) {
      if (request !== loadSequence) return
      loadError.value = error instanceof Error ? error.message : '無法載入交易，請稍後再試。'
    } finally {
      if (request === loadSequence) isLoading.value = false
    }
  }

  async function create(details: CreateTransaction): Promise<Transaction | null> {
    if (isCreating.value) return null
    const started = generation
    isCreating.value = true
    try {
      const transaction = await createTransaction(details)
      if (started !== generation) return null
      await Promise.all([accountsStore.load(), load(filterAccountId.value)])
      return started === generation ? transaction : null
    } catch (error) {
      if (started !== generation) return null
      throw error
    } finally {
      if (started === generation) isCreating.value = false
    }
  }

  function reset(): void {
    generation++
    loadSequence++
    transactions.value = []
    filterAccountId.value = undefined
    hasLoaded.value = false
    isLoading.value = false
    loadError.value = ''
    isCreating.value = false
  }

  return {
    transactions,
    filterAccountId,
    hasLoaded,
    isLoading,
    loadError,
    isCreating,
    load,
    create,
    reset,
  }
})
