import { relations, sql } from "drizzle-orm";
import {
  check,
  index,
  pgEnum,
  pgTable,
  primaryKey,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type { AdapterAccount } from "next-auth/adapters";

/* ------------------------------------------------------------------ */
/* Auth (tables expected by @auth/drizzle-adapter)                     */
/* ------------------------------------------------------------------ */

export const users = pgTable(
  "user",
  (d) => ({
    id: d
      .varchar({ length: 255 })
      .notNull()
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    name: d.varchar({ length: 255 }),
    email: d.varchar({ length: 255 }).notNull(),
    emailVerified: d.timestamp({ mode: "date", withTimezone: true }),
    image: d.varchar({ length: 255 }),
    /** null for users who only sign in via OAuth */
    passwordHash: d.varchar({ length: 255 }),
    createdAt: d
      .timestamp({ withTimezone: true })
      .defaultNow()
      .notNull(),
  }),
  (t) => [uniqueIndex("user_email_idx").on(t.email)],
);

export const accounts = pgTable(
  "account",
  (d) => ({
    userId: d
      .varchar({ length: 255 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: d.varchar({ length: 255 }).$type<AdapterAccount["type"]>().notNull(),
    provider: d.varchar({ length: 255 }).notNull(),
    providerAccountId: d.varchar({ length: 255 }).notNull(),
    refresh_token: d.text(),
    access_token: d.text(),
    expires_at: d.integer(),
    token_type: d.varchar({ length: 255 }),
    scope: d.varchar({ length: 255 }),
    id_token: d.text(),
    session_state: d.varchar({ length: 255 }),
  }),
  (t) => [
    primaryKey({ columns: [t.provider, t.providerAccountId] }),
    index("account_user_id_idx").on(t.userId),
  ],
);

export const sessions = pgTable(
  "session",
  (d) => ({
    sessionToken: d.varchar({ length: 255 }).notNull().primaryKey(),
    userId: d
      .varchar({ length: 255 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    expires: d.timestamp({ mode: "date", withTimezone: true }).notNull(),
  }),
  (t) => [index("session_user_id_idx").on(t.userId)],
);

export const verificationTokens = pgTable(
  "verification_token",
  (d) => ({
    identifier: d.varchar({ length: 255 }).notNull(),
    token: d.varchar({ length: 255 }).notNull(),
    expires: d.timestamp({ mode: "date", withTimezone: true }).notNull(),
  }),
  (t) => [primaryKey({ columns: [t.identifier, t.token] })],
);

/* ------------------------------------------------------------------ */
/* Marketplace                                                         */
/* ------------------------------------------------------------------ */

export const stores = pgTable(
  "store",
  (d) => ({
    id: d.integer().primaryKey().generatedByDefaultAsIdentity(),
    ownerId: d
      .varchar({ length: 255 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    slug: d.varchar({ length: 64 }).notNull(),
    name: d.varchar({ length: 120 }).notNull(),
    description: d.text(),
    logoUrl: d.varchar({ length: 1024 }),
    isActive: d.boolean().default(true).notNull(),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: d
      .timestamp({ withTimezone: true })
      .$onUpdate(() => new Date()),
  }),
  (t) => [
    uniqueIndex("store_slug_idx").on(t.slug),
    index("store_owner_idx").on(t.ownerId),
  ],
);

export const products = pgTable(
  "product",
  (d) => ({
    id: d.integer().primaryKey().generatedByDefaultAsIdentity(),
    storeId: d
      .integer()
      .notNull()
      .references(() => stores.id, { onDelete: "cascade" }),
    name: d.varchar({ length: 200 }).notNull(),
    description: d.text(),
    /** Price in kopecks (minor units) to avoid floating-point errors */
    priceCents: d.integer().notNull(),
    stock: d.integer().default(0).notNull(),
    imageUrl: d.varchar({ length: 1024 }),
    isActive: d.boolean().default(true).notNull(),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: d
      .timestamp({ withTimezone: true })
      .$onUpdate(() => new Date()),
  }),
  (t) => [
    index("product_store_idx").on(t.storeId),
    index("product_name_idx").on(t.name),
    check("product_price_non_negative", sql`${t.priceCents} >= 0`),
    check("product_stock_non_negative", sql`${t.stock} >= 0`),
  ],
);

export const cartItems = pgTable(
  "cart_item",
  (d) => ({
    userId: d
      .varchar({ length: 255 })
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    productId: d
      .integer()
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    quantity: d.integer().notNull(),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
  }),
  (t) => [
    primaryKey({ columns: [t.userId, t.productId] }),
    check("cart_item_quantity_positive", sql`${t.quantity} > 0`),
  ],
);

export const orderStatus = pgEnum("order_status", [
  "pending",
  "paid",
  "shipped",
  "delivered",
  "cancelled",
]);

/** One order = one store. A cart with items from several stores is split into several orders. */
export const orders = pgTable(
  "order",
  (d) => ({
    id: d.integer().primaryKey().generatedByDefaultAsIdentity(),
    buyerId: d
      .varchar({ length: 255 })
      .notNull()
      .references(() => users.id),
    storeId: d
      .integer()
      .notNull()
      .references(() => stores.id),
    status: orderStatus().default("pending").notNull(),
    totalCents: d.integer().notNull(),
    shippingName: d.varchar({ length: 200 }).notNull(),
    shippingPhone: d.varchar({ length: 32 }).notNull(),
    shippingAddress: d.text().notNull(),
    createdAt: d.timestamp({ withTimezone: true }).defaultNow().notNull(),
    updatedAt: d
      .timestamp({ withTimezone: true })
      .$onUpdate(() => new Date()),
  }),
  (t) => [
    index("order_buyer_idx").on(t.buyerId),
    index("order_store_idx").on(t.storeId),
  ],
);

export const orderItems = pgTable(
  "order_item",
  (d) => ({
    id: d.integer().primaryKey().generatedByDefaultAsIdentity(),
    orderId: d
      .integer()
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: d
      .integer()
      .references(() => products.id, { onDelete: "set null" }),
    /** Snapshot of name and price at purchase time */
    productName: d.varchar({ length: 200 }).notNull(),
    unitPriceCents: d.integer().notNull(),
    quantity: d.integer().notNull(),
  }),
  (t) => [index("order_item_order_idx").on(t.orderId)],
);

/* ------------------------------------------------------------------ */
/* Relations                                                           */
/* ------------------------------------------------------------------ */

export const usersRelations = relations(users, ({ many }) => ({
  accounts: many(accounts),
  stores: many(stores),
  orders: many(orders),
  cartItems: many(cartItems),
}));

export const accountsRelations = relations(accounts, ({ one }) => ({
  user: one(users, { fields: [accounts.userId], references: [users.id] }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, { fields: [sessions.userId], references: [users.id] }),
}));

export const storesRelations = relations(stores, ({ one, many }) => ({
  owner: one(users, { fields: [stores.ownerId], references: [users.id] }),
  products: many(products),
  orders: many(orders),
}));

export const productsRelations = relations(products, ({ one }) => ({
  store: one(stores, { fields: [products.storeId], references: [stores.id] }),
}));

export const cartItemsRelations = relations(cartItems, ({ one }) => ({
  user: one(users, { fields: [cartItems.userId], references: [users.id] }),
  product: one(products, {
    fields: [cartItems.productId],
    references: [products.id],
  }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  buyer: one(users, { fields: [orders.buyerId], references: [users.id] }),
  store: one(stores, { fields: [orders.storeId], references: [stores.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));
