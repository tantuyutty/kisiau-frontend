import type { ButtonProps } from '@nuxt/ui'

const buttonClass = 'ks-btn rounded-lg'

export const buttonUi = {
  base: buttonClass,
} satisfies NonNullable<ButtonProps['ui']>

export const ghostButtonUi = {
  base: `${buttonClass} ks-btn-ghost`,
} satisfies NonNullable<ButtonProps['ui']>

export const dangerButtonUi = {
  base: `${buttonClass} ks-btn-danger`,
} satisfies NonNullable<ButtonProps['ui']>
