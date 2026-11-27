import { TRPCError } from "@trpc/server";
import { and, desc, eq, ilike } from "drizzle-orm";
import { z } from "zod";

import { assertProductOwner, assertStoreOwner } from "~/server/api/ownership";
import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "~/server/api/trpc";
import { products, stores } from "~/server/db/schema";

const productInput = z.object({
  name: z.string().trim().min(2).max(200),
  description: z.string().trim().max(5000).optional(),
  priceCents: z.number().int().min(0).max(100_000_000),
  stock: z.number().int().min(0).max(1_000_000),
  imageUrl: z.string().url().max(1024).optional().or(z.literal("")),
  isActive: z.boolean().optional(),
});

export const productRouter = createTRPCRouter({
  /** Каталог: активні товари активних магазинів */
  list: publicProcedure
    .input(
      z
        .object({
          search: z.string().trim().optional(),
          limit: z.number().int().min(1).max(100).default(24),
        })
        .optional(),
    )
    .query(({ ctx, input }) => {
      return ctx.db
        .select({
          id: products.id,
          name: products.name,
          priceCents: products.priceCents,
          imageUrl: products.imageUrl,
          stock: products.stock,
          store: { slug: stores.slug, name: stores.name },
        })
        .from(products)
        .innerJoin(stores, eq(products.storeId, stores.id))
        .where(
          and(
            eq(products.isActive, true),
            eq(stores.isActive, true),
            input?.search
              ? ilike(products.name, `%${input.search}%`)
              : undefined,
          ),
        )
        .orderBy(desc(products.createdAt))
        .limit(input?.limit ?? 24);
    }),

  byId: publicProcedure
    .input(z.object({ id: z.number().int() }))
    .query(async ({ ctx, input }) => {
      const product = await ctx.db.query.products.findFirst({
        where: and(eq(products.id, input.id), eq(products.isActive, true)),
        with: { store: { columns: { slug: true, name: true, isActive: true } } },
      });
      if (!product?.store.isActive) throw new TRPCError({ code: "NOT_FOUND" });
      return product;
    }),

  create: protectedProcedure
    .input(productInput.extend({ storeId: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      await assertStoreOwner(ctx.db, input.storeId, ctx.session.user.id);
      const [product] = await ctx.db
        .insert(products)
        .values({ ...input, imageUrl: input.imageUrl || null })
        .returning();
      return product!;
    }),

  update: protectedProcedure
    .input(productInput.partial().extend({ id: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      await assertProductOwner(ctx.db, id, ctx.session.user.id);
      const [product] = await ctx.db
        .update(products)
        .set({ ...data, imageUrl: data.imageUrl === "" ? null : data.imageUrl })
        .where(eq(products.id, id))
        .returning();
      return product!;
    }),

  delete: protectedProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ ctx, input }) => {
      await assertProductOwner(ctx.db, input.id, ctx.session.user.id);
      await ctx.db.delete(products).where(eq(products.id, input.id));
      return { ok: true };
    }),
});
