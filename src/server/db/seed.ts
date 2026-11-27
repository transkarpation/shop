/**
 * Демо-дані: два продавці з магазинами й товарами та один покупець.
 * Запуск: pnpm db:seed  (усі акаунти мають пароль "password123")
 */
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const conn = postgres(url, { max: 1 });
const db = drizzle(conn, { schema });

async function main() {
  const existing = await db.query.users.findFirst();
  if (existing) {
    console.log("База вже містить дані — seed пропущено.");
    return;
  }

  const passwordHash = await bcrypt.hash("password123", 10);
  const [alice, bob] = await db
    .insert(schema.users)
    .values([
      { name: "Аліса", email: "alice@example.com", passwordHash },
      { name: "Богдан", email: "bob@example.com", passwordHash },
      { name: "Покупець", email: "buyer@example.com", passwordHash },
    ])
    .returning();

  const [coffee, craft] = await db
    .insert(schema.stores)
    .values([
      {
        ownerId: alice!.id,
        slug: "coffee-lab",
        name: "Coffee Lab",
        description: "Свіжообсмажена кава спешелті та аксесуари для заварювання.",
      },
      {
        ownerId: bob!.id,
        slug: "wood-craft",
        name: "Wood Craft",
        description: "Речі з дерева ручної роботи.",
      },
    ])
    .returning();

  await db.insert(schema.products).values([
    { storeId: coffee!.id, name: "Ефіопія Іргачеф, 250 г", priceCents: 42000, stock: 30, description: "Квіткові ноти, бергамот, чорний чай." },
    { storeId: coffee!.id, name: "Колумбія Уїла, 250 г", priceCents: 38000, stock: 25, description: "Карамель, червоне яблуко." },
    { storeId: coffee!.id, name: "Пуровер V60", priceCents: 65000, stock: 10 },
    { storeId: craft!.id, name: "Дошка для нарізки (дуб)", priceCents: 89000, stock: 8 },
    { storeId: craft!.id, name: "Підставка для телефону", priceCents: 35000, stock: 15 },
    { storeId: craft!.id, name: "Дерев'яна ложка", priceCents: 15000, stock: 0 },
  ]);

  console.log("Seed готовий. Акаунти: alice@, bob@, buyer@example.com / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => conn.end());
