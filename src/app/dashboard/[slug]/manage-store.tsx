"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { OrderItems, StatusBadge } from "~/app/_components/order-parts";
import {
  formatDate,
  formatPrice,
  orderStatusLabel,
  parsePriceToCents,
  sellerTransitions,
} from "~/lib/format";
import { api, type RouterOutputs } from "~/trpc/react";

type Store = RouterOutputs["store"]["manage"];
type Product = Store["products"][number];
export function ManageStore({ initialStore }: { initialStore: Store }) {
  const [tab, setTab] = useState<"products" | "orders" | "settings">("products");
  const { data: store } = api.store.manage.useQuery(
    { slug: initialStore.slug },
    { initialData: initialStore },
  );

  return (
    <div className="space-y-6">
      <nav className="flex gap-2 border-b border-neutral-200">
        {(
          [
            ["products", `Товари (${store.products.length})`],
            ["orders", "Замовлення"],
            ["settings", "Налаштування"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm ${
              tab === key ? "border-neutral-900 font-medium" : "border-transparent text-neutral-500"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "products" && <ProductsTab store={store} />}
      {tab === "orders" && <OrdersTab storeId={store.id} />}
      {tab === "settings" && <SettingsTab store={store} />}
    </div>
  );
}

/* --------------------------------- Товари -------------------------------- */

function ProductsTab({ store }: { store: Store }) {
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  return (
    <div className="space-y-4">
      {editing ? (
        <ProductForm
          storeId={store.id}
          slug={store.slug}
          product={editing === "new" ? undefined : editing}
          onDone={() => setEditing(null)}
        />
      ) : (
        <button className="btn" onClick={() => setEditing("new")}>+ Додати товар</button>
      )}

      <div className="card divide-y divide-neutral-100">
        {store.products.length === 0 && (
          <p className="p-4 text-sm text-neutral-500">Товарів ще немає.</p>
        )}
        {store.products.map((p) => (
          <div key={p.id} className="flex items-center gap-4 px-4 py-3">
            <div className="flex-1">
              <p className="font-medium">
                {p.name}
                {!p.isActive && <span className="ml-2 text-xs text-amber-700">прихований</span>}
              </p>
              <p className="text-sm text-neutral-500">
                {formatPrice(p.priceCents)} · на складі {p.stock}
              </p>
            </div>
            <button className="btn-secondary" onClick={() => setEditing(p)}>Редагувати</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProductForm({
  storeId,
  slug,
  product,
  onDone,
}: {
  storeId: number;
  slug: string;
  product?: Product;
  onDone: () => void;
}) {
  const utils = api.useUtils();
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product ? (product.priceCents / 100).toFixed(2) : "",
    stock: String(product?.stock ?? 1),
    imageUrl: product?.imageUrl ?? "",
    isActive: product?.isActive ?? true,
  });

  const onSuccess = async () => {
    await utils.store.manage.invalidate({ slug });
    onDone();
  };
  const create = api.product.create.useMutation({ onSuccess });
  const update = api.product.update.useMutation({ onSuccess });
  const remove = api.product.delete.useMutation({ onSuccess });
  const pending = create.isPending || update.isPending || remove.isPending;
  const error = create.error ?? update.error ?? remove.error;

  return (
    <form
      className="card grid gap-4 p-6 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        const data = {
          name: form.name,
          description: form.description,
          priceCents: parsePriceToCents(form.price),
          stock: Number(form.stock),
          imageUrl: form.imageUrl,
          isActive: form.isActive,
        };
        if (product) update.mutate({ id: product.id, ...data });
        else create.mutate({ storeId, ...data });
      }}
    >
      <h3 className="font-semibold sm:col-span-2">{product ? "Редагування товару" : "Новий товар"}</h3>
      <div className="sm:col-span-2">
        <label className="label">Назва</label>
        <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <label className="label">Ціна, ₴</label>
        <input className="input" required inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
      </div>
      <div>
        <label className="label">Кількість на складі</label>
        <input className="input" type="number" min={0} required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
      </div>
      <div className="sm:col-span-2">
        <label className="label">URL зображення</label>
        <input className="input" type="url" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} />
      </div>
      <div className="sm:col-span-2">
        <label className="label">Опис</label>
        <textarea className="input" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
        Показувати на вітрині
      </label>
      {error && <p className="text-sm text-red-600 sm:col-span-2">{error.message}</p>}
      <div className="flex gap-2 sm:col-span-2">
        <button className="btn" disabled={pending}>Зберегти</button>
        <button type="button" className="btn-secondary" onClick={onDone}>Скасувати</button>
        {product && (
          <button
            type="button"
            className="ml-auto text-sm text-red-600 hover:underline"
            disabled={pending}
            onClick={() => {
              if (confirm("Видалити товар?")) remove.mutate({ id: product.id });
            }}
          >
            Видалити
          </button>
        )}
      </div>
    </form>
  );
}

/* ------------------------------- Замовлення ------------------------------ */

function OrdersTab({ storeId }: { storeId: number }) {
  const utils = api.useUtils();
  const { data: orders, isLoading } = api.order.forStore.useQuery({ storeId });
  const updateStatus = api.order.updateStatus.useMutation({
    onSuccess: () => Promise.all([utils.order.forStore.invalidate({ storeId }), utils.store.manage.invalidate()]),
  });

  if (isLoading) return <p className="text-sm text-neutral-500">Завантаження…</p>;
  if (!orders?.length) return <p className="text-sm text-neutral-500">Замовлень ще немає.</p>;

  return (
    <div className="space-y-4">
      {updateStatus.error && <p className="text-sm text-red-600">{updateStatus.error.message}</p>}
      {orders.map((o) => (
        <article key={o.id} className="card p-4">
          <header className="mb-3 flex flex-wrap items-center gap-3">
            <span className="font-semibold">№{o.id}</span>
            <span className="text-sm text-neutral-500">{formatDate(o.createdAt)}</span>
            <StatusBadge status={o.status} />
            <span className="ml-auto font-semibold">{formatPrice(o.totalCents)}</span>
          </header>
          <OrderItems items={o.items} />
          <div className="mt-3 border-t border-neutral-100 pt-3 text-sm text-neutral-600">
            <p>{o.shippingName} · {o.shippingPhone} · {o.buyer.email}</p>
            <p>{o.shippingAddress}</p>
          </div>
          {sellerTransitions[o.status].length > 0 && (
            <div className="mt-3 flex gap-2">
              {sellerTransitions[o.status].map((s) => (
                <button
                  key={s}
                  className={s === "cancelled" ? "btn-secondary" : "btn"}
                  disabled={updateStatus.isPending}
                  onClick={() => updateStatus.mutate({ orderId: o.id, status: s })}
                >
                  → {orderStatusLabel[s]}
                </button>
              ))}
            </div>
          )}
        </article>
      ))}
    </div>
  );
}

/* ------------------------------ Налаштування ----------------------------- */

function SettingsTab({ store }: { store: Store }) {
  const router = useRouter();
  const utils = api.useUtils();
  const [form, setForm] = useState({
    name: store.name,
    description: store.description ?? "",
    logoUrl: store.logoUrl ?? "",
    isActive: store.isActive,
  });
  const update = api.store.update.useMutation({
    onSuccess: async () => {
      await utils.store.invalidate();
      router.refresh();
    },
  });

  return (
    <form
      className="card max-w-lg space-y-4 p-6"
      onSubmit={(e) => {
        e.preventDefault();
        update.mutate({ id: store.id, ...form });
      }}
    >
      <div>
        <label className="label">Назва</label>
        <input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      </div>
      <div>
        <label className="label">Опис</label>
        <textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
      </div>
      <div>
        <label className="label">URL логотипу</label>
        <input className="input" type="url" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
        Магазин видимий для покупців
      </label>
      {update.error && <p className="text-sm text-red-600">{update.error.message}</p>}
      {update.isSuccess && <p className="text-sm text-green-700">Збережено</p>}
      <button className="btn" disabled={update.isPending}>Зберегти</button>
    </form>
  );
}
