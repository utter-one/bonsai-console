<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores'
import logoUrl from '@/assets/logo.svg'

const router = useRouter()
const authStore = useAuthStore()

const loginForm = ref({
  id: '',
  password: '',
})

// Two-step login state machine: credentials -> otp (only when the server says requiresMfa)
const step = ref<'credentials' | 'otp'>(authStore.mfaToken ? 'otp' : 'credentials')
const otpCode = ref('')
const useRecoveryCode = ref(false)

const isLoading = ref(false)
const errorMessage = ref('')
const isCheckingSetup = ref(true)

onMounted(async () => {
  // Check if setup is complete first
  try {
    const status = await authStore.checkSetupStatus()
    if (!status.isSetup) {
      router.push({ name: 'setup' })
      return
    }
  } catch (error) {
    console.warn('Failed to check setup status:', error)
  } finally {
    isCheckingSetup.value = false
  }

  // If already authenticated, redirect to dashboard
  if (authStore.isAuthenticated) {
    router.push({ name: 'dashboard' })
  }
})

function redirectAfterLogin() {
  const redirect = router.currentRoute.value.query.redirect as string
  router.push(redirect || { name: 'dashboard' })
}

async function handleLogin() {
  errorMessage.value = ''
  isLoading.value = true

  try {
    const response = await authStore.login(loginForm.value)

    if (response.requiresMfa) {
      step.value = 'otp'
      otpCode.value = ''
      return
    }

    redirectAfterLogin()
  } catch (error: any) {
    errorMessage.value = error.response?.data?.message || 'Login failed. Please check your credentials.'
  } finally {
    isLoading.value = false
  }
}

async function handleVerifyMfa() {
  errorMessage.value = ''

  const code = useRecoveryCode.value ? otpCode.value.trim().toUpperCase() : otpCode.value.trim()
  if (!code) {
    errorMessage.value = useRecoveryCode.value ? 'Enter a recovery code' : 'Enter the 6-digit code from your authenticator app'
    return
  }

  isLoading.value = true
  try {
    await authStore.verifyMfa(code)
    redirectAfterLogin()
  } catch (error: any) {
    errorMessage.value = error.response?.data?.error || 'Invalid code. Please try again.'
    // The challenge token was burned (expired / too many attempts) — back to the password step.
    if (!authStore.mfaToken) {
      backToCredentials()
    }
  } finally {
    isLoading.value = false
  }
}

function backToCredentials() {
  authStore.cancelMfa()
  step.value = 'credentials'
  otpCode.value = ''
  useRecoveryCode.value = false
  errorMessage.value = ''
}

function onOtpInput(event: Event) {
  const input = event.target as HTMLInputElement
  otpCode.value = useRecoveryCode.value
    ? input.value.toUpperCase()
    : input.value.replace(/\D/g, '').slice(0, 6)
  input.value = otpCode.value
}
</script>

<template>
  <div class="auth-container">
    <div class="w-full max-w-md">
      <div v-if="isCheckingSetup" class="auth-card text-center py-16">
        <div class="spinner mx-auto mb-5"></div>
        <p class="text-gray-700 dark:text-gray-300">Checking system status...</p>
      </div>

      <div v-else class="auth-card">
        <div class="auth-header">
          <img :src="logoUrl" alt="Bonsai Console" class="mx-auto mb-4 h-20 w-20" />
          <h1 class="auth-title">Bonsai Console</h1>
          <p class="auth-subtitle">
            {{ step === 'otp' ? 'Two-factor authentication' : 'Sign in to manage your AI platform' }}
          </p>
        </div>

        <form v-if="step === 'credentials'" @submit.prevent="handleLogin" class="auth-form">
          <div v-if="errorMessage" class="alert-error">
            {{ errorMessage }}
          </div>

          <div class="flex flex-col gap-2">
            <label for="id" class="form-label">Operator ID / Email</label>
            <input
              id="id"
              v-model="loginForm.id"
              type="text"
              required
              placeholder="operator@example.com or operator-id"
              :disabled="isLoading"
              class="form-input px-3 py-3"
            />
          </div>

          <div class="flex flex-col gap-2">
            <label for="password" class="form-label">Password</label>
            <input
              id="password"
              v-model="loginForm.password"
              type="password"
              required
              placeholder="Enter your password"
              :disabled="isLoading"
              class="form-input px-3 py-3"
            />
          </div>

          <button type="submit" :disabled="isLoading" class="btn-auth mt-2">
            {{ isLoading ? 'Signing in...' : 'Sign In' }}
          </button>
        </form>

        <form v-else @submit.prevent="handleVerifyMfa" class="auth-form">
          <div v-if="errorMessage" class="alert-error">
            {{ errorMessage }}
          </div>

          <div class="flex flex-col gap-2">
            <label for="otp" class="form-label">{{ useRecoveryCode ? 'Recovery Code' : 'Authentication Code' }}</label>
            <input
              id="otp"
              :value="otpCode"
              @input="onOtpInput"
              type="text"
              required
              :inputmode="useRecoveryCode ? 'text' : 'numeric'"
              :autocomplete="useRecoveryCode ? 'off' : 'one-time-code'"
              :maxlength="useRecoveryCode ? 11 : 6"
              :placeholder="useRecoveryCode ? 'XXXXX-XXXXX' : '123456'"
              :disabled="isLoading"
              class="form-input px-3 py-3 tracking-[0.4em] font-mono text-center"
            />
            <p class="text-xs text-gray-500">
              {{ useRecoveryCode
                ? 'Recovery codes can be used once if you lost access to your authenticator app.'
                : 'Enter the 6-digit code from your authenticator app.' }}
            </p>
          </div>

          <button
            type="button"
            class="text-sm text-gray-600 dark:text-gray-400 underline underline-offset-2 hover:text-gray-900 dark:hover:text-gray-200 text-center"
            :disabled="isLoading"
            @click="useRecoveryCode = !useRecoveryCode; otpCode = ''; errorMessage = ''"
          >
            {{ useRecoveryCode ? 'Use authenticator code instead' : 'Use a recovery code' }}
          </button>

          <button type="submit" :disabled="isLoading" class="btn-auth mt-2">
            {{ isLoading ? 'Verifying...' : 'Verify' }}
          </button>

          <button
            type="button"
            class="text-sm text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 text-center"
            :disabled="isLoading"
            @click="backToCredentials"
          >
            ← Back to sign in
          </button>
        </form>
      </div>
    </div>
  </div>
</template>
