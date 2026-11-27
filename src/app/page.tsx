import Link from "next/link";

import { ProductCard, SearchForm } from "~/app/_components/product-card";
import { api } from "~/trpc/server";

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const products = await api.product.list({ search: q, limit: 48 });

  return (
    <div className="space-y-8">
      <section className="card flex flex-col gap-4 p-8 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Маркетплейс незалежних магазинів</h1>
          <p className="mt-2 text-neutral-600">
            Купуйте в різних продавців в одному кошику — або відкрийте власний магазин за хвилину.
          </p>
        </div>
        <Link href="/dashboard/new" className="btn shrink-0">Відкрити магазин</Link>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold">{q ? `Результати для «${q}»` : "Нові товари"}</h2>
          <SearchForm defaultValue={q} placeholder="Пошук товарів" />
        </div>
        {products.length === 0 ? (
          <p className="text-neutral-500">Товарів поки немає.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
