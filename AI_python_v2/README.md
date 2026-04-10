# 🕷️ Crawler + RAG Platform (AI_python_v2)

AI-powered document Q&A system with web crawling and chat capabilities.

---

## 🎯 What It Does

- Upload CSV, PDF, TXT files → AI answers questions about them
- Crawl websites → Index and search content
- Chat API → Embed AI chat on any website
- Multi-user → Each user has isolated data

---

## 📦 Requirements

| Software | Version | Download |
|----------|---------|----------|
| Python | 3.10+ | https://www.python.org/downloads/ |
| Node.js | 18+ | https://nodejs.org/ |

**Also needed:** Anthropic API Key from https://console.anthropic.com/

---

## 🚀 Setup Instructions

### Step 1: Clone Project

```bash
git clone -b FE-MOCK https://github.com/shomronj/agent-builder.git
cd agent-builder/AI_python_v2
```

### Step 2: Backend Setup

```powershell
# Create virtual environment
python -m venv venv

# Activate it
.\venv\Scripts\Activate

# Install packages
pip install -r requirements.txt

# Copy env file and add your API key
copy .env.example .env
notepad .env

# Start server
cd src
python api.py
```

✅ **Backend:** http://localhost:8001

### Step 3: Frontend Setup

Open **NEW terminal**:

```powershell
cd AI_python_v2/frontend

# Install packages
npm install

# Copy env file
copy .env.example .env

# Start frontend
npm run dev
```

✅ **Frontend:** http://localhost:5173

---

## ✅ Verify Setup

| Check | URL |
|-------|-----|
| Backend Health | http://localhost:8001/health |
| API Docs | http://localhost:8001/docs |
| Frontend | http://localhost:5173 |

---

## 🖥️ How to Use

1. Open http://localhost:5173
2. Click **Register** → Enter name & email
3. **Save your API key** (shown only once!)
4. **Upload** tab → Upload CSV/PDF/TXT file
5. **Query** tab → Ask questions about your data

---

## 🔌 API Endpoints

| Endpoint | Method | Description |
|----------|--------|-------------|
| /users | POST | Create user, get API key |
| /users/me | GET | Get your info |
| /upload | POST | Upload file |
| /query | POST | Ask AI a question |
| /crawl | POST | Start web crawl |
| /api/chat/session | POST | Start chat session |
| /api/chat/message | POST | Send chat message |
| /health | GET | Health check |
| /docs | GET | Swagger docs |

**Header required:** `X-API-Key: your-api-key`

---

## 🐛 Common Issues

| Problem | Solution |
|---------|----------|
| python not recognized | Reinstall Python, check "Add to PATH" |
| npm not recognized | Reinstall Node.js |
| ANTHROPIC_API_KEY error | Add key to .env file |
| Port 8001 in use | Close other terminals |
| CORS error | Check backend is running |

---

## 📁 Project Structure
---

## 🛑 Stop Servers

Press `Ctrl + C` in each terminal.


## 🐳 Run with Docker

To build and start the service with Docker, run:

```bash
docker build -t my-ai-app .
docker run -p 8001:8001 --env-file .env -v $(pwd)/user_data:/app/user_data my-ai-app
```

- Replace `my-ai-app` with any image name you prefer.
- The `--env-file .env` flag passes environment variables (if you have a `.env` file).
- The `-v $(pwd)/user_data:/app/user_data` mounts the user data folder for persistence (optional).

