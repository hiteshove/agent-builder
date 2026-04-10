FROM python:3.11-slim

WORKDIR /app

RUN apt-get update && apt-get install -y \
    build-essential \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --trusted-host pypi.org --trusted-host files.pythonhosted.org -r requirements.txt
RUN pip install --no-cache-dir --trusted-host pypi.org --trusted-host files.pythonhosted.org python-dotenv openai

COPY src/ ./src/

RUN mkdir -p chroma_db rag_cache user_data crawled_data data

ENV HOST=0.0.0.0
ENV PORT=8001
ENV PYTHONPATH=/app/src

EXPOSE 8001

WORKDIR /app/src

CMD ["python", "-m", "uvicorn", "api:app", "--host", "0.0.0.0", "--port", "8001"]