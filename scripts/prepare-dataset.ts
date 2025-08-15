import fs from "fs";
import path from "path";

interface RawExample {
  input: {
    age: number;
    gender: string;
    fitness_goal: string;
    fitness_level: string;
    workout_days: number;
    injuries?: string;
    dietary_restrictions?: string;
    duration_per_day: number;
  };
  output: {
    plan: {
      day: number;
      focus: string;
      exercises: {
        name: string;
        sets: string;
        description: string;
      }[];
      nutrition_tip: string;
    }[];
  };
}

interface TrainingExample {
  prompt: string;
  completion: string;
}

const inputPath = path.join(process.cwd(), "src", "data", "train_dataset_30_days.json");
const outputPath = path.join(process.cwd(), "src", "data", "train_prepared.json");

const rawData = fs.readFileSync(inputPath, "utf-8");
const examples: RawExample[] = JSON.parse(rawData);

const prepared: TrainingExample[] = examples.map((e) => {
  const input = e.input;

  const prompt = `Génère un plan d'entraînement de 30 jours pour une personne de ${input.age} ans, genre: ${input.gender}, objectif: ${input.fitness_goal}, niveau: ${input.fitness_level}, ` +
    `disponible ${input.workout_days} jours par semaine, ${input.duration_per_day} minutes par jour` +
    (input.injuries ? `, blessures: ${input.injuries}` : "") +
    (input.dietary_restrictions ? `, restrictions alimentaires: ${input.dietary_restrictions}` : "") +
    ".";

  const completion = e.output.plan.map((day) => {
    return `Jour ${day.day} - Focus: ${day.focus}
Exercices:
${day.exercises.map((ex) => `- ${ex.name} (${ex.sets}): ${ex.description}`).join("\n")}
Conseil nutrition: ${day.nutrition_tip}`;
  }).join("\n\n");

  return { prompt, completion };
});

fs.writeFileSync(outputPath, JSON.stringify(prepared, null, 2), "utf-8");
console.log(`✅ Dataset préparé avec ${prepared.length} exemples`);
