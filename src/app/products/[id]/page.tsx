import Link from "next/link";
import { notFound } from "next/navigation";

import { formatPrice } from "~/lib/format";
import { auth } from "~/server/auth";
import { api } from "~/trpc/server";
import { AddToCart } from "./add-to-cart";

export default async function ProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const productId = Number(id);
  if (!Number.isInteger(productId)) notFound();

  const [product, session] = await Promise.all([
    api.product.byId({ id: productId }).catch(() => null),
    auth(),
  ]);
  if (!product) notFound();

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="card aspect-square overflow-hidden bg-neutral-100">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-8xl text-neutral-300">📦</div>
        )}
      </div>

      <div className="space-y-4">
        <Link href={`/stores/${product.store.slug}`} className="text-sm text-neutral-500 hover:underline">
          {product.store.name}
        </Link>
        <h1 className="text-3xl font-bold">{product.name}</h1>
        <p className="text-2xl font-semibold">{formatPrice(product.priceCents)}</p>
        <p className="text-sm text-neutral-600">
          {product.stock > 0 ? `В наявності: ${product.stock} шт.` : "Немає в наявності"}
        </p>

        {session?.user ? (
          <AddToCart productId={product.id} disabled={product.stock === 0} />
        ) : (
          <Link href={`/login?callbackUrl=/products/${product.id}`} className="btn">
            Увійдіть, щоб купити
          </Link>
        )}

        {product.description && (
          <div className="whitespace-pre-line border-t border-neutral-200 pt-4 text-neutral-700">
            {product.description}
          </div>
        )}
      </div>
    </div>
  );
}
