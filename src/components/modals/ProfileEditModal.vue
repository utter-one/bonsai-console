<template>
  <BaseModal title="Edit Profile" size="lg" @close="$emit('close')">
      
      <form @submit.prevent="handleSubmit">
        <FormField label="Name" required :error="validationError" path="name" class="w-full">
          <input
            v-model="form.name"
            type="text"
            class="form-input"
            placeholder="Enter display name"
          />
        </FormField>

        <div class="h-px bg-gray-300 my-4"></div>

        <p class="text-sm text-gray-600 mb-4">Leave password fields empty to keep current password</p>

        <FormField label="Current Password" :error="validationError" path="oldPassword" class="w-full">
          <input
            v-model="form.oldPassword"
            type="password"
            class="form-input"
            placeholder="Enter current password"
          />
        </FormField>

        <FormField label="New Password" :error="validationError" path="newPassword" class="w-full">
          <input
            v-model="form.newPassword"
            type="password"
            class="form-input"
            placeholder="Enter new password"
          />
        </FormField>

        <FormField label="Confirm New Password" :error="validationError" path="confirmPassword" class="w-full">
          <input
            v-model="form.confirmPassword"
            type="password"
            class="form-input"
            placeholder="Confirm new password"
          />
        </FormField>

        <FormField
          v-if="mfaEnabled && (form.oldPassword || form.newPassword || form.confirmPassword)"
          label="Authentication Code"
          required
          :error="validationError"
          path="mfaCode"
          class="w-full"
          help="Two-factor authentication is enabled — enter the 6-digit code from your authenticator app or an unused recovery code."
        >
          <input
            v-model="form.mfaCode"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="11"
            class="form-input font-mono"
            placeholder="123456 or XXXXX-XXXXX"
          />
        </FormField>

        <div v-if="passwordChangeNotice" class="mt-3 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-800 dark:border-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-200">
          {{ passwordChangeNotice }}
        </div>

        <ErrorDisplay :error="validationError" />

        <div class="modal-footer">
          <button type="button" @click="$emit('close')" class="btn-secondary">
            Cancel
          </button>
          <button type="submit" :disabled="authStore.isLoading" class="btn-primary">
            {{ authStore.isLoading ? 'Saving...' : 'Save Changes' }}
          </button>
        </div>
      </form>

      <div class="h-px bg-gray-300 my-4"></div>

      <!-- Two-factor authentication card -->
      <div
        ref="mfaCardRef"
        class="flex flex-col gap-3 rounded-lg transition-shadow duration-500"
        :class="highlightMfa ? 'ring-2 ring-sky-400/80 dark:ring-sky-500/70' : ''"
      >
        <div class="flex items-center justify-between">
          <div>
            <h3 class="text-sm font-semibold text-gray-900 dark:text-gray-100">Two-factor authentication</h3>
            <p class="text-xs text-gray-500">
              <span v-if="mfaEnabled">A TOTP authenticator app is required at sign-in.</span>
              <span v-else-if="setup">Scan the QR code with your authenticator app, then confirm the code below.</span>
              <span v-else>Protect this account with a TOTP authenticator app.</span>
            </p>
          </div>
          <span
            class="rounded-full px-2 py-0.5 text-xs font-medium"
            :class="mfaEnabled
              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300'
              : 'bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300'"
          >
            {{ mfaEnabled ? 'Enabled' : 'Disabled' }}
          </span>
        </div>

        <!-- Enable: step 1 — password -->
        <div v-if="!mfaEnabled && !setup" class="flex flex-col gap-2">
          <div class="flex gap-2 items-end">
            <div class="flex-1 min-w-0 field-row">
              <FormField label="Current Password" required class="w-full">
                <input
                  v-model="enablePassword"
                  type="password"
                  class="form-input"
                  placeholder="Confirm your current password"
                />
              </FormField>
            </div>
            <button type="button" class="btn-primary shrink-0" :disabled="mfaBusy || !enablePassword" @click="startMfaSetup">
              {{ mfaBusy ? 'Working...' : 'Enable 2FA' }}
            </button>
          </div>
        </div>

        <!-- Enable: step 2 — QR + confirm code -->
        <div v-else-if="!mfaEnabled && setup" class="flex flex-col gap-3 items-start">
          <img :src="setup.qrDataUrl" alt="QR code for the authenticator app" class="h-44 w-44 rounded border border-gray-300 dark:border-gray-600 bg-white p-1" />
          <div class="text-xs text-gray-600 dark:text-gray-400">
            Or enter this secret manually:
            <code class="font-mono select-all break-all">{{ setup.secret }}</code>
          </div>
          <div class="flex gap-2 items-end w-full">
            <div class="flex-1 min-w-0 field-row">
              <FormField label="Authentication Code" required class="w-full">
                <input
                  v-model="enableCode"
                  type="text"
                  inputmode="numeric"
                  autocomplete="one-time-code"
                  maxlength="6"
                  class="form-input font-mono"
                  placeholder="123456"
                />
              </FormField>
            </div>
            <button type="button" class="btn-primary shrink-0" :disabled="mfaBusy || enableCode.length < 6" @click="confirmMfaSetup">
              {{ mfaBusy ? 'Verifying...' : 'Confirm' }}
            </button>
            <button type="button" class="btn-secondary shrink-0" :disabled="mfaBusy" @click="cancelSetup">Cancel</button>
          </div>
        </div>

        <!-- Recovery codes — shown exactly once -->
        <div v-if="recoveryCodes.length" class="rounded-md border border-amber-300 bg-amber-50 p-3 dark:border-amber-700 dark:bg-amber-900/30">
          <p class="text-sm font-medium text-amber-900 dark:text-amber-200">
            Save these one-time recovery codes now — they are shown only once.
          </p>
          <div class="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-sm text-gray-900 dark:text-gray-100 select-all">
            <span v-for="code in recoveryCodes" :key="code">{{ code }}</span>
          </div>
          <div class="mt-3 flex gap-2">
            <button type="button" class="btn-secondary" @click="downloadRecoveryCodes">Download .txt</button>
            <button type="button" class="btn-primary" @click="recoveryCodes = []">Done</button>
          </div>
        </div>

        <!-- Disable -->
        <div v-if="mfaEnabled && !recoveryCodes.length" class="flex flex-col gap-1">
          <div class="flex gap-2 items-end">
            <div class="flex-1 min-w-0 field-row">
              <FormField label="Current Password" required class="w-full">
                <input
                  v-model="disablePassword"
                  type="password"
                  class="form-input"
                  placeholder="Confirm your current password"
                />
              </FormField>
            </div>
            <button type="button" class="btn-secondary shrink-0 text-red-600 dark:text-red-400" :disabled="mfaBusy || !disablePassword" @click="disableMfa">
              {{ mfaBusy ? 'Disabling...' : 'Disable 2FA' }}
            </button>
          </div>
          <p class="form-help-text">Required to turn two-factor authentication off. All other sessions of this account will be logged out.</p>
        </div>

        <div v-if="mfaError" class="alert-error">
          {{ mfaError }}
        </div>
      </div>
  </BaseModal>
