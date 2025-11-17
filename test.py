from langchain_ollama import OllamaLLM
from langchain.prompts import PromptTemplate
from langchain.schema.runnable import RunnableSequence
from langchain.callbacks.streaming_stdout import StreamingStdOutCallbackHandler

# --- Initialisation du modèle ---
callback_handler = StreamingStdOutCallbackHandler()
llm = OllamaLLM(model="llama3:8b", callbacks=[callback_handler])

# --- 1️⃣ Détection du langage ---
lang_prompt = PromptTemplate.from_template("""
Tu es un détecteur de langage de programmation.
Analyse ce code et donne UNIQUEMENT le nom exact du langage (ex: Python, JavaScript, C++) :
{code}
""")
LanguageDetectionChain = lang_prompt | llm

# --- 2️⃣ Explication ---
explain_prompt = PromptTemplate.from_template("""
Tu es un expert en {language}.
Explique strictement ce code en {response_language} selon le format suivant :
### 🧩 Explication ligne par ligne
(Explique chaque ligne de manière concise)

### 🧠 Résumé global
(Explique le but général du code)

⚠️ NE COMMENCE PAS par "Voici" ou "Bien sûr".
Répond directement.
Code :
{code}
""")
ExplainChain = explain_prompt | llm

# --- 3️⃣ Suggestions d'amélioration ---
suggestion_prompt = PromptTemplate.from_template("""
Tu es un relecteur expert en {language}.
Propose des améliorations en {response_language} :
- Optimisations possibles
- Bonnes pratiques
- Améliorations de lisibilité

⚠️ Ne répète pas le code, ne dis pas "Voici" ou "Bien sûr".
Répond directement en Markdown clair.

Code :
{code}
""")
SuggestionChain = suggestion_prompt | llm

# --- 4️⃣ Fonction pour découper le code ---
def chunk_code(code: str, lines_per_chunk: int = 80):
    lines = code.split("\n")
    return ["\n".join(lines[i:i+lines_per_chunk]) for i in range(0, len(lines), lines_per_chunk)]

# --- Exemple d'utilisation ---
code = """
def fibonacci(n):
    if n <= 1:
        return n
    return fibonacci(n-1) + fibonacci(n-2)
"""

response_language = "français"
chunks = chunk_code(code)

# --- Étape 1 : Détection du langage ---
language = LanguageDetectionChain.invoke({"code": chunks[0]}).strip()
print(f"\n🔍 Langage détecté : {language}\n")

# --- Étape 2 : Explication ---
explanations = []
for i, chunk in enumerate(chunks, 1):
    print(f"\n💡 Explication du chunk {i}/{len(chunks)}...\n")
    explanation = ExplainChain.invoke({
        "language": language,
        "code": chunk,
        "response_language": response_language
    }).strip()
    explanations.append(explanation)

# --- Étape 3 : Améliorations ---
improvements = []
for i, chunk in enumerate(chunks, 1):
    print(f"\n🛠️ Suggestions pour le chunk {i}/{len(chunks)}...\n")
    suggestion = SuggestionChain.invoke({
        "language": language,
        "code": chunk,
        "response_language": response_language
    }).strip()
    improvements.append(suggestion)

# --- Étape 4 : Résultats finaux ---
full_explanation = "\n\n".join(explanations)
full_improvements = "\n\n".join(improvements)

print("\n=== 🧩 EXPLICATION COMPLÈTE ===\n")
print(full_explanation)

print("\n=== 🛠️ AMÉLIORATIONS COMPLÈTES ===\n")
print(full_improvements)
