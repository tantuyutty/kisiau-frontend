<script setup lang="ts">
import { onMounted, reactive, ref } from "vue";
import { storeToRefs } from "pinia";
import { useAccountsStore } from "@/stores/accounts";

const accountsStore = useAccountsStore();
const {
  accounts,
  hasLoaded,
  isLoading,
  isCreating: isSubmitting,
  loadError,
} = storeToRefs(accountsStore);
const form = reactive({ name: "", currency: "TWD", opening_balance: "0.00" });
const createError = ref("");
const successMessage = ref("");

async function handleCreate() {
  if (isSubmitting.value || isLoading.value || !hasLoaded.value) return;
  createError.value = "";
  successMessage.value = "";
  try {
    const account = await accountsStore.create({
      name: form.name.trim(),
      currency: form.currency.toUpperCase(),
      opening_balance: form.opening_balance,
    });
    if (!account) return;
    form.name = "";
    form.opening_balance = "0.00";
    successMessage.value = "帳戶已建立。";
  } catch (error) {
    createError.value = error instanceof Error ? error.message : "無法建立帳戶，請重試。";
  }
}

function updateCurrency(event: Event) {
  const input = event.target as HTMLInputElement;
  form.currency = input.value.toUpperCase();
  input.value = form.currency;
}

onMounted(() => {
  void accountsStore.load();
});
</script>

<template>
  <section class="finance-page" aria-labelledby="accounts-title">
    <header class="page-heading">
      <h1 id="accounts-title" class="text-4xl font-bold">帳戶</h1>
      <p>建立帳戶並查看各帳戶的餘額。</p>
    </header>

    <div class="finance-columns">
      <section class="finance-panel" aria-labelledby="create-account-title">
        <h2 id="create-account-title">新增帳戶</h2>
        <p class="muted">設定帳戶的幣別和期初餘額。</p>
        <p v-if="createError" class="error-alert" role="alert">{{ createError }}</p>
        <p v-if="successMessage" class="success-notice" role="status">{{ successMessage }}</p>
        <form class="finance-form" @submit.prevent="handleCreate">
          <fieldset :disabled="!hasLoaded || isLoading || isSubmitting">
            <label class="form-field">
              <span>帳戶名稱</span>
              <input
                class="ks-input"
                v-model.trim="form.name"
                type="text"
                maxlength="255"
                required
              />
            </label>
            <label class="form-field">
              <span>幣別</span>
              <input
                class="ks-input"
                :value="form.currency"
                type="text"
                maxlength="3"
                pattern="[A-Z]{3}"
                required
                @input="updateCurrency"
              />
            </label>
            <label class="form-field">
              <span>期初餘額</span>
              <input
                class="ks-input"
                v-model="form.opening_balance"
                type="text"
                inputmode="decimal"
                pattern="-?[0-9]{1,13}(\.[0-9]{1,2})?"
                required
              />
            </label>
            <p class="muted">可輸入負數，最多兩位小數。</p>
            <div class="form-actions">
              <button class="ks-btn" type="submit">
                {{ isSubmitting ? "建立中…" : "建立帳戶" }}
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <section class="finance-panel" aria-labelledby="account-list-title">
        <h2 id="account-list-title">帳戶列表</h2>
        <div class="filter-row">
          <p class="muted">包含已封存的帳戶。</p>
          <button
            class="ks-btn"
            type="button"
            :disabled="isLoading || isSubmitting"
            @click="accountsStore.load()"
          >
            {{ isLoading ? "載入中…" : loadError ? "重試載入" : "重新整理" }}
          </button>
        </div>
        <p v-if="loadError" class="error-alert" role="alert">載入帳戶失敗：{{ loadError }}</p>
        <p v-if="isLoading && !hasLoaded" class="muted" role="status">載入帳戶中…</p>
        <p v-else-if="hasLoaded && accounts.length === 0 && !loadError" class="empty-state">
          尚無帳戶，請先建立帳戶再記錄交易。
        </p>
        <div v-if="accounts.length" class="table-scroll">
          <table class="finance-table">
            <thead>
              <tr>
                <th scope="col">帳戶名稱</th>
                <th scope="col">幣別</th>
                <th scope="col" class="amount">期初餘額</th>
                <th scope="col" class="amount">目前餘額</th>
                <th scope="col">狀態</th>
                <th scope="col">交易</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="account in accounts" :key="account.id">
                <td>{{ account.name }}</td>
                <td>{{ account.currency }}</td>
                <td class="amount">{{ account.opening_balance }}</td>
                <td class="amount">{{ account.balance }}</td>
                <td>{{ account.archived_at ? "已封存" : "使用中" }}</td>
                <td>
                  <RouterLink
                    :to="{ name: 'Transactions', query: { account_id: String(account.id) } }"
                    >查看交易</RouterLink
                  >
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped src="./finance.css"></style>
