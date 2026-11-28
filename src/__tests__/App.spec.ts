import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import type {} from 'vitest/jsdom'

const user = { id: 7, name: 'Session User', email: 'session@example.test' }
const fetchMock = vi.fn<typeof fetch>()
const cleanup: Array<() => void> = []
const themeKey = 'kisiau-dashboard-theme'
let systemColor: EventTarget & { matches: boolean }

beforeEach(() => {
  vi.resetModules()
  window.history.replaceState({}, '', '/dashboard/profile')
  document.cookie = 'XSRF-TOKEN=test-csrf; path=/'
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('localStorage', jsdom.window.localStorage)
  systemColor = Object.assign(new EventTarget(), { matches: false })
  vi.stubGlobal('matchMedia', () => systemColor)
})

afterEach(() => {
  cleanup.splice(0).forEach((dispose) => dispose())
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
  window.localStorage.removeItem(themeKey)
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('App', () => {
  it('renders the landing page instead of the auth layout at /', async () => {
    window.history.replaceState({}, '', '/')
    fetchMock.mockImplementation(async () => new Response(null, { status: 401 }))

    const [{ default: App }, { default: router }, { createPinia }] = await Promise.all([
      import('@/App.vue'),
      import('@/router'),
      import('pinia'),
    ])
    const wrapper = mount(App, {
      global: { plugins: [createPinia(), router] },
    })
    cleanup.push(() => {
      wrapper.unmount()
      router.options.history.destroy()
    })
    await router.isReady()
    await flushPromises()

    expect(wrapper.get('main h1').text()).toBe('kisiau')
    expect(wrapper.get('main').text()).toContain('把錢存起來！')
    expect(wrapper.text()).not.toContain('Go Back')
  })

  it('keeps the profile visible and shows an error toast when logout fails', async () => {
    systemColor.matches = true
    fetchMock.mockImplementation(async (input) => {
      switch (String(input)) {
        case '/api/user':
          return Response.json(user)
        case '/sanctum/csrf-cookie':
          return new Response(null, { status: 204 })
        case '/api/v1/auth/logout':
          return Response.json({ message: '暫時無法登出，請稍後再試。' }, { status: 503 })
        default:
          throw new Error(`Unexpected request: ${String(input)}`)
      }
    })

    const [{ default: App }, { default: router }, { createPinia }, { useAuthStore }] =
      await Promise.all([
        import('@/App.vue'),
        import('@/router'),
        import('pinia'),
        import('@/stores/auth'),
      ])
    const pinia = createPinia()
    const wrapper = mount(App, {
      attachTo: document.body,
      global: { plugins: [pinia, router] },
    })
    cleanup.push(() => {
      wrapper.unmount()
      router.options.history.destroy()
    })
    await router.isReady()
    await flushPromises()

    expect(wrapper.get('main').text()).toContain(user.email)
    const settings = wrapper.findAll('button').find((button) => button.text() === '個人設置')
    expect(settings).toBeDefined()
    await settings?.trigger('click')
    const popover = wrapper.get('[role="dialog"][aria-label="個人設置"]')
    const logout = popover.findAll('button').find((button) => button.text() === '登出')
    expect(logout).toBeDefined()
    await logout?.trigger('click')
    await flushPromises()

    await vi.waitFor(() => {
      const toast = document.querySelector('ol[data-slot="viewport"]')
      expect(toast?.closest('.dark')).not.toBeNull()
      expect(toast?.querySelector('[data-slot="title"]')?.textContent).toBe('登出失敗')
      expect(toast?.querySelector('[data-slot="description"]')?.textContent).toBe(
        '暫時無法登出，請稍後再試。',
      )
    })
    expect(wrapper.get('main').text()).toContain(user.email)
    expect(router.currentRoute.value.name).toBe('Profile')
    expect(useAuthStore(pinia).user).toEqual(user)
    expect(logout?.attributes('disabled')).toBeUndefined()

    await router.push({ name: 'Landing' })
    await flushPromises()

    const toast = document.querySelector('ol[data-slot="viewport"] [data-slot="title"]')
    expect(toast?.textContent).toBe('登出失敗')
    expect(toast?.closest('.dark')).toBeNull()
  })

  it('follows system appearance only while the System theme is selected', async () => {
    window.history.replaceState({}, '', '/dashboard/settings')
    window.localStorage.setItem(themeKey, 'system')
    vi.stubGlobal('Storage', jsdom.window.Storage)
    fetchMock.mockImplementation(async () => Response.json(user))
    systemColor.matches = true
    const [{ default: App }, { default: router }, { createPinia }] = await Promise.all([
      import('@/App.vue'),
      import('@/router'),
      import('pinia'),
    ])
    const wrapper = mount(App, {
      attachTo: document.body,
      global: { plugins: [createPinia(), router] },
    })
    cleanup.push(() => {
      wrapper.unmount()
      router.options.history.destroy()
    })
    await router.isReady()
    await flushPromises()

    const setSystemDark = async (matches: boolean) => {
      systemColor.matches = matches
      systemColor.dispatchEvent(Object.assign(new Event('change'), { matches }))
      await flushPromises()
    }
    const dashboard = wrapper.get('#dashboard')
    const themeSelect = dashboard.get('[role="combobox"]')
    const selectTheme = async (label: 'System' | 'Light' | 'Dark') => {
      themeSelect.element.focus()
      await themeSelect.trigger('keydown', { key: 'ArrowDown' })
      await flushPromises()

      const option = dashboard
        .get('[role="listbox"]')
        .findAll('[role="option"]')
        .find((item) => item.text() === label)
      if (!option) throw new Error(`Missing theme option: ${label}`)
      option.element.focus()
      await option.trigger('keydown', { key: 'Enter' })
      await flushPromises()

      expect(themeSelect.text()).toBe(label)
    }

    expect(dashboard.classes()).toContain('dark')

    expect(themeSelect.text()).toBe('System')

    await setSystemDark(false)
    expect(dashboard.classes()).not.toContain('dark')
    await selectTheme('Light')
    expect(window.localStorage.getItem(themeKey)).toBe('light')
    await setSystemDark(true)
    expect(dashboard.classes()).not.toContain('dark')

    await selectTheme('Dark')
    await setSystemDark(false)
    expect(dashboard.classes()).toContain('dark')
    expect(window.localStorage.getItem(themeKey)).toBe('dark')

    await selectTheme('System')
    expect(dashboard.classes()).not.toContain('dark')
    expect(window.localStorage.getItem(themeKey)).toBe('auto')
    await setSystemDark(true)
    expect(dashboard.classes()).toContain('dark')

    await router.push({ name: 'Profile' })
    await flushPromises()
    expect(wrapper.get('#dashboard').classes()).toContain('dark')
    expect(wrapper.get('main').text()).toContain(user.email)

    await router.push({ name: 'Landing' })
    await flushPromises()
    expect(wrapper.get('main').element.closest('.dark')).toBeNull()
  })
})
