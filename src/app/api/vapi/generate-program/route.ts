// src/app/api/vapi/generate-program/route.ts
export const runtime = "nodejs";

import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { fetchMutation } from "convex/nextjs";
import { api } from "../../../../../convex/_generated/api";

const MODEL_URL = process.env.MODEL_SERVER_URL || "http://127.0.0.1:8000";

function sanitizePlan(modelOut: any) {
  // schedule
  const schedule = Array.isArray(modelOut?.workoutPlan?.schedule)
    ? modelOut.workoutPlan.schedule.filter((s: any) => typeof s === "string")
    : [];

  // exercises
  const exercises = Array.isArray(modelOut?.workoutPlan?.exercises)
    ? modelOut.workoutPlan.exercises.map((day: any, i: number) => {
        const dayName =
          typeof day?.day === "string" ? day.day : `Jour ${i + 1}`;
        const routines = Array.isArray(day?.routines)
          ? day.routines.map((r: any) => {
              const base: any = {
                name: String(r?.name ?? "Exercice"),
                sets: Number(r?.sets ?? 3),
                reps: Number(r?.reps ?? 10),
              };
              if (r?.description != null) base.description = String(r.description);
              // ❌ ne pas passer image: null à Convex (v.optional != null)
              if (r?.image) base.image = String(r.image);
              return base;
            })
          : [];
        return { day: dayName, routines };
      })
    : [];

  // diet
  const dailyCalories = Number(modelOut?.dietPlan?.dailyCalories ?? 2200);
  const meals = Array.isArray(modelOut?.dietPlan?.meals)
    ? modelOut.dietPlan.meals.map((m: any) => {
        const meal: any = {
          name: String(m?.name ?? "Repas"),
          foods: Array.isArray(m?.foods)
            ? m.foods.map((f: any) => String(f))
            : [],
        };
        if (m?.description != null) meal.description = String(m.description);
        // ✅ n’inclure image que si c’est une string non vide
        if (m?.image) meal.image = String(m.image);
        return meal;
      })
    : [];

  return {
    name: String(modelOut?.name ?? "Programme"),
    workoutPlan: { schedule, exercises },
    dietPlan: { dailyCalories, meals },
  };
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json(
        { success: false, ok: false, error: "UNAUTHENTICATED" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const days = Math.max(
      1,
      Math.min(365, Number(body.days ?? body.program_days ?? body.total_days ?? 30))
    );

    const levelMap: Record<string, string> = {
      beginner: "Débutant",
      intermediate: "Intermédiaire",
      advanced: "Avancé",
      Beginner: "Débutant",
      Intermediate: "Intermédiaire",
      Advanced: "Avancé",
    };
    const goalMap: Record<string, string> = {
      weight_loss: "Perte de poids",
      muscle_gain: "Prise de masse",
      endurance: "Endurance",
    };

    const fitnessLevel =
      levelMap[body.fitness_level] || body.fitness_level || "Intermédiaire";
    const fitnessGoal = goalMap[body.fitness_goal] || body.fitness_goal;

    // 1) Appel FastAPI (ton modèle)
    const resp = await fetch(`${MODEL_URL}/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        age: body.age,
        height: body.height,
        weight: body.weight,
        fitness_goal: fitnessGoal,
        fitness_level: fitnessLevel,
        workout_days: body.workout_days || body.days_per_week || 3,
        injuries: body.injuries,
        dietary_restrictions: body.dietary_restrictions,
        dailyCalories: body.dailyCalories,
        days,
      }),
    });

    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Model server error ${resp.status}: ${txt}`);
    }

    // 2) Sanitize pour Convex (supprime image: null, etc.)
    const raw = await resp.json();
    const clean = sanitizePlan(raw);

    // 3) Enregistrement Convex
    const plan = await fetchMutation(api.plans.createPlan, {
      userId,
      name: clean.name || `Programme ${days} jours`,
      isActive: true,
      workoutPlan: clean.workoutPlan,
      dietPlan: clean.dietPlan,
    });

    return NextResponse.json({
      success: true,
      ok: true,
      planId: plan?._id,
      plan,
    });
  } catch (e: any) {
    console.error("generate-program error:", e?.message || e, e?.stack);
    return NextResponse.json(
      { success: false, ok: false, error: "MODEL_FAILED" },
      { status: 500 }
    );
  }
}
