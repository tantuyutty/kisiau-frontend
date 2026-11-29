import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DOMWrapper, flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createMemoryHistory, createRouter } from 'vue-router'
import { defineComponent, h, nextTick, onBeforeUnmount } from 'vue'
import { createPinia } from 'pinia'
import USelect from '@nuxt/ui/components/Select.vue'
import { useToast } from '@nuxt/ui/composables/useToast'
import App from '@/App.vue'
import { useAuthStore } from '@/stores/auth'
import type { Transaction } from '@/api/finance'
import AccountsView from '@/views/AccountsView.vue'
import TransactionsView from '@/views/TransactionsView.vue'

const accounts = [
  {
    id: 1,
    name: '現金',
    currency: 'TWD',
    opening_balance: '1000.00',
    balance: '1000.00',
    display_decimal_places: 2,
    archived_at: null,
  },
  {
    id: 2,
    name: '存款',
    currency: 'TWD',
    opening_balance: '0.00',
    balance: '0.00',
    display_decimal_places: 2,
    archived_at: null,
  },
  {
    id: 3,
    name: '美金',
    currency: 'USD',
    opening_balance: '0.00',
    balance: '0.00',
    display_decimal_places: 2,
    archived_at: null,
  },
  {
    id: 4,
    name: '舊帳戶',
    currency: 'TWD',
    opening_balance: '0.00',
    balance: '0.00',
    display_decimal_places: 2,
    archived_at: '2026-01-01T00:00:00Z',
  },
]
const fetchMock = vi.fn<typeof fetch>()
let wrapper: VueWrapper | undefined
let dashboard: HTMLDivElement

const FinanceTestApp = defineComponent({
  setup() {
    onBeforeUnmount(useToast().clear)
    return () => h(App)
  },
})

function transactionSelect(view: VueWrapper, id: string) {
  const select = view.findAllComponents(USelect).find((control) => {
    const props = control.props()
    return 'id' in props && props.id === id
  })
  if (!select) throw new Error(`Missing select: ${id}`)
  return select
}

async function choose(view: VueWrapper, id: string, value: string) {
  transactionSelect(view, id).vm.$emit('update:modelValue', value)
  await nextTick()
}

function transactionDialog() {
  return new DOMWrapper(dashboard).get('[role="dialog"]')
}

function dialogButton(label: string) {
  const button = transactionDialog()
    .get('[data-slot="footer"]')
    .findAll('button')
    .find((control) => control.text() === label)
  if (!button) throw new Error(`Missing dialog button: ${label}`)
  return button
}

async function openTransactions(defaultAccountId?: number | null) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/', component: TransactionsView }],
  })
  await router.push('/')
  const pinia = createPinia()
  if (defaultAccountId !== undefined) {
    useAuthStore(pinia).user = {
      id: 7,
      name: 'Session User',
      email: 'session@example.test',
      default_account_id: defaultAccountId,
    }
  }
  wrapper = mount(FinanceTestApp, { attachTo: dashboard, global: { plugins: [pinia, router] } })
  await flushPromises()
  return wrapper
}

beforeEach(() => {
  dashboard = document.createElement('div')
  dashboard.id = 'dashboard'
  document.body.append(dashboard)
  document.cookie = 'XSRF-TOKEN=csrf%3Dvalue; path=/'
  fetchMock.mockReset()
  fetchMock.mockImplementation(async (input) => {
    if (input === '/api/v1/accounts') return Response.json(accounts)
    if (String(input).startsWith('/api/v1/transactions')) return Response.json([])
    if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
    throw new Error(`Unexpected request: ${String(input)}`)
  })
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  wrapper?.unmount()
  wrapper = undefined
  dashboard.remove()
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it('keeps the confirmed display precision when the server rejects an edit', async () => {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: AccountsView },
      { path: '/transactions', name: 'Transactions', component: TransactionsView },
    ],
  })
  await router.push('/')
  fetchMock.mockImplementation(async (input) => {
    if (input === '/api/v1/accounts') return Response.json(accounts)
    if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
    if (input === '/api/v1/accounts/1') {
      return Response.json({ message: '暫時無法儲存。' }, { status: 503 })
    }
    throw new Error(`Unexpected request: ${String(input)}`)
  })
  const view = mount(FinanceTestApp, {
    attachTo: dashboard,
    global: { plugins: [createPinia(), router] },
  })
  wrapper = view
  await flushPromises()

  const display = view.get('[role="combobox"][aria-label="現金的顯示小數位數"]')
  const select = view
    .findAllComponents(USelect)
    .find(({ vm }) => vm.$attrs['aria-label'] === '現金的顯示小數位數')
  expect(select).toBeDefined()
  select!.vm.$emit('update:modelValue', 0)
  await flushPromises()

  expect(fetchMock).toHaveBeenCalledWith(
    '/api/v1/accounts/1',
    expect.objectContaining({
      method: 'PATCH',
      body: '{"display_decimal_places":0}',
      headers: expect.objectContaining({ 'X-XSRF-TOKEN': 'csrf=value' }),
    }),
  )
  await vi.waitFor(() => expect(document.body.textContent).toContain('暫時無法儲存。'))
  expect(display.text()).toBe('2 位')
  expect(view.get('tbody tr .amount').text()).toBe('1000.00')
})

