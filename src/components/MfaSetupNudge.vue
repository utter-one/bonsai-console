<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { ShieldAlert, X } from 'lucide-vue-next'
import { useAuthStore } from '@/stores'

/**
 * Quiet nudge for signed-in operators whose account has no second factor.
 * Self-contained: it only trusts an explicit `twoFactorEnabled === false` —
 * the login response does not carry the flag, so `undefined` means "unknown"
 * and the profile is fetched once to resolve it.
 */
const emit = defineEmits<{
  setup: []
}>()

const authStore = useAuthStore()

/** localStorage key — epoch ms until which the nudge stays hidden */
const SNOOZE_KEY = 'mfaNudgeSnoozedAt'
const SNOOZE_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

const snoozedUntil = ref(Number(localStorage.getItem(SNOOZE_KEY) || 0))
const dismissed = ref(false)

const twoFactorEnabled = computed(() => authStore.currentOperator?.twoFactorEnabled)

onMounted(() => {
  // The login response doesn't carry twoFactorEnabled — resolve "unknown" once.
  if (twoFactorEnabled.value === undefined) {
    authStore.fetchProfile().catch(() => {
      // Stay silent — a nudge must never surface profile fetch failures.
    })
  }
})

// Once 2FA is on, forget the snooze so a future removal can remind again.
watch(twoFactorEnabled, (value) => {
  if (value === true) {
    localStorage.removeItem(SNOOZE_KEY)
    snoozedUntil.value = 0
  }
})

const visible = computed(
  () =>
    !dismissed.value &&
    twoFactorEnabled.value === false &&
    Date.now() > snoozedUntil.value,
)

function snooze() {
  localStorage.setItem(SNOOZE_KEY, String(Date.now() + SNOOZE_MS))
  dismissed.value = true
}
</script>

<template>
  <div
    v-if="visible"
    role="status"
    class="mb-4 flex items-center gap-3 rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 dark:border-sky-800 dark:bg-sky-950/40"
  >
    <ShieldAlert :size="18" class="shrink-0 text-sky-600 dark:text-sky-400" />
    <p class="flex-1 text-sm text-gray-800 dark:text-gray-200">
      <span class="font-medium">Two-factor authentication is off</span>
      <span class="hidden sm:inline text-gray-600 dark:text-gray-400">
        — an authenticator app keeps this account safe even if the password leaks.
      </span>
    </p>
    <button type="button" class="btn-primary btn-sm shrink-0" @click="emit('setup')">
      Set up 2FA
    </button>
    <button
      type="button"
      aria-label="Remind me later"
      title="Remind me later"
      class="shrink-0 rounded p-1 text-gray-500 hover:bg-sky-100 hover:text-gray-700 dark:text-gray-400 dark:hover:bg-sky-900/40 dark:hover:text-gray-200"
      @click="snooze"
    >
      <X :size="16" />
    </button>
  </div>
</template>
