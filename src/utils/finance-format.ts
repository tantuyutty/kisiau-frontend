/// <reference lib="es2023.intl" />

import type { DisplayDecimalPlaces } from "@/api/finance";

const formatters = ([0, 1, 2] as const).map(
  (digits) =>
    new Intl.NumberFormat("en-US", {
      useGrouping: false,
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    }),
);

export function formatAmount(amount: string, digits: DisplayDecimalPlaces = 2): string {
  // Pass the API decimal string directly; Number would lose precision for large balances.
  return formatters[digits]!.format(amount as Intl.StringNumericLiteral);
}
