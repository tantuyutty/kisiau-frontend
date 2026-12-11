import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const routes = [
  {
    path: '/',
    component: () => import('@/layouts/BaseLayout.vue'),
    children: [
      {
        path: '',
        name: 'Landing',
        component: () => import('@/views/LandingView.vue'),
        meta: { requiresAuth: false },
      },
    ],
  },
  {
    path: '/login',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'Login',
        component: () => import('@/views/auth/LoginView.vue'),
      },
    ],
  },
  {
    path: '/register',
    component: () => import('@/layouts/AuthLayout.vue'),
    children: [
      {
        path: '',
        name: 'Register',
        component: () => import('@/views/auth/RegisterView.vue'),
      },
    ],
  },
  {
    path: '/dashboard',
    component: () => import('@/layouts/DashboardLayout.vue'),
    meta: { requiresAuth: true },
    redirect: { name: 'Overview' },
    children: [
      {
        path: 'overview',
        name: 'Overview',
        component: () => import('@/views/OverviewView.vue'),
      },
      {
        path: 'profile',
        name: 'Profile',
        meta: { breadcrumb: '個人資料' },
        component: () => import('@/views/ProfileView.vue'),
      },
      {
        path: 'accounts',
        name: 'Accounts',
        meta: { breadcrumb: '帳戶' },
        component: () => import('@/views/AccountsView.vue'),
      },
      {
        path: 'accounts/:id',
        name: 'AccountDetails',
        meta: { breadcrumb: '帳戶明細' },
        component: () => import('@/views/AccountDetailsView.vue'),
      },
      {
        path: 'transactions',
        name: 'Transactions',
        meta: { breadcrumb: '交易' },
        component: () => import('@/views/TransactionsView.vue'),
      },
      {
        path: 'settings',
        name: 'Settings',
        meta: { breadcrumb: '設定' },
        component: () => import('@/views/SettingsView.vue'),
      },
    ],
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'NotFound',
    component: () => import('@/views/NotFoundView.vue'),
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: routes,
})

router.beforeEach(async (to, from) => {
  // Restore the cookie-backed session on initial navigation, even on public pages.
  if (!to.meta.requiresAuth && from !== START_LOCATION) return

  const auth = useAuthStore()

  try {
    const user = await auth.refreshUser()
    if (!to.meta.requiresAuth || user) return
  } catch (error) {
    if (!to.meta.requiresAuth) {
      console.error('無法恢復登入狀態，請稍後再試。', error)
      return
    }
    return {
      name: 'Login',
      query: { redirect: to.fullPath, session_error: '1' },
    }
  }

  return { name: 'Login', query: { redirect: to.fullPath } }
})

export default router
