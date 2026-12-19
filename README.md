# Chronicles Story Engine

Chronicles is a FastAPI prototype that turns a seed idea, culture, timeline and theme into a structured fictional story. The generation route calls a configured Pollinations model.

## Run locally

From the repository root, activate a Python virtual environment and install the [backend requirements](Chronicles-Engine/backend/requirements.txt).

```sh
cd Chronicles-Engine/backend
python -m pip install -r requirements.txt
python -m uvicorn main:app --port 2000
```

Open [interactive API docs](http://localhost:2000/docs) locally. See [configuration](Chronicles-Engine/backend/config.py) for model and provider settings. Set `POLLINATIONS_API_KEY` when required and keep it out of Git. Use `GET /options` to discover the current values and `GET /health` to inspect the server's reported configuration.

## Example: a Bronze Age messenger

```sh
curl -X POST http://localhost:2000/generate-story \
  -H 'Content-Type: application/json' \
  -d '{"seed_idea":"A messenger who carries letters to the dead","culture":"egyptian","timeline":"bronze_age","theme":"loss"}'
```

This payload passes the repository's [request schema](Chronicles-Engine/backend/schemas.py), which requires a seed idea of 10–200 characters. On a successful provider call, the API returns fields including `title`, `setting`, `characters`, `story`, `theme_reflection` and `word_count`. The payload was checked locally against the schema. Live story generation requires a working provider configuration and was not verified for this example. Generated stories are fiction and may contain historical inaccuracies.
