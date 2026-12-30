from fastapi import FastAPI

app = FastAPI(title="Coldpress Ingestion")


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}