import type { InputProps } from '@nuxt/ui'

const fieldUi = {
  base:
    'rounded-2xl bg-default font-bold leading-6 ring-1 ring-inset ring-default outline-0' +
    ' focus:bg-muted focus:outline-2 focus:outline-black/25 dark:focus:outline-white/25' +
    ' focus-visible:outline-2 focus-visible:ring-default aria-invalid:ring-error' +
    ' aria-invalid:focus:outline-error/50 dark:aria-invalid:focus:outline-error/50 aria-invalid:focus-visible:ring-error' +
    ' transition-[background-color,outline-color,outline-width,box-shadow,translate] duration-120',
} satisfies NonNullable<InputProps['ui']>

export const fieldTheme = {
  defaultVariants: { size: 'lg' as const },
  // Apply the branded styles after Nuxt UI's size and focus variants.
  compoundVariants: [{ class: fieldUi }],
}
