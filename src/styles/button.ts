import type { ButtonProps } from '@nuxt/ui'

export const buttonUi = {
  base:
    'ks-shadow rounded-2xl bg-default px-3 py-2 font-bold leading-6 tracking-tighter whitespace-nowrap text-default select-none' +
    ' hover:bg-muted active:bg-muted disabled:bg-muted aria-disabled:bg-muted' +
    ' outline-0 focus-visible:outline-2 focus-visible:outline-black/50 dark:focus-visible:outline-white/50' +
    ' enabled:active:translate-y-0.5 enabled:active:shadow-none' +
    ' transition-[background-color,outline-color,outline-width,box-shadow,translate] duration-120',
} satisfies NonNullable<ButtonProps['ui']>
