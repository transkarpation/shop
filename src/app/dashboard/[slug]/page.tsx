import Link from "next/link";
import { notFound } from "next/navigation";

import { requireSession } from "~/server/auth/require";
import { api, HydrateClient } from "~/trpc/server";
import { ManageStore } from "./manage-store";

export default async function ManageStorePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  await requireSession(`/dashboard/${slug}`);

  const store = await api.store.manage({ slug }).catch(() => null);
  if (!store) notFound();
  void api.order.forStore.prefetch({ storeId: store.id });

  return (
    <HydrateClient>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-bold">{store.name}</h1>
        <Link href={`/stores/${store.slug}`} className="text-sm underline">
          Відкрити вітрину →
        </Link>
      </div>
      <ManageStore initialStore={store} />
    </HydrateClient>
  );
}
