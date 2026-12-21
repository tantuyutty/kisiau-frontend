const buttonBase = " outline-0 transition-[background,outline]";

export const buttonTheme = {
  compoundVariants: [
    { class: { base: `${buttonBase} rounded-xl has-[>svg:only-child]:p-2` } },
    {
      color: "neutral",
      variant: ["outline", "subtle"],
      class: { base: "ring-default focus-visible:ring-default" },
    },
    {
      color: "primary",
      variant: "solid",
      class: {
        base: "border-2 border-neutral/50 bg-primary font-bold text-neutral-900",
      },
    },
    {
      color: "neutral",
      variant: "solid",
      class: {
        base: "",
      },
    },
    {
      color: "neutral",
      variant: "subtle",
      class: {
        base: "bg-muted",
      },
    },
    {
      color: "neutral",
      variant: "ghost",
      class: {
        base: "",
      },
    },
    { variant: "ghost", class: { base: "" } },
    {
      color: "error",
      variant: "solid",
      class: { base: "" },
    },
    {
      color: "error",
      variant: "soft",
      class: { base: "" },
    },
  ],
};
