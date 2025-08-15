// convex/planProgress.ts
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Retourne le progrès d'un plan pour un utilisateur.
 * Renvoie null s'il n'existe pas encore d'entrée.
 */
export const get = query({
  args: {
    userId: v.string(),
    planId: v.string(), // _id du plan, stocké en string dans plan_progress
  },
  handler: async (ctx, { userId, planId }) => {
    const row = await ctx.db
      .query("plan_progress")
      .withIndex("by_user_plan", (q) => q.eq("userId", userId).eq("planId", planId))
      .first();
    return row ?? null;
  },
});

/**
 * Bascule (toggle) l'état "terminé" d'un jour pour ce plan.
 * - Si aucune ligne n'existe, elle est créée avec ce jour = true.
 */
export const toggleDay = mutation({
  args: {
    userId: v.string(),
    planId: v.string(),
    dayIndex: v.number(),
  },
  handler: async (ctx, { userId, planId, dayIndex }) => {
    const existing = await ctx.db
      .query("plan_progress")
      .withIndex("by_user_plan", (q) => q.eq("userId", userId).eq("planId", planId))
      .first();

    const key = String(dayIndex);

    if (!existing) {
      const days: Record<string, boolean> = { [key]: true };
      const id = await ctx.db.insert("plan_progress", {
        userId,
        planId,
        days,
        updatedAt: Date.now(),
      });
      return await ctx.db.get(id);
    }

    const days = { ...existing.days, [key]: !existing.days[key] };
    await ctx.db.patch(existing._id, {
      days,
      updatedAt: Date.now(),
    });
    return await ctx.db.get(existing._id);
  },
});

/**
 * Réinitialise tout le suivi (tous les jours à vide).
 * - Crée la ligne si elle n'existe pas encore.
 */
export const reset = mutation({
  args: {
    userId: v.string(),
    planId: v.string(),
  },
  handler: async (ctx, { userId, planId }) => {
    const existing = await ctx.db
      .query("plan_progress")
      .withIndex("by_user_plan", (q) => q.eq("userId", userId).eq("planId", planId))
      .first();

    if (!existing) {
      const id = await ctx.db.insert("plan_progress", {
        userId,
        planId,
        days: {},
        updatedAt: Date.now(),
      });
      return await ctx.db.get(id);
    }

    await ctx.db.patch(existing._id, { days: {}, updatedAt: Date.now() });
    return await ctx.db.get(existing._id);
  },
});
