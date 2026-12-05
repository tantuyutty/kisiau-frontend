import type { InputProps } from '@nuxt/ui'

export const fieldBase =
  'rounded-lg bg-default font-bold leading-6 ring-2 ring-inset ring-default outline-0' +
  ' focus:bg-muted focus-visible:outline-2 focus-visible:outline-black/50 dark:focus-visible:outline-white/50' +
  ' focus-visible:ring-default aria-invalid:ring-error aria-invalid:focus-visible:ring-error' +
  ' aria-invalid:focus-visible:outline-error/50 dark:aria-invalid:focus-visible:outline-error/50' +
  ' transition-all duration-120'

const fieldUi = {
  base: fieldBase,
} satisfies NonNullable<InputProps['ui']>

export const fieldTheme = {
  defaultVariants: { size: 'lg' as const },
  // Apply the branded styles after Nuxt UI's size and focus variants.
  compoundVariants: [{ class: fieldUi }],
}
