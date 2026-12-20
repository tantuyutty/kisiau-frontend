const buttonBase = ' outline-0 transition-[background,outline]'

export const buttonTheme = {
  compoundVariants: [
    { class: { base: `${buttonBase} rounded-lg` } },
    {
      color: 'neutral',
      variant: ['outline', 'subtle'],
      class: { base: 'ring-default focus-visible:ring-default' },
    },
    {
      color: 'primary',
      variant: 'solid',
      class: {
        base: 'border-2 border-neutral/50 shadow-xl p-2 bg-primary font-bold text-neutral-900',
      },
    },
    {
      color: 'neutral',
      variant: 'solid',
      class: {
        base: 'border-2 border-neutral/50 shadow-xl p-2 bg-inverted font-bold text-neutral-900',
      },
    },
    {
      color: 'neutral',
      variant: 'subtle',
      class: {
        base: 'shadow-xl p-2 bg-muted',
      },
    },
    { variant: 'ghost', class: { base: 'p-2' } },
    {
      color: 'error',
      variant: 'soft',
      class: { base: 'border-2 border-transparent p-2' },
    },
    {
      color: 'error',
      variant: 'solid',
      class: { base: 'border-2 border-error/50 p-2' },
    },
  ],
}
