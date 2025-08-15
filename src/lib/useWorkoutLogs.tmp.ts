// src/lib/useWorkoutLogs.ts
"use client";

/**
 * Hooks client pour consommer les APIs Convex de workoutLogs.
 * - useWorkoutStats(planId)      -> { totalSessions, totalMinutes, avgRpe, streak }
 * - useWorkoutLog(planId, day)   -> dernier log pour ce jour (ou null)
 * - useSaveWorkoutLog(planId)    -> (input) => Promise<void> (upsert)
 * - useLogsList(planId, day, n)  -> liste des logs (derniers d'abord)
 */

import { useUser } from "@clerk/nextjs";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export type WorkoutLog = {
  _id?: string;
  userId: string;
  planId: string;
  dayIndex: number;
  date: string;             // YYYY-MM-DD
  completed: boolean;
  durationMinutes?: number;
  rpe?: number;
  notes?: string;
  createdAt?: number;
};

export function useWorkoutStats(planId: string | null | undefined) {
  const { user } = useUser();
  const stats = useQuery(
    api.workoutLogs.stats,
    user?.id && planId ? { userId: user.id, planId: String(planId), windowDays: 90 } : "skip"
  ) as | { totalSessions: number; totalMinutes: number; avgRpe: number; streak: number } | null;

  return stats ?? { totalSessions: 0, totalMinutes: 0, avgRpe: 0, streak: 0 };
}

export function useWorkoutLog(
  planId: string | null | undefined,
  dayIndex: number | null,
  date?: string
) {
  const { user } = useUser();
  const log = useQuery(
    api.workoutLogs.get,
    user?.id && planId && dayIndex !== null
      ? { userId: user.id, planId: String(planId), dayIndex: Number(dayIndex), date }
      : "skip"
  ) as WorkoutLog | null;

  return log ?? null;
}

export function useSaveWorkoutLog(planId: string | null | undefined) {
  const { user } = useUser();
  const upsert = useMutation(api.workoutLogs.upsert);

  return async (input: {
    dayIndex: number;
    completed: boolean;
    durationMinutes?: number;
    rpe?: number;
    notes?: string;
    date?: string; // facultatif -> today
  }) => {
    if (!user?.id || !planId) return;
    await upsert({
      userId: user.id,
      planId: String(planId),
      dayIndex: input.dayIndex,
      completed: input.completed,
      durationMinutes: input.durationMinutes,
      rpe: input.rpe,
      notes: input.notes,
      date: input.date,
    });
  };
}

export function useLogsList(
  planId: string | null | undefined,
  dayIndex?: number,
  limit?: number
) {
  const { user } = useUser();
  const rows = useQuery(
    api.workoutLogs.list,
    user?.id && planId ? { userId: user.id, planId: String(planId), dayIndex, limit } : "skip"
  ) as WorkoutLog[] | null;

  return rows ?? [];
}
