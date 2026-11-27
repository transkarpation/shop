/**
 * Demo data: sellers with stores and products, buyers with orders and a cart.
 *
 *   pnpm db:seed    — fills an empty database (skips if data already exists)
 *   pnpm db:reset   — truncates all tables and seeds again
 *
 * All accounts use DEMO_PASSWORD ("password123").
 * The data is deterministic: every run produces the same result.
 */
import bcrypt from "bcryptjs";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";

import { DEMO_ACCOUNTS, DEMO_PASSWORD, type DemoAccountKey } from "./demo-accounts";
import * as schema from "./schema";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");

const reset = process.argv.includes("--reset");
const conn = postgres(url, { max: 1, onnotice: () => undefined });
const db = drizzle(conn, { schema });

/* ------------------------------------------------------------------ */
/* Data                                                                */
/* ------------------------------------------------------------------ */

type SeedProduct = { name: string; price: number; stock: number; description?: string };

const STORES: {
  owner: DemoAccountKey;
  slug: string;
  name: string;
  description: string;
  products: SeedProduct[];
}[] = [
  {
    owner: "alice",
    slug: "coffee-lab",
    name: "Coffee Lab",
    description: "Freshly roasted specialty coffee and everything for brewing at home.",
    products: [
      { name: "Ethiopia Yirgacheffe, 250 g", price: 420, stock: 30, description: "Floral notes, bergamot, black tea. Filter roast." },
      { name: "Colombia Huila, 250 g", price: 380, stock: 25, description: "Caramel, red apple, milk chocolate." },
      { name: "Kenya AA, 250 g", price: 495, stock: 12, description: "Blackcurrant, grapefruit, bright acidity." },
      { name: "Brazil Cerrado, 1 kg", price: 1150, stock: 8, description: "Nuts, cocoa. Espresso roast." },
      { name: "Hario V60 pour-over dripper", price: 650, stock: 10 },
      { name: "Hand coffee grinder", price: 1890, stock: 5, description: "Ceramic burrs, 40 grind settings." },
      { name: "Gooseneck kettle, 0.8 L", price: 1450, stock: 4 },
      { name: "V60 paper filters, 100 pcs", price: 220, stock: 0 },
    ],
  },
  {
    owner: "alice",
    slug: "tea-house",
    name: "Tea House",
    description: "Loose-leaf tea from China, Japan and India.",
    products: [
      { name: "Da Hong Pao, 50 g", price: 360, stock: 20, description: "Dark-roasted oolong with a nutty flavor." },
      { name: "Sencha, 100 g", price: 290, stock: 18 },
      { name: "Darjeeling first flush, 50 g", price: 410, stock: 9 },
      { name: "Shou pu-erh, 100 g", price: 320, stock: 14 },
      { name: "Porcelain gaiwan", price: 540, stock: 6 },
    ],
  },
  {
    owner: "bob",
    slug: "wood-craft",
    name: "Wood Craft",
    description: "Handmade wooden goods for the kitchen, home and gifts.",
    products: [
      { name: "Oak cutting board", price: 890, stock: 8, description: "Solid oak, finished with food-safe oil. 40×25 cm." },
      { name: "Walnut serving board", price: 1250, stock: 5 },
      { name: "Phone stand", price: 350, stock: 15 },
      { name: "Wooden spoon", price: 150, stock: 0 },
      { name: "Desk organizer", price: 760, stock: 7 },
      { name: "Log-slice wall clock", price: 1690, stock: 3 },
    ],
  },
  {
    owner: "olena",
    slug: "clay-studio",
    name: "Clay Studio",
    description: "Handmade ceramics: mugs, plates and vases. Every piece is one of a kind.",
    products: [
      { name: "Morning mug, 300 ml", price: 480, stock: 12 },
      { name: "Plate set, 4 pcs", price: 2100, stock: 3, description: "Sea-green glaze, dishwasher safe." },
      { name: "Steppe vase", price: 1350, stock: 4 },
      { name: "Salad bowl", price: 890, stock: 6 },
      { name: "Trinket dish", price: 290, stock: 20 },
      { name: "Jug, 1 L", price: 1150, stock: 2 },
    ],
  },
  {
    owner: "taras",
    slug: "bike-dock",
    name: "Bike Dock",
    description: "Accessories and parts for city bikes.",
    products: [
      { name: "U-lock", price: 1290, stock: 10 },
      { name: "USB front light, 800 lm", price: 990, stock: 14 },
      { name: "Rear blinker light", price: 390, stock: 25 },
      { name: "Hand pump with gauge", price: 720, stock: 9 },
      { name: "Inner tube 28\"", price: 210, stock: 40 },
      { name: "16-function multitool", price: 650, stock: 11 },
      { name: "Bottle cage", price: 240, stock: 0 },
    ],
  },
];

const BUYERS: DemoAccountKey[] = ["buyer", "maria", "ivan"];

const ADDRESSES: Record<string, { phone: string; address: string }> = {
  buyer: { phone: "+380501112233", address: "1 Khreshchatyk St, apt 5, Kyiv" },
  maria: { phone: "+380672223344", address: "10 Rynok Square, Lviv" },
  ivan: { phone: "+380933334455", address: "Nova Poshta branch #12, 7 Derybasivska St, Odesa" },
};

