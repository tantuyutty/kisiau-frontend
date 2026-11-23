<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { storeToRefs } from "pinia";
import { type CreateTransaction, type Transaction } from "@/api/finance";
import { useAccountsStore } from "@/stores/accounts";
import { useAuthStore } from "@/stores/auth";
import { useTransactionsStore } from "@/stores/transactions";

const route = useRoute();
const accountsStore = useAccountsStore();
const auth = useAuthStore();
const transactionsStore = useTransactionsStore();
const {
  accounts,
  activeAccounts,
  hasLoaded: accountsHasLoaded,
  isLoading: accountsLoading,
  loadError: accountsError,
} = storeToRefs(accountsStore);
const {
  transactions,
  hasLoaded: transactionsHasLoaded,
  isLoading: transactionsLoading,
  loadError: transactionsError,
  isCreating: submitting,
} = storeToRefs(transactionsStore);
const createError = ref("");
const successMessage = ref("");

function localNow() {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
}

function queryAccountId(value: unknown) {
  return typeof value === "string" &&
    /^[1-9]\d*$/.test(value) &&
    Number.isSafeInteger(Number(value))
    ? value
    : "";
}

const filterAccount = ref(queryAccountId(route.query.account_id));
const form = reactive({
  kind: "expense" as "income" | "expense" | "transfer",
  accountId: "",
  destinationId: "",
  amount: "",
  category: "",
  title: "",
  description: "",
  occurredAt: localNow(),
});

const selectedAccountId = computed({
  get: () => {
    if (form.accountId) return form.accountId;
    const defaultId = auth.user?.default_account_id;
    return activeAccounts.value.some((account) => account.id === defaultId) ? String(defaultId) : "";
  },
  set: (value: string) => {
    form.accountId = value;
  },
});

const source = computed(() =>
  activeAccounts.value.find((account) => String(account.id) === selectedAccountId.value),
);
const destinations = computed(() =>
  activeAccounts.value.filter(
    (account) =>
      source.value && account.id !== source.value.id && account.currency === source.value.currency,
  ),
);

watch([() => form.kind, selectedAccountId, destinations], () => {
  if (
    form.kind !== "transfer" ||
    !destinations.value.some((account) => String(account.id) === form.destinationId)
  ) {
    form.destinationId = "";
  }
});
watch(
  () => route.query.account_id,
  (value) => {
    filterAccount.value = queryAccountId(value);
  },
);
watch(filterAccount, () => {
  void transactionsStore.load(filterAccount.value ? Number(filterAccount.value) : undefined);
});

function errorText(error: unknown) {
  return error instanceof Error ? error.message : "請稍後再試。";
}

onMounted(() => {
  void accountsStore.load();
  void transactionsStore.load(filterAccount.value ? Number(filterAccount.value) : undefined);
});

async function submit() {
  if (submitting.value) return;
  createError.value = "";
  successMessage.value = "";
  const amount = form.amount.trim();
  if (!/^\d{1,13}(?:\.\d{1,2})?$/.test(amount) || !/[1-9]/.test(amount)) {
    createError.value = "請輸入大於零的金額，整數最多 13 位，小數最多 2 位。";
    return;
  }
  if (
    !source.value ||
    (form.kind === "transfer" &&
      !destinations.value.some((account) => String(account.id) === form.destinationId))
  ) {
    createError.value = "請選擇有效的帳戶。";
    return;
  }
  if (form.kind !== "transfer" && !form.category.trim()) {
    createError.value = "請輸入分類。";
    return;
  }
  const date = new Date(form.occurredAt);
  if (Number.isNaN(date.getTime())) {
    createError.value = "請選擇有效的交易時間。";
    return;
  }
  const details: CreateTransaction = {
    account_id: source.value.id,
    amount: form.kind === "income" ? amount : `-${amount}`,
    occurred_at: date.toISOString(),
  };
  if (form.kind === "transfer") details.destination_account_id = Number(form.destinationId);
  if (form.category.trim()) details.category = form.category.trim();
  if (form.title.trim()) details.title = form.title.trim();
  if (form.description.trim()) details.description = form.description.trim();

  try {
    const transaction = await transactionsStore.create(details);
    if (!transaction) return;
    Object.assign(form, {
      kind: "expense",
      accountId: "",
      destinationId: "",
      amount: "",
      category: "",
      title: "",
      description: "",
      occurredAt: localNow(),
    });
    successMessage.value = "交易已新增。";
  } catch (error) {
    createError.value = `無法新增交易：${errorText(error)}`;
  }
}

function accountLabel(id: number) {
  const account = accounts.value.find((item) => item.id === id);
  return account
    ? `${account.name} (${account.currency})${account.archived_at ? "（已封存）" : ""}`
    : `帳戶 #${id}`;
}

function localDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function kindLabel(type: Transaction["type"]) {
  return type === "income" ? "收入" : type === "expense" ? "支出" : "轉帳";
}
</script>

