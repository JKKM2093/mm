# Translation Proxy (FastAPI + Gemini)

## Setup

1. Create a `.env` from `.env.example` and set `GEMINI_API_KEY`.
2. Create and activate a Python 3.11+ virtual env (optional).
3. Install deps:

```bash
pip install -r server/requirements.txt
```

4. Run the server:

```bash
uvicorn server.main:app --host 0.0.0.0 --port 8000 --reload
```

## API

- POST `/translate` -> JSON TranslateResponse
- GET `/cache/stats`
- POST `/cache/clear`
- GET `/healthz`

### Privacy

Only the selected `snippet`, truncated `context_before`/`context_after` (max 500 chars each), and minimal `position` metadata are sent to Gemini.