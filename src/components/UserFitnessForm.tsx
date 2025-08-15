"use client";

import { useState } from "react";
import { useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

type FormData = {
  age: string;
  height: string;
  weight: string;
  fitness_level: string;       // beginner | intermediate | advanced (ou FR si tu veux)
  fitness_goal: string;        // weight_loss | muscle_gain | endurance (ou FR)
  workout_days: string;        // jours / semaine (1..7)
  days: string;                // durée totale du programme (1..365)  ✅
  injuries: string;
  dietary_restrictions: string;
};

const defaultData: FormData = {
  age: "",
  height: "",
  weight: "",
  fitness_level: "beginner",
  fitness_goal: "weight_loss",
  workout_days: "3",
  days: "30",                  // valeur par défaut
  injuries: "",
  dietary_restrictions: "",
};

type Props = {
  onSubmit?: (data: FormData) => void;
};

export default function UserFitnessForm({ onSubmit }: Props) {
  const [formData, setFormData] = useState<FormData>(defaultData);
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { user } = useUser();

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit?.(formData);

    setLoading(true);
    try {
      // ✅ on convertit les nombres avant d’envoyer
      const payload = {
        userId: user?.id,
        email: user?.primaryEmailAddress?.emailAddress,

        age: formData.age ? Number(formData.age) : undefined,
        height: formData.height ? Number(formData.height) : undefined,
        weight: formData.weight ? Number(formData.weight) : undefined,

        fitness_level: formData.fitness_level,
        fitness_goal: formData.fitness_goal,

        workout_days: Number(formData.workout_days || 3), // jours / semaine
        days: Number(formData.days || 30),                // ✅ durée totale

        injuries: formData.injuries,
        dietary_restrictions: formData.dietary_restrictions,
      };

      const res = await fetch("/api/vapi/generate-program", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const result = await res.json();

      if (res.ok && result?.success) {
        // Evite que l’ancien “plan local” masque le plan BDD
        localStorage.removeItem("fitnessProgram");
        router.push("/profile");
      } else {
        console.error("Backend error:", result);
        alert("Erreur lors de la génération du programme.");
      }
    } catch (err) {
      console.error("Network/backend error:", err);
      alert("Une erreur est survenue. Réessaie plus tard.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-4 bg-card/80 p-4 rounded-xl border border-border shadow"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <input
          name="age"
          placeholder="Âge"
          type="number"
          min={10}
          max={100}
          value={formData.age}
          onChange={handleChange}
          className="px-3 py-2 rounded-md border w-full bg-background"
          required
        />
        <input
          name="height"
          placeholder="Taille (cm)"
          type="number"
          min={120}
          max={230}
          value={formData.height}
          onChange={handleChange}
          className="px-3 py-2 rounded-md border w-full bg-background"
          required
        />
        <input
          name="weight"
          placeholder="Poids (kg)"
          type="number"
          min={30}
          max={250}
          value={formData.weight}
          onChange={handleChange}
          className="px-3 py-2 rounded-md border w-full bg-background"
          required
        />
        <input
          name="workout_days"
          placeholder="Jours d'entraînement / semaine (1-7)"
          type="number"
          min={1}
          max={7}
          value={formData.workout_days}
          onChange={handleChange}
          className="px-3 py-2 rounded-md border w-full bg-background"
          required
        />
        <input
          name="days"
          placeholder="Durée du programme (jours, ex: 10)"
          type="number"
          min={1}
          max={365}
          value={formData.days}
          onChange={handleChange}
          className="px-3 py-2 rounded-md border w-full bg-background"
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <select
          name="fitness_goal"
          value={formData.fitness_goal}
          onChange={handleChange}
          className="px-3 py-2 rounded-md border w-full bg-background"
        >
          <option value="weight_loss">Perte de poids</option>
          <option value="muscle_gain">Prise de masse</option>
          <option value="endurance">Endurance</option>
        </select>

        <select
          name="fitness_level"
          value={formData.fitness_level}
          onChange={handleChange}
          className="px-3 py-2 rounded-md border w-full bg-background"
        >
          <option value="beginner">Débutant</option>
          <option value="intermediate">Intermédiaire</option>
          <option value="advanced">Avancé</option>
        </select>
      </div>

      <input
        name="injuries"
        placeholder="Blessures ou limitations"
        value={formData.injuries}
        onChange={handleChange}
        className="px-3 py-2 rounded-md border w-full bg-background"
      />

      <input
        name="dietary_restrictions"
        placeholder="Restrictions alimentaires"
        value={formData.dietary_restrictions}
        onChange={handleChange}
        className="px-3 py-2 rounded-md border w-full bg-background"
      />

      <button
        type="submit"
        className="w-full mt-4 py-2 rounded-md bg-primary text-white hover:bg-primary/90 font-semibold"
        disabled={loading}
      >
        {loading ? "Génération en cours..." : "Valider mes informations"}
      </button>
    </form>
  );
}
