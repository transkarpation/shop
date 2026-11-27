"use client";

import Link from "next/link";

import { api } from "~/trpc/react";

export function AddToCart({ productId, disabled }: { productId: number; disabled: boolean }) {
  const utils = api.useUtils();
  const add = api.cart.add.useMutation({
    onSuccess: () => utils.cart.invalidate(),
  });

  return (
    <div className="flex items-center gap-4">
      <button
        className="btn"
        disabled={disabled || add.isPending}
        onClick={() => add.mutate({ productId, quantity: 1 })}
      >
        {add.isPending ? "Додаємо…" : "Додати в кошик"}
      </button>
      {add.isSuccess && (
        <Link href="/cart" className="text-sm underline">
          Додано — перейти в кошик
        </Link>
      )}
      {add.error && <p className="text-sm text-red-600">{add.error.message}</p>}
    </div>
  );
}
