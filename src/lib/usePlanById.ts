// src/lib/usePlanById.ts
"use client";

import { useMemo } from "react";
import { useUserPlans } from "@/lib/useUserPlans";

export function usePlanById(id?: string | null) {
  const { plans } = useUserPlans();

  return useMemo(() => {
    if (!id || !plans) return null;
    return plans.find((p) => p._id === id) ?? null;
  }, [id, plans]);
}

export default usePlanById;
