# Agent Builder

A powerful Agent Builder application with a NestJS backend, Next.js frontend, and Python AI/RAG service.

## 🚀 Quick Start (Production/Deployment)

If you just want to run the application without building the code, follow these steps:

### 1. Download Configuration Files
Download the production `docker-compose` file and the environment template:

```bash
# Download docker-compose file
curl -o docker-compose.yml https://raw.githubusercontent.com/shomronj/agent-builder/agent-creation-BE/docker-compose.yml

# Download environment template
curl -o .env https://raw.githubusercontent.com/shomronj/agent-builder/agent-creation-BE/.env.example
```

### 2. Configure Environment

Open the `.env` file and fill in your secrets (passwords, API keys, etc.):

```bash
# Edit the file with your favorite editor
nano .env
```

**Important:** You must set these required keys:
- `ANTHROPIC_API_KEY` - For AI/LLM responses
- `OPENAI_API_KEY` - For embeddings
- `POSTGRES_PASSWORD` - Database password
- `JWT_SECRET` - Authentication secret

### 3. Run the Application

Start all services (Backend, Frontend, AI, Database) with a single command:

```bash
docker-compose up -d
```

The application will be available at:

* **Frontend**: <http://localhost:3000>
* **Backend API**: <http://localhost:8000>
* **AI Service**: <http://localhost:8001>
* **AI Swagger Docs**: <http://localhost:8001/docs>
* **PGAdmin**: <http://localhost:8080>

---

## 🛠️ Development Setup

If you want to contribute to the code or build it locally:

1. **Clone the repository**:

```bash
    git clone https://github.com/shomronj/agent-builder.git
    cd agent-builder
    git checkout agent-creation-BE
```

2. **Initialize Submodules**:

```bash
    git submodule update --init --recursive
```

3. **Setup Environment**:

```bash
    cp .env.example .env
    # Edit .env with your local development secrets
```

4. **Run with Docker Compose**:

```bash
    # This builds the images from your local source code
    docker-compose up -d --build
```

    Or run services individually:

```bash
    # Terminal 1: AI Service + Database
    docker-compose up --build ai-service postgres pgadmin

    # Terminal 2: Backend
    docker-compose up --build nest-app

    # Terminal 3: Frontend
    docker-compose up --build nextjs-frontend
```

---

## 🤖 AI Service API

The AI Service provides RAG (Retrieval-Augmented Generation) capabilities:

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/health` | GET | No | Health check |
| `/docs` | GET | No | Swagger UI |
| `/agents/{agentId}/ingest` | POST | Token | Ingest files |
| `/agents/{agentId}/status/{jobId}` | GET | No | Check progress |
| `/agents/{agentId}/query` | POST | No | RAG query |

**Token Authentication:** The `/ingest` endpoint requires `X-Ingestion-Token` header matching `AI_INGESTION_BACKEND_TOKEN` in `.env`.

---

## 📦 Project Structure

* `AI_python_v2/`: AI RAG Service (FastAPI + ChromaDB)
* `BE-Nestjs/`: Backend API (NestJS)
* `FE-Nextjs/`: Frontend Application (Next.js)
* `docker-compose.yml`: Development compose file (builds from source)
* `.env`: Environment variables

---

## 📋 Default Credentials

| Service | Username/Email | Password |
|---------|----------------|----------|
| Super Admin | admin@example.com | Admin@123 |
| pgAdmin | admin@admin.com | admin123 |
| PostgreSQL | postgres | postgres123 |