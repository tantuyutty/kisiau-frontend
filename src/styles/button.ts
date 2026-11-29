import type { ButtonProps } from '@nuxt/ui'

const buttonShape =
  'rounded-2xl px-3 py-2 font-bold leading-6 tracking-tighter whitespace-nowrap select-none'
const buttonPress =
  'enabled:active:translate-y-0.5 enabled:active:shadow-none transition-[background-color,outline-color,outline-width,box-shadow,translate] duration-120'

export const buttonUi = {
  base:
    `ks-shadow bg-default text-default ${buttonShape}` +
    ' hover:bg-muted active:bg-muted disabled:bg-muted aria-disabled:bg-muted' +
    ' outline-0 focus-visible:outline-2 focus-visible:outline-black/50 dark:focus-visible:outline-white/50' +
    ` ${buttonPress}`,
} satisfies NonNullable<ButtonProps['ui']>

export const ghostButtonUi = {
  base:
    `shadow-[0_2px_0_var(--ui-border-muted)] ${buttonShape} ${buttonPress}` +
    ' border-2 border-muted active:bg-accented' +
    ' focus-visible:outline-inverted/60 focus-visible:outline-offset-2',
} satisfies NonNullable<ButtonProps['ui']>

export const dangerButtonUi = {
  base:
    `${buttonShape} ${buttonPress}` +
    ' [--ui-error:var(--ui-color-error-800)] dark:[--ui-error:var(--ui-color-error-300)]' +
    ' border-2 border-error/60 shadow-[0_2px_0_var(--ui-error)]' +
    ' focus-visible:outline-error focus-visible:outline-offset-2',
} satisfies NonNullable<ButtonProps['ui']>
