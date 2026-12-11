import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  createAccount,
  deleteAccount,
  getAccount,
  listAccounts,
  updateAccountDisplay,
  type Account,
  type CreateAccount,
  type DisplayDecimalPlaces,
} from '@/api/finance'

export const useAccountsStore = defineStore('accounts', () => {
  const accounts = ref<Account[]>([])
  const hasLoaded = ref(false)
  const isLoading = ref(false)
  const loadError = ref('')
  const isCreating = ref(false)
  const isUpdatingDisplay = ref(false)
  const isDeleting = ref(false)
  const activeAccounts = computed(() =>
    accounts.value.filter((account) => account.archived_at === null),
  )
  let generation = 0
  let loadSequence = 0

  async function load(): Promise<void> {
    const request = ++loadSequence
    isLoading.value = true
    loadError.value = ''
    try {
      const result = await listAccounts()
      if (request !== loadSequence) return
      accounts.value = result
      hasLoaded.value = true
    } catch (error) {
      if (request !== loadSequence) return
      loadError.value = error instanceof Error ? error.message : '無法載入帳戶，請稍後再試。'
    } finally {
      if (request === loadSequence) isLoading.value = false
    }
  }

  async function create(details: CreateAccount): Promise<Account | null> {
    if (isCreating.value) return null
    const started = generation
    isCreating.value = true
    try {
      const account = await createAccount(details)
      if (started !== generation) return null
      await load()
      return started === generation ? account : null
    } catch (error) {
      if (started !== generation) return null
      throw error
    } finally {
      if (started === generation) isCreating.value = false
    }
  }

  async function show(id: number): Promise<Account | null> {
    const started = generation
    try {
      const account = await getAccount(id)
      return started === generation ? account : null
    } catch (error) {
      if (started !== generation) return null
      throw error
    }
  }

  async function setDisplayDecimalPlaces(
    accountId: number,
    digits: DisplayDecimalPlaces,
  ): Promise<boolean> {
    if (isUpdatingDisplay.value) return false
    const started = generation
    isUpdatingDisplay.value = true
    try {
      const updated = await updateAccountDisplay(accountId, digits)
      if (started !== generation) return false
      const account = accounts.value.find((account) => account.id === accountId)
      if (account) account.display_decimal_places = updated.display_decimal_places
      await load()
      return started === generation
    } catch (error) {
      if (started !== generation) return false
      throw error
    } finally {
      if (started === generation) isUpdatingDisplay.value = false
    }
  }

  async function remove(id: number): Promise<boolean> {
    if (isDeleting.value) return false
    const started = generation
    isDeleting.value = true
    try {
      await deleteAccount(id)
      if (started !== generation) return false
      accounts.value = accounts.value.filter((account) => account.id !== id)
      await load()
      return started === generation
    } catch (error) {
      if (started !== generation) return false
      throw error
    } finally {
      if (started === generation) isDeleting.value = false
    }
  }

  function reset(): void {
    generation++
    loadSequence++
    accounts.value = []
    hasLoaded.value = false
    isLoading.value = false
    loadError.value = ''
    isCreating.value = false
    isUpdatingDisplay.value = false
    isDeleting.value = false
  }

  return {
    accounts,
    hasLoaded,
    isLoading,
    loadError,
    isCreating,
    isUpdatingDisplay,
    isDeleting,
    activeAccounts,
    load,
    create,
    show,
    remove,
    setDisplayDecimalPlaces,
    reset,
  }
})
