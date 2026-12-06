<script setup lang="ts">
import CreateTransactionDialog from '@/components/CreateTransactionDialog.vue'
import DashboardSidebar from '@/components/DashboardSidebar.vue'
</script>

<template>
  <UDashboardGroup id="dashboard" class="static dashboard-layout" unit="px" storage="local">
    <DashboardSidebar />
    <main>
      <RouterView />
    </main>
    <div class="transaction-action">
      <CreateTransactionDialog />
    </div>
  </UDashboardGroup>
</template>

<style scoped>
@reference '../styles/globals.css';

.dashboard-layout {
  --transaction-action-inset: max(16px, env(safe-area-inset-bottom));

  display: grid;
  padding: 8px;
  grid-template-columns: auto minmax(0, 1fr);
  grid-template-rows: minmax(0, 1fr);
  height: 100dvh;
  overflow: hidden;
}

.dashboard-layout > :deep(.dashboard-sidebar) {
  grid-area: 1 / 1;
  padding-inline-end: 8px;
}

.dashboard-layout > :deep(.dashboard-mobile-nav),
.dashboard-layout > :deep(.dashboard-sidebar > .dashboard-mobile-header) {
  display: none;
}

.dashboard-layout > :deep(.dashboard-resize-handle) {
  display: grid;
  grid-area: 1 / 1;
  justify-self: end;
  place-items: center;
  width: 8px;
  z-index: 1;
}

.dashboard-layout > :deep(.dashboard-resize-handle)::after {
  content: '';
  width: 2px;
  height: 32px;
  border-radius: 2px;
  background: var(--ui-border-accented);
}

.dashboard-layout > :deep(.dashboard-resize-handle:hover)::after {
  background: var(--ui-text-muted);
}

main {
  @apply md:ks-shadow rounded-lg;

  grid-area: 1 / 2;
  min-height: 0;
  overflow: auto;
  padding: 32px;
  padding-block-end: calc(var(--transaction-action-inset) + 60px);
  scrollbar-width: thin;
  scrollbar-gutter: stable;
}

.transaction-action {
  grid-area: 1 / 2;
  place-self: end;
  margin-inline-end: max(16px, env(safe-area-inset-right));
  margin-block-end: var(--transaction-action-inset);
  z-index: 0;
}

@media (max-width: 768px) {
  .dashboard-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: auto minmax(0, 1fr);
  }

  .dashboard-layout > :deep(.dashboard-mobile-nav) {
    display: block;
    grid-area: 1 / 1;
    margin-block-end: 16px;
  }

  .dashboard-layout > :deep(.dashboard-resize-handle),
  .dashboard-layout > :deep(.dashboard-sidebar) {
    display: none;
  }

  main {
    grid-area: 2 / 1;
    padding: 0 0 calc(var(--transaction-action-inset) + 60px);
  }

  .transaction-action {
    grid-area: 2 / 1;
  }
}
</style>
