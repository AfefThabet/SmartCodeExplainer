from langchain_ollama import OllamaLLM
from langchain.prompts import PromptTemplate

llm = OllamaLLM(model="llama3:8b")

suggestion_prompt = PromptTemplate.from_template("""
Tu es un expert en {language}.
Propose des améliorations en {response_language} :
- Optimisation
- Lisibilité
- Bonnes pratiques

Ne répète pas le code et ne commence pas par "Voici" ou "Bien sûr".
Répond directement.
{code}
""")

SuggestionChain = suggestion_prompt | llm
