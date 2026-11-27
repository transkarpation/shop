const uah = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "UAH",
  currencyDisplay: "narrowSymbol",
});

export function formatPrice(cents: number) {
  return uah.format(cents / 100);
}

/** "199.90" → 19990 */
export function parsePriceToCents(value: string) {
  const n = Number(value.replace(",", "."));
  return Number.isFinite(n) ? Math.round(n * 100) : NaN;
}

export const orderStatusLabel = {
  pending: "Awaiting payment",
  paid: "Paid",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
} as const;

export function formatDate(d: Date) {
  return d.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
}

export type OrderStatus = keyof typeof orderStatusLabel;

/** Order status transitions allowed for sellers (shared by server and UI) */
export const sellerTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
