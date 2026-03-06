# Chronicles Story Engine

Chronicles is an AI-powered story generation engine that synthesizes historical, ideological, and speculative futurist cultures into adaptive, logically-grounded narratives and artwork. 

Unlike generic LLM wrappers, the Chronicles Engine uses a multi-agent system (Planner & Writer) that enforces structural friction based on cultural norms, historical timelines, and emotional themes. It pairs this with a deterministic Image Generation Agent that pulls culturally accurate visual contexts from a local SQLite database to ensure the generated art perfectly aligns with the generated text.

## Architecture Highlights
- **FastAPI Backend (`/backend`):** The brain of the operation. Handles the API endpoints and the multi-agent LLM chain.
- **Vanilla JS Frontend (`/frontend`):** A lightweight, beautiful, modular frontend built strictly with HTML/CSS/JS that communicates dynamically with the backend API.
- **Planner & Writer Agents:** The `chain.py` uses distinct prompting personalities (Truby/McKee for the Planner; Adichie/Mantel for the Writer) to ensure structural logic and sensory prose.
- **Database Context Injection (`chronicles.db`):** Massive SQLite database containing 30 Cultures, 30 Timelines, and 34 Themes. Crucially, the Image Agent uses this DB to ensure that a "Hive-Mind Collective" character actually wears "seamless white bio-suits with glowing neural-interface nodes" rather than standard sci-fi generic armor.

## Backend Directory Structure

- `/audio`: Stores generated TTS audio files using Amazon Polly.
- `/cache`: In-memory temporary stores for LLM generation responses.
- `/db_setup`: Contains all the raw `.sql` seed files and the `init_db.py` script. (If you ever delete `chronicles.db`, run `init_db.py` from this folder to rebuild it).
- `/static`: Static assets served by the backend.
- `/tests`: Unit and integration testing scripts.
- `chain.py`: Orchestrates the LLM Planner and Writer agents.
- `chronicles.db`: The SQLite database containing all the foundational lore and visual descriptions.
- `config.py`: Loads environment variables (`.env`).
- `image_agent.py`: Fetches DB context, constructs prompts, and generates deterministic images via Pollinations AI.
- `json_utils.py`: Sanitizes and repairs LLM JSON output.
- `main.py`: The FastAPI application entry point.
- `prompts.py`: The core instructions and system personas for the LLMs.
- `schemas.py`: Pydantic models for API validation.
- `tasks.py`: Asynchronous background task workers.
- `tools.py`: Utility functions for extracting DB fallbacks and fetching Wikipedia summaries.

## Getting Started

1. **Environment Config:** Duplicate `.env.example` -> `.env` and insert your Pollinations/AWS keys.
2. **Launch Backend:** Ensure you have Python installed, then run `python main.py` in the `/backend` un the uvicorn server on port 2000.
3. **Launch Frontend:** Open `index.html` in your browser or run a simple local web server (`python -m http.server 8000`) in the root Chronicles-Frontend directory.

## Next Step: Dockerization Roadmap
The codebase has been refactored and cleaned specifically for Docker.
1. Create a `Dockerfile` for the Python API.
2. Create a `Dockerfile` for an Nginx proxy to serve the static frontend.
3. Wire them together via `docker-compose.yaml` so the entire ecosystem boots with a single command.
