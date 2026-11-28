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
    // The dashboard and toast viewport apply the resolved mode, not <html>.
    onChanged: () => {},
  }),
)

export { provideDashboardColorMode }

export function useDashboardColorMode() {
  const colorMode = injectDashboardColorMode()
  if (!colorMode) throw new Error('Dashboard color mode provider is missing')
  return colorMode
}
