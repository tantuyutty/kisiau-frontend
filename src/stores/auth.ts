import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getCurrentUser, login, logout, type AuthUser, type LoginCredentials } from '@/api/auth'

type SessionStatus = 'unknown' | 'checking' | 'authenticated' | 'guest' | 'error'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const sessionStatus = ref<SessionStatus>('unknown')

  async function refreshUser() {
    sessionStatus.value = 'checking'
    try {
      user.value = await getCurrentUser()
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
    user.value = null
    sessionStatus.value = 'guest'
  }

  return { user, sessionStatus, refreshUser, signIn, signOut }
})
