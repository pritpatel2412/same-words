from fastapi import FastAPI

app = FastAPI(title="SAME WORDS")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}
