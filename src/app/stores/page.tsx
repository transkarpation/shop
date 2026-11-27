import Link from "next/link";

import { SearchForm } from "~/app/_components/product-card";
import { StoreLogo } from "~/app/_components/store-logo";
import { api } from "~/trpc/server";

export default async function StoresPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const stores = await api.store.list({ search: q });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Магазини</h1>
        <SearchForm defaultValue={q} placeholder="Пошук магазинів" />
      </div>
      {stores.length === 0 ? (
        <p className="text-neutral-500">Магазинів не знайдено.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {stores.map((s) => (
            <Link key={s.id} href={`/stores/${s.slug}`} className="card flex gap-4 p-4 hover:shadow-md">
              <StoreLogo url={s.logoUrl} name={s.name} />
              <div className="min-w-0">
                <p className="font-semibold">{s.name}</p>
                <p className="line-clamp-2 text-sm text-neutral-600">{s.description}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
