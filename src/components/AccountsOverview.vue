<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from 'vue'
import { useScrollShadow } from '@nuxt/ui/composables/useScrollShadow'
import { useAccountsStore } from '@/stores/accounts'
import { formatAmount } from '@/utils/finance-format'

const accounts = useAccountsStore()

const accountScroller = useTemplateRef<HTMLDivElement>('accountScroller')
const { style: scrollShadowStyle } = useScrollShadow(accountScroller, {
  orientation: 'horizontal',
})

watch(
  accountScroller,
  (scroller, _, onCleanup) => {
    if (!scroller) return

    // Nuxt UI remeasures on scroll, not when the viewport or card widths change.
    const observer = new ResizeObserver(() => {
      scroller.dispatchEvent(new Event('scroll'))
    })
    observer.observe(scroller)
    if (scroller.firstElementChild) observer.observe(scroller.firstElementChild)
    onCleanup(() => observer.disconnect())
  },
  { flush: 'post' },
)

onMounted(() => {
  void accounts.load()
})
</script>

<template>
  <p v-if="accounts.isLoading && !accounts.hasLoaded" role="status">載入帳戶中…</p>
  <p v-else-if="accounts.loadError" class="error-alert" role="alert">{{ accounts.loadError }}</p>
  <p v-else-if="accounts.hasLoaded && !accounts.activeAccounts.length" class="text-muted">
    目前沒有可用的帳戶。
  </p>

  <!-- big screen -->
  <div
    ref="accountScroller"
    class="overflow-x-auto scrollbar-none pb-1 flex gap-2"
    :style="scrollShadowStyle"
  >
    <div
      v-for="account in accounts.activeAccounts"
      :key="account.id"
      class="min-w-48 p-4 rounded-xl bg-muted border-2 hidden md:block"
    >
      <h3>{{ account.name }}</h3>
      <p class="text-sm text-muted">目前餘額</p>
      <p
        :class="
          Number(account.balance) < 0
            ? 'text-red-700 dark:text-red-300'
            : 'text-green-700 dark:text-green-300'
        "
        class="whitespace-nowrap text-2xl font-semibold tabular-nums"
      >
        {{ account.currency }}
        {{ formatAmount(account.balance, account.display_decimal_places) }}
      </p>
    </div>
  </div>

  <!-- small screen -->
  <div class="w-full flex flex-col gap-1 bg-muted p-4 rounded-xl md:hidden">
    <div v-for="account in accounts.activeAccounts" :key="account.id" class="w-full flex gap-2">
      <h3>{{ account.name }}</h3>
      <USeparator />
      <p
        :class="
          Number(account.balance) < 0
            ? 'text-red-700 dark:text-red-300'
            : 'text-green-700 dark:text-green-300'
        "
        class="whitespace-nowrap font-semibold tabular-nums"
      >
        {{ account.currency }}
        {{ formatAmount(account.balance, account.display_decimal_places) }}
      </p>
    </div>
  </div>
</template>
