// convex/workoutLogs.ts
import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/** util: aujourd'hui au format YYYY-MM-DD (UTC) */
function todayISO(): string {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** GET: log d’un jour (par date ou dernier pour ce dayIndex) */
export const get = query({
  args: {
    userId: v.string(),
    planId: v.string(),         // _id du plan (ou "local")
    dayIndex: v.number(),       // index 0-based du jour
    date: v.optional(v.string())// YYYY-MM-DD ; si absent => dernier log pour ce jour
  },
  handler: async (ctx, { userId, planId, dayIndex, date }) => {
    if (date) {
      // Cherche log exact pour cette date
      const sameDate = await ctx.db
        .query("workout_logs")
        .withIndex("by_user_plan_date", q => q.eq("userId", userId).eq("planId", planId).eq("date", date))
        .collect();

      return sameDate.find(l => l.dayIndex === dayIndex) ?? null;
    }

    // Sinon, renvoie le plus récent pour ce dayIndex
    const allForDay = await ctx.db
      .query("workout_logs")
      .withIndex("by_user_plan_day", q => q.eq("userId", userId).eq("planId", planId).eq("dayIndex", dayIndex))
      .collect();

    // tri décroissant par createdAt
    allForDay.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    return allForDay[0] ?? null;
  },
});

/** UPSERT: crée ou met à jour le log d’une date */
export const upsert = mutation({
  args: {
    userId: v.string(),
    planId: v.string(),
    dayIndex: v.number(),
    date: v.optional(v.string()), // défaut: today ISO
    completed: v.boolean(),
    durationMinutes: v.optional(v.number()),
    rpe: v.optional(v.number()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const {
      userId, planId, dayIndex,
      completed, durationMinutes, rpe, notes
    } = args;
    const date = args.date ?? todayISO();

    // existe déjà pour cette date ?
    const sameDate = await ctx.db
      .query("workout_logs")
      .withIndex("by_user_plan_date", q => q.eq("userId", userId).eq("planId", planId).eq("date", date))
      .collect();

    const existing = sameDate.find(l => l.dayIndex === dayIndex);

    if (!existing) {
      const id = await ctx.db.insert("workout_logs", {
        userId,
        planId,
        dayIndex,
        date,
        completed,
        durationMinutes,
        rpe,
        notes,
        createdAt: Date.now(),
      });
      return await ctx.db.get(id);
    }

    await ctx.db.patch(existing._id, {
      completed,
      durationMinutes,
      rpe,
      notes,
      // date, userId, planId, dayIndex ne changent pas
    });

    return await ctx.db.get(existing._id);
  },
});

/** LIST: liste des logs d’un plan (option: filtrer par dayIndex) */
export const list = query({
  args: {
    userId: v.string(),
    planId: v.string(),
    dayIndex: v.optional(v.number()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, { userId, planId, dayIndex, limit }) => {
    let rows;
    if (dayIndex !== undefined) {
      rows = await ctx.db
        .query("workout_logs")
        .withIndex("by_user_plan_day", q => q.eq("userId", userId).eq("planId", planId).eq("dayIndex", dayIndex))
        .collect();
    } else {
      rows = await ctx.db
        .query("workout_logs")
        .withIndex("by_user_plan_date", q => q.eq("userId", userId).eq("planId", planId))
        .collect();
    }

    rows.sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
    if (limit && rows.length > limit) rows = rows.slice(0, limit);
    return rows;
  },
});

/** STATS: totaux + streak courant (jours consécutifs terminés) */
export const stats = query({
  args: {
    userId: v.string(),
    planId: v.string(),
    windowDays: v.optional(v.number()), // ex: 60 (par défaut: 90)
  },
  handler: async (ctx, { userId, planId, windowDays }) => {
    const rows = await ctx.db
      .query("workout_logs")
      .withIndex("by_user_plan_date", q => q.eq("userId", userId).eq("planId", planId))
      .collect();

    // borne temporelle optionnelle
    const days = windowDays ?? 90;
    const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
    const filtered = rows.filter(r => (r.createdAt ?? 0) >= cutoff);

    const completed = filtered.filter(r => r.completed);
    const totalSessions = completed.length;
    const totalMinutes = completed.reduce((s, r) => s + (r.durationMinutes ?? 0), 0);
    const avgRpe = completed.length
      ? completed.reduce((s, r) => s + (r.rpe ?? 0), 0) / completed.length
      : 0;

    // streak courant (basé sur les dates complétées)
    const doneDates = new Set(completed.map(r => r.date));
    // util pour reculer d'un jour dans l'ISO
    function prev(dateISO: string): string {
      const d = new Date(dateISO + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() - 1);
      const y = d.getUTCFullYear();
      const m = String(d.getUTCMonth() + 1).padStart(2, "0");
      const day = String(d.getUTCDate()).padStart(2, "0");
      return `${y}-${m}-${day}`;
    }

    let streak = 0;
    let cur = todayISO();
    while (doneDates.has(cur)) {
      streak += 1;
      cur = prev(cur);
    }

    return {
      totalSessions,
      totalMinutes,
      avgRpe,
      streak,
    };
  },
});
