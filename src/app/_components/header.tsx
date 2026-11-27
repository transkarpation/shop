import Link from "next/link";

import { CartBadge } from "~/app/_components/cart-badge";
import { auth, signOut } from "~/server/auth";

export async function Header() {
  const session = await auth();

  return (
    <header className="border-b border-neutral-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Shop
        </Link>
        <nav className="flex gap-4 text-sm text-neutral-600">
          <Link href="/" className="hover:text-neutral-900">Товари</Link>
          <Link href="/stores" className="hover:text-neutral-900">Магазини</Link>
        </nav>

        <div className="ml-auto flex items-center gap-4 text-sm">
          {session?.user ? (
            <>
              <Link href="/dashboard" className="hover:underline">Мої магазини</Link>
              <Link href="/orders" className="hover:underline">Замовлення</Link>
              <CartBadge />
              <form
                action={async () => {
                  "use server";
                  await signOut({ redirectTo: "/" });
                }}
              >
                <button className="text-neutral-500 hover:text-neutral-900">
                  Вийти ({session.user.name ?? session.user.email})
                </button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="hover:underline">Увійти</Link>
              <Link href="/register" className="btn">Зареєструватися</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
