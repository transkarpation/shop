import Link from "next/link";

import { StoreLogo } from "~/app/_components/store-logo";
import { requireSession } from "~/server/auth/require";
import { api } from "~/trpc/server";

export default async function DashboardPage() {
  await requireSession("/dashboard");
  const stores = await api.store.mine();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">My stores</h1>
        <Link href="/dashboard/new" className="btn">+ New store</Link>
      </div>
      {stores.length === 0 ? (
        <div className="card p-8 text-center text-neutral-600">
          You don&apos;t have a store yet.{" "}
          <Link href="/dashboard/new" className="underline">Create your first one</Link>.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {stores.map((s) => (
            <Link key={s.id} href={`/dashboard/${s.slug}`} className="card flex items-center gap-4 p-4 hover:shadow-md">
              <StoreLogo url={s.logoUrl} name={s.name} />
              <div>
                <p className="font-semibold">{s.name}</p>
                <p className="text-sm text-neutral-500">/stores/{s.slug}</p>
                {!s.isActive && <p className="text-xs text-amber-700">Hidden</p>}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
