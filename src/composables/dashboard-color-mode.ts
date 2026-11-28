import {
  createInjectionState,
  useColorMode,
  useLocalStorage,
  type BasicColorSchema,
} from '@vueuse/core'

const [provideDashboardColorMode, injectDashboardColorMode] = createInjectionState(() =>
  useColorMode({
    storageRef: useLocalStorage<BasicColorSchema>('kisiau-dashboard-theme', 'auto', {
      serializer: {
        read: (value) => (value === 'light' || value === 'dark' ? value : 'auto'),
        write: (value) => value,
      },
    }),
    // App binds the resolved mode to the dashboard route, not to <html>.
    onChanged: () => {},
  }),
)

export { provideDashboardColorMode }

export function useDashboardColorMode() {
  const colorMode = injectDashboardColorMode()
  if (!colorMode) throw new Error('Dashboard color mode provider is missing')
  return colorMode
}
