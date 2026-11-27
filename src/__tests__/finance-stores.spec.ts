import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { useAccountsStore } from '@/stores/accounts'
import { useTransactionsStore } from '@/stores/transactions'
import { useAuthStore } from '@/stores/auth'
import type { Account, Transaction } from '@/api/finance'

const account: Account = {
  id: 1,
  name: '現金',
  currency: 'TWD',
  opening_balance: '1000.00',
  balance: '1000.00',
  display_decimal_places: 2,
  archived_at: null,
}
const createdAccount: Account = {
  ...account,
  id: 2,
  name: '存款',
  opening_balance: '-12.50',
  balance: '-12.50',
}
const details = {
  account_id: 1,
  amount: '-125.50',
  category: 'food',
  occurred_at: '2026-11-17T01:00:00Z',
}
const transaction: Transaction = {
  ...details,
  id: 1,
  type: 'expense',
  destination_account_id: null,
  title: null,
  description: null,
}
const user = { id: 7, name: 'A', email: 'a@example.test', default_account_id: 1 }
const fetchMock = vi.fn<typeof fetch>()
const kinds = ['accounts', 'transactions'] as const
type Kind = (typeof kinds)[number]

function resource(kind: Kind) {
  if (kind === 'accounts') {
    const store = useAccountsStore()
    return {
      store,
      rows: () => store.accounts,
      load: (_id?: number) => store.load(),
      create: () => store.create(createdAccount),
      result: createdAccount,
      initial: [account],
      updated: [account, createdAccount],
      endpoint: '/api/v1/accounts',
    }
  }
  const store = useTransactionsStore()
  return {
    store,
    rows: () => store.transactions,
    load: (id?: number) => store.load(id),
    create: () => store.create(details),
    result: transaction,
    initial: [transaction],
    updated: [{ ...transaction, id: 2, account_id: 2 }],
    endpoint: '/api/v1/transactions',
  }
}

