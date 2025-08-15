// convex/schema.ts
import { defineSchema, defineTable } from 'convex/server';
import { v } from 'convex/values';

// -------------------- Tables existantes --------------------
export const plans = defineTable({
  userId: v.string(),
  name: v.string(),
  isActive: v.boolean(),
  createdAt: v.number(),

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
}).index("by_user_id", ["userId"]);

export const users = defineTable({
  clerkId: v.string(),
  name: v.string(),
  email: v.string(),
  image: v.optional(v.string()),
  createdAt: v.number(),
}).index("by_clerk_id", ["clerkId"]);

// Suivi simple (cases cochées par jour)
export const plan_progress = defineTable({
  userId: v.string(),                            // Clerk userId
  planId: v.string(),                            // _id du plan (ou "local")
  days: v.record(v.string(), v.boolean()),       // { "0": true, "1": false, ... }
  updatedAt: v.number(),
}).index("by_user_plan", ["userId", "planId"]);

// -------------------- 🆕 Logs professionnels --------------------
// Un log par user × plan × jour × date
export const workout_logs = defineTable({
  userId: v.string(),          // Clerk userId
  planId: v.string(),          // _id du plan (ou "local")
  dayIndex: v.number(),        // index du jour dans le plan (0-based)
  date: v.string(),            // "YYYY-MM-DD" (pour filtrer/agréger facilement)
  completed: v.boolean(),      // terminé ou non ce jour-là

  durationMinutes: v.optional(v.number()), // durée totale de la séance
  rpe: v.optional(v.number()),             // intensité ressentie 1..10
  notes: v.optional(v.string()),           // commentaires libres

  createdAt: v.number(),
})
  .index("by_user_plan_day", ["userId", "planId", "dayIndex"])
  .index("by_user_plan_date", ["userId", "planId", "date"]);

// ------------------------------------------------------------
export default defineSchema({
  plans,
  users,
  plan_progress,
  workout_logs,
});
