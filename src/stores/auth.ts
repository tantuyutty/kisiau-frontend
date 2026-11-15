import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getCurrentUser, logout, type AuthUser } from '@/api/auth'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)

  async function refreshUser() {
    user.value = null
    user.value = await getCurrentUser()
    return user.value
  }

  async function signOut() {
    await logout()
    user.value = null
  }

  return { user, refreshUser, signOut }
})
