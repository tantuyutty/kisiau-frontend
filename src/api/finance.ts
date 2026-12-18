import { apiRequest } from './http'

export type DisplayDecimalPlaces = 0 | 1 | 2
export type TransactionRange = { from: string; to: string }

export interface Account {
  id: number
  name: string
  currency: string
  opening_balance: string
  balance: string
  display_decimal_places: DisplayDecimalPlaces
  archived_at: string | null
}

export interface CreateAccount {
  name: string
  currency: string
  opening_balance: string
  display_decimal_places?: DisplayDecimalPlaces
}

export interface Transaction {
  id: number
  account_id: number
  destination_account_id: number | null
  amount: string
  category: string | null
  title: string | null
  description: string | null
  occurred_at: string
  type: 'income' | 'expense' | 'transfer'
}

export interface CreateTransaction {
  account_id: number
  destination_account_id?: number
  amount: string
  category?: string
  title?: string
  description?: string
  occurred_at: string
}

export type UpdateTransaction = Partial<Omit<Transaction, 'id' | 'type'>>

export async function listAccounts(): Promise<Account[]> {
  const response = await apiRequest('/api/v1/accounts', {
    errorMessage: '無法載入帳戶，請稍後再試。',
  })
  return response.json()
}

export async function getAccount(id: number): Promise<Account> {
  const response = await apiRequest(`/api/v1/accounts/${id}`, {
    errorMessage: '無法載入帳戶，請稍後再試。',
  })
  return response.json()
}

export async function createAccount(details: CreateAccount): Promise<Account> {
  const response = await apiRequest('/api/v1/accounts', {
    method: 'POST',
    body: details,
    errorMessage: '無法新增帳戶，請稍後再試。',
  })
  return response.json()
}

export async function updateAccountDisplay(
  accountId: number,
  displayDecimalPlaces: DisplayDecimalPlaces,
): Promise<Account> {
  const response = await apiRequest(`/api/v1/accounts/${accountId}`, {
    method: 'PATCH',
    body: { display_decimal_places: displayDecimalPlaces },
    errorMessage: '無法更新顯示位數，請稍後再試。',
  })
  return response.json()
}

export async function deleteAccount(id: number): Promise<void> {
  await apiRequest(`/api/v1/accounts/${id}`, {
    method: 'DELETE',
    errorMessage: '無法刪除帳戶，請稍後再試。',
  })
}

export async function listTransactions(
  accountId?: number,
  range?: TransactionRange,
): Promise<Transaction[]> {
  const params = new URLSearchParams()

  if (accountId !== undefined) params.set('account_id', String(accountId))
  if (range) {
    params.set('from', range.from)
    params.set('to', range.to)
  }

  const query = params.toString()
  const path = query ? `/api/v1/transactions?${query}` : '/api/v1/transactions'
  const response = await apiRequest(path, {
    errorMessage: '無法載入交易，請稍後再試。',
  })
  return response.json()
}

export async function createTransaction(details: CreateTransaction): Promise<Transaction> {
  const response = await apiRequest('/api/v1/transactions', {
    method: 'POST',
    body: details,
    errorMessage: '無法新增交易，請稍後再試。',
  })
  return response.json()
}

export async function getTransaction(id: number): Promise<Transaction> {
  const response = await apiRequest(`/api/v1/transactions/${id}`, {
    errorMessage: '無法載入交易明細，請稍後再試。',
  })
  return response.json()
}

export async function updateTransaction(
  id: number,
  changes: UpdateTransaction,
): Promise<Transaction> {
  const response = await apiRequest(`/api/v1/transactions/${id}`, {
    method: 'PATCH',
    body: changes,
    errorMessage: '無法儲存交易，請稍後再試。',
  })
  return response.json()
}

export async function deleteTransaction(id: number): Promise<void> {
  await apiRequest(`/api/v1/transactions/${id}`, {
    method: 'DELETE',
    errorMessage: '無法刪除交易，請稍後再試。',
  })
}
