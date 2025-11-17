from langchain_ollama import OllamaLLM
from langchain.prompts import PromptTemplate

llm = OllamaLLM(model="llama3:8b")

lang_prompt = PromptTemplate.from_template("""
Tu es un détecteur de langage de programmation.
Analyse ce code et donne UNIQUEMENT le nom exact du langage (ex: Python, JavaScript, C++) :
{code}
""")

LanguageDetectionChain = lang_prompt | llm
