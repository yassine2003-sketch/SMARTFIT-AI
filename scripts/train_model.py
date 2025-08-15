import json
from datasets import load_dataset, Dataset
from transformers import GPT2Tokenizer, GPT2LMHeadModel, Trainer, TrainingArguments, DataCollatorForLanguageModeling

# Charger les données préparées
with open("src/data/train_prepared.json", "r", encoding="utf-8") as f:
    data = json.load(f)

# Convertir au format HuggingFace
dataset = Dataset.from_list(data)

# Charger le tokenizer et le modèle de base
tokenizer = GPT2Tokenizer.from_pretrained("distilgpt2")
tokenizer.pad_token = tokenizer.eos_token  # important pour éviter les erreurs de padding
model = GPT2LMHeadModel.from_pretrained("distilgpt2")

# Tokenizer les entrées
def tokenize(example):
    input_text = f"### Question:\n{example['prompt']}\n### Réponse:\n{example['completion']}"
    return tokenizer(input_text, truncation=True, padding="max_length", max_length=512)

tokenized_dataset = dataset.map(tokenize, remove_columns=["prompt", "completion"])

# Préparer l'entraînement
training_args = TrainingArguments(
    output_dir="./model_output",
    per_device_train_batch_size=1,
    num_train_epochs=5,
    logging_steps=10,
    save_steps=20,
    save_total_limit=2,
    fp16=False
)

data_collator = DataCollatorForLanguageModeling(tokenizer=tokenizer, mlm=False)

trainer = Trainer(
    model=model,
    args=training_args,
    train_dataset=tokenized_dataset,
    tokenizer=tokenizer,
    data_collator=data_collator
)

# Démarrer l'entraînement
trainer.train()

# Sauvegarder le modèle
trainer.save_model("./model_output/final_model")
print(" Modèle entraîné et sauvegardé avec succès.")
