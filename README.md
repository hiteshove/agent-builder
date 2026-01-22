# Agent Builder

A powerful Agent Builder application with a NestJS backend and Next.js frontend.

## 🚀 Quick Start (Production/Deployment)

If you just want to run the application without building the code, follow these steps:

### 1. Download Configuration Files

Download the production `docker-compose.prod.yml` file and the environment template:

```bash
# Download docker-compose file
curl -o docker-compose.yml https://raw.githubusercontent.com/shomronj/agent-builder/main/docker-compose.prod.yml

# Download environment template
curl -o .env https://raw.githubusercontent.com/shomronj/agent-builder/main/.env.example
```

### 2. Configure Environment

Open the `.env` file and fill in your secrets (passwords, API keys, etc.):

```bash
# Edit the file with your favorite editor
nano .env
```

**Important:** You must set secure passwords for `POSTGRES_PASSWORD`, `JWT_SECRET`, etc.

### 3. Run the Application

Start all services (Backend, Frontend, Database) with a single command:

```bash
docker-compose up -d
```

The application will be available at:

* **Frontend**: <http://localhost:3000>
* **Backend API**: <http://localhost:8000>
* **PGAdmin**: <http://localhost:8080>

---

## 🛠️ Development Setup

If you want to contribute to the code or build it locally:

1. **Clone the repository**:

    ```bash
    git clone https://github.com/shomronj/agent-builder.git
    cd agent-builder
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

## 📦 Project Structure

* `BE-Nestjs/`: Backend API (NestJS)
* `FE-Nextjs/`: Frontend Application (Next.js)
* `docker-compose.yml`: Development compose file (builds from source)
* `docker-compose.prod.yml`: Production compose file (uses pre-built images)
