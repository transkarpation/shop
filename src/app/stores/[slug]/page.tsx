import { notFound } from "next/navigation";

import { ProductCard } from "~/app/_components/product-card";
import { StoreLogo } from "~/app/_components/store-logo";
import { api } from "~/trpc/server";

export default async function StorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const store = await api.store.bySlug({ slug }).catch(() => null);
  if (!store) notFound();

  return (
    <div className="space-y-8">
      <section className="card flex items-center gap-6 p-6">
        <StoreLogo url={store.logoUrl} name={store.name} size={80} />
        <div>
          <h1 className="text-2xl font-bold">{store.name}</h1>
          {store.description && <p className="mt-1 text-neutral-600">{store.description}</p>}
          <p className="mt-2 text-xs text-neutral-500">
            Seller: {store.owner.name} · {store.products.length} {store.products.length === 1 ? "product" : "products"}
          </p>
        </div>
      </section>

      {store.products.length === 0 ? (
        <p className="text-neutral-500">This store has no products yet.</p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {store.products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
