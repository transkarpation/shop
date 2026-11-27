"use client";

import Link from "next/link";

import { api } from "~/trpc/react";

export function CartBadge() {
  const { data: count } = api.cart.count.useQuery();
  return (
    <Link href="/cart" className="relative hover:underline">
      Кошик
      {!!count && (
        <span className="ml-1 rounded-full bg-neutral-900 px-2 py-0.5 text-xs text-white">
          {count}
        </span>
      )}
    </Link>
  );
}
