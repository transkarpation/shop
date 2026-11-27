import { TRPCError } from "@trpc/server";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";

import { sellerTransitions } from "~/lib/format";
import { assertStoreOwner } from "~/server/api/ownership";
import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { type Transaction } from "~/server/db";
import {
  cartItems,
  orderItems,
  orders,
  orderStatus,
  products,
} from "~/server/db/schema";

export const orderRouter = createTRPCRouter({
  /**
   * Checks out the cart: items are grouped by store and one order is created
   * per store. Stock is decremented in the same transaction.
   */
  checkout: protectedProcedure
    .input(
      z.object({
        shippingName: z.string().trim().min(2).max(200),
        shippingPhone: z.string().trim().min(5).max(32),
        shippingAddress: z.string().trim().min(5).max(1000),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id;

      return ctx.db.transaction(async (tx) => {
        const cart = await tx
          .select()
          .from(cartItems)
          .where(eq(cartItems.userId, userId));
        if (cart.length === 0) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "Your cart is empty" });
        }

        // Lock product rows until the transaction ends
        const locked = await tx
          .select()
          .from(products)
          .where(inArray(products.id, cart.map((c) => c.productId)))
          .for("update");
        const byId = new Map(locked.map((p) => [p.id, p]));

        const groups = new Map<number, { product: (typeof locked)[number]; quantity: number }[]>();
        for (const item of cart) {
          const product = byId.get(item.productId);
          if (!product?.isActive) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: "Some items in your cart are no longer available",
            });
          }
          if (product.stock < item.quantity) {
            throw new TRPCError({
              code: "BAD_REQUEST",
              message: `Not enough stock: ${product.name} (${product.stock} left)`,
            });
          }
          const list = groups.get(product.storeId) ?? [];
          list.push({ product, quantity: item.quantity });
          groups.set(product.storeId, list);
        }

        const orderIds: number[] = [];
        for (const [storeId, items] of groups) {
          const totalCents = items.reduce(
            (s, i) => s + i.product.priceCents * i.quantity,
            0,
          );
          const [order] = await tx
            .insert(orders)
            .values({ ...input, buyerId: userId, storeId, totalCents })
            .returning({ id: orders.id });

          await tx.insert(orderItems).values(
            items.map((i) => ({
              orderId: order!.id,
              productId: i.product.id,
              productName: i.product.name,
              unitPriceCents: i.product.priceCents,
              quantity: i.quantity,
            })),
          );

          for (const i of items) {
            await tx
              .update(products)
              .set({ stock: sql`${products.stock} - ${i.quantity}` })
              .where(eq(products.id, i.product.id));
          }
          orderIds.push(order!.id);
        }

        await tx.delete(cartItems).where(eq(cartItems.userId, userId));
        return { orderIds };
      });
    }),

  /** Orders placed by the current buyer */
  mine: protectedProcedure.query(({ ctx }) => {
    return ctx.db.query.orders.findMany({
      where: eq(orders.buyerId, ctx.session.user.id),
      with: {
        items: true,
        store: { columns: { name: true, slug: true } },
      },
      orderBy: desc(orders.createdAt),
    });
  }),

  /** Orders received by a store (seller view) */
  forStore: protectedProcedure
    .input(z.object({ storeId: z.number().int() }))
    .query(async ({ ctx, input }) => {
      await assertStoreOwner(ctx.db, input.storeId, ctx.session.user.id);
      return ctx.db.query.orders.findMany({
        where: eq(orders.storeId, input.storeId),
        with: {
          items: true,
          buyer: { columns: { name: true, email: true } },
        },
        orderBy: desc(orders.createdAt),
      });
    }),

  /** Seller changes order status; cancelling returns items to stock */
  updateStatus: protectedProcedure
    .input(
      z.object({
        orderId: z.number().int(),
        status: z.enum(orderStatus.enumValues),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction(async (tx) => {
        const [order] = await tx
          .select()
          .from(orders)
          .where(eq(orders.id, input.orderId))
          .for("update");
        if (!order) throw new TRPCError({ code: "NOT_FOUND" });
        await assertStoreOwner(tx, order.storeId, ctx.session.user.id);

        if (!sellerTransitions[order.status].includes(input.status)) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: `Cannot change status ${order.status} → ${input.status}`,
          });
        }

        if (input.status === "cancelled") {
          await restoreStock(tx, order.id);
        }

        await tx
          .update(orders)
          .set({ status: input.status })
          .where(eq(orders.id, order.id));
        return { ok: true };
      });
    }),

  /** Buyer may cancel an order while it is still unpaid */
  cancel: protectedProcedure
    .input(z.object({ orderId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.transaction(async (tx) => {
        const [order] = await tx
          .select()
          .from(orders)
          .where(
            and(
              eq(orders.id, input.orderId),
              eq(orders.buyerId, ctx.session.user.id),
            ),
          )
          .for("update");
        if (!order) throw new TRPCError({ code: "NOT_FOUND" });
        if (order.status !== "pending") {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Only unpaid orders can be cancelled",
          });
        }
        await restoreStock(tx, order.id);
        await tx
          .update(orders)
          .set({ status: "cancelled" })
          .where(eq(orders.id, order.id));
        return { ok: true };
      });
    }),
});

async function restoreStock(tx: Transaction, orderId: number) {
  const items = await tx
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, orderId));
  for (const item of items) {
    if (item.productId === null) continue;
    await tx
      .update(products)
      .set({ stock: sql`${products.stock} + ${item.quantity}` })
      .where(eq(products.id, item.productId));
  }
}