/* ------------------------------------------------------------------ */
/* Generation                                                          */
/* ------------------------------------------------------------------ */

/** Deterministic PRNG (mulberry32) so the seed always produces the same data */
function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = rng(42);
const pick = <T>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)]!;
const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

const image = (seed: string) => `https://picsum.photos/seed/${seed}/600/600`;

async function main() {
  if (reset) {
    await db.execute(sql`
      TRUNCATE "order_item", "order", "cart_item", "product", "store",
               "session", "account", "verification_token", "user"
      RESTART IDENTITY CASCADE
    `);
    console.log("Database cleared.");
  } else if (await db.query.users.findFirst()) {
    console.log("Database already has data, skipping seed. To re-seed: pnpm db:reset");
    return;
  }

  await db.transaction(async (tx) => {
    // Users
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const users = await tx
      .insert(schema.users)
      .values(DEMO_ACCOUNTS.map((a) => ({ name: a.name, email: a.email, passwordHash })))
      .returning();
    const userId = Object.fromEntries(
      DEMO_ACCOUNTS.map((a) => [a.key, users.find((u) => u.email === a.email)!.id]),
    ) as Record<DemoAccountKey, string>;

    // Stores and products
    const allProducts: (typeof schema.products.$inferSelect)[] = [];
    const productsByStore = new Map<string, (typeof schema.products.$inferSelect)[]>();
    for (const s of STORES) {
      const [store] = await tx
        .insert(schema.stores)
        .values({
          ownerId: userId[s.owner],
          slug: s.slug,
          name: s.name,
          description: s.description,
          logoUrl: image(`${s.slug}-logo`),
        })
        .returning();

      const inserted = await tx
        .insert(schema.products)
        .values(
          s.products.map((p, i) => ({
            storeId: store!.id,
            name: p.name,
            description: p.description,
            priceCents: p.price * 100,
            stock: p.stock,
            imageUrl: image(`${s.slug}-${i}`),
          })),
        )
        .returning();
      allProducts.push(...inserted);
      productsByStore.set(s.slug, inserted);
    }

    // Orders: each buyer gets several orders in various statuses over the last month
    const statuses = ["delivered", "delivered", "shipped", "paid", "pending", "cancelled"] as const;
    const stock = new Map(allProducts.map((p) => [p.id, p.stock]));
    let orderCount = 0;

    for (const buyer of BUYERS) {
      const nOrders = buyer === "buyer" ? 5 : int(3, 4);
      for (let n = 0; n < nOrders; n++) {
        const store = pick(STORES);
        const storeProducts = productsByStore
          .get(store.slug)!
          .filter((p) => stock.get(p.id)! > 0);
        if (storeProducts.length === 0) continue;

        const chosen = [...new Set(Array.from({ length: int(1, 3) }, () => pick(storeProducts)))];
        const items = chosen.map((p) => ({
          product: p,
          quantity: Math.min(int(1, 2), stock.get(p.id)!),
        }));
        const status = pick(statuses);
        const createdAt = new Date(Date.now() - int(1, 30) * 86_400_000 - int(0, 86_399) * 1000);

        const [order] = await tx
          .insert(schema.orders)
          .values({
            buyerId: userId[buyer],
            storeId: chosen[0]!.storeId,
            status,
            totalCents: items.reduce((s, i) => s + i.product.priceCents * i.quantity, 0),
            shippingName: DEMO_ACCOUNTS.find((a) => a.key === buyer)!.name,
            shippingPhone: ADDRESSES[buyer]!.phone,
            shippingAddress: ADDRESSES[buyer]!.address,
            createdAt,
          })
          .returning();

        await tx.insert(schema.orderItems).values(
          items.map((i) => ({
            orderId: order!.id,
            productId: i.product.id,
            productName: i.product.name,
            unitPriceCents: i.product.priceCents,
            quantity: i.quantity,
          })),
        );

        // Cancelled orders return their items, so only decrement stock for the rest
        if (status !== "cancelled") {
          for (const i of items) stock.set(i.product.id, stock.get(i.product.id)! - i.quantity);
        }
        orderCount++;
      }
    }

    for (const [id, value] of stock) {
      await tx
        .update(schema.products)
        .set({ stock: value })
        .where(eq(schema.products.id, id));
    }

    // Main buyer's cart spans three stores to demonstrate order splitting
    const cartPicks = [
      allProducts.find((p) => p.name.startsWith("Kenya"))!,
      allProducts.find((p) => p.name.startsWith("Morning mug"))!,
      allProducts.find((p) => p.name.startsWith("USB front light"))!,
    ];
    await tx.insert(schema.cartItems).values(
      cartPicks.map((p) => ({ userId: userId.buyer, productId: p.id, quantity: 1 })),
    );

    console.log(
      `Seed done: ${users.length} users, ${STORES.length} stores, ` +
        `${allProducts.length} products, ${orderCount} orders.`,
    );
  });

  console.log(`\nDemo accounts (password "${DEMO_PASSWORD}"):`);
  for (const a of DEMO_ACCOUNTS) {
    console.log(`  ${a.role === "seller" ? "seller" : "buyer "}  ${a.email.padEnd(20)} ${a.note}`);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => conn.end());
