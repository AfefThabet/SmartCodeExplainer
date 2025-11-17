def chunk_code(code: str, lines_per_chunk: int = 80):
    lines = code.split("\n")
    return ["\n".join(lines[i:i+lines_per_chunk]) for i in range(0, len(lines), lines_per_chunk)]