describe('transaction entry', () => {
  it.each([
    { defaultAccount: 2, selected: '存款 (TWD)' },
    { defaultAccount: 4, selected: '選擇帳戶' },
    { defaultAccount: null, selected: '選擇帳戶' },
  ])(
    'selects only an available default account ($defaultAccount)',
    async ({ defaultAccount, selected }) => {
      const view = await openTransactions(defaultAccount)

      expect(view.get('#transaction-source').text()).toBe(selected)
    },
  )

  it.each([
    ['income', '9999999999999.99'],
    ['expense', '-9999999999999.99'],
    ['transfer', '-9999999999999.99'],
  ])('sends exact decimal strings and UTC dates for %s', async (kind, signedAmount) => {
    const view = await openTransactions(2)
    await view.get(`[role="radio"][value="${kind}"]`).trigger('click')
    await choose(view, 'transaction-source', '1')
    if (kind === 'transfer') {
      const props = transactionSelect(view, 'transaction-destination').props()
      expect('items' in props && props.items).toEqual([{ label: '存款 (TWD)', value: '2' }])
      await choose(view, 'transaction-destination', '2')
    }
    await view.get('input[inputmode="decimal"]').setValue('9999999999999.99')
    await view.get('input[name="category"]').setValue(kind === 'transfer' ? '' : '分類')
    await view.get('input[type="datetime-local"]').setValue('2026-11-17T09:30:15')
    await view.get('form').trigger('submit')
    await flushPromises()

    const sent = fetchMock.mock.calls.find(
      ([url, options]) => url === '/api/v1/transactions' && options?.method === 'POST',
    )
    const body = JSON.parse(String(sent?.[1]?.body))
    expect(body).toEqual({
      account_id: 1,
      amount: signedAmount,
      occurred_at: new Date('2026-11-17T09:30:15').toISOString().replace('.000Z', 'Z'),
      ...(kind === 'transfer' ? { destination_account_id: 2 } : { category: '分類' }),
    })
    expect(sent?.[1]?.credentials).toBe('include')
    expect(sent?.[1]?.headers).toMatchObject({ 'X-XSRF-TOKEN': 'csrf=value' })
  })

  it('shows only the selected local month when paging across a year boundary', async () => {
    vi.setSystemTime(new Date(2027, 0, 31, 12))
    const transactions = [
      { title: '十二月最後一筆', date: new Date(2026, 11, 31, 23, 59, 59, 999) },
      { title: '一月第一筆', date: new Date(2027, 0, 1) },
      { title: '一月最後一筆', date: new Date(2027, 0, 31, 23, 59, 59, 999) },
      { title: '二月第一筆', date: new Date(2027, 1, 1) },
    ]
    fetchMock.mockImplementation(async (input) => {
      if (input === '/api/v1/accounts') return Response.json(accounts)
      if (input !== '/api/v1/transactions') throw new Error(`Unexpected request: ${String(input)}`)
      return Response.json(
        transactions.map(({ title, date }, id) => ({
          id: id + 1,
          account_id: 1,
          destination_account_id: null,
          amount: '25.00',
          type: 'income',
          title,
          occurred_at: date.toISOString(),
        })),
      )
    })
    const view = await openTransactions()
    const nav = view.get('nav[aria-label="交易月份"]')
    const previous = nav.get('button[aria-label="上一個月"]')
    const next = nav.get('button[aria-label="下一個月"]')
    const visibleTitles = () =>
      view
        .findAll('button[aria-haspopup="dialog"]')
        .map((row) => row.attributes('aria-label')?.slice(5))

    expect(nav.text()).toBe('2027 年 1 月')
    expect(visibleTitles()).toEqual(['一月第一筆', '一月最後一筆'])

    await previous.trigger('click')
    expect(nav.text()).toBe('2026 年 12 月')
    expect(visibleTitles()).toEqual(['十二月最後一筆'])

    await next.trigger('click')
    await next.trigger('click')
    expect(nav.text()).toBe('2027 年 2 月')
    expect(visibleTitles()).toEqual(['二月第一筆'])

    await next.trigger('click')
    expect(view.text()).toContain('這個月沒有交易紀錄')
  })

  it('formats every transaction using its source account even when filtering incoming transfers', async () => {
    vi.setSystemTime(new Date(2026, 10, 17, 12))
    const transactions = [
      { id: 1, title: '收入', type: 'income', account_id: 1, amount: '12.56' },
      { id: 2, title: '支出', type: 'expense', account_id: 2, amount: '-12.56' },
      {
        id: 3,
        title: '轉帳',
        type: 'transfer',
        account_id: 1,
        destination_account_id: 2,
        amount: '-12.56',
      },
    ].map((transaction) => ({ occurred_at: '2026-11-17T01:00:00Z', ...transaction }))
    fetchMock.mockImplementation(async (input) => {
      if (input === '/api/v1/accounts') {
        return Response.json(
          accounts.map((account) => ({
            ...account,
            display_decimal_places: account.id === 1 ? 0 : account.id === 2 ? 1 : 2,
          })),
        )
      }
      if (input === '/api/v1/transactions') return Response.json(transactions)
      if (input === '/api/v1/transactions?account_id=2') return Response.json(transactions.slice(1))
      throw new Error(`Unexpected request: ${String(input)}`)
    })
    const view = await openTransactions()
    const amountFor = (title: string) =>
      view.get(`button[aria-label="查看交易：${title}"] .tabular-nums`).text()

    expect(amountFor('收入')).toBe('13')
    expect(amountFor('支出')).toBe('-12.6')
    expect(amountFor('轉帳')).toBe('-13')

    await choose(view, 'transaction-filter', '2')
    await flushPromises()
    expect(amountFor('轉帳')).toBe('-13')
  })

  it("does not replace the selected account's transactions with a stale response", async () => {
    vi.setSystemTime(new Date(2026, 10, 17, 12))
    const view = await openTransactions()
    const first = Promise.withResolvers<Response>()
    fetchMock.mockImplementation(async (input) => {
      if (input === '/api/v1/transactions?account_id=1') {
        return first.promise
      }
      if (input === '/api/v1/transactions?account_id=2') {
        return Response.json([
          {
            id: 2,
            account_id: 2,
            destination_account_id: null,
            amount: '25.00',
            type: 'income',
            title: '目前帳戶',
            category: '收入',
            occurred_at: '2026-11-17T01:00:00Z',
          },
        ])
      }
      throw new Error(`Unexpected request: ${String(input)}`)
    })
    await choose(view, 'transaction-filter', '1')
    await choose(view, 'transaction-filter', '2')
    await flushPromises()
    first.resolve(
      Response.json([
        {
          id: 1,
          account_id: 1,
          destination_account_id: null,
          amount: '10.00',
          type: 'income',
          title: '過期結果',
          occurred_at: '2026-11-17T01:00:00Z',
        },
      ]),
    )
    await flushPromises()
    expect(view.find('button[aria-label="查看交易：目前帳戶"]').exists()).toBe(true)
    expect(view.find('button[aria-label="查看交易：過期結果"]').exists()).toBe(false)
  })

  it('preserves entered fields and shows an error toast when a transaction is rejected', async () => {
    const view = await openTransactions()
    fetchMock.mockImplementation(async (input, options) => {
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (input === '/api/v1/transactions' && options?.method === 'POST') {
        return Response.json({ errors: { account_id: ['此帳戶不可使用。'] } }, { status: 422 })
      }
      throw new Error(`Unexpected request: ${String(input)}`)
    })
    await choose(view, 'transaction-source', '1')
    await view.get('input[inputmode="decimal"]').setValue('12.50')
    await view.get('input[name="category"]').setValue('餐飲')
    await view.get('form').trigger('submit')
    await flushPromises()
    await vi.waitFor(() => {
      const toast = document.querySelector('[data-slot="viewport"]')
      expect(toast?.querySelector('[data-slot="title"]')?.textContent).toBe('無法新增交易')
      expect(toast?.querySelector('[data-slot="description"]')?.textContent).toBe(
        '此帳戶不可使用。',
      )
    })
    expect(view.find('[role="alert"]').exists()).toBe(false)
    expect(view.get<HTMLInputElement>('input[inputmode="decimal"]').element.value).toBe('12.50')
    expect(view.get<HTMLInputElement>('input[name="category"]').element.value).toBe('餐飲')
    expect(view.find('[role="status"]').exists()).toBe(false)
  })

  it('keeps a successful creation distinct from failed account and transaction refreshes', async () => {
    const view = await openTransactions()
    fetchMock.mockImplementation(async (input, options) => {
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (input === '/api/v1/transactions' && options?.method === 'POST') {
        return Response.json({ id: 1, account_id: 1, amount: '-12.50', type: 'expense' })
      }
      return Response.json({}, { status: 503 })
    })
    await choose(view, 'transaction-source', '1')
    await view.get('input[inputmode="decimal"]').setValue('12.50')
    await view.get('input[name="category"]').setValue('餐飲')
    await view.get('form').trigger('submit')
    await flushPromises()
    await vi.waitFor(() => {
      expect(
        document.querySelector('[data-slot="viewport"] [data-slot="title"]')?.textContent,
      ).toBe('交易已新增。')
    })
    expect(view.findAll('[role="alert"]').map((alert) => alert.text())).toEqual([
      expect.stringContaining('無法載入帳戶'),
      expect.stringContaining('無法載入交易'),
    ])
    expect(view.get<HTMLInputElement>('input[inputmode="decimal"]').element.value).toBe('')
    expect(view.get<HTMLInputElement>('input[name="category"]').element.value).toBe('')
    expect(fetchMock.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(1)
  })

  it('shows an initial list error and retries the current account instead of staying in loading', async () => {
    fetchMock.mockImplementation(async (input) => {
      if (input === '/api/v1/accounts') return Response.json(accounts)
      return Response.json({}, { status: 503 })
    })
    const view = await openTransactions()
    expect(view.get('[role="alert"]').text()).toContain('無法載入交易')
    expect(view.text()).not.toContain('載入交易中')
    expect(view.text()).not.toContain('這個月沒有交易紀錄')
    await choose(view, 'transaction-filter', '2')
    await flushPromises()
    fetchMock.mockImplementation(async (input) => {
      expect(input).toBe('/api/v1/transactions?account_id=2')
      return Response.json([])
    })
    await view.get('[role="alert"] button').trigger('click')
    await flushPromises()
    expect(view.find('[role="alert"]').exists()).toBe(false)
    expect(view.text()).toContain('這個月沒有交易紀錄')
  })
})

describe('transaction details', () => {
  const transfer: Transaction = {
    id: 17,
    type: 'transfer',
    account_id: 1,
    destination_account_id: 2,
    amount: '-12.50',
    title: '轉帳',
    category: null,
    description: '原始備註',
    occurred_at: '2026-11-17T01:30:00.000000Z',
  }

  beforeEach(() => {
    vi.setSystemTime(new Date(2026, 10, 17, 12))
  })

  it('loads fresh details and saves only changed fields when converting a transfer to an expense', async () => {
    let saved = transfer
    fetchMock.mockImplementation(async (input, options) => {
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (input === '/api/v1/accounts') {
        return Response.json(
          accounts.map((account) =>
            account.id === transfer.account_id
              ? { ...account, display_decimal_places: 0 }
              : account,
          ),
        )
      }
      if (input === '/api/v1/transactions') {
        return Response.json([saved === transfer ? { ...transfer, description: null } : saved])
      }
      if (input === '/api/v1/transactions/17') {
        if (options?.method === 'PATCH') {
          const changes = JSON.parse(String(options.body))
          expect(changes).toEqual({
            destination_account_id: null,
            category: '餐飲',
            description: null,
          })
          saved = { ...transfer, ...changes, type: 'expense' }
        }
        return Response.json(saved)
      }
      throw new Error(`Unexpected request: ${String(input)}`)
    })
    const view = await openTransactions()

    await view.get('button[aria-label="查看交易：轉帳"]').trigger('click')
    await flushPromises()
    expect(transactionDialog().text()).toContain('原始備註')
    expect(transactionDialog().text()).toContain('存款 (TWD)')
    expect(transactionDialog().get('dd.tabular-nums').text()).toBe('-13')

    await dialogButton('編輯交易').trigger('click')
    expect(
      transactionDialog().get<HTMLInputElement>('input[inputmode="decimal"]').element.value,
    ).toBe('12.50')
    await transactionDialog().get('[role="radio"][value="expense"]').trigger('click')
    await transactionDialog().get('input[name="category"]').setValue('餐飲')
    await transactionDialog().get('textarea').setValue('')
    const save = transactionDialog().get<HTMLButtonElement>(
      '[data-slot="footer"] button[type="submit"]',
    )
    save.element.click()
    await flushPromises()

    expect(transactionDialog().text()).toContain('支出')
    expect(transactionDialog().text()).toContain('餐飲')
    expect(transactionDialog().text()).not.toContain('轉入帳戶')
    expect(transactionDialog().text()).not.toContain('原始備註')
  })

  it('keeps the edit draft and displays a rejected update without refreshing the list', async () => {
    fetchMock.mockImplementation(async (input, options) => {
      if (input === '/api/v1/accounts') return Response.json(accounts)
      if (input === '/api/v1/transactions') return Response.json([transfer])
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (input === '/api/v1/transactions/17') {
        return options?.method === 'PATCH'
          ? Response.json({ errors: { title: ['無法使用此標題。'] } }, { status: 422 })
          : Response.json(transfer)
      }
      throw new Error(`Unexpected request: ${String(input)}`)
    })
    const view = await openTransactions()
    await view.get('button[aria-label="查看交易：轉帳"]').trigger('click')
    await flushPromises()
    await dialogButton('編輯交易').trigger('click')
    await transactionDialog().get('input[name="title"]').setValue('保留這個草稿')

    await transactionDialog().get('form').trigger('submit')
    await flushPromises()

    expect(transactionDialog().get('[role="alert"]').text()).toBe('無法使用此標題。')
    expect(transactionDialog().get<HTMLInputElement>('input[name="title"]').element.value).toBe(
      '保留這個草稿',
    )
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/v1/transactions')).toHaveLength(1)
  })

  it('deletes only after confirmation and refreshes the list and balances after a 204', async () => {
    let deleted = false
    fetchMock.mockImplementation(async (input, options) => {
      if (input === '/api/v1/accounts') return Response.json(accounts)
      if (input === '/api/v1/transactions') return Response.json(deleted ? [] : [transfer])
      if (input === '/sanctum/csrf-cookie') return new Response(null, { status: 204 })
      if (input === '/api/v1/transactions/17') {
        if (options?.method !== 'DELETE') return Response.json(transfer)
        expect(options.headers).toMatchObject({ 'X-XSRF-TOKEN': 'csrf=value' })
        deleted = true
        return new Response(null, { status: 204 })
      }
      throw new Error(`Unexpected request: ${String(input)}`)
    })
    const view = await openTransactions()
    await view.get('button[aria-label="查看交易：轉帳"]').trigger('click')
    await flushPromises()
    await dialogButton('刪除交易').trigger('click')
    await dialogButton('取消').trigger('click')
    expect(deleted).toBe(false)
    await dialogButton('刪除交易').trigger('click')

    await dialogButton('確認刪除').trigger('click')
    await flushPromises()

    expect(view.text()).toContain('這個月沒有交易紀錄')
    expect(fetchMock.mock.calls.filter(([url]) => url === '/api/v1/accounts')).toHaveLength(2)
  })
})
