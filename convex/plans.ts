// convex/plans.ts
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

/**
 * 🔎 Liste UNIQUEMENT les plans du user courant.
 * Triés du plus récent au plus ancien.
 */
export const getUserPlans = query({
  args: { userId: v.string() },
  handler: async (ctx, { userId }) => {
    const rows = await ctx.db
      .query("plans")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .collect();

    rows.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    return rows;
  },
});

/**
 * 📄 Récupérer un plan par son _id (string accepté).
 */
export const getPlanById = query({
  args: { id: v.string() },
  handler: async (ctx, { id }) => {
    try {
      const plan = await ctx.db.get(id as Id<"plans">);
      return plan ?? null;
    } catch {
      return null;
    }
  },
});

/**
 * ➕ Créer un plan pour un user.
 * - Rattache le plan au `userId`
 * - Si `isActive = true`, désactive d’abord les autres plans du user
 */
export const createPlan = mutation({
  args: {
    userId: v.string(),
    name: v.string(),
    isActive: v.boolean(),
    workoutPlan: v.object({
      schedule: v.array(v.string()),
      exercises: v.array(
        v.object({
          day: v.string(),
          routines: v.array(
            v.object({
              name: v.string(),
              description: v.optional(v.string()),
              image: v.optional(v.string()),
              sets: v.number(),
              reps: v.number(),
            })
          ),
        })
      ),
    }),
    dietPlan: v.object({
      dailyCalories: v.number(),
      meals: v.array(
        v.object({
          name: v.string(),
          description: v.optional(v.string()),
          image: v.optional(v.string()),
          foods: v.array(v.string()),
        })
      ),
    }),
  },
  handler: async (ctx, args) => {
    const { userId, isActive } = args;

    // Désactiver les autres plans actifs du même user
    if (isActive) {
      const existing = await ctx.db
        .query("plans")
        .withIndex("by_user_id", (q) => q.eq("userId", userId))
        .collect();

      await Promise.all(
        existing
          .filter((p) => p.isActive)
          .map((p) => ctx.db.patch(p._id, { isActive: false }))
      );
    }

    const id = await ctx.db.insert("plans", {
      ...args,
      createdAt: Date.now(),
    });

    return await ctx.db.get(id);
  },
});

/**
 * ✅ Définir le plan actif du user.
 */
export const setActivePlan = mutation({
  args: { userId: v.string(), planId: v.string() },
  handler: async (ctx, { userId, planId }) => {
    const plans = await ctx.db
      .query("plans")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .collect();

    await Promise.all(
      plans.map((p) =>
        ctx.db.patch(p._id, { isActive: p._id === (planId as Id<"plans">) })
      )
    );

    return true;
  },
});

/**
 * 🗑️ Supprimer un plan appartenant au user.
 */
export const deletePlan = mutation({
  args: { userId: v.string(), planId: v.string() },
  handler: async (ctx, { userId, planId }) => {
    const plan = await ctx.db.get(planId as Id<"plans">);
    if (!plan || plan.userId !== userId) return false;
    await ctx.db.delete(plan._id);
    return true;
  },
});
