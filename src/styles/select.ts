import type { SelectProps } from '@nuxt/ui'

export const SelectUi = {
  base:
    'rounded-2xl bg-default ps-3 py-2 font-bold leading-6 ring-1 ring-inset ring-default outline-0' +
    ' hover:bg-default focus:bg-muted focus:outline-2 focus:outline-black/50 dark:focus:outline-white/50' +
    ' focus-visible:outline-2 focus-visible:ring-default aria-invalid:ring-error' +
    ' aria-invalid:focus:outline-error/50 dark:aria-invalid:focus:outline-error/50 aria-invalid:focus-visible:ring-error' +
    ' transition-[background-color,outline-color,outline-width,box-shadow,translate] duration-120',
  content:
    'cursor-default rounded-2xl border-2 border-[color:light-dark(#1a1a1a,var(--ui-border-accented))]' +
    ' bg-[light-dark(#f9f9f9,var(--ui-bg-muted))] p-1 text-default ring-0' +
    ' shadow-[0px_4px_10px_light-dark(#c9c9c9,#0008)]',
  group: 'p-0',
  item:
    'rounded-xl p-2 font-bold before:hidden not-data-disabled:cursor-pointer' +
    ' [&:not([data-disabled]):is(:hover,:focus-visible,[data-highlighted])]:bg-[light-dark(#e7e7e7,var(--ui-bg-accented))]',
} satisfies NonNullable<SelectProps['ui']>
