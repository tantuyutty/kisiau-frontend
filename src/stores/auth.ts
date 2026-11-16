import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getCurrentUser, login, logout, type AuthUser, type LoginCredentials } from '@/api/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)

  async function refreshUser() {
    user.value = null
    user.value = await getCurrentUser()
    return user.value
  }

  async function signIn(credentials: LoginCredentials) {
    await login(credentials)
    await refreshUser()
  }

  async function signOut() {
    await logout()
    user.value = null
  }

  return { user, refreshUser, signIn, signOut }
})
