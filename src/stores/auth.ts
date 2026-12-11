import { ref } from 'vue'
import { defineStore } from 'pinia'
import {
  getCurrentUser,
  login,
  logout,
  updateDefaultAccount,
  type AuthUser,
  type LoginCredentials,
} from '@/api/auth'
import { useAccountsStore } from '@/stores/accounts'
import { useTransactionsStore } from '@/stores/transactions'

type SessionStatus = 'unknown' | 'checking' | 'authenticated' | 'guest' | 'error'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const sessionStatus = ref<SessionStatus>('unknown')
  const isUpdatingDefaultAccount = ref(false)
  let identityGeneration = 0
  let defaultAccountRevision = 0

  function applyUser(nextUser: AuthUser | null): void {
    if ((user.value?.id ?? null) !== (nextUser?.id ?? null)) {
      identityGeneration++
      isUpdatingDefaultAccount.value = false
      useTransactionsStore().reset()
      useAccountsStore().reset()
    }
    user.value = nextUser
  }

  async function refreshUser() {
    const started = defaultAccountRevision
    sessionStatus.value = 'checking'
    try {
      const nextUser = await getCurrentUser()
      if (nextUser && user.value?.id === nextUser.id && started !== defaultAccountRevision) {
        nextUser.default_account_id = user.value.default_account_id
      }
      applyUser(nextUser)
      sessionStatus.value = user.value ? 'authenticated' : 'guest'
      return user.value
    } catch (error) {
      sessionStatus.value = 'error'
      throw error
    }
  }

  async function setDefaultAccount(accountId: number | null): Promise<boolean> {
    if (!user.value || isUpdatingDefaultAccount.value) return false
    const started = identityGeneration
    isUpdatingDefaultAccount.value = true
    try {
      const savedId = await updateDefaultAccount(accountId)
      if (started !== identityGeneration || !user.value) return false
      user.value.default_account_id = savedId
      defaultAccountRevision++
      return true
    } catch (error) {
      if (started !== identityGeneration) return false
      throw error
    } finally {
      if (started === identityGeneration) isUpdatingDefaultAccount.value = false
    }
  }

  function clearDeletedDefaultAccount(accountId: number): void {
    if (user.value?.default_account_id !== accountId) return
    user.value.default_account_id = null
    defaultAccountRevision++
  }

  async function signIn(credentials: LoginCredentials) {
    await login(credentials)
    await refreshUser()
  }

  async function signOut() {
    await logout()
    applyUser(null)
    sessionStatus.value = 'guest'
  }

  return {
    user,
    sessionStatus,
    isUpdatingDefaultAccount,
    refreshUser,
    setDefaultAccount,
    clearDeletedDefaultAccount,
    signIn,
    signOut,
  }
})
