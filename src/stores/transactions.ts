import { ref, type Ref } from 'vue'
import { defineStore } from 'pinia'
import {
  createTransaction,
  deleteTransaction,
  getTransaction,
  listTransactions,
  updateTransaction,
  type CreateTransaction,
  type Transaction,
  type UpdateTransaction,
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
  const isChanging = ref(false)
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

  async function show(id: number): Promise<Transaction | null> {
    const started = generation
    try {
      const transaction = await getTransaction(id)
      return started === generation ? transaction : null
    } catch (error) {
      if (started !== generation) return null
      throw error
    }
  }

  async function write<T>(pending: Ref<boolean>, request: () => Promise<T>): Promise<T | null> {
    if (isCreating.value || isChanging.value) return null
    const started = generation
    pending.value = true
    try {
      const result = await request()
      if (started !== generation) return null
      await Promise.all([accountsStore.load(), load(filterAccountId.value)])
      return started === generation ? result : null
    } catch (error) {
      if (started !== generation) return null
      throw error
    } finally {
      if (started === generation) pending.value = false
    }
  }

  function create(details: CreateTransaction): Promise<Transaction | null> {
    return write(isCreating, () => createTransaction(details))
  }

  function update(id: number, changes: UpdateTransaction): Promise<Transaction | null> {
    return write(isChanging, () => updateTransaction(id, changes))
  }

  async function remove(id: number): Promise<boolean> {
    const removed = await write(isChanging, async () => {
      await deleteTransaction(id)
      return true
    })
    return removed === true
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
    isChanging.value = false
  }

  return {
    transactions,
    filterAccountId,
    hasLoaded,
    isLoading,
    loadError,
    isCreating,
    isChanging,
    load,
    create,
    show,
    update,
    remove,
    reset,
  }
})
