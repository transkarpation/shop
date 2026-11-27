import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";

import { type Database, type Transaction } from "~/server/db";
import { products, stores } from "~/server/db/schema";

/** Кидає FORBIDDEN/NOT_FOUND, якщо магазин не належить користувачу */
export async function assertStoreOwner(db: Database | Transaction, storeId: number, userId: string) {
  const store = await db.query.stores.findFirst({
    where: eq(stores.id, storeId),
    columns: { id: true, ownerId: true },
  });
  if (!store) throw new TRPCError({ code: "NOT_FOUND", message: "Магазин не знайдено" });
  if (store.ownerId !== userId) throw new TRPCError({ code: "FORBIDDEN" });
  return store;
}

/** Перевіряє, що товар належить магазину користувача */
export async function assertProductOwner(db: Database | Transaction, productId: number, userId: string) {
  const product = await db.query.products.findFirst({
    where: eq(products.id, productId),
    columns: { id: true, storeId: true },
    with: { store: { columns: { ownerId: true } } },
  });
  if (!product) throw new TRPCError({ code: "NOT_FOUND", message: "Товар не знайдено" });
  if (product.store.ownerId !== userId) throw new TRPCError({ code: "FORBIDDEN" });
  return product;
}
