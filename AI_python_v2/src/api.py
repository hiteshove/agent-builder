"""
AI RAG Service - Clean Agent-Based API
======================================

PRODUCTION ENDPOINTS (For Sourav/Backend):
------------------------------------------
1. POST /agents/{agentId}/ingest        -> Ingest files (TOKEN REQUIRED)
2. GET  /agents/{agentId}/status/{jobId} -> Check progress
3. POST /agents/{agentId}/query/search  -> Vector search only (NO LLM)
4. POST /agents/{agentId}/query/rag     -> Full RAG with Claude

INFRASTRUCTURE:
---------------
- GET /health -> Health check

TOKEN SETUP:
------------
Both Backend (Sourav) and AI must have SAME token in .env:
AI_INGESTION_BACKEND_TOKEN="sk-ant-ingest-1-xxx..."

Token is ONLY required for /ingest endpoint.
"""

import os
import asyncio
import logging
import time
import aiohttp
import ssl

# SSL context for bypassing certificate verification (corporate proxy)
ssl_context = ssl.create_default_context()
ssl_context.check_hostname = False
ssl_context.verify_mode = ssl.CERT_NONE
from typing import List, Optional, Dict, Any
from contextlib import asynccontextmanager
from datetime import datetime

# Load environment variables from .env file (at project root)
from dotenv import load_dotenv
from pathlib import Path

# .env is at: agent-builder-push/.env (2 levels up from src/)
env_path = Path(__file__).resolve().parent.parent.parent / ".env"
load_dotenv(env_path)

from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends, Header, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

from page_index import MultiTenantPageIndex, create_multi_tenant_index, HybridPageIndex, create_hybrid_page_index
from rag_engine import RAGEngine, create_rag_engine

from file_processor import FileProcessor, create_file_processor

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# =============================================================================
# INGESTION TOKEN - MUST MATCH BETWEEN BACKEND AND AI
# =============================================================================
#
# Backend .env (Sourav):   AI_INGESTION_BACKEND_TOKEN="sk-ant-ingest-1-xxx..."
# AI .env (This service):  AI_INGESTION_BACKEND_TOKEN="sk-ant-ingest-1-xxx..."
#
# BOTH MUST HAVE THE SAME TOKEN VALUE!
# Token is ONLY required for POST /agents/{id}/ingest endpoint.
#
# =============================================================================

AI_INGESTION_BACKEND_TOKEN = os.getenv(
    "AI_INGESTION_BACKEND_TOKEN",
    "sk-ant-ingest-1-OAynTW6UBPDaehhtU5z46oe1ozqbqYso78Xp1F46EqA4HLxC2fpinLe_HzKs1iqaYRKcDVrQHcqZQr3QiJG4CQ-azOC8QAA_"
)
BACKEND_API_URL = os.getenv("BACKEND_API_URL", "http://localhost:8000")
INGESTION_CALLBACK_PATH_TEMPLATE = os.getenv(
    "AI_INGESTION_CALLBACK_PATH_TEMPLATE",
    "/agents/{agentId}/ingestion/callback"
)

# Global instances
page_index: MultiTenantPageIndex = None
file_processor: FileProcessor = None
rag_engines: Dict[str, RAGEngine] = {}
ingestion_jobs: Dict[str, Dict] = {}
test_files_storage: Dict[str, bytes] = {}  # For local testing only


# =============================================================================
# AUTHENTICATION
# =============================================================================

async def verify_ingestion_token(x_ingestion_token: str = Header(None, alias="X-Ingestion-Token")) -> bool:
    """
    Verify ingestion token from Backend

    Backend sends: X-Ingestion-Token: <token>
    AI validates: token == AI_INGESTION_BACKEND_TOKEN

    ONLY used by: POST /agents/{agentId}/ingest
    """
    if not x_ingestion_token:
        raise HTTPException(status_code=401, detail="Missing X-Ingestion-Token header")

    if x_ingestion_token != AI_INGESTION_BACKEND_TOKEN:
        logger.warning("Invalid ingestion token - mismatch")
        raise HTTPException(status_code=401, detail="Invalid ingestion token")

    logger.info("Ingestion token validated")
    return True


