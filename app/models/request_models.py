from pydantic import BaseModel

class CodeExplainRequest(BaseModel):
    code: str
    response_language: str = "français"
