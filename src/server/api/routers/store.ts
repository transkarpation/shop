import { TRPCError } from "@trpc/server";
import { and, desc, eq, ilike } from "drizzle-orm";
import { z } from "zod";

import {
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from "~/server/api/trpc";
import { products, stores } from "~/server/db/schema";
import { assertStoreOwner } from "~/server/api/ownership";

const slugSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3)
  .max(64)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Only lowercase letters, digits and hyphens");

const storeInput = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(2000).optional(),
  logoUrl: z.string().url().max(1024).optional().or(z.literal("")),
});

export const storeRouter = createTRPCRouter({
  /** Public list of active stores */
  list: publicProcedure
    .input(z.object({ search: z.string().trim().optional() }).optional())
    .query(({ ctx, input }) => {
      return ctx.db.query.stores.findMany({
        where: and(
          eq(stores.isActive, true),
          input?.search ? ilike(stores.name, `%${input.search}%`) : undefined,
        ),
        orderBy: desc(stores.createdAt),
        limit: 50,
      });
    }),

  bySlug: publicProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const store = await ctx.db.query.stores.findFirst({
        where: and(eq(stores.slug, input.slug), eq(stores.isActive, true)),
        with: {
          products: {
            where: eq(products.isActive, true),
            orderBy: desc(products.createdAt),
          },
          owner: { columns: { name: true } },
        },
      });
      if (!store) throw new TRPCError({ code: "NOT_FOUND" });
      return store;
    }),

  /** Stores owned by the current user (seller dashboard) */
  mine: protectedProcedure.query(({ ctx }) => {
    return ctx.db.query.stores.findMany({
      where: eq(stores.ownerId, ctx.session.user.id),
      orderBy: desc(stores.createdAt),
    });
  }),

  /** Full store data for its owner, including inactive products */
  manage: protectedProcedure
    .input(z.object({ slug: z.string() }))
    .query(async ({ ctx, input }) => {
      const store = await ctx.db.query.stores.findFirst({
        where: and(
          eq(stores.slug, input.slug),
          eq(stores.ownerId, ctx.session.user.id),
        ),
        with: { products: { orderBy: desc(products.createdAt) } },
      });
      if (!store) throw new TRPCError({ code: "NOT_FOUND" });
      return store;
    }),

  create: protectedProcedure
    .input(storeInput.extend({ slug: slugSchema }))
    .mutation(async ({ ctx, input }) => {
      const taken = await ctx.db.query.stores.findFirst({
        where: eq(stores.slug, input.slug),
        columns: { id: true },
      });
      if (taken) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "This store URL is already taken",
        });
      }

      const [store] = await ctx.db
        .insert(stores)
        .values({
          ...input,
          logoUrl: input.logoUrl || null,
          ownerId: ctx.session.user.id,
        })
        .returning();
      return store!;
    }),

  update: protectedProcedure
    .input(
      storeInput.partial().extend({
        id: z.number().int(),
        isActive: z.boolean().optional(),
      }),
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      await assertStoreOwner(ctx.db, id, ctx.session.user.id);

      const [store] = await ctx.db
        .update(stores)
        .set({
          ...data,
          logoUrl: data.logoUrl === "" ? null : data.logoUrl,
        })
        .where(eq(stores.id, id))
        .returning();
      return store!;
    }),
});