# =============================================================================
# HELPER FUNCTIONS
# =============================================================================

def get_agent_collection_name(workspace_id: str, agent_id: str) -> str:
    """Generate ChromaDB collection name for agent"""
    return f"workspace_{workspace_id}_agent_{agent_id}"


def get_agent_rag_engine(workspace_id: str, agent_id: str) -> RAGEngine:
    """Get or create RAG engine for agent"""
    collection_name = get_agent_collection_name(workspace_id, agent_id)

    if collection_name not in rag_engines:
        agent_index = page_index.get_user_index(collection_name)
        rag_engines[collection_name] = create_rag_engine(page_index=agent_index, cache_enabled=True)
        logger.info(f"Created RAG engine for agent: {agent_id}")

    return rag_engines[collection_name]


async def download_file_from_url(url: str, timeout: int = 120) -> bytes:
    """Download file from URL (S3 signed URL or HTTP URL)"""
    try:
        # Rewrite localhost URLs to Docker network names
        if "localhost:8000" in url:
            url = url.replace("localhost:8000", "nest-app:8000")
            logger.info(f"Rewritten URL to Docker network: {url}")
        if "localhost:8001" in url:
            url = url.replace("localhost:8001", "ai-service:8001")
        
        headers = {}
        # Add ingestion token for internal backend requests
        if AI_INGESTION_BACKEND_TOKEN and ("nest-app" in url or "localhost:8000" in url or "ingestion-download" in url):
            headers["X-Ingestion-Token"] = AI_INGESTION_BACKEND_TOKEN

        async with aiohttp.ClientSession(connector=aiohttp.TCPConnector(ssl=ssl_context)) as session:
            async with session.get(url, headers=headers, timeout=aiohttp.ClientTimeout(total=timeout)) as response:
                if response.status != 200:
                    raise Exception(f"Download failed: status {response.status}")
                content = await response.read()
                logger.info(f"Downloaded {len(content)} bytes")
                return content
    except asyncio.TimeoutError:
        raise Exception(f"Download timeout after {timeout}s")
    except Exception as e:
        logger.error(f"Download error: {e}")
        raise


async def notify_nest_ingestion_callback(
    agent_id: str,
    payload: Dict[str, Any],
    max_attempts: int = 3,
) -> bool:
    """
    Notify Nest backend about ingestion state transition/final status.
    Uses the shared ingestion token in X-Ingestion-Token header.
    """
    callback_path = INGESTION_CALLBACK_PATH_TEMPLATE.replace("{agentId}", agent_id)
    callback_url = f"{BACKEND_API_URL.rstrip('/')}{callback_path}"
    headers = {
        "Content-Type": "application/json",
        "X-Ingestion-Token": AI_INGESTION_BACKEND_TOKEN,
    }

    for attempt in range(1, max_attempts + 1):
        try:
            async with aiohttp.ClientSession(connector=aiohttp.TCPConnector(ssl=ssl_context)) as session:
                async with session.post(
                    callback_url,
                    json=payload,
                    headers=headers,
                    timeout=aiohttp.ClientTimeout(total=20),
                ) as response:
                    response_text = await response.text()
                    if 200 <= response.status < 300:
                        logger.info(
                            f"Callback sent to Nest (attempt {attempt}) "
                            f"agent:{agent_id} status:{payload.get('status')}"
                        )
                        return True

                    logger.warning(
                        f"Callback failed (attempt {attempt}) status:{response.status} "
                        f"url:{callback_url} body:{response_text[:300]}"
                    )
        except Exception as e:
            logger.warning(
                f"Callback exception (attempt {attempt}) agent:{agent_id} error:{e}"
            )

        await asyncio.sleep(attempt * 1.5)

    logger.error(f"Failed to send callback to Nest after {max_attempts} attempts")
    return False


def build_ingestion_status_message(status: str, failure_reason: Optional[str] = None) -> str:
    """Return a user-friendly ingestion status message for Nest callback payloads."""
    if status == "failed":
        return f"Agent setup failed: {failure_reason}" if failure_reason else "Agent setup failed."
    if status == "ready":
        return "Agent setup completed successfully."
    if status == "running":
        return "Agent ingestion is running."
    if status == "queued":
        return "Agent ingestion is queued."
    return f"Ingestion status: {status}"


