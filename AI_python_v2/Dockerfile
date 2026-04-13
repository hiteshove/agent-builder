# syntax=docker/dockerfile:1
# =============================================================================
# AI RAG Service - Optimized Dockerfile (with SSL bypass for corporate proxy)
# =============================================================================

FROM python:3.11-slim AS builder
WORKDIR /app

# Install build dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && update-ca-certificates

# Copy requirements first (layer caching)
COPY requirements.txt .

# Install Python dependencies with SSL bypass (corporate proxy fix)
RUN --mount=type=cache,target=/root/.cache/pip \
    pip install --upgrade pip \
    --trusted-host pypi.org \
    --trusted-host files.pythonhosted.org && \
    pip install -r requirements.txt \
    --trusted-host pypi.org \
    --trusted-host files.pythonhosted.org

# --------------------------------------------------------------------------
# Stage 2: Runtime
# --------------------------------------------------------------------------
FROM python:3.11-slim AS runtime
WORKDIR /app

# Install runtime dependencies
RUN apt-get update && apt-get install -y --no-install-recommends \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && update-ca-certificates

# Copy installed packages from builder
COPY --from=builder /usr/local/lib/python3.11/site-packages /usr/local/lib/python3.11/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# Copy application source code
COPY src/ ./src/

# Create directories for persistent data
RUN mkdir -p chroma_db rag_cache user_data crawled_data data

# Environment configuration
ENV HOST=0.0.0.0 \
    PORT=8001 \
    PYTHONPATH=/app/src \
    PYTHONUNBUFFERED=1 \
    REQUESTS_CA_BUNDLE=/etc/ssl/certs/ca-certificates.crt \
    SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=30s --retries=3 \
    CMD curl -f http://localhost:8001/health || exit 1

EXPOSE 8001
WORKDIR /app/src
CMD ["python", "-m", "uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8001"]
