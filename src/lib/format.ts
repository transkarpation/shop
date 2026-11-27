const uah = new Intl.NumberFormat("uk-UA", {
  style: "currency",
  currency: "UAH",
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
  pending: "Очікує оплати",
  paid: "Оплачено",
  shipped: "Відправлено",
  delivered: "Доставлено",
  cancelled: "Скасовано",
} as const;

export function formatDate(d: Date) {
  return d.toLocaleString("uk-UA", { dateStyle: "medium", timeStyle: "short" });
}

export type OrderStatus = keyof typeof orderStatusLabel;

/** Дозволені переходи статусу замовлення для продавця (спільні для сервера й UI) */
export const sellerTransitions: Record<OrderStatus, OrderStatus[]> = {
  pending: ["paid", "cancelled"],
  paid: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
  cancelled: [],
};