def extract_failure_reason(file_results: List[Dict[str, Any]], fallback_error: Optional[str] = None) -> Optional[str]:
    """Pick the most actionable failure reason from file-level errors, fallback to generic error."""
    for result in file_results:
        if result.get("status") == "failed" and result.get("error"):
            filename = result.get("filename") or "unknown file"
            return f"{filename}: {result.get('error')}"
    return fallback_error


# =============================================================================
# STARTUP
# =============================================================================

@asynccontextmanager
async def lifespan(app: FastAPI):
    global page_index, file_processor

    page_index = create_multi_tenant_index("./chroma_db", batch_size=100)
    file_processor = create_file_processor()

    # Check required environment variables
    anthropic_key = os.getenv("ANTHROPIC_API_KEY")
    ingestion_token = os.getenv("AI_INGESTION_BACKEND_TOKEN")

    logger.info("=" * 60)
    logger.info("AI RAG Service Started")
    logger.info("=" * 60)
    logger.info("ENVIRONMENT:")
    logger.info(f"  - ANTHROPIC_API_KEY: {'Set' if anthropic_key else 'Missing!'}")
    logger.info(f"  - AI_INGESTION_BACKEND_TOKEN: {'Set' if ingestion_token else 'Using default'}")
    logger.info(f"  - BACKEND_API_URL: {BACKEND_API_URL}")
    logger.info("=" * 60)
    logger.info("PRODUCTION ENDPOINTS:")
    logger.info("  1. POST /agents/{agentId}/ingest         [TOKEN REQUIRED]")
    logger.info("  2. GET  /agents/{agentId}/status/{jobId}")
    logger.info("  3. POST /agents/{agentId}/query/search   [Vector Search - FREE]")
    logger.info("  4. POST /agents/{agentId}/query/rag      [RAG + Claude - PAID]")
    logger.info("=" * 60)

    if not anthropic_key:
        logger.warning("ANTHROPIC_API_KEY not set! /query/rag endpoint will fail.")

    yield

    logger.info("Shutting down AI RAG Service")


# =============================================================================
# FASTAPI APP
# =============================================================================

