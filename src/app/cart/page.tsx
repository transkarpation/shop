import { requireSession } from "~/server/auth/require";
import { api, HydrateClient } from "~/trpc/server";
import { CartView } from "./cart-view";

export default async function CartPage() {
  await requireSession("/cart");
  void api.cart.get.prefetch();

  return (
    <HydrateClient>
      <h1 className="mb-6 text-2xl font-bold">Кошик</h1>
      <CartView />
    </HydrateClient>
  );
}
