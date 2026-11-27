"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { formatPrice } from "~/lib/format";
import { api } from "~/trpc/react";

export function CartView() {
  const router = useRouter();
  const utils = api.useUtils();
  const [cart] = api.cart.get.useSuspenseQuery();
  const [shipping, setShipping] = useState({
    shippingName: "",
    shippingPhone: "",
    shippingAddress: "",
  });

  const setQty = api.cart.setQuantity.useMutation({
    onSuccess: () => utils.cart.invalidate(),
  });
  const checkout = api.order.checkout.useMutation({
    onSuccess: async () => {
      await utils.cart.invalidate();
      router.push("/orders?placed=1");
    },
  });

  if (cart.items.length === 0) {
    return (
      <p className="text-neutral-500">
        Кошик порожній. <Link href="/" className="underline">До товарів</Link>
      </p>
    );
  }

  // Групуємо за магазином — так само буде створено замовлення
  const byStore = new Map<number, typeof cart.items>();
  for (const item of cart.items) {
    const list = byStore.get(item.product.store.id) ?? [];
    list.push(item);
    byStore.set(item.product.store.id, list);
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        {[...byStore.values()].map((items) => (
          <section key={items[0]!.product.store.id} className="card divide-y divide-neutral-100">
            <Link href={`/stores/${items[0]!.product.store.slug}`} className="block px-4 py-3 text-sm font-semibold hover:underline">
              {items[0]!.product.store.name}
            </Link>
            {items.map(({ product, quantity }) => (
              <div key={product.id} className="flex items-center gap-4 px-4 py-3">
                <Link href={`/products/${product.id}`} className="flex-1 hover:underline">
                  {product.name}
                </Link>
                <input
                  type="number"
                  min={0}
                  max={product.stock}
                  defaultValue={quantity}
                  className="input w-20"
                  onBlur={(e) => {
                    const q = Number(e.target.value);
                    if (q !== quantity) setQty.mutate({ productId: product.id, quantity: q });
                  }}
                />
                <span className="w-28 text-right font-medium">
                  {formatPrice(product.priceCents * quantity)}
                </span>
                <button
                  className="text-sm text-neutral-400 hover:text-red-600"
                  onClick={() => setQty.mutate({ productId: product.id, quantity: 0 })}
                >
                  ✕
                </button>
              </div>
            ))}
          </section>
        ))}
      </div>

      <form
        className="card h-fit space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          checkout.mutate(shipping);
        }}
      >
        <div className="flex justify-between text-lg font-semibold">
          <span>Разом</span>
          <span>{formatPrice(cart.totalCents)}</span>
        </div>
        {byStore.size > 1 && (
          <p className="text-xs text-neutral-500">
            Буде створено {byStore.size} замовлення — по одному на кожен магазин.
          </p>
        )}
        <div>
          <label className="label">Отримувач</label>
          <input className="input" required value={shipping.shippingName} onChange={(e) => setShipping({ ...shipping, shippingName: e.target.value })} />
        </div>
        <div>
          <label className="label">Телефон</label>
          <input className="input" type="tel" required value={shipping.shippingPhone} onChange={(e) => setShipping({ ...shipping, shippingPhone: e.target.value })} />
        </div>
        <div>
          <label className="label">Адреса доставки</label>
          <textarea className="input" rows={3} required value={shipping.shippingAddress} onChange={(e) => setShipping({ ...shipping, shippingAddress: e.target.value })} />
        </div>
        {checkout.error && <p className="text-sm text-red-600">{checkout.error.message}</p>}
        <button className="btn w-full" disabled={checkout.isPending}>
          {checkout.isPending ? "Оформлюємо…" : "Оформити замовлення"}
        </button>
      </form>
    </div>
  );
}
