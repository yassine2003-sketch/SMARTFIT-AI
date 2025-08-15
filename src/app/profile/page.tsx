// src/app/profile/page.tsx
"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useUserPlans } from "@/lib/useUserPlans";
import ProfileHeader from "@/components/ProfileHeader";
import NoFitnessPlan from "@/components/NoFitnessPlan";
import CornerElements from "@/components/CornerElements";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AppleIcon, CalendarIcon, DumbbellIcon } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

// --- util: transformer le texte brut du "plan local" en jours ---
function splitLocalDays(text: string) {
  if (!text) return [];
  const cleaned = text.replace(/^Workout:\s*/i, "");
  const parts = cleaned.split(/(?:^|\s)Jour\s+\d+\s*-\s*/gi).filter(Boolean);
  return parts.map((p, i) => ({ day: `Jour ${i + 1}`, content: p.trim() }));
}
// ----------------------------------------------------------------

export default function ProfilePage() {
  const { user, plans: allPlans } = useUserPlans() as any;

  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [localPlan, setLocalPlan] = useState<{ workout: string; diet: string; schedule: string } | null>(null);

  // Récupère le plan local (texte brut) depuis localStorage
  useEffect(() => {
    const stored = typeof window !== "undefined" ? localStorage.getItem("fitnessProgram") : null;
    if (stored) {
      setLocalPlan({ workout: stored, diet: "Non défini", schedule: "Non défini" });
    }
  }, []);

  const activePlan = allPlans?.find((p: any) => p.isActive);
  const currentPlan = useMemo(
    () => (selectedPlanId ? allPlans?.find((p: any) => p._id === selectedPlanId) : activePlan),
    [selectedPlanId, allPlans, activePlan]
  );

  return (
    <section className="relative z-10 pt-12 pb-32 flex-grow container mx-auto px-4">
      <ProfileHeader user={user} />

      {allPlans && allPlans.length > 0 ? (
        <div className="space-y-8">
          {/* Sélecteur de plans */}
          <div className="relative backdrop-blur-sm border border-border p-6 rounded-lg">
            <CornerElements />
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold tracking-tight">
                <span className="text-primary">Your</span>{" "}
                <span className="text-foreground">Fitness Plans</span>
              </h2>
              <div className="font-mono text-xs text-muted-foreground">TOTAL: {allPlans.length}</div>
            </div>

            <div className="flex flex-wrap gap-2">
              {allPlans.map((plan: any) => (
                <Button
                  key={plan._id}
                  onClick={() => setSelectedPlanId(plan._id)}
                  className={`text-foreground border hover:text-white ${
                    selectedPlanId === plan._id
                      ? "bg-primary/20 text-primary border-primary"
                      : "bg-transparent border-border hover:border-primary/50"
                  }`}
                >
                  {plan.name}
                  {plan.isActive && (
                    <span className="ml-2 bg-green-500/20 text-green-500 text-xs px-2 py-0.5 rounded">ACTIVE</span>
                  )}
                </Button>
              ))}
            </div>
          </div>

          {/* Détails du plan sélectionné / actif */}
          {currentPlan && (
            <div className="relative backdrop-blur-sm border border-border rounded-lg p-6">
              <CornerElements />

              {/* Titre + bouton suivi */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                  <h3 className="text-lg font-bold">
                    PLAN: <span className="text-primary">{currentPlan.name}</span>
                  </h3>
                </div>

                <Link href={`/track/${currentPlan._id}`} className="shrink-0">
                  <Button className="bg-primary text-white hover:bg-primary/90">Ouvrir le suivi</Button>
                </Link>
              </div>

              <Tabs defaultValue="workout" className="w-full">
                <TabsList className="mb-6 w-full grid grid-cols-2 bg-cyber-terminal-bg border">
                  <TabsTrigger value="workout" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                    <DumbbellIcon className="mr-2 size-4" />
                    Workout Plan
                  </TabsTrigger>
                  <TabsTrigger value="diet" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
                    <AppleIcon className="mr-2 h-4 w-4" />
                    Diet Plan
                  </TabsTrigger>
                </TabsList>

                {/* Onglet Workout */}
                <TabsContent value="workout">
                  <div className="space-y-4">
                    {currentPlan.workoutPlan?.schedule?.length > 0 && (
                      <div className="flex items-center gap-2 mb-4">
                        <CalendarIcon className="h-4 w-4 text-primary" />
                        <span className="font-mono text-sm text-muted-foreground">
                          SCHEDULE: {currentPlan.workoutPlan.schedule.join(", ")}
                        </span>
                      </div>
                    )}

                    <Accordion type="multiple" className="space-y-4">
                      {currentPlan.workoutPlan?.exercises?.map((exerciseDay: any, index: number) => (
                        <AccordionItem key={index} value={exerciseDay.day} className="border rounded-lg overflow-hidden">
                          <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-primary/10 font-mono">
                            <div className="flex justify-between w-full items-center">
                              <span className="text-primary">{exerciseDay.day}</span>
                              <div className="text-xs text-muted-foreground">
                                {exerciseDay.routines?.length || 0} EXERCISES
                              </div>
                            </div>
                          </AccordionTrigger>
                          <AccordionContent className="pb-4 px-4">
                            <div className="space-y-3 mt-2">
                              {exerciseDay.routines?.map((routine: any, routineIndex: number) => (
                                <div key={routineIndex} className="border border-border rounded p-3 bg-background/50">
                                  <div className="flex justify-between items-start mb-2">
                                    <h4 className="font-semibold text-foreground">{routine.name}</h4>
                                    <div className="flex items-center gap-2">
                                      <div className="px-2 py-1 rounded bg-primary/20 text-primary text-xs font-mono">
                                        {routine.sets} SETS
                                      </div>
                                      <div className="px-2 py-1 rounded bg-secondary/20 text-secondary text-xs font-mono">
                                        {routine.reps} REPS
                                      </div>
                                    </div>
                                  </div>
                                  {routine.description && (
                                    <p className="text-sm text-muted-foreground mt-1">{routine.description}</p>
                                  )}
                                </div>
                              ))}
                            </div>
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </div>
                </TabsContent>

                {/* Onglet Diet */}
                <TabsContent value="diet">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center mb-4">
                      <span className="font-mono text-sm text-muted-foreground">DAILY CALORIE TARGET</span>
                      <div className="font-mono text-xl text-primary">{currentPlan.dietPlan?.dailyCalories} KCAL</div>
                    </div>
                    <div className="h-px w-full bg-border my-4" />
                    <div className="space-y-4">
                      {currentPlan.dietPlan?.meals?.map((meal: any, index: number) => (
                        <div key={index} className="border border-border rounded-lg overflow-hidden p-4">
                          <div className="flex items-center gap-2 mb-3">
                            <div className="w-2 h-2 rounded-full bg-primary" />
                            <h4 className="font-mono text-primary">{meal.name}</h4>
                          </div>
                          <ul className="space-y-2">
                            {meal.foods?.map((food: string, foodIndex: number) => (
                              <li key={foodIndex} className="flex items-center gap-2 text-sm text-muted-foreground">
                                <span className="text-xs text-primary font-mono">{String(foodIndex + 1).padStart(2, "0")}</span>
                                {food}
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            </div>
          )}

          {/* Fallback: plan local (texte brut) */}
          {!currentPlan && localPlan && (
            <div className="bg-black/40 border p-6 rounded-xl text-white">
              <h3 className="text-xl font-bold mb-4">Plan local détecté</h3>
              <Accordion type="multiple" className="space-y-3">
                {splitLocalDays(localPlan.workout).map((d, idx) => (
                  <AccordionItem key={idx} value={d.day} className="border rounded">
                    <AccordionTrigger className="px-4 py-3">{d.day}</AccordionTrigger>
                    <AccordionContent className="px-4 pb-4">
                      <pre className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{d.content}</pre>
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-primary font-semibold">Diet:</span> {localPlan.diet}
                </div>
                <div>
                  <span className="text-primary font-semibold">Schedule:</span> {localPlan.schedule}
                </div>
              </div>
            </div>
          )}
        </div>
      ) : localPlan ? (
        // Aucun plan DB mais plan local trouvé
        <div className="mt-10 bg-black/40 border p-6 rounded-xl text-white">
          <h3 className="text-xl font-bold mb-4">Plan local détecté</h3>
          <Accordion type="multiple" className="space-y-3">
            {splitLocalDays(localPlan.workout).map((d, idx) => (
              <AccordionItem key={idx} value={d.day} className="border rounded">
                <AccordionTrigger className="px-4 py-3">{d.day}</AccordionTrigger>
                <AccordionContent className="px-4 pb-4">
                  <pre className="whitespace-pre-wrap text-sm leading-6 text-muted-foreground">{d.content}</pre>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
            <div>
              <span className="text-primary font-semibold">Diet:</span> {localPlan.diet}
            </div>
            <div>
              <span className="text-primary font-semibold">Schedule:</span> {localPlan.schedule}
            </div>
          </div>
        </div>
      ) : (
        <NoFitnessPlan />
      )}
    </section>
  );
}
