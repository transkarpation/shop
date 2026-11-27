import Link from "next/link";

import { OrderItems, StatusBadge } from "~/app/_components/order-parts";
import { formatDate, formatPrice } from "~/lib/format";
import { requireSession } from "~/server/auth/require";
import { api } from "~/trpc/server";
import { CancelOrderButton } from "./cancel-button";

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ placed?: string }>;
}) {
  await requireSession("/orders");
  const [{ placed }, orders] = await Promise.all([searchParams, api.order.mine()]);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Мої замовлення</h1>
      {placed && (
        <p className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          Дякуємо! Замовлення оформлено — продавець побачить його у своєму кабінеті.
        </p>
      )}
      {orders.length === 0 && <p className="text-neutral-500">Замовлень ще немає.</p>}
      {orders.map((o) => (
        <article key={o.id} className="card p-4">
          <header className="mb-3 flex flex-wrap items-center gap-3">
            <span className="font-semibold">№{o.id}</span>
            <Link href={`/stores/${o.store.slug}`} className="text-sm hover:underline">{o.store.name}</Link>
            <span className="text-sm text-neutral-500">{formatDate(o.createdAt)}</span>
            <StatusBadge status={o.status} />
            <span className="ml-auto font-semibold">{formatPrice(o.totalCents)}</span>
          </header>
          <OrderItems items={o.items} />
          {o.status === "pending" && (
            <div className="mt-3">
              <CancelOrderButton orderId={o.id} />
            </div>
          )}
        </article>
      ))}
    </div>
  );
}
