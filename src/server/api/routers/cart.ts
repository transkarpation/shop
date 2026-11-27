import { TRPCError } from "@trpc/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";

import { createTRPCRouter, protectedProcedure } from "~/server/api/trpc";
import { cartItems, products } from "~/server/db/schema";

export const cartRouter = createTRPCRouter({
  get: protectedProcedure.query(async ({ ctx }) => {
    const items = await ctx.db.query.cartItems.findMany({
      where: eq(cartItems.userId, ctx.session.user.id),
      with: {
        product: {
          with: { store: { columns: { id: true, slug: true, name: true } } },
        },
      },
      orderBy: cartItems.createdAt,
    });

    const totalCents = items.reduce(
      (sum, i) => sum + i.product.priceCents * i.quantity,
      0,
    );
    return { items, totalCents };
  }),

  count: protectedProcedure.query(async ({ ctx }) => {
    const [row] = await ctx.db
      .select({ count: sql<number>`coalesce(sum(${cartItems.quantity}), 0)::int` })
      .from(cartItems)
      .where(eq(cartItems.userId, ctx.session.user.id));
    return row?.count ?? 0;
  }),

  add: protectedProcedure
    .input(
      z.object({
        productId: z.number().int(),
        quantity: z.number().int().min(1).max(999).default(1),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const product = await ctx.db.query.products.findFirst({
        where: and(eq(products.id, input.productId), eq(products.isActive, true)),
        columns: { id: true, stock: true },
      });
      if (!product) throw new TRPCError({ code: "NOT_FOUND" });
      if (product.stock < 1) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Товару немає в наявності" });
      }

      await ctx.db
        .insert(cartItems)
        .values({
          userId: ctx.session.user.id,
          productId: input.productId,
          quantity: Math.min(input.quantity, product.stock),
        })
        .onConflictDoUpdate({
          target: [cartItems.userId, cartItems.productId],
          set: {
            quantity: sql`least(${cartItems.quantity} + ${input.quantity}, ${product.stock})`,
          },
        });
      return { ok: true };
    }),

  setQuantity: protectedProcedure
    .input(z.object({ productId: z.number().int(), quantity: z.number().int().min(0).max(999) }))
    .mutation(async ({ ctx, input }) => {
      const where = and(
        eq(cartItems.userId, ctx.session.user.id),
        eq(cartItems.productId, input.productId),
      );
      if (input.quantity === 0) {
        await ctx.db.delete(cartItems).where(where);
      } else {
        await ctx.db.update(cartItems).set({ quantity: input.quantity }).where(where);
      }
      return { ok: true };
    }),
});
