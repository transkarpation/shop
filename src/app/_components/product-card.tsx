import Link from "next/link";

import { formatPrice } from "~/lib/format";

export function ProductCard({
  product,
}: {
  product: {
    id: number;
    name: string;
    priceCents: number;
    imageUrl: string | null;
    stock: number;
    store?: { slug: string; name: string };
  };
}) {
  return (
    <Link
      href={`/products/${product.id}`}
      className="card group overflow-hidden transition hover:shadow-md"
    >
      <div className="aspect-square bg-neutral-100">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="h-full w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-4xl text-neutral-300">
            📦
          </div>
        )}
      </div>
      <div className="space-y-1 p-3">
        <p className="line-clamp-2 text-sm font-medium">{product.name}</p>
        {product.store && (
          <p className="text-xs text-neutral-500">{product.store.name}</p>
        )}
        <p className="font-semibold">
          {formatPrice(product.priceCents)}
          {product.stock === 0 && (
            <span className="ml-2 text-xs font-normal text-red-600">немає в наявності</span>
          )}
        </p>
      </div>
    </Link>
  );
}

export function SearchForm({ defaultValue, placeholder }: { defaultValue?: string; placeholder: string }) {
  return (
    <form className="flex gap-2">
      <input name="q" defaultValue={defaultValue} placeholder={placeholder} className="input max-w-sm" />
      <button className="btn-secondary">Шукати</button>
    </form>
  );
}
