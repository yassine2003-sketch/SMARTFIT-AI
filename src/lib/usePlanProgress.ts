// src/lib/usePlanProgress.ts
"use client";

/**
 * Hook de suivi connecté à Convex (temps réel).
 * - Lit le progrès avec useQuery (réactif)
 * - Met à jour via mutations (toggle/reset)
 * - API identique à la version localStorage: { progress, toggleDay, resetAll }
 */

import { useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
// ⬇️ IMPORTANT: chemin relatif vers la racine, pas "@/..."
import { api } from "../../convex/_generated/api";

type ConvexProgress =
  | { planId: string; days: Record<string, boolean> }
  | null;

export function usePlanProgress(planId: string | undefined | null) {
  const { user } = useUser();
  const userId = user?.id ?? null;

  // Protège les hooks Convex si les args ne sont pas prêts
  const progress = useQuery(
    api.planProgress.get,
    userId && planId ? { userId, planId: String(planId) } : "skip"
  ) as ConvexProgress;

  const mToggle = useMutation(api.planProgress.toggleDay);
  const mReset = useMutation(api.planProgress.reset);

  async function toggleDay(index: number) {
    if (!userId || !planId) return;
    await mToggle({ userId, planId: String(planId), dayIndex: index });
  }

  async function resetAll() {
    if (!userId || !planId) return;
    await mReset({ userId, planId: String(planId) });
  }

  const safeProgress = progress ?? { planId: String(planId ?? ""), days: {} };

  return {
    progress: safeProgress,
    toggleDay,
    resetAll,
  };
}

export default usePlanProgress;
