import type { ButtonProps } from '@nuxt/ui'

export const buttonUi = {
  base: 'ks-btn',
} satisfies NonNullable<ButtonProps['ui']>

export const ghostButtonUi = {
  base: 'ks-btn ks-btn-ghost',
} satisfies NonNullable<ButtonProps['ui']>

export const dangerButtonUi = {
  base: 'ks-btn ks-btn-danger',
} satisfies NonNullable<ButtonProps['ui']>
