from langchain_ollama import OllamaLLM
from langchain.prompts import PromptTemplate

llm = OllamaLLM(model="llama3:8b")

explain_prompt = PromptTemplate.from_template("""
Tu es un expert en {language}.
Explique ce code en {response_language} selon ce format :
### Explication ligne par ligne
(Explication concise)

### Résumé global
(But du code)

Ne commence pas par "Voici" ou "Bien sûr". Répond directement.
{code}
""")

ExplainChain = explain_prompt | llm
