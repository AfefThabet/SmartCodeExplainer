from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from app.models.request_models import CodeExplainRequest
from app.chains.language_chain import LanguageDetectionChain
from app.chains.explain_chain import ExplainChain
from app.chains.suggestion_chain import SuggestionChain
from app.utils.chunker import chunk_code
import asyncio
import json
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Smart Code Explainer API (Structured Streaming)")

origins = [
    "http://localhost:5173",  # port Vite
    "http://127.0.0.1:5173",
    "http://localhost:8080",  
    "http://127.0.0.1:8080"
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,          # Autoriser seulement ton frontend
    allow_credentials=True,
    allow_methods=["*"],            # GET, POST, etc.
    allow_headers=["*"],            # Tous les headers
)

@app.post("/explain")
async def explain_code(request: CodeExplainRequest):
    """
    Endpoint principal du Smart Code Explainer.
    Retourne un flux JSON structuré indiquant les étapes du traitement.
    """
    code = request.code.strip()
    response_language = request.response_language

    async def event_stream():
        # Détection du langage
        yield json.dumps({
            "stage": "start",
            "message": "🔍 Détection du langage..."
        }) + "\n"

        try:
            language = LanguageDetectionChain.invoke({"code": code}).strip()
        except Exception as e:
            yield json.dumps({
                "stage": "error",
                "message": f"Erreur lors de la détection du langage : {str(e)}"
            }) + "\n"
            return

        yield json.dumps({
            "stage": "language_detected",
            "language": language,
            "message": f"Langage détecté : {language}"
        }) + "\n"

        # Division du code en chunks
        try:
            chunks = chunk_code(code)
        except Exception as e:
            yield json.dumps({
                "stage": "error",
                "message": f"Erreur lors du découpage du code : {str(e)}"
            }) + "\n"
            return

        total = len(chunks)
        yield json.dumps({
            "stage": "chunking",
            "total_chunks": total,
            "message": f"Le code contient {total} chunk(s)."
        }) + "\n"

        # Boucle principale : explication et suggestion pour chaque chunk
        for i, chunk in enumerate(chunks, start=1):
            # Explication
            yield json.dumps({
                "stage": "explanation_start",
                "chunk_index": i,
                "message": f"[Chunk {i}/{total}] Explication en cours..."
            }) + "\n"

            try:
                explanation = ExplainChain.invoke({
                    "language": language,
                    "code": chunk,
                    "response_language": response_language
                }).strip()

                yield json.dumps({
                    "stage": "explanation_done",
                    "chunk_index": i,
                    "content": explanation
                }) + "\n"

            except Exception as e:
                yield json.dumps({
                    "stage": "error",
                    "chunk_index": i,
                    "message": f"Erreur pendant l'explication du chunk {i} : {str(e)}"
                }) + "\n"
                continue

            # Suggestions
            yield json.dumps({
                "stage": "suggestion_start",
                "chunk_index": i,
                "message": f"[Chunk {i}/{total}] Suggestions en cours..."
            }) + "\n"

            try:
                suggestion = SuggestionChain.invoke({
                    "language": language,
                    "code": chunk,
                    "response_language": response_language
                }).strip()

                yield json.dumps({
                    "stage": "suggestion_done",
                    "chunk_index": i,
                    "content": suggestion
                }) + "\n"

            except Exception as e:
                yield json.dumps({
                    "stage": "error",
                    "chunk_index": i,
                    "message": f"Erreur pendant la suggestion du chunk {i} : {str(e)}"
                }) + "\n"
                continue

            await asyncio.sleep(0.05)

        # Fin du streaming
        yield json.dumps({
            "stage": "done",
            "message": "Explication complète terminée."
        }) + "\n"

    # Retour du flux au client
    return StreamingResponse(event_stream(), media_type="application/json")
