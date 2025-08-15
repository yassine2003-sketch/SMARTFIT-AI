// src/app/track/[id]/page.tsx
"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, CalendarDays, RotateCcw, Pencil } from "lucide-react";
import { usePlanById } from "@/lib/usePlanById";
import { usePlanProgress } from "@/lib/usePlanProgress";
import {
  useWorkoutLog,
  useWorkoutStats,
  useSaveWorkoutLog,
  useLogsList,
} from "@/lib/useWorkoutLogs.tmp";

type Routine = { name: string; sets: number; reps: number; description?: string };
type DayData = { label: string; routines: Routine[] };

// Découper le texte "plan local"
function splitLocalDays(text: string) {
  if (!text) return [] as DayData[];
  const cleaned = text.replace(/^Workout:\s*/i, "");
  const chunks = cleaned.split(/(?:^|\s)Jour\s+\d+\s*-\s*/gi).filter(Boolean);
  return chunks.map((content, i) => ({
    label: `Jour ${i + 1}`,
    routines: [
      {
        name: "Programme du jour",
        sets: 0,
        reps: 0,
        description: content.trim(),
      },
    ],
  }));
}

export default function TrackPlanPage() {
  const params = useParams<{ id: string }>();
  const planId = params?.id;
  const isLocal = planId === "local";

  const plan = usePlanById(isLocal ? undefined : planId);
  const { progress, toggleDay, resetAll } = usePlanProgress(String(planId));

  // --- Stats globales du plan ---
  const stats = useWorkoutStats(String(planId));

  const [days, setDays] = useState<DayData[]>([]);
  const [title, setTitle] = useState<string>("");

  // Panneau d'édition du log
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const currentLog = useWorkoutLog(String(planId), selectedDay);
  const saveLog = useSaveWorkoutLog(String(planId));
  const recentLogs = useLogsList(String(planId), selectedDay ?? undefined, 5);

  // Normalise selon la source (DB vs localStorage)
  useEffect(() => {
    if (isLocal) {
      const raw = typeof window !== "undefined" ? localStorage.getItem("fitnessProgram") : null;
      if (!raw) {
        setDays([]);
        setTitle("Plan local introuvable");
        return;
      }
      setDays(splitLocalDays(raw));
      setTitle("Plan local");
    } else if (plan) {
      const normalized: DayData[] =
        plan.workoutPlan?.exercises?.map((d: any) => ({
          label: d.day || "",
          routines: (d.routines || []).map((r: any) => ({
            name: r.name,
            sets: Number(r.sets ?? 0),
            reps: Number(r.reps ?? 0),
            description: r.description,
          })),
        })) || [];
      setDays(normalized);
      setTitle(plan.name || "Plan");
    }
  }, [isLocal, plan]);

  const completedCount = useMemo(
    () => Object.values(progress?.days || {}).filter(Boolean).length,
    [progress]
  );
  const percent = useMemo(() => {
    if (!days.length) return 0;
    return Math.round((completedCount / days.length) * 100);
  }, [completedCount, days.length]);

  if (!isLocal && !plan) {
    return (
      <section className="container px-4 py-12">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Suivi — Chargement…</h1>
          <Link href="/profile">
            <Button variant="outline">← Retour au profil</Button>
          </Link>
        </div>
        <p className="text-muted-foreground">Le plan n’a pas encore été chargé.</p>
      </section>
    );
  }

  if (isLocal && !days.length) {
    return (
      <section className="container px-4 py-12">
        <div className="mb-6 flex items-center justify-between">
          <h1 className="text-2xl font-bold">Suivi — Plan local introuvable</h1>
          <Link href="/profile">
            <Button variant="outline">← Retour au profil</Button>
          </Link>
        </div>
        <p className="text-muted-foreground">
          Aucun texte de plan local trouvé. Retourne sur le profil pour en (re)générer un.
        </p>
      </section>
    );
  }

  // ---------------------- Form state ----------------------
  const [formDuration, setFormDuration] = useState<number | undefined>(undefined);
  const [formRpe, setFormRpe] = useState<number | undefined>(undefined);
  const [formNotes, setFormNotes] = useState<string>("");

  // Quand on ouvre un jour, pré-remplir depuis le log existant
  useEffect(() => {
    if (selectedDay === null) return;
    if (!currentLog) {
      setFormDuration(undefined);
      setFormRpe(undefined);
      setFormNotes("");
      return;
    }
    setFormDuration(currentLog.durationMinutes);
    setFormRpe(currentLog.rpe);
    setFormNotes(currentLog.notes ?? "");
  }, [selectedDay, currentLog]);

  async function handleSave() {
    if (selectedDay === null) return;
    const done = !!(progress as any)?.days?.[selectedDay];
    await saveLog({
      dayIndex: selectedDay,
      completed: done,
      durationMinutes: formDuration ? Number(formDuration) : undefined,
      rpe: formRpe ? Number(formRpe) : undefined,
      notes: formNotes || undefined,
    });
  }

  return (
    <section className="container px-4 py-12 space-y-8">
      {/* En-tête */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            Suivi — <span className="text-primary">{title}</span>
          </h1>
          <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
            <CalendarDays className="h-4 w-4" />
            {days.length} jours • {completedCount} terminés • {percent}%
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={resetAll} title="Réinitialiser le suivi">
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Link href="/profile">
            <Button variant="outline">← Retour au profil</Button>
          </Link>
        </div>
      </div>

      {/* Stats pro */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="border rounded-lg p-3">
          <div className="text-xs text-muted-foreground">Streak</div>
          <div className="text-xl font-mono">{stats.streak} j</div>
        </div>
        <div className="border rounded-lg p-3">
          <div className="text-xs text-muted-foreground">Sessions</div>
          <div className="text-xl font-mono">{stats.totalSessions}</div>
        </div>
        <div className="border rounded-lg p-3">
          <div className="text-xs text-muted-foreground">Durée totale</div>
          <div className="text-xl font-mono">{stats.totalMinutes} min</div>
        </div>
        <div className="border rounded-lg p-3">
          <div className="text-xs text-muted-foreground">RPE moyen</div>
          <div className="text-xl font-mono">{Math.round(stats.avgRpe * 10) / 10 || 0}</div>
        </div>
      </div>

      {/* Légende */}
      <div className="flex items-center gap-6 text-sm">
        <div className="flex items-center gap-2">
          <Circle className="h-4 w-4" /> À faire
        </div>
        <div className="flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4" /> Terminé
        </div>
      </div>

      {/* Grille des jours */}
      <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-4">
        {days.map((d, i) => {
          const done = !!(progress as any)?.days?.[i];
          return (
            <div
              key={i}
              className={`border rounded-lg p-4 bg-background/60 transition-shadow ${
                done ? "ring-1 ring-primary shadow-sm" : ""
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-mono text-sm text-primary">
                  {d.label || `Jour ${i + 1}`}
                </h3>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => toggleDay(i)}
                    className="inline-flex items-center gap-1 text-xs"
                    title={done ? "Marquer comme non terminé" : "Marquer comme terminé"}
                  >
                    {done ? <CheckCircle2 className="h-4 w-4" /> : <Circle className="h-4 w-4" />}
                    {done ? "Terminé" : "À faire"}
                  </button>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setSelectedDay(i)}
                    title="Ajouter/éditer un log"
                  >
                    <Pencil className="h-3.5 w-3.5 mr-1" />
                    Log
                  </Button>
                </div>
              </div>

              <ul className="space-y-2 text-sm text-muted-foreground">
                {d.routines.map((r, idx) => (
                  <li key={idx} className="border border-border rounded p-2 bg-background/50">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-foreground">{r.name}</span>
                      <span className="font-mono">{r.sets}x{r.reps}</span>
                    </div>
                    {r.description && (
                      <p className="text-xs mt-1 leading-5 whitespace-pre-wrap">{r.description}</p>
                    )}
                  </li>
                ))}
                {d.routines.length === 0 && (
                  <li className="text-xs italic">Aucune routine définie pour ce jour.</li>
                )}
              </ul>
            </div>
          );
        })}
      </div>

      {/* Panneau de Log (apparait quand un jour est sélectionné) */}
      {selectedDay !== null && (
        <div className="border rounded-xl p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Log — {days[selectedDay]?.label || `Jour ${selectedDay + 1}`}
            </h2>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={() => setSelectedDay(null)}>
                Fermer
              </Button>
              <Button onClick={handleSave}>Enregistrer</Button>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">Durée (minutes)</label>
              <input
                type="number"
                min={0}
                value={formDuration ?? ""}
                onChange={(e) => setFormDuration(e.target.value === "" ? undefined : Number(e.target.value))}
                className="w-full rounded-md border bg-background px-3 py-2 outline-none"
                placeholder="ex: 45"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm text-muted-foreground">RPE (1 à 10)</label>
              <input
                type="range"
                min={1}
                max={10}
                step={1}
                value={formRpe ?? 5}
                onChange={(e) => setFormRpe(Number(e.target.value))}
                className="w-full"
              />
              <div className="text-xs text-muted-foreground">Intensité: {formRpe ?? 5}</div>
            </div>

            <div className="space-y-2 md:col-span-1">
              <label className="text-sm text-muted-foreground block">Terminé ?</label>
              <div className="text-sm">
                (Utilise le bouton “À faire / Terminé” sur la carte du jour)
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm text-muted-foreground">Notes</label>
            <textarea
              rows={4}
              value={formNotes}
              onChange={(e) => setFormNotes(e.target.value)}
              className="w-full rounded-md border bg-background px-3 py-2 outline-none"
              placeholder="Comment s’est passée la séance ?"
            />
          </div>

          {/* Historique récent */}
          <div className="space-y-2">
            <div className="text-sm text-muted-foreground">Historique (dernieres entrées)</div>
            {recentLogs.length === 0 ? (
              <div className="text-xs text-muted-foreground">Aucun log pour ce jour.</div>
            ) : (
              <ul className="space-y-2">
                {recentLogs.map((log) => (
                  <li key={log._id} className="border rounded p-2 text-sm flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="font-mono">{log.date}</span>
                      <span className="text-muted-foreground">
                        {log.completed ? "Terminé" : "Non terminé"} • {log.durationMinutes ?? 0} min • RPE {log.rpe ?? "-"}
                      </span>
                      {log.notes && <span className="text-xs whitespace-pre-wrap mt-1">{log.notes}</span>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
