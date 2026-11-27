import { formatPrice, orderStatusLabel } from "~/lib/format";

const statusColor: Record<keyof typeof orderStatusLabel, string> = {
  pending: "bg-amber-100 text-amber-800",
  paid: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-neutral-200 text-neutral-600",
};

export function StatusBadge({ status }: { status: keyof typeof orderStatusLabel }) {
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusColor[status]}`}>
      {orderStatusLabel[status]}
    </span>
  );
}

export function OrderItems({
  items,
}: {
  items: { id: number; productName: string; quantity: number; unitPriceCents: number }[];
}) {
  return (
    <ul className="space-y-1 text-sm">
      {items.map((i) => (
        <li key={i.id} className="flex justify-between">
          <span>
            {i.productName} × {i.quantity}
          </span>
          <span className="text-neutral-600">{formatPrice(i.unitPriceCents * i.quantity)}</span>
        </li>
      ))}
    </ul>
  );
}
