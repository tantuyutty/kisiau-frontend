<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useToast } from '@nuxt/ui/composables/useToast'
import { register } from '@/api/auth'
import { buttonUi } from '@/styles/button'

const router = useRouter()
const form = reactive({
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
})
const isLoading = ref(false)
const errorMessage = ref('')
const toast = useToast()

const handleRegister = async () => {
  if (isLoading.value) return

  errorMessage.value = ''

  if (form.password !== form.password_confirmation) {
    errorMessage.value = '兩次輸入的密碼不一致。'
    return
  }

  isLoading.value = true

  try {
    await register(form)
    await router.push({ name: 'Login' })

    toast.add({
      title: '註冊成功，請使用 Email 和密碼登入。',
      description: '',
      color: 'success',
      progress: false,
    })
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '註冊失敗，請稍後再試。'
  } finally {
    isLoading.value = false
  }
}
</script>

<template>
  <h2 class="auth-title">註冊 kisiau，開始記帳</h2>

  <div v-if="errorMessage" class="error-alert" role="alert">
    {{ errorMessage }}
  </div>

  <UAlert
    v-if="errorMessage"
    role="alert"
    color="error"
    variant="subtle"
    :title="errorMessage || '無法註冊，請稍後再試。'"
    description="請檢查帳號密碼"
    icon="i-lucide-alert-circle"
    :ui="{ root: 'my-3' }"
  />

  <UForm
    class="space-y-4"
    :state="form"
    :disabled="isLoading"
    :validate-on="[]"
    @submit="handleRegister"
  >
    <UFormField label="姓名" name="name">
      <UInput
        id="name"
        v-model.trim="form.name"
        class="w-full"
        autocomplete="name"
        maxlength="255"
        required
      />
    </UFormField>
    <UFormField label="Email" name="email">
      <UInput
        id="email"
        v-model.trim="form.email"
        class="w-full"
        type="email"
        autocomplete="email"
        maxlength="255"
        required
      />
    </UFormField>
    <UFormField label="密碼（至少 8 個字元）" name="password">
      <UInput
        id="password"
        v-model="form.password"
        class="w-full"
        type="password"
        autocomplete="new-password"
        minlength="8"
        required
      />
    </UFormField>
    <UFormField label="確認密碼" name="password_confirmation">
      <UInput
        id="password_confirmation"
        v-model="form.password_confirmation"
        class="w-full"
        type="password"
        autocomplete="new-password"
        minlength="8"
        required
      />
    </UFormField>
    <UButton type="submit" color="neutral" :ui="buttonUi" :disabled="isLoading" block>
      {{ isLoading ? '註冊中...' : '註冊' }}
    </UButton>
  </UForm>

  <div class="auth-footer">
    <span class="text-muted">已經有帳號？</span>
    <RouterLink :to="{ name: 'Login' }">立即登入</RouterLink>
  </div>
</template>

<style scoped src="./auth.css"></style>