app = FastAPI(
    title="AI RAG Service",
    description="Agent-based RAG API with dual query modes: Vector Search (free) and RAG (paid).",
    version="4.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# =============================================================================
# REQUEST/RESPONSE MODELS
# =============================================================================

class FileInfo(BaseModel):
    fileId: str
    filename: str
    mimeType: str
    downloadUrl: str


class IngestRequest(BaseModel):
    agentId: str
    workspaceId: str
    userId: str
    files: List[FileInfo]


class IngestResponse(BaseModel):
    jobId: str
    agentId: str
    status: str
    message: str


class StatusResponse(BaseModel):
    jobId: str
    agentId: str
    workspaceId: str
    status: str  # queued, running, ready, failed
    progress: int  # 0-100
    stage: Optional[str] = None
    filesProcessed: Optional[int] = None
    totalFiles: Optional[int] = None
    chunksIndexed: Optional[int] = None
    error: Optional[str] = None
    startedAt: Optional[str] = None
    completedAt: Optional[str] = None


class ChatMessage(BaseModel):
    """Single chat message for conversation history"""
    role: str  # "user" or "assistant"
    content: str


class QueryRequest(BaseModel):
    query: str
    agentId: str
    workspaceId: str
    nResults: int = Field(default=5, ge=1, le=20)
    skipCache: bool = False
    chatHistory: Optional[List[ChatMessage]] = None  # Conversation history


class SourceInfo(BaseModel):
    url: str
    title: str
    contentSnippet: str
    relevanceScore: float
    docType: str


# Response for Vector Search (no LLM)
class SearchResponse(BaseModel):
    """Response for hybrid search - LLM formatted results"""
    query: str
    answer: str = ""
    results: List[SourceInfo]
    totalResults: int
    latencyMs: int
    intent: str = "search"
    queryType: str = "specific"
    formatted: bool = False
    agentType: str = "hybrid_page_index"


# Response for RAG (with LLM)
class RAGResponse(BaseModel):
    """Response for full RAG - includes LLM-generated answer"""
    query: str
    answer: str
    confidence: int
    grounded: bool
    sources: List[SourceInfo]
    reasoning: str
    reasoningDetails: Optional[Dict] = None
    tokensUsed: int
    latencyMs: int
    cacheHit: bool
    cacheHitType: Optional[str] = None
    guardrailTriggered: bool
    guardrailReason: Optional[str] = None
    agentType: str = "rag"


# =============================================================================
# HEALTH ENDPOINT
# =============================================================================

@app.get("/health", tags=["Infrastructure"])
async def health_check():
    """Health check - No authentication"""
    return {
        "status": "healthy",
        "service": "AI RAG Service",
        "version": "4.0.0",
        "timestamp": datetime.now().isoformat(),
        "endpoints": {
            "search": "/agents/{agentId}/query/search",
            "rag": "/agents/{agentId}/query/rag"
        }
    }


# =============================================================================
# ENDPOINT 1: INGEST (TOKEN REQUIRED)
# =============================================================================

@app.post("/agents/{agent_id}/ingest", response_model=IngestResponse, tags=["Production API"])
async def ingest_files(
    agent_id: str,
    request: IngestRequest,
    background_tasks: BackgroundTasks,
    authenticated: bool = Depends(verify_ingestion_token)
):
    """
    INGEST FILES (TOKEN REQUIRED)

    Header: X-Ingestion-Token: <same-token-as-backend>

    - Downloads files from URLs
    - Processes and embeds into ChromaDB
    - Returns jobId for status polling
    """
    if agent_id != request.agentId:
        raise HTTPException(status_code=400, detail="Agent ID mismatch")

    if not request.files:
        raise HTTPException(status_code=400, detail="No files provided")

    job_id = f"job_{agent_id}_{int(time.time())}"

    ingestion_jobs[job_id] = {
        "jobId": job_id,
        "agentId": request.agentId,
        "workspaceId": request.workspaceId,
        "userId": request.userId,
        "status": "queued",
        "progress": 0,
        "stage": "queued",
        "filesProcessed": 0,
        "totalFiles": len(request.files),
        "chunksIndexed": 0,
        "error": None,
        "startedAt": datetime.now().isoformat(),
        "completedAt": None
    }

    async def process_ingestion():
        try:
            ingestion_jobs[job_id]["status"] = "running"
            ingestion_jobs[job_id]["stage"] = "downloading"
            ingestion_jobs[job_id]["progress"] = 5

            collection_name = get_agent_collection_name(request.workspaceId, request.agentId)
            all_pages = []
            files_processed = 0
            file_results = []

            for file_info in request.files:
                try:
                    ingestion_jobs[job_id]["stage"] = f"downloading: {file_info.filename}"
                    content = await download_file_from_url(file_info.downloadUrl)

                    ingestion_jobs[job_id]["stage"] = f"processing: {file_info.filename}"
                    progress_base = 10 + (files_processed / len(request.files)) * 50
                    ingestion_jobs[job_id]["progress"] = int(progress_base)

                    file_type = file_processor.get_mime_type(file_info.mimeType)
                    documents = file_processor.process_file(content, file_info.filename, file_type)

                    for doc in documents:
                        all_pages.append({
                            "page_id": f"{file_info.fileId}_{doc.doc_id}",
                            "url": file_info.downloadUrl,
                            "title": f"{file_info.filename} - {doc.doc_type}",
                            "content": doc.content,
                            "metadata": {
                                "file_id": file_info.fileId,
                                "agent_id": request.agentId,
                                "workspace_id": request.workspaceId,
                                "source": doc.source,
                                "doc_type": doc.doc_type,
                                "page_number": doc.page_number,
                                "row_number": doc.row_number,
                                **(doc.metadata or {})
                            }
                        })

                    files_processed += 1
                    ingestion_jobs[job_id]["filesProcessed"] = files_processed
                    logger.info(f"Processed: {file_info.filename} ({len(documents)} chunks)")
                    file_results.append({
                        "fileId": file_info.fileId,
                        "filename": file_info.filename,
                        "mimeType": file_info.mimeType,
                        "fileUrlUsed": file_info.downloadUrl,
                        "status": "completed",
                        "chunksIndexed": len(documents),
                    })

                except Exception as e:
                    logger.error(f"Error processing {file_info.filename}: {e}")
                    file_results.append({
                        "fileId": file_info.fileId,
                        "filename": file_info.filename,
                        "mimeType": file_info.mimeType,
                        "fileUrlUsed": file_info.downloadUrl,
                        "status": "failed",
                        "chunksIndexed": 0,
                        "error": str(e),
                    })

            if not all_pages:
                ingestion_jobs[job_id]["status"] = "failed"
                ingestion_jobs[job_id]["error"] = "No content extracted from files"
                ingestion_jobs[job_id]["completedAt"] = datetime.now().isoformat()
                failure_reason = extract_failure_reason(file_results, "No content extracted from files")
                await notify_nest_ingestion_callback(
                    request.agentId,
                    {
                        "jobId": job_id,
                        "agentId": request.agentId,
                        "workspaceId": request.workspaceId,
                        "userId": request.userId,
                        "status": "failed",
                        "totalFiles": len(request.files),
                        "filesProcessed": files_processed,
                        "totalChunksIndexed": 0,
                        "error": "No content extracted from files",
                        "statusMessage": build_ingestion_status_message("failed", failure_reason),
                        "failureReason": failure_reason,
                        "completedAt": ingestion_jobs[job_id]["completedAt"],
                        "files": file_results,
                    },
                )
                return

            ingestion_jobs[job_id]["stage"] = "embedding"
            ingestion_jobs[job_id]["progress"] = 60

            def progress_callback(current, total):
                progress = 60 + int((current / total) * 35)
                ingestion_jobs[job_id]["progress"] = progress

            result = page_index.add_pages_batch(
                user_id=collection_name,
                pages=all_pages,
                progress_callback=progress_callback
            )

            total_chunks = result.get("total_chunks", 0)

            if collection_name in rag_engines:
                rag_engines[collection_name].invalidate_cache(collection_name)

            ingestion_jobs[job_id]["status"] = "ready"
            ingestion_jobs[job_id]["stage"] = "completed"
            ingestion_jobs[job_id]["progress"] = 100
            ingestion_jobs[job_id]["chunksIndexed"] = total_chunks
            ingestion_jobs[job_id]["completedAt"] = datetime.now().isoformat()

            logger.info(f"Ingestion completed: {job_id} ({total_chunks} chunks)")
            await notify_nest_ingestion_callback(
                request.agentId,
                {
                    "jobId": job_id,
                    "agentId": request.agentId,
                    "workspaceId": request.workspaceId,
                    "userId": request.userId,
                    "status": "ready",
                    "statusMessage": build_ingestion_status_message("ready"),
                    "totalFiles": len(request.files),
                    "filesProcessed": files_processed,
                    "totalChunksIndexed": total_chunks,
                    "completedAt": ingestion_jobs[job_id]["completedAt"],
                    "files": file_results,
                    "agentMetaDataPatch": {
                        "sourcesType": "file_upload",
                    },
                },
            )

        except Exception as e:
            logger.error(f"Ingestion failed: {e}")
            ingestion_jobs[job_id]["status"] = "failed"
            ingestion_jobs[job_id]["error"] = str(e)
            ingestion_jobs[job_id]["completedAt"] = datetime.now().isoformat()
            failure_reason = extract_failure_reason(file_results, str(e))
            await notify_nest_ingestion_callback(
                request.agentId,
                {
                    "jobId": job_id,
                    "agentId": request.agentId,
                    "workspaceId": request.workspaceId,
                    "userId": request.userId,
                    "status": "failed",
                    "totalFiles": len(request.files),
                    "filesProcessed": ingestion_jobs[job_id].get("filesProcessed", 0),
                    "totalChunksIndexed": ingestion_jobs[job_id].get("chunksIndexed", 0),
                    "error": str(e),
                    "statusMessage": build_ingestion_status_message("failed", failure_reason),
                    "failureReason": failure_reason,
                    "completedAt": ingestion_jobs[job_id]["completedAt"],
                    "files": file_results,
                },
            )

    background_tasks.add_task(process_ingestion)

    return IngestResponse(
        jobId=job_id,
        agentId=request.agentId,
        status="queued",
        message=f"Ingestion started. Poll /agents/{agent_id}/status/{job_id}"
    )


# =============================================================================
# ENDPOINT 2: STATUS (NO TOKEN)
# =============================================================================

@app.get("/agents/{agent_id}/status/{job_id}", response_model=StatusResponse, tags=["Production API"])
async def get_ingestion_status(agent_id: str, job_id: str):
    """
    GET INGESTION STATUS (NO TOKEN)

    Poll this endpoint to track progress.
    Status: queued -> running -> ready/failed
    """
    if job_id not in ingestion_jobs:
        raise HTTPException(status_code=404, detail="Job not found")

    job = ingestion_jobs[job_id]

    if job["agentId"] != agent_id:
        raise HTTPException(status_code=404, detail="Job not found for this agent")

    return StatusResponse(**job)


# =============================================================================
# ENDPOINT 3: VECTOR SEARCH ONLY (NO LLM - FREE)
# =============================================================================
# =============================================================================
# ENDPOINT 3: HYBRID SEARCH (WITH LLM FORMATTING)
# =============================================================================

@app.post("/agents/{agent_id}/query/search", response_model=SearchResponse, tags=["Query API"])
async def query_search(agent_id: str, request: QueryRequest):
    """
    HYBRID SEARCH WITH LLM FORMATTING
    
    - Intent detection (greetings, thanks, etc.)
    - Query classification (vague vs specific)
    - Vector search with Claude Sonnet formatting
    - Professional, conversational responses
    """
    if agent_id != request.agentId:
        raise HTTPException(status_code=400, detail="Agent ID mismatch")
    
    collection_name = get_agent_collection_name(request.workspaceId, request.agentId)
    agent_index = page_index.get_user_index(collection_name)
    stats = agent_index.get_stats()
    
    # Check if any content indexed
    if stats.get("total_chunks", 0) == 0:
        return SearchResponse(
            query=request.query,
            answer="No content has been indexed yet. Please upload some documents first.",
            results=[],
            totalResults=0,
            latencyMs=0,
            intent="search",
            queryType="n/a",
            formatted=True,
            agentType="hybrid_page_index"
        )
    
    # Create hybrid engine and search
    hybrid_engine = create_hybrid_page_index(agent_index)
    response = hybrid_engine.hybrid_search(
        query=request.query,
        n_results=request.nResults
    )
    
    # Convert results to SourceInfo format
    results = [
        SourceInfo(
            url=r.get("url", ""),
            title=r.get("title", ""),
            contentSnippet=r.get("contentSnippet", ""),
            relevanceScore=r.get("relevanceScore", 0),
            docType=r.get("docType", "unknown")
        )
        for r in response.results
    ]
    
    logger.info(f"Hybrid search completed: intent={response.intent}, type={response.queryType}, results={response.totalResults}")
    
    return SearchResponse(
        query=response.query,
        answer=response.answer,
        results=results,
        totalResults=response.totalResults,
        latencyMs=response.latencyMs,
        intent=response.intent,
        queryType=response.queryType,
        formatted=response.formatted,
        agentType=response.agentType
    )
    latency_ms = int((time.time() - start_time) * 1000)
    logger.info(f"Search query completed: {len(results)} results in {latency_ms}ms")

    return SearchResponse(
        query=request.query,
        results=results,
        totalResults=len(results),
        latencyMs=latency_ms,
        agentType="page_index"
    )


# =============================================================================
# ENDPOINT 4: RAG QUERY (WITH LLM - PAID)
# =============================================================================

@app.post("/agents/{agent_id}/query/rag", response_model=RAGResponse, tags=["Query API"])
async def query_rag(agent_id: str, request: QueryRequest):
    """
    RAG QUERY WITH CLAUDE (NO TOKEN)

    Full RAG pipeline:
    1. Vector search in ChromaDB
    2. Claude generates answer from context
    3. Returns answer with sources and confidence

    Use this for:
    - Intelligent Q&A
    - When you need synthesized answers
    - Complex queries requiring reasoning
    """
    if agent_id != request.agentId:
        raise HTTPException(status_code=400, detail="Agent ID mismatch")

    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not configured")

    rag_engine = get_agent_rag_engine(request.workspaceId, request.agentId)
    collection_name = get_agent_collection_name(request.workspaceId, request.agentId)
    agent_index = page_index.get_user_index(collection_name)
    stats = agent_index.get_stats()

    if stats.get("total_chunks", 0) == 0:
        return RAGResponse(
            query=request.query,
            answer="This agent has no indexed content. Please upload documents first.",
            confidence=0,
            grounded=False,
            sources=[],
            reasoning="No content indexed",
            reasoningDetails=None,
            tokensUsed=0,
            latencyMs=0,
            cacheHit=False,
            cacheHitType=None,
            guardrailTriggered=True,
            guardrailReason="No indexed content",
            agentType="rag"
        )

    # Convert chat history to list of dicts
    chat_history = None
    if request.chatHistory:
        chat_history = [{"role": msg.role, "content": msg.content} for msg in request.chatHistory]
    
    response = rag_engine.query(
        user_query=request.query,
        user_id=collection_name,
        n_results=request.nResults,
        skip_cache=request.skipCache,
        chat_history=chat_history
    )

    sources = [
        SourceInfo(
            url=s.url,
            title=s.title,
            contentSnippet=s.content_snippet,
            relevanceScore=s.relevance_score,
            docType=s.doc_type
        )
        for s in response.sources
    ]

    return RAGResponse(
        query=response.query,
        answer=response.answer,
        confidence=response.confidence,
        grounded=response.grounded,
        sources=sources,
        reasoning=response.reasoning,
        reasoningDetails=response.reasoning_details,
        tokensUsed=response.tokens_used,
        latencyMs=response.latency_ms,
        cacheHit=response.cache_hit,
        cacheHitType=response.cache_hit_type,
        guardrailTriggered=response.guardrail_triggered,
        guardrailReason=response.guardrail_reason,
        agentType="rag"
    )




# =============================================================================
# BACKWARD COMPATIBLE ENDPOINT (For existing Backend integration)
# =============================================================================

@app.post("/agents/{agent_id}/query", response_model=RAGResponse, tags=["Production API"])
async def query_agent_legacy(agent_id: str, request: QueryRequest):
    """
    LEGACY RAG QUERY (Backward Compatible)
    
    This endpoint maintains backward compatibility with existing Backend.
    Internally calls the new /query/rag endpoint.
    
    For new integrations, use:
    - /query/search - Vector search only (FREE)
    - /query/rag - Full RAG with Claude (PAID)
    """
    return await query_rag(agent_id, request)

# =============================================================================
# LOCAL TESTING ENDPOINTS (Not for Production)
# =============================================================================

@app.post("/test/files/upload", tags=["Local Testing"])
async def test_upload_file(file: UploadFile = File(...)):
    """Upload file -> Get URL for testing /ingest"""
    file_id = f"test_{int(time.time())}_{file.filename}"
    content = await file.read()
    test_files_storage[file_id] = content

    return {
        "fileId": file_id,
        "filename": file.filename,
        "downloadUrl": f"http://localhost:8001/test/files/{file_id}",
        "mimeType": file.content_type or "application/octet-stream"
    }


@app.get("/test/files/{file_id}", tags=["Local Testing"])
async def test_download_file(file_id: str):
    """Serve uploaded test file"""
    if file_id not in test_files_storage:
        raise HTTPException(status_code=404, detail="File not found")

    content = test_files_storage[file_id]
    filename = file_id.split("_", 2)[-1] if "_" in file_id else file_id

    content_type = "application/octet-stream"
    if filename.endswith(".csv"): content_type = "text/csv"
    elif filename.endswith(".pdf"): content_type = "application/pdf"
    elif filename.endswith(".txt"): content_type = "text/plain"

    return Response(content=content, media_type=content_type)


# =============================================================================
# MAIN
# =============================================================================

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
