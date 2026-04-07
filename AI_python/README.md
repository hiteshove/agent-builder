# Integrated Crawler + Page Index + RAG + Chat API v2.1

## 🎯 Complete Multi-Tenant RAG Platform

A production-ready system with:
- **Multi-tenant User Management** - API keys, isolated data
- **CSV/PDF Upload** - Background processing and indexing
- **Web Crawler** - Async crawling with configurable rules
- **RAG with Caching** - Cost savings via query caching
- **Guardrails** - Prevents hallucination, ensures grounded answers
- **JavaScript Embed** - Chat widget for client websites
- **Chatbot API** - Session-based chat with AI responses

---

## ✅ All Requirements Fulfilled

| Requirement | Status | Implementation |
|-------------|--------|----------------|
| Crawler Creation Flow | ✅ | UI to configure URLs, rules, settings |
| CSV/PDF Upload | ✅ | Upload endpoint with background processing |
| Async Background Processing | ✅ | Non-blocking, decoupled execution |
| User/Tenant System | ✅ | Registration, API keys, isolated data |
| Per-User Endpoints | ✅ | Each user has own RAG endpoint + cache |
| API Key Validation | ✅ | X-API-Key header authentication |
| Page Index (ChromaDB) | ✅ | Per-user vector collections |
| RAG with Cache | ✅ | Exact + similar match caching |
| Guardrails | ✅ | Prevents hallucination |
| JavaScript Embed | ✅ | Chat widget code generator |
| **Chat API - Start Session** | ✅ | `POST /api/chat/session` |
| **Chat API - Get History** | ✅ | `GET /api/chat/session/{id}` |
| **Chat API - Send Message** | ✅ | `POST /api/chat/message` |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        PORTAL SIDE                              │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   User → Register → Get API Key (sk-xxxxx)                      │
│           │                                                     │
│           ├── Upload CSV/PDF ─────┐                             │
│           │                       │                             │
│           ├── Configure Crawler ──┤                             │
│           │                       ▼                             │
│           │              ┌─────────────────┐                    │
│           │              │ Background Job  │ ← Async            │
│           │              │  (Processing)   │                    │
│           │              └────────┬────────┘                    │
│           │                       │                             │
│           │                       ▼                             │
│           │              ┌─────────────────┐                    │
│           │              │   Page Index    │ ← Per-user         │
│           │              │ (User's Data)   │   ChromaDB         │
│           │              └────────┬────────┘                    │
│           │                       │                             │
│           │                       ▼                             │
│           └── Query ────►┌─────────────────┐                    │
│                          │   RAG Engine    │                    │
│                          │  + CACHE        │ ← Per-user cache   │
│                          │  + GUARDRAILS   │ ← Anti-hallucinate │
│                          └─────────────────┘                    │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────────┐
│                      CLIENT WEBSITE                             │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│   JavaScript Embed Widget (with API Key)                        │
│           │                                                     │
│           ▼                                                     │
│   Chat Popup  ────► /api/v1/chat ────► User's RAG               │
│                     (validates key)     (cached + guarded)      │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

| Software | Version |
|----------|---------|
| Python | 3.10+ |
| Node.js | 18+ |
| Anthropic API Key | Required |

### Step 1: Backend Setup

```powershell
cd crawler-rag

# Create virtual environment
python -m venv venv
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Set API key
$env:ANTHROPIC_API_KEY = "sk-ant-api03-your-key"

# Start server
cd src
python api.py
```

✅ Backend runs on: **http://localhost:8000**

### Step 2: Frontend Setup

```powershell
cd crawler-rag\frontend
npm install
npm run dev
```

✅ Frontend runs on: **http://localhost:5173**

### Step 3: Use the Application

1. Open **http://localhost:5173**
2. **Register** with name and email
3. **Copy your API key** (shown only once!)
4. Upload files or start a crawl
5. Query your data

---

## 🔌 API Endpoints

### Authentication
All endpoints require `X-API-Key` header (except `POST /users`).

### User Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/users` | Create user, returns API key |
| GET | `/users/me` | Get current user info |
| GET | `/users/{id}` | Get user by ID |
| POST | `/users/{id}/regenerate-key` | Regenerate API key |
| DELETE | `/users/{id}` | Delete user and all data |

### File Upload
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/upload` | Upload CSV/PDF/TXT file |
| GET | `/uploads` | List user's uploads |
| GET | `/uploads/{id}` | Get upload status |

### Web Crawler
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/crawl` | Create and start crawl |
| GET | `/crawl/{id}` | Get crawl status |
| POST | `/crawl/{id}/cancel` | Cancel running crawl |

### RAG Query (with Cache + Guardrails)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/query` | Query with caching and guardrails |
| POST | `/search` | Search without LLM (free) |

### Cache Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/cache/stats` | Get cache statistics |
| POST | `/cache/clear` | Clear user's cache |

### Index Management
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/index/stats` | Get index statistics |
| GET | `/index/pages` | List indexed pages |
| POST | `/index/clear` | Clear all indexed data |

### Public API (For Embed)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/chat` | Public chat endpoint |

### Utilities
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/embed-code` | Get JS embed code |
| GET | `/health` | Health check |
| GET | `/stats` | System statistics |

### 🤖 Chat API (NEW)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/chat/session` | Start new chat session |
| GET | `/api/chat/session/{id}` | Get session history |
| POST | `/api/chat/message` | Send message, get AI response |
| POST | `/api/chat/session/{id}/close` | Close a session |
| POST | `/api/chat/agent/register` | Register agent config |
| GET | `/api/chat/agent/{id}` | Get agent config |

---

## 🤖 Chat API Documentation

### Endpoint 1: Start Session
**POST** `/api/chat/session`

Request:
```json
{
  "agent_id": "support-bot-1",
  "metadata": {"source": "website"}
}
```

Response:
```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "agent_id": "support-bot-1",
  "welcome_message": "Hello! How can I help you today?",
  "suggestions": ["What products do you offer?", "Tell me about pricing", "I need help"],
  "created_at": "2025-04-07T10:30:00",
  "status": "active"
}
```

### Endpoint 2: Get Session History
**GET** `/api/chat/session/{session_id}`

Response:
```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "agent_id": "support-bot-1",
  "status": "active",
  "created_at": "2025-04-07T10:30:00",
  "message_count": 4,
  "history": [
    {
      "message_id": "msg-001",
      "role": "bot",
      "content": "Hello! How can I help you today?",
      "timestamp": "2025-04-07T10:30:00",
      "suggestions": ["What products do you offer?"]
    },
    {
      "message_id": "msg-002",
      "role": "user",
      "content": "What products do you have?",
      "timestamp": "2025-04-07T10:30:15"
    }
  ]
}
```

### Endpoint 3: Send Message
**POST** `/api/chat/message`

Request:
```json
{
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "message": "What products do you offer?"
}
```

Response:
```json
{
  "message_id": "msg-003",
  "session_id": "550e8400-e29b-41d4-a716-446655440000",
  "response": "We offer a range of products including Widget Pro, Gadget Basic, and Tool Master...",
  "products": [
    {"id": "1", "name": "Widget Pro", "price": 99.99, "category": "Widgets"}
  ],
  "suggestions": ["Tell me more about Widget Pro", "Show me pricing", "How do I order?"],
  "category_label": "Products",
  "category_url": "/products?search=products",
  "timestamp": "2025-04-07T10:30:20",
  "tokens_used": 150,
  "latency_ms": 850
}
```

### Database Schema

**chat_sessions**
| Column | Type | Description |
|--------|------|-------------|
| session_id | UUID | Primary key |
| agent_id | UUID | Agent/bot identifier |
| created_at | Timestamp | Session start time |
| status | Enum | active / closed |
| welcome_message | Text | Initial greeting |

**chat_messages**
| Column | Type | Description |
|--------|------|-------------|
| message_id | UUID | Primary key |
| session_id | UUID | Foreign key |
| role | Enum | user / bot |
| content | Text | Message content |
| timestamp | Timestamp | Message time |
| products | JSONB | Product recommendations |
| suggestions | JSONB | Follow-up suggestions |
| category_label | Varchar | Category name |
| category_url | Varchar | Category link |

---

## 📦 RAG Response Format

```json
{
  "query": "What products do you offer?",
  "answer": "Based on the indexed content, we offer...",
  "confidence": 85,
  "grounded": true,
  "sources": [
    {
      "title": "products.csv - csv",
      "url": "file://products.csv",
      "content_snippet": "Product: Widget A...",
      "relevance_score": 0.92
    }
  ],
  "reasoning": "Retrieved 5 chunks from 2 sources. Average relevance: 89%.",
  "retrieved_count": 5,
  "tokens_used": 450,
  "latency_ms": 1250,
  "cache_hit": false,
  "cache_hit_type": null,
  "guardrail_triggered": false,
  "guardrail_reason": null
}
```

### Response Fields Explained

| Field | Description |
|-------|-------------|
| `confidence` | 0-100 score based on source relevance |
| `grounded` | `true` if answer is based on sources |
| `cache_hit` | `true` if served from cache |
| `cache_hit_type` | `"exact"` or `"similar"` |
| `guardrail_triggered` | `true` if guardrail activated |
| `guardrail_reason` | Why guardrail triggered |

---

## 💾 Caching System

### How It Works

1. **Exact Match** - Same query returns cached response instantly
2. **Similar Match** - 85%+ similar queries use cached response
3. **Per-User Isolation** - Each user has separate cache
4. **Auto-Invalidation** - Cache clears when new content is indexed

### Cache Benefits

| Metric | Without Cache | With Cache |
|--------|--------------|------------|
| Latency | 1000-3000ms | 1-5ms |
| API Cost | $0.01/query | $0 (cached) |
| Rate Limit | Uses 1 RPM | Uses 0 RPM |

### Cache Statistics

```bash
curl http://localhost:8000/cache/stats \
  -H "X-API-Key: sk-xxxxx"
```

Response:
```json
{
  "total_queries": 100,
  "cache_hits": 65,
  "cache_misses": 35,
  "exact_hits": 45,
  "similar_hits": 20,
  "hit_rate_percent": 65.0,
  "llm_calls_saved": 65,
  "estimated_cost_saved": 0.65
}
```

---

## 🛡️ Guardrails System

### What Guardrails Prevent

1. **Hallucination** - Won't make up information
2. **Out-of-scope answers** - Only uses indexed content
3. **False confidence** - Reduces confidence when uncertain

### Guardrail Triggers

| Trigger | Response |
|---------|----------|
| No relevant content found | "I couldn't find relevant information..." |
| Low relevance scores | Confidence reduced to ≤30% |
| Answer contains uncertainty | `guardrail_triggered: true` |

### Example Guarded Response

```json
{
  "answer": "I don't have enough information in the indexed content to answer this question about quantum physics.",
  "confidence": 25,
  "grounded": false,
  "guardrail_triggered": true,
  "guardrail_reason": "Insufficient information in indexed content"
}
```

---

## 📱 JavaScript Embed Widget

### Get Embed Code

```bash
curl http://localhost:8000/embed-code \
  -H "X-API-Key: sk-xxxxx"
```

### Integration Steps

1. Copy the embed code from the response
2. Paste before `</body>` in your HTML
3. Chat widget appears in bottom-right corner

### Widget Features

- Floating chat button
- Expandable chat window
- Real-time responses
- Error handling
- Mobile responsive

---

## 📁 Project Structure

```
crawler-rag/
├── src/
│   ├── api.py              # FastAPI server (all endpoints)
│   ├── user_service.py     # User/tenant management
│   ├── file_processor.py   # CSV/PDF processing
│   ├── crawler_service.py  # Async web crawler
│   ├── page_index.py       # ChromaDB (multi-tenant)
│   ├── rag_engine.py       # RAG + Cache + Guardrails
│   └── __init__.py
├── frontend/
│   ├── src/
│   │   ├── App.jsx         # React application
│   │   ├── index.css       # Styles
│   │   └── main.jsx
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── user_data/              # User data storage
├── rag_cache/              # Query cache (per-user)
├── crawled_data/           # Crawl storage
├── chroma_db/              # Vector database
├── requirements.txt
└── README.md
```

---

## 🔒 Security Features

| Feature | Implementation |
|---------|----------------|
| API Keys | SHA-256 hashed storage |
| Key Display | Full key shown only at creation |
| Data Isolation | Per-user ChromaDB collections |
| Cache Isolation | Per-user cache directories |
| Request Validation | Pydantic models with constraints |

---

## 🏷️ Tech Stack

| Component | Technology |
|-----------|------------|
| Backend | FastAPI + Python 3.10+ |
| Frontend | React 18 + Vite |
| Vector DB | ChromaDB |
| Embeddings | sentence-transformers (all-MiniLM-L6-v2) |
| LLM | Claude (claude-sonnet-4-20250514) |
| Crawler | aiohttp + BeautifulSoup |
| PDF | PyMuPDF / pypdf |
| Cache | JSON file-based (per-user) |

---

## 📊 Performance Expectations

| Operation | Expected Latency |
|-----------|-----------------|
| Upload (per 100 rows CSV) | 2-5 seconds |
| Crawl (per page) | 1-2 seconds |
| Query (cache miss) | 1-3 seconds |
| Query (cache hit) | 1-5 ms |
| Search (no LLM) | 50-200 ms |

---

## 🐛 Troubleshooting

### "ANTHROPIC_API_KEY not configured"
```powershell
$env:ANTHROPIC_API_KEY = "sk-ant-api03-your-key"
```

### "Invalid API key"
- Check you're using the full API key (not masked version)
- Regenerate key if lost: `POST /users/{id}/regenerate-key`

### "No content indexed"
- Upload a file or run a crawl first
- Check `/uploads` for processing status

### Cache not working
- Check `/cache/stats` endpoint
- Cache is per-user, ensure same API key

---

## 🔗 Links

- **GitHub:** https://github.com/shomronj/agent-builder
- **Branch:** `integrated-rag-page-index-with-crawler`