</template>

<script setup lang="ts">
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import BaseModal from '@/components/BaseModal.vue'
import FormField from '@/components/FormField.vue'
import ErrorDisplay from '@/components/ErrorDisplay.vue'
import { useAuthStore } from '@/stores'
import apiClient from '@/api/client'
import { parseApiError } from '@/utils/errors'
import type { ParsedError, ApiErrorDetail, MfaSetupResponse } from '@/api/types'

const props = defineProps<{
  /** Open focused on the two-factor card (used by the setup nudge banner) */
  focusMfa?: boolean
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()

const authStore = useAuthStore()
const router = useRouter()

// Fetch latest profile data when modal opens
onMounted(async () => {
  try {
    await authStore.fetchProfile()
    // Pre-populate form with current display name
    if (authStore.currentOperator) {
      form.value.name = authStore.currentOperator.name
    }
  } catch (err) {
    // Error is handled in the store
  }
  if (props.focusMfa) {
    await nextTick()
    mfaCardRef.value?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    highlightMfa.value = true
    setTimeout(() => (highlightMfa.value = false), 2500)
  }
})

const form = ref({
  name: '',
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
  mfaCode: '',
})

const validationError = ref<ParsedError | null>(null)
const passwordChangeNotice = ref('')

// --- Two-factor authentication card state ---
const mfaCardRef = ref<HTMLElement | null>(null)
const highlightMfa = ref(false)
const mfaEnabled = computed(() => authStore.currentOperator?.twoFactorEnabled === true)
const setup = ref<MfaSetupResponse | null>(null)
const enablePassword = ref('')
const enableCode = ref('')
const disablePassword = ref('')
const recoveryCodes = ref<string[]>([])
const mfaBusy = ref(false)
const mfaError = ref('')

async function startMfaSetup() {
  mfaError.value = ''
  mfaBusy.value = true
  try {
    setup.value = await apiClient.authMfaSetupCreate({ password: enablePassword.value })
    enablePassword.value = ''
  } catch (err) {
    mfaError.value = parseApiError(err).message
  } finally {
    mfaBusy.value = false
  }
}

async function confirmMfaSetup() {
  mfaError.value = ''
  mfaBusy.value = true
  try {
    const response = await apiClient.authMfaConfirmCreate({ code: enableCode.value.trim() })
    recoveryCodes.value = response.recoveryCodes ?? []
    setup.value = null
    enableCode.value = ''
    await authStore.fetchProfile()
  } catch (err) {
    mfaError.value = parseApiError(err).message
  } finally {
    mfaBusy.value = false
  }
}

function cancelSetup() {
  setup.value = null
  enableCode.value = ''
  mfaError.value = ''
}

function downloadRecoveryCodes() {
  const blob = new Blob(
    [
      'Bonsai two-factor recovery codes — each code can be used once:\n\n',
      ...recoveryCodes.value.map((code) => `${code}\n`),
    ],
    { type: 'text/plain' },
  )
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = 'bonsai-recovery-codes.txt'
  link.click()
  URL.revokeObjectURL(url)
}

async function disableMfa() {
  mfaError.value = ''
  mfaBusy.value = true
  try {
    await apiClient.authMfaDisableCreate({ password: disablePassword.value })
    disablePassword.value = ''
    await authStore.fetchProfile()
  } catch (err) {
    mfaError.value = parseApiError(err).message
  } finally {
    mfaBusy.value = false
  }
}

const handleSubmit = async () => {
  validationError.value = null
  passwordChangeNotice.value = ''

  const details: ApiErrorDetail[] = []

  if (!form.value.name.trim()) {
    details.push({ path: ['name'], code: 'required', message: 'Name is required' })
  }

  const isChangingPassword = form.value.oldPassword || form.value.newPassword || form.value.confirmPassword

  if (isChangingPassword) {
    if (!form.value.oldPassword) {
      details.push({ path: ['oldPassword'], code: 'required', message: 'Current password is required to change password' })
    }
    if (!form.value.newPassword) {
      details.push({ path: ['newPassword'], code: 'required', message: 'New password is required' })
    } else if (form.value.newPassword !== form.value.confirmPassword) {
      details.push({ path: ['confirmPassword'], code: 'invalid', message: 'Passwords do not match' })
    }
    if (mfaEnabled.value && !form.value.mfaCode.trim()) {
      details.push({ path: ['mfaCode'], code: 'required', message: 'A TOTP or recovery code is required to change your password while 2FA is enabled' })
    }
  }

  if (details.length > 0) {
    validationError.value = { message: 'Please fix the validation errors and try again.', details }
    return
  }

  // Check if anything has changed
  const hasDisplayNameChange = form.value.name !== authStore.currentOperator?.name
  const hasPasswordChange = !!form.value.oldPassword && !!form.value.newPassword

  if (!hasDisplayNameChange && !hasPasswordChange) {
    validationError.value = { message: 'No changes to save' }
    return
  }

  try {
    const updateData: { name?: string; oldPassword?: string; newPassword?: string; mfaCode?: string } = {}
    
    if (hasDisplayNameChange) {
      updateData.name = form.value.name
    }
    
    if (hasPasswordChange) {
      updateData.oldPassword = form.value.oldPassword
      updateData.newPassword = form.value.newPassword
      if (mfaEnabled.value) {
        updateData.mfaCode = form.value.mfaCode.trim()
      }
    }

    await authStore.updateProfile(updateData)

    if (hasPasswordChange) {
      // A password change is a credential rotation — the server bumped the credential
      // version, so this session's refresh token is dead. Force a clean re-login.
      passwordChangeNotice.value = 'Password changed. All sessions were signed out — redirecting to sign in...'
      emit('saved')
      setTimeout(() => {
        authStore.logout()
        router.push({ name: 'login' })
      }, 1800)
      return
    }

    emit('saved')
    emit('close')
  } catch (err) {
    validationError.value = parseApiError(err)
  }
}
</script>
