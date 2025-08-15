"use client";

import { useUser } from "@clerk/nextjs";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";

export const useUserPlans = () => {
  const { user } = useUser();
  const userId = user?.id;

  const plans = useQuery(api.plans.getUserPlans, userId ? { userId } : "skip");

  return { user, plans };
};