beforeEach(() => {
  setActivePinia(createPinia())
  document.cookie = 'XSRF-TOKEN=csrf%3Dvalue; path=/'
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (input, options) => {
    if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
    if (input === '/api/user') return Response.json(user)
    if (input === '/api/v1/accounts')
      return Response.json(options?.method === 'POST' ? createdAccount : [account])
    if (String(input).startsWith('/api/v1/transactions'))
      return Response.json(options?.method === 'POST' ? transaction : [transaction])
    throw new Error(`Unexpected request: ${String(input)}`)
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
  vi.unstubAllGlobals()
})

describe('shared finance stores', () => {
  it('shares backend account results and exact balances between consumers', async () => {
    const first = useAccountsStore()
    const second = useAccountsStore()
    expect(fetchMock).not.toHaveBeenCalled()
    await first.load()
    expect(second.accounts).toEqual([account])
    fetchMock.mockImplementation(async (input, options) => {
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      return Response.json(
        options?.method === 'POST'
          ? createdAccount
          : [account, createdAccount, { ...account, id: 3, archived_at: '2026-01-01T00:00:00Z' }],
      )
    })
    expect(await first.create(createdAccount)).toEqual(createdAccount)
    expect(second.accounts[1]).toEqual(createdAccount)
    expect(first.accounts).toEqual(second.accounts)
    expect(second.activeAccounts).toEqual([account, createdAccount])
    expect(first.isCreating).toBe(false)
  })

  it('refreshes backend balances and the latest filter after creating a transaction', async () => {
    const accounts = useAccountsStore()
    const transactions = useTransactionsStore()
    await accounts.load()
    const post = Promise.withResolvers<Response>()
    const filtered = { ...transaction, id: 3, account_id: 2, amount: '25.00' }
    let postedBody: unknown
    fetchMock.mockImplementation(async (input, options) => {
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (options?.method === 'POST') {
        postedBody = JSON.parse(String(options.body))
        return post.promise
      }
      if (input === '/api/v1/accounts') return Response.json([{ ...account, balance: '874.50' }])
      if (input === '/api/v1/transactions?account_id=2') return Response.json([filtered])
      throw new Error(`Unexpected request: ${String(input)}`)
    })
    const creating = transactions.create(details)
    await flushPromises()
    await transactions.load(2)
    post.resolve(Response.json(transaction))
    expect(await creating).toEqual(transaction)
    expect(postedBody).toEqual(details)
    expect(accounts.accounts).toEqual([{ ...account, balance: '874.50' }])
    expect(transactions.transactions).toEqual([filtered])
    expect(transactions.filterAccountId).toBe(2)
    expect(transactions.isCreating).toBe(false)
  })

  it('reloads the created expense and its server-calculated account balance', async () => {
    const accounts = useAccountsStore()
    const transactions = useTransactionsStore()
    await accounts.load()
    fetchMock.mockImplementation(async (input, options) => {
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (options?.method === 'POST') return Response.json(transaction)
      return Response.json(
        input === '/api/v1/accounts' ? [{ ...account, balance: '874.50' }] : [transaction],
      )
    })
    expect(await transactions.create(details)).toEqual(transaction)
    expect(accounts.accounts[0]?.balance).toBe('874.50')
    expect(transactions.transactions).toEqual([transaction])
  })

  it.each(kinds)(
    '%s creation remains successful when refresh fails and retains prior data',
    async (kind) => {
      const r = resource(kind)
      await r.load()
      fetchMock.mockImplementation(async (input, options) => {
        if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
        return options?.method === 'POST'
          ? Response.json(r.result)
          : Response.json({}, { status: 503 })
      })
      expect(await r.create()).toEqual(r.result)
      expect(r.rows()).toEqual(r.initial)
      expect(r.store.hasLoaded).toBe(true)
      expect(r.store.loadError).not.toBe('')
      expect(r.store.isLoading).toBe(false)
      expect(r.store.isCreating).toBe(false)
      if (kind === 'transactions') expect(useAccountsStore().loadError).not.toBe('')
    },
  )

  it.each(kinds)('%s rejects a current POST error without replacing data', async (kind) => {
    const r = resource(kind)
    await r.load()
    fetchMock.mockImplementation(async (input) =>
      input === '/sanctum/csrf-cookie'
        ? new Response(null, { status: 204 })
        : Response.json({ errors: { amount: ['Invalid amount'] } }, { status: 422 }),
    )
    await expect(r.create()).rejects.toThrow('Invalid amount')
    expect(r.rows()).toEqual(r.initial)
    expect(r.store.isCreating).toBe(false)
    expect(r.store.loadError).toBe('')
  })

  it.each(kinds)(
    '%s prevents duplicate POSTs and stays creating until refresh finishes',
    async (kind) => {
      const r = resource(kind)
      const post = Promise.withResolvers<Response>()
      const refresh = Promise.withResolvers<Response>()
      fetchMock.mockImplementation(async (input, options) => {
        if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
        if (options?.method === 'POST') return post.promise
        if (input === r.endpoint) return refresh.promise
        return Response.json([account])
      })
      const first = r.create()
      expect(await r.create()).toBeNull()
      await flushPromises()
      expect(fetchMock.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(
        1,
      )
      post.resolve(Response.json(r.result))
      await flushPromises()
      expect(r.store.isCreating).toBe(true)
      refresh.resolve(Response.json(r.updated))
      expect(await first).toEqual(r.result)
      expect(r.rows()).toEqual(r.updated)
      expect(r.store.isCreating).toBe(false)
    },
  )

  describe.each(kinds)('%s request isolation', (kind) => {
    it.each(['success', 'failure'])('ignores an older load %s and its finally', async (outcome) => {
      const r = resource(kind)
      const old = Promise.withResolvers<Response>()
      const latest = Promise.withResolvers<Response>()
      fetchMock.mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise)
      const first = r.load(1)
      const second = r.load(2)
      old.resolve(
        outcome === 'success' ? Response.json(r.initial) : Response.json({}, { status: 503 }),
      )
      await first
      expect(r.store.isLoading).toBe(true)
      expect(r.store.loadError).toBe('')
      expect(r.rows()).toEqual([])
      latest.resolve(Response.json(r.updated))
      await second
      expect(r.rows()).toEqual(r.updated)
      expect(r.store.hasLoaded).toBe(true)
      expect(r.store.isLoading).toBe(false)
    })

    it('keeps the latest result when an older success arrives last', async () => {
      const r = resource(kind)
      const old = Promise.withResolvers<Response>()
      fetchMock.mockReturnValueOnce(old.promise).mockResolvedValueOnce(Response.json(r.updated))
      const first = r.load(1)
      await r.load(2)
      old.resolve(Response.json(r.initial))
      await first
      expect(r.rows()).toEqual(r.updated)
      if (kind === 'transactions') expect(useTransactionsStore().filterAccountId).toBe(2)
    })

    it.each(['success', 'failure'])('reset invalidates a pending GET %s', async (outcome) => {
      const r = resource(kind)
      const pending = Promise.withResolvers<Response>()
      fetchMock.mockReturnValueOnce(pending.promise)
      const loading = r.load(1)
      r.store.reset()
      pending.resolve(
        outcome === 'success' ? Response.json(r.initial) : Response.json({}, { status: 503 }),
      )
      await loading
      expect(r.rows()).toEqual([])
      expect(r.store.hasLoaded).toBe(false)
      expect(r.store.isLoading).toBe(false)
      expect(r.store.isCreating).toBe(false)
      expect(r.store.loadError).toBe('')
      if (kind === 'transactions') expect(useTransactionsStore().filterAccountId).toBeUndefined()
    })

    it.each(['success', 'failure'])(
      'reset discards a pending POST %s without refresh or stale errors',
      async (outcome) => {
        const r = resource(kind)
        const pending = Promise.withResolvers<Response>()
        fetchMock.mockImplementation(async (input) =>
          input === '/sanctum/csrf-cookie' ? new Response(null, { status: 204 }) : pending.promise,
        )
        const creating = r.create()
        await flushPromises()
        r.store.reset()
        const requestsBeforeSettling = fetchMock.mock.calls.length
        pending.resolve(
          outcome === 'success' ? Response.json(r.result) : Response.json({}, { status: 422 }),
        )
        expect(await creating).toBeNull()
        expect(fetchMock.mock.calls).toHaveLength(requestsBeforeSettling)
        expect(r.rows()).toEqual([])
        expect(r.store.hasLoaded).toBe(false)
        expect(r.store.isCreating).toBe(false)
        expect(r.store.isLoading).toBe(false)
        expect(r.store.loadError).toBe('')
      },
    )
  })
})

describe('finance identity isolation', () => {
  async function loadSession() {
    const auth = useAuthStore()
    await auth.refreshUser()
    const accounts = useAccountsStore()
    const transactions = useTransactionsStore()
    await Promise.all([accounts.load(), transactions.load(1)])
    return { auth, accounts, transactions }
  }

  it('keeps the saved default when an older session check returns afterward', async () => {
    const { auth } = await loadSession()
    const previousSession = Promise.withResolvers<Response>()
    fetchMock.mockImplementation(async (input) => {
      if (input === '/api/user') return previousSession.promise
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (input === '/api/v1/user/default-account') {
        return Response.json({ default_account_id: null })
      }
      throw new Error(`Unexpected request: ${String(input)}`)
    })

    const refresh = auth.refreshUser()
    await auth.setDefaultAccount(null)
    previousSession.resolve(Response.json({ ...user, name: 'Updated A' }))
    await refresh

    expect(auth.user).toMatchObject({ name: 'Updated A', default_account_id: null })
  })

  it('retains data for the same identity and on verification errors', async () => {
    const { auth, accounts, transactions } = await loadSession()
    fetchMock.mockResolvedValueOnce(Response.json({ ...user, name: 'Updated A' }))
    await auth.refreshUser()
    expect(auth.user?.name).toBe('Updated A')
    expect(accounts.accounts).toEqual([account])
    expect(transactions.transactions).toEqual([transaction])
    expect(transactions.filterAccountId).toBe(1)
    fetchMock.mockResolvedValueOnce(Response.json({}, { status: 503 }))
    await expect(auth.refreshUser()).rejects.toThrow()
    expect(auth.user?.id).toBe(7)
    expect(auth.sessionStatus).toBe('error')
    expect(accounts.accounts).toEqual([account])
    expect(transactions.transactions).toEqual([transaction])
  })

  it.each(['B', 'guest'])(
    'clears both stores on identity change to %s and protects new requests from old finally blocks',
    async (identity) => {
      const { auth, accounts, transactions } = await loadSession()
      const oldAccountGet = Promise.withResolvers<Response>()
      const oldTransactionGet = Promise.withResolvers<Response>()
      const oldAccountPost = Promise.withResolvers<Response>()
      const oldTransactionPost = Promise.withResolvers<Response>()
      fetchMock.mockImplementation(async (input, options) => {
        if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
        if (input === '/api/user')
          return identity === 'B'
            ? Response.json({ ...user, id: 8 })
            : new Response(null, { status: 401 })
        if (input === '/api/v1/accounts')
          return options?.method === 'POST' ? oldAccountPost.promise : oldAccountGet.promise
        return options?.method === 'POST' ? oldTransactionPost.promise : oldTransactionGet.promise
      })
      const oldLoads = [accounts.load(), transactions.load(1)]
      const oldCreates = [accounts.create(createdAccount), transactions.create(details)]
      await flushPromises()
      await auth.refreshUser()
      expect(auth.user?.id ?? null).toBe(identity === 'B' ? 8 : null)
      expect(accounts.accounts).toEqual([])
      expect(transactions.transactions).toEqual([])
      expect(accounts.hasLoaded).toBe(false)
      expect(transactions.hasLoaded).toBe(false)
      expect(transactions.filterAccountId).toBeUndefined()
      expect(
        accounts.isLoading ||
          accounts.isCreating ||
          transactions.isLoading ||
          transactions.isCreating,
      ).toBe(false)
      const newAccountGet = Promise.withResolvers<Response>()
      const newTransactionGet = Promise.withResolvers<Response>()
      const newAccountPost = Promise.withResolvers<Response>()
      const newTransactionPost = Promise.withResolvers<Response>()
      fetchMock.mockImplementation(async (input, options) => {
        if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
        if (input === '/api/v1/accounts')
          return options?.method === 'POST' ? newAccountPost.promise : newAccountGet.promise
        return options?.method === 'POST' ? newTransactionPost.promise : newTransactionGet.promise
      })
      const newLoads = [accounts.load(), transactions.load(2)]
      const newCreates = [accounts.create(createdAccount), transactions.create(details)]
      await flushPromises()
      const callsBeforeOldCompletion = fetchMock.mock.calls.length
      oldAccountGet.resolve(Response.json([account]))
      oldTransactionGet.resolve(Response.json([transaction]))
      oldAccountPost.resolve(Response.json(createdAccount))
      oldTransactionPost.resolve(Response.json({}, { status: 422 }))
      await Promise.all(oldLoads)
      expect(await Promise.all(oldCreates)).toEqual([null, null])
      expect(fetchMock.mock.calls).toHaveLength(callsBeforeOldCompletion)
      expect(accounts.accounts).toEqual([])
      expect(transactions.transactions).toEqual([])
      expect(
        accounts.isLoading &&
          accounts.isCreating &&
          transactions.isLoading &&
          transactions.isCreating,
      ).toBe(true)
      fetchMock.mockImplementation(async (input, options) =>
        options?.method === 'POST'
          ? Response.json(input === '/api/v1/accounts' ? createdAccount : transaction)
          : Response.json(input === '/api/v1/accounts' ? [createdAccount] : []),
      )
      newAccountGet.resolve(Response.json([createdAccount]))
      newTransactionGet.resolve(Response.json([]))
      newAccountPost.resolve(Response.json(createdAccount))
      newTransactionPost.resolve(Response.json(transaction))
      await Promise.all([...newLoads, ...newCreates])
      expect(accounts.accounts).toEqual([createdAccount])
      expect(transactions.transactions).toEqual([])
      expect(
        accounts.isLoading ||
          accounts.isCreating ||
          transactions.isLoading ||
          transactions.isCreating,
      ).toBe(false)
    },
  )

  it.each([204, 401])(
    'preserves finance data on failed logout, then clears it on accepted %s logout',
    async (status) => {
      const { auth, accounts, transactions } = await loadSession()
      let logoutStatus = 503
      fetchMock.mockImplementation(async (input) =>
        input === '/sanctum/csrf-cookie'
          ? new Response(null, { status: 204 })
          : new Response(null, { status: logoutStatus }),
      )
      await expect(auth.signOut()).rejects.toThrow()
      expect(auth.user).toEqual(user)
      expect(accounts.accounts).toEqual([account])
      expect(transactions.transactions).toEqual([transaction])
      logoutStatus = status
      await auth.signOut()
      expect(auth.user).toBeNull()
      expect(auth.sessionStatus).toBe('guest')
      expect(accounts.accounts).toEqual([])
      expect(transactions.transactions).toEqual([])
      expect(accounts.hasLoaded || transactions.hasLoaded).toBe(false)
    },
  )
})
