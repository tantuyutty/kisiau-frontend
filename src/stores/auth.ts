import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getCurrentUser, login, logout, type AuthUser, type LoginCredentials } from '@/api/auth'
import { useAccountsStore } from '@/stores/accounts'
import { useTransactionsStore } from '@/stores/transactions'

type SessionStatus = 'unknown' | 'checking' | 'authenticated' | 'guest' | 'error'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const sessionStatus = ref<SessionStatus>('unknown')

  function applyUser(nextUser: AuthUser | null): void {
    if ((user.value?.id ?? null) !== (nextUser?.id ?? null)) {
      useTransactionsStore().reset()
      useAccountsStore().reset()
    }
    user.value = nextUser
  }

  async function refreshUser() {
    sessionStatus.value = 'checking'
    try {
      applyUser(await getCurrentUser())
      sessionStatus.value = user.value ? 'authenticated' : 'guest'
      return user.value
    } catch (error) {
      sessionStatus.value = 'error'
      throw error
    }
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

  return { user, sessionStatus, refreshUser, signIn, signOut }
})
