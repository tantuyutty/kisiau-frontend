<template>
  <UDashboardGroup
    id="dashboard"
    class="static m-0 grid h-dvh grid-cols-[auto_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] overflow-hidden [--transaction-action-inset:max(16px,env(safe-area-inset-bottom))] [@media(max-width:768px)]:grid-cols-1 [@media(max-width:768px)]:grid-rows-[auto_minmax(0,1fr)]"
    unit="px"
    storage="local"
  >
    <DashboardSidebar />
    <main
      class="mt-4 md:mt-8 md:col-start-2 md:row-start-1 min-h-0 overflow-auto px-4 md:px-8 pbe-[calc(var(--transaction-action-inset)+60px)] scrollbar-thin scrollbar-gutter-stable col-start-1 row-start-2"
    >
      <RouterView />
    </main>
    <div
      class="z-0 md:col-start-2 md:row-start-1 me-[max(16px,env(safe-area-inset-right))] mbe-(--transaction-action-inset) place-self-end"
    >
      <CreateTransactionDialog />
    </div>
  </UDashboardGroup>
</template>
