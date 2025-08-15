# model_server.py
from fastapi import FastAPI
from pydantic import BaseModel, Field
from typing import List, Optional
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Fitness Plan Model Server", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   # en prod: mets l'URL de ton site
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------- Schémas d'entrée/sortie attendus ----------
class Routine(BaseModel):
    name: str
    sets: int
    reps: int
    description: Optional[str] = ""

class DayPlan(BaseModel):
    day: str
    routines: List[Routine]

class Meal(BaseModel):
    name: str
    foods: List[str]
    description: Optional[str] = ""
    image: Optional[str] = None

class DietPlan(BaseModel):
    dailyCalories: int
    meals: List[Meal]

class WorkoutPlan(BaseModel):
    schedule: List[str]
    exercises: List[DayPlan]

class GenerateRequest(BaseModel):
    age: Optional[int] = None
    height: Optional[int] = None
    weight: Optional[int] = None
    fitness_goal: Optional[str] = None
    # ⬇️ pydantic v2: utiliser pattern= au lieu de regex=
    fitness_level: str = Field(default="Intermédiaire", pattern=r"^(Débutant|Intermédiaire|Avancé)$")
    workout_days: Optional[int] = 3
    injuries: Optional[str] = None
    dietary_restrictions: Optional[str] = None
    dailyCalories: Optional[int] = 2200
    days: int = 30

class GenerateResponse(BaseModel):
    name: str
    workoutPlan: WorkoutPlan
    dietPlan: DietPlan

# ---------- Branche ici TON modèle ----------
def generate_with_your_model(req: GenerateRequest) -> Optional[GenerateResponse]:
    """
    ⚠️ Adapte cette fonction pour appeler ton vrai modèle :
      - charge ton artefact (pkl/pt) une seule fois (global)
      - fais l’inférence avec req
      - retourne un GenerateResponse

    Retourne None si non implémenté => fallback ci-dessous.
    """
    return None

# ---------- Fallback “raisonnable” pour tester de bout en bout ----------
LEVEL_RX = {
    "Débutant": {"sets": 3, "reps": 10},
    "Intermédiaire": {"sets": 4, "reps": 12},
    "Avancé": {"sets": 5, "reps": 8},
}
POOLS = {
    "push": ["Développé couché", "Pompes", "Développé militaire", "Dips", "Développé incliné haltères"],
    "pull": ["Tractions", "Rowing barre", "Rowing haltères", "Face pull", "Curl biceps"],
    "legs": ["Squats", "Fentes", "Soulevé de terre jambes tendues", "Presse à cuisses", "Mollets debout"],
    "cardio": ["Burpees", "Mountain climbers", "Corde à sauter", "Vélo", "Rameur"],
    "core": ["Gainage", "Crunchs", "Relevés de jambes", "Russian twists", "Gainage latéral"],
    "mobility": ["Étirement fléchisseurs de hanche", "Étirement ischios", "Rotations thoraciques"],
}
def pick(arr, k, offset): return [arr[(offset+j) % len(arr)] for j in range(k)]
def group_for_day(i: int, goal: str):
    g = (goal or "").lower()
    fatloss = any(x in g for x in ["perte","cut","maigr"])
    mass = any(x in g for x in ["prise","masse","muscle","hypertroph"])
    return (["push","pull","legs","core","push","pull","legs","cardio"] if mass
            else ["cardio","legs","push","cardio","pull","core","cardio","mobility"] if fatloss
            else ["push","pull","legs","cardio","core","push","pull"])[i % 8]

def schedule_from_days_per_week(dpw: int):
    dpw = max(1, min(7, int(dpw or 3)))
    week = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"]
    step = max(1, 7 // dpw)
    return [week[(i*step) % 7] for i in range(dpw)]

def fallback_generate(req: GenerateRequest) -> GenerateResponse:
    rx = LEVEL_RX.get(req.fitness_level, LEVEL_RX["Intermédiaire"])
    exercises: List[DayPlan] = []
    for i in range(req.days):
        group = group_for_day(i, req.fitness_goal or "")
        mains = pick(POOLS[group], 3, i)
        routines = []
        for name in mains:
            desc = ("Pectoraux / épaules / triceps" if group=="push" else
                    "Dos / biceps" if group=="pull" else
                    "Jambes / fessiers" if group=="legs" else
                    "Cardio métabolique" if group=="cardio" else
                    "Tronc & stabilité" if group=="core" else
                    "Mobilité & récupération")
            routines.append(Routine(name=name, sets=rx["sets"], reps=rx["reps"], description=desc))
        if group != "core" and i % 2 == 0:
            routines.append(Routine(name=POOLS["core"][i % len(POOLS["core"])], sets=rx["sets"], reps=rx["reps"], description="Tronc & stabilité"))
        if group != "cardio" and i % 3 == 0:
            routines.append(Routine(name=POOLS["cardio"][i % len(POOLS["cardio"])], sets=rx["sets"], reps=rx["reps"], description="Cardio léger"))
        exercises.append(DayPlan(day=f"Jour {i+1}", routines=routines))

    diet = DietPlan(
        dailyCalories=int(req.dailyCalories or 2200),
        meals=[
            Meal(name="Petit-déjeuner", foods=["Flocons d’avoine","Yaourt grec","Banane"]),
            Meal(name="Déjeuner", foods=["Poulet","Riz complet","Brocoli"]),
            Meal(name="Dîner", foods=["Saumon","Patate douce","Légumes verts"]),
        ],
    )
    schedule = schedule_from_days_per_week(req.workout_days or 3)
    name = f"Programme {req.days} jours" + (f" — {req.fitness_goal}" if req.fitness_goal else "")
    return GenerateResponse(name=name, workoutPlan=WorkoutPlan(schedule=schedule, exercises=exercises), dietPlan=diet)

@app.get("/health")
def health(): return {"ok": True}

@app.post("/generate", response_model=GenerateResponse)
def generate(req: GenerateRequest):
    out = generate_with_your_model(req)
    return out or fallback_generate(req)
