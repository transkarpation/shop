"use client";

import { useRouter } from "next/navigation";

import { api } from "~/trpc/react";

export function CancelOrderButton({ orderId }: { orderId: number }) {
  const router = useRouter();
  const cancel = api.order.cancel.useMutation({ onSuccess: () => router.refresh() });
  return (
    <button
      className="btn-secondary"
      disabled={cancel.isPending}
      onClick={() => {
        if (confirm("Скасувати замовлення?")) cancel.mutate({ orderId });
      }}
    >
      Скасувати
    </button>
  );
}
