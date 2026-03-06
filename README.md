# Chronicles Story Engine

A production-ready AI story generation API that creates culturally-grounded historical short stories.

## Features

- **Single API Call Architecture**: Optimized prompt engineering reduces API calls from 3 to 1
- **Pollinations AI Integration**: Free, open-source AI models (no API key required for basic tier)
- **Cultural Authenticity**: 11 cultures × 13 historical periods × 13 themes
- **Stereotype Detection**: Automated flagging of potential cultural insensitivities
- **FastAPI Backend**: Production-grade REST API with validation and error handling
- **Rate Limiting Ready**: Supports authenticated tiers for higher rate limits

## Quick Start

### 1. Install Dependencies

```bash
cd Chronicles-Engine/backend
pip install -r requirements.txt
```

### 2. Configure Environment

Edit `.env` file:

```env
# Model options: openai, openai-fast, mistral, claude-hybridspace
POLLINATIONS_MODEL=openai

# Optional: Get higher rate limits at https://auth.pollinations.ai
# POLLINATIONS_API_KEY=your_token_here
```

### 3. Run the Server

```bash
python main.py
```

Server starts at: **http://localhost:2000**

### 4. Test the API

**Option A: Browser (Swagger UI)**
```
http://localhost:2000/docs
```

**Option B: Command Line**
```bash
python test.py
```

**Option C: cURL**
```bash
curl -X POST http://localhost:2000/generate-story \
  -H "Content-Type: application/json" \
  -d '{
    "seed_idea": "A messenger who carries letters to the dead",
    "culture": "egyptian",
    "timeline": "bronze_age",
    "theme": "loss"
  }'
```

## API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/` | GET | Health check |
| `/health` | GET | Detailed health status |
| `/options` | GET | Available cultures, timelines, themes |
| `/generate-story` | POST | Generate a story |

### Generate Story Request

```json
{
  "seed_idea": "A blacksmith who forges a blade from meteorite iron",
  "culture": "japanese",
  "timeline": "medieval",
  "theme": "ambition"
}
```

### Available Options

**Cultures**: egyptian, indus_valley, persian, north_indian, south_indian, greek, roman, japanese, aztec, celtic, viking

**Timelines**: stone_age, bronze_age, iron_age, medieval, elizabethan_renaissance, enlightenment, industrial_revolution, victorian, early_20th, post_wwii, digital_age, futuristic, post_apocalyptic

**Themes**: ambition, betrayal, forgiveness, growth, loss, redemption, rivalry, sacrifice, discovery, endurance, hope, regret

## Architecture

```
┌─────────────┐     ┌──────────────────┐     ┌─────────────────┐
│   Client    │────▶│  FastAPI (:2000) │────▶│  Pollinations   │
│  (Browser)  │     │   main.py        │     │  AI API         │
└─────────────┘     │   chain.py       │     └─────────────────┘
                    │   tools.py       │
                    └──────────────────┘
                           │
                           ▼
                    ┌─────────────────┐
                    │  Wikipedia API  │
                    │  (context only) │
                    └─────────────────┘
```

## Project Structure

```
Nazi/
├── Chronicles-Engine/
│   └── backend/
│       ├── main.py          # FastAPI application
│       ├── chain.py         # Story generation pipeline
│       ├── prompts.py       # Optimized prompts
│       ├── tools.py         # External APIs (Wikipedia, stereotype check)
│       ├── schemas.py       # Pydantic models
│       ├── config.py        # Configuration management
│       ├── requirements.txt # Python dependencies
│       ├── .env             # Environment variables (gitignored)
│       ├── test.py          # Quick test script
│       └── test_backend.py  # API endpoint tests
├── chain.py                 # Root import wrapper
└── test.py                  # Root test script
```

## Rate Limits

| Tier | Limit | Requirement |
|------|-------|-------------|
| Anonymous | 1 req / 15s | None |
| Seed | 1 req / 5s | Free registration |
| Flower | 1 req / 3s | Paid tier |
| Nectar | Unlimited | Enterprise |

Get API key: https://auth.pollinations.ai

## Switching AI Models

Edit `.env`:

```env
# Fast responses
POLLINATIONS_MODEL=openai-fast

# Default (balanced)
POLLINATIONS_MODEL=openai

# Alternative
POLLINATIONS_MODEL=mistral

# With web search
POLLINATIONS_MODEL=searchgpt
```

## Production Checklist

- [ ] Set `POLLINATIONS_API_KEY` for higher rate limits
- [ ] Configure CORS origins in `main.py` for your frontend domain
- [ ] Add request logging middleware
- [ ] Set up monitoring (Prometheus/Grafana)
- [ ] Deploy with Docker + reverse proxy (nginx)
- [ ] Enable HTTPS
- [ ] Add authentication if needed

## License

MIT
