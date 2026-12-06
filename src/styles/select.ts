import type { SelectProps } from '@nuxt/ui'
import { fieldBase } from './field.ts'

export const SelectUi = {
  base: `${fieldBase} ps-3 py-2 hover:bg-default`,
  content:
    'min-w-fit cursor-default rounded-lg border-2 border-default' +
    ' bg-[light-dark(#f9f9f9,var(--ui-bg-muted))] text-default ring-0' +
    ' shadow-[0px_4px_8px_light-dark(#c9c9c9,#0008)]',
  group: 'p-0',
  item:
    'rounded-sm p-2 font-bold before:hidden not-disabled:not-data-disabled:cursor-pointer' +
    ' [&:not(:disabled,[data-disabled]):is(:hover,:focus-visible,[data-highlighted])]:bg-[light-dark(#e7e7e7,var(--ui-bg-accented))]',
  viewport: 'scrollbar-thin p-1',
} satisfies NonNullable<SelectProps['ui']>
