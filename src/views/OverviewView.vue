<script setup lang="ts">
import { onMounted } from "vue";
import { useAuthStore } from "@/stores/auth";
import { useAccountsStore } from "@/stores/accounts";
import { formatAmount } from "@/utils/finance-format";

const auth = useAuthStore();
const accounts = useAccountsStore();

onMounted(() => {
  void accounts.load();
});
</script>

<template>
  <header class="page-heading">
    <h1 class="text-4xl font-bold mb-2">
      你好！<span v-if="auth.user">{{ auth.user.name }}</span>
    </h1>
    <p v-if="accounts.isLoading && !accounts.hasLoaded" role="status">載入帳戶中…</p>
    <p v-else-if="accounts.loadError" class="error-alert" role="alert">{{ accounts.loadError }}</p>
    <p v-else-if="accounts.hasLoaded && !accounts.activeAccounts.length" class="muted">
      目前沒有可用的帳戶。
    </p>

    <UPageGrid
      class="grid-flow-col auto-cols-max grid-cols-none gap-4 overflow-x-auto pb-1 sm:grid-cols-none lg:grid-cols-none"
    >
      <UCard
        v-for="account in accounts.activeAccounts"
        :key="account.id"
        :title="account.name"
        :as="{ title: 'h3' }"
        :ui="{
          root: 'min-w-48 ks-shadow rounded-2xl',
          header: '[contain:inline-size] px-3 py-2 sm:px-3',
          title: 'wrap-anywhere',
          body: 'sm:px-3 sm:py-2 py-2 px-3',
        }"
        variant="soft"
      >
        <p class="text-sm text-muted">目前餘額</p>
        <p
          :class="
            Number(account.balance) < 0
              ? 'text-red-700 dark:text-red-300'
              : 'text-green-700 dark:text-green-300'
          "
          class="whitespace-nowrap text-2xl font-semibold tabular-nums"
        >
          {{ account.currency }} {{ formatAmount(account.balance, account.display_decimal_places) }}
        </p>
      </UCard>
    </UPageGrid>
  </header>
</template>