<template>
  <section class="finance-page">
    <header class="page-heading">
      <h1 class="text-4xl font-bold">交易</h1>
      <p>記錄收入、支出與帳戶之間的轉帳。</p>
    </header>

    <div v-if="accountsError" class="error-alert" role="alert">
      {{ accountsError }}
      <button type="button" class="ks-btn" @click="accountsStore.load()">重新載入帳戶</button>
    </div>
    <p
      v-if="accountsHasLoaded && !accountsLoading && !accountsError && accounts.length === 0"
      class="empty-state"
    >
      尚未建立帳戶。<RouterLink :to="{ name: 'Accounts' }">前往建立帳戶</RouterLink>
    </p>

    <div class="finance-columns">
      <section class="finance-panel" aria-labelledby="new-transaction-title">
        <h2 id="new-transaction-title">新增交易</h2>
        <p
          v-if="
            accountsHasLoaded &&
            !accountsLoading &&
            !accountsError &&
            accounts.length > 0 &&
            activeAccounts.length === 0
          "
          class="muted"
        >
          沒有可用的帳戶，請先建立帳戶。
          <RouterLink :to="{ name: 'Accounts' }">管理帳戶</RouterLink>
        </p>
        <p v-if="createError" class="error-alert" role="alert">{{ createError }}</p>
        <p v-if="successMessage" class="success-notice" role="status">{{ successMessage }}</p>
        <form class="finance-form" @submit.prevent="submit">
          <fieldset
            :disabled="
              !accountsHasLoaded ||
              accountsLoading ||
              !!accountsError ||
              submitting ||
              activeAccounts.length === 0
            "
          >
            <label class="form-field"
              >交易類型
              <select class="ks-input" v-model="form.kind">
                <option value="income">收入</option>
                <option value="expense">支出</option>
                <option value="transfer">轉帳</option>
              </select>
            </label>
            <label class="form-field"
              >{{ form.kind === "transfer" ? "轉出帳戶" : "帳戶" }}
              <select class="ks-input" v-model="selectedAccountId" required>
                <option value="" disabled>選擇帳戶</option>
                <option
                  v-for="account in activeAccounts"
                  :key="account.id"
                  :value="String(account.id)"
                >
                  {{ account.name }} ({{ account.currency }})
                </option>
              </select>
            </label>
            <template v-if="form.kind === 'transfer'">
              <label class="form-field"
                >轉入帳戶
                <select
                  class="ks-input"
                  v-model="form.destinationId"
                  required
                  :disabled="!source || destinations.length === 0"
                >
                  <option value="" disabled>選擇轉入帳戶</option>
                  <option
                    v-for="account in destinations"
                    :key="account.id"
                    :value="String(account.id)"
                  >
                    {{ account.name }} ({{ account.currency }})
                  </option>
                </select>
              </label>
              <p v-if="!source" class="muted">請先選擇轉出帳戶。</p>
              <p v-else-if="destinations.length === 0" class="muted">
                沒有其他同幣別的可用帳戶，請先建立帳戶。
              </p>
            </template>
            <label class="form-field"
              >金額（正數）
              <input
                class="ks-input"
                v-model="form.amount"
                type="text"
                inputmode="decimal"
                required
                pattern="[0-9]{1,13}(\.[0-9]{1,2})?"
                placeholder="0.00"
              />
            </label>
            <label class="form-field"
              >分類{{ form.kind === "transfer" ? "（選填）" : "" }}
              <input
                class="ks-input"
                v-model="form.category"
                type="text"
                maxlength="255"
                :required="form.kind !== 'transfer'"
              />
            </label>
            <label class="form-field"
              >標題（選填）
              <input class="ks-input" v-model="form.title" type="text" maxlength="255" />
            </label>
            <label class="form-field"
              >描述（選填）
              <textarea class="ks-input" v-model="form.description" maxlength="255"></textarea>
            </label>
            <label class="form-field"
              >交易時間
              <input
                class="ks-input"
                v-model="form.occurredAt"
                type="datetime-local"
                step="1"
                required
              />
            </label>
            <div class="form-actions">
              <button
                class="ks-btn"
                type="submit"
                :disabled="form.kind === 'transfer' && (!source || destinations.length === 0)"
              >
                {{ submitting ? "新增中…" : "新增交易" }}
              </button>
            </div>
          </fieldset>
        </form>
      </section>

      <section class="finance-panel" aria-labelledby="transactions-title">
        <h2 id="transactions-title">交易紀錄</h2>
        <div class="filter-row">
          <label class="form-field"
            >篩選帳戶
            <select class="ks-input" v-model="filterAccount">
              <option value="">所有帳戶</option>
              <option
                v-if="
                  filterAccount && !accounts.some((account) => String(account.id) === filterAccount)
                "
                :value="filterAccount"
              >
                帳戶 #{{ filterAccount }}
              </option>
              <option v-for="account in accounts" :key="account.id" :value="String(account.id)">
                {{ account.name }} ({{ account.currency }}){{
                  account.archived_at ? "（已封存）" : ""
                }}
              </option>
            </select>
          </label>
        </div>
        <p
          v-if="transactionsLoading || (!transactionsHasLoaded && !transactionsError)"
          class="muted"
          role="status"
        >
          載入交易中…
        </p>
        <div v-else-if="transactionsError" class="error-alert" role="alert">
          {{ transactionsError }}
          <button
            type="button"
            class="ks-btn"
            @click="transactionsStore.load(filterAccount ? Number(filterAccount) : undefined)"
          >
            重新載入交易
          </button>
        </div>
        <p v-else-if="transactions.length === 0" class="empty-state">目前沒有交易紀錄。</p>
        <div v-else class="table-scroll">
          <table class="finance-table">
            <thead>
              <tr>
                <th>時間</th>
                <th>類型</th>
                <th>帳戶</th>
                <th>標題</th>
                <th>分類</th>
                <th>描述</th>
                <th class="amount">金額</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="transaction in transactions" :key="transaction.id">
                <td>{{ localDate(transaction.occurred_at) }}</td>
                <td>{{ kindLabel(transaction.type) }}</td>
                <td>
                  {{ accountLabel(transaction.account_id)
                  }}<template v-if="transaction.destination_account_id !== null">
                    → {{ accountLabel(transaction.destination_account_id) }}</template
                  >
                </td>
                <td>{{ transaction.title || "—" }}</td>
                <td>{{ transaction.category || "—" }}</td>
                <td>{{ transaction.description || "—" }}</td>
                <td class="amount">{{ transaction.amount }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </section>
</template>

<style scoped src="./finance.css"></style>
<style></style>
