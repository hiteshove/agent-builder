"""
FastAPI Server - Integrated Crawler + Page Index + RAG v2.0
- Multi-tenant user management with API keys
- File upload (CSV/PDF) with background processing
- Web crawler with async execution
- RAG with CACHING and GUARDRAILS
- Per-user data isolation
- CHATBOT API with session management
"""

import os
import asyncio
import logging
from typing import List, Optional, Dict, Any
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import FastAPI, HTTPException, BackgroundTasks, Depends, Header, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import APIKeyHeader
from pydantic import BaseModel, Field

from crawler_service import CrawlerService, CrawlConfig, create_crawler_service
from page_index import PageIndex, create_page_index, MultiTenantPageIndex, create_multi_tenant_index
from rag_engine import RAGEngine, create_rag_engine, ConversationalRAG
from user_service import UserService, create_user_service, User
from file_processor import FileProcessor, create_file_processor, ProcessedDocument

# Chat imports
from database import init_db, get_db_dependency, SessionLocal
from chat_service import ChatService, create_chat_service

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Global instances
crawler_service: CrawlerService = None
page_index: MultiTenantPageIndex = None
user_service: UserService = None
file_processor: FileProcessor = None
chat_service: ChatService = None
rag_engines: Dict[str, RAGEngine] = {}  # Per-user RAG engines with cache

# API Key security
api_key_header = APIKeyHeader(name="X-API-Key", auto_error=False)


async def get_current_user(api_key: str = Depends(api_key_header)) -> User:
    """Validate API key and return user"""
    if not api_key:
        raise HTTPException(status_code=401, detail="API key required. Include X-API-Key header.")
    
    user = user_service.validate_api_key(api_key)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    if not user.is_active:
        raise HTTPException(status_code=403, detail="User account is inactive")
    
    return user


def get_user_rag_engine(user_id: str) -> RAGEngine:
    """Get or create RAG engine for user (with per-user cache)"""
    if user_id not in rag_engines:
        user_index = page_index.get_user_index(user_id)
        cache_dir = f"./rag_cache/{user_id}"
        
        rag_engines[user_id] = create_rag_engine(
            page_index=user_index,
            cache_enabled=True
        )
        # Override cache directory for per-user isolation
        from pathlib import Path
        rag_engines[user_id].cache.cache_dir = Path(cache_dir)
        rag_engines[user_id].cache.cache_dir.mkdir(parents=True, exist_ok=True)
        
        logger.info(f"Created RAG engine for user: {user_id}")
    
    return rag_engines[user_id]


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown"""
    global crawler_service, page_index, user_service, file_processor, chat_service
    
    # Initialize database
    init_db()
    
    # Initialize services
    crawler_service = create_crawler_service("./crawled_data")
    page_index = create_multi_tenant_index("./chroma_db")
    user_service = create_user_service("./user_data")
    file_processor = create_file_processor()
    chat_service = create_chat_service()
    
    logger.info("All services initialized (including Chat API)")
    
    yield
    
    logger.info("Shutting down")


app = FastAPI(
    title="Integrated Crawler + Page Index + RAG API",
    description="Multi-tenant web crawler with vector indexing, RAG query support, caching, and guardrails",
    version="2.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================================
# REQUEST/RESPONSE MODELS
# ============================================================================

# User Models
class CreateUserRequest(BaseModel):
    name: str = Field(..., min_length=1, description="User's name")
    email: str = Field(..., description="User's email")
    plan: str = Field(default="free", description="Subscription plan")

class UserResponse(BaseModel):
    user_id: str
    name: str
    email: str
    api_key: str
    plan: str
    created_at: str
    total_uploads: int
    total_queries: int
    total_pages_indexed: int

# Crawler Models
class CreateCrawlJobRequest(BaseModel):
    name: str = Field(..., min_length=1, description="Name for the crawl job")
    start_urls: List[str] = Field(..., min_items=1, description="URLs to start crawling from")
    max_pages: int = Field(default=50, ge=1, le=500)
    max_depth: int = Field(default=3, ge=1, le=10)
    allowed_domains: List[str] = Field(default=[])
    url_patterns: List[str] = Field(default=[])
    exclude_patterns: List[str] = Field(default=[])
    delay_seconds: float = Field(default=1.0, ge=0.1, le=10.0)

# RAG Models - COMPLETE with cache and guardrail fields
class RAGQueryRequest(BaseModel):
    query: str = Field(..., min_length=1, description="Query to ask")
    n_results: int = Field(default=5, ge=1, le=20)
    skip_cache: bool = Field(default=False, description="Skip cache and force fresh query")

class RAGQueryResponse(BaseModel):
    query: str
    answer: str
    confidence: int
    grounded: bool  # Is answer grounded in sources?
    sources: List[Dict]
    reasoning: str
    retrieved_count: int
    tokens_used: int
    latency_ms: int
    cache_hit: bool
    cache_hit_type: Optional[str] = None  # "exact" or "similar"
    guardrail_triggered: bool
    guardrail_reason: Optional[str] = None

# Search Models
class SearchRequest(BaseModel):
    query: str = Field(..., min_length=1)
    n_results: int = Field(default=5, ge=1, le=50)


# ============================================================================
# HEALTH & STATS ENDPOINTS
# ============================================================================

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "version": "2.0.0",
        "features": {
            "caching": True,
            "guardrails": True,
            "multi_tenant": True
        },
        "services": {
            "crawler": "active" if crawler_service else "inactive",
            "page_index": "active" if page_index else "inactive",
            "user_service": "active" if user_service else "inactive"
        },
        "total_users": len(user_service.users) if user_service else 0
    }


@app.get("/stats")
async def get_stats():
    """Get system statistics"""
    return {
        "users": {
            "total": len(user_service.users) if user_service else 0,
            "active_rag_engines": len(rag_engines)
        },
        "index": page_index.get_all_users_stats() if page_index else {},
        "crawler": {
            "total_jobs": len(crawler_service.jobs) if crawler_service else 0
        }
    }


# ============================================================================
# USER MANAGEMENT ENDPOINTS
# ============================================================================

@app.post("/users", response_model=UserResponse)
async def create_user(request: CreateUserRequest):
    """Create a new user and get API key (shown only once!)"""
    try:
        user = user_service.create_user(
            name=request.name.strip(),
            email=request.email.strip().lower(),
            plan=request.plan
        )
        
        return UserResponse(
            user_id=user.user_id,
            name=user.name,
            email=user.email,
            api_key=user.api_key,  # Full key only shown at creation!
            plan=user.plan,
            created_at=user.created_at,
            total_uploads=user.total_uploads,
            total_queries=user.total_queries,
            total_pages_indexed=user.total_pages_indexed
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@app.get("/users")
async def list_users():
    """List all users (admin endpoint)"""
    return {"users": user_service.list_users(), "count": len(user_service.users)}


@app.get("/users/me")
async def get_current_user_info(user: User = Depends(get_current_user)):
    """Get current user info from API key"""
    return user.to_public_dict()


@app.get("/users/{user_id}")
async def get_user(user_id: str):
    """Get user by ID"""
    user = user_service.get_user(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user.to_public_dict()


@app.post("/users/{user_id}/regenerate-key")
async def regenerate_api_key(user_id: str):
    """Regenerate API key for user (invalidates old key)"""
    new_key = user_service.regenerate_api_key(user_id)
    if not new_key:
        raise HTTPException(status_code=404, detail="User not found")
    return {
        "user_id": user_id, 
        "api_key": new_key, 
        "message": "API key regenerated. Old key is now invalid."
    }


@app.delete("/users/{user_id}")
async def delete_user(user_id: str):
    """Delete a user and all their data"""
    # Delete user's index data
    page_index.delete_user_data(user_id)
    
    # Remove cached RAG engine
    if user_id in rag_engines:
        del rag_engines[user_id]
    
    if user_service.delete_user(user_id):
        return {"user_id": user_id, "message": "User and all data deleted"}
    raise HTTPException(status_code=404, detail="User not found")


# ============================================================================
# FILE UPLOAD ENDPOINTS (Per-User)
# ============================================================================

@app.post("/upload")
async def upload_file(
    file: UploadFile = File(...),
    background_tasks: BackgroundTasks = None,
    user: User = Depends(get_current_user)
):
    """Upload CSV, PDF, or TXT file for indexing"""
    filename = file.filename
    
    # Validate file type
    try:
        file_type = file_processor.get_file_type(filename)
    except ValueError as e:
        raise HTTPException(
            status_code=400, 
            detail=f"Unsupported file type. Supported: .csv, .pdf, .txt"
        )
    
    # Read file content
    content = await file.read()
    
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="File is empty")
    
    # Create upload record
    upload = user_service.create_upload(
        user_id=user.user_id,
        filename=filename,
        file_type=file_type
    )
    
    # Process in background
    async def process_upload():
        try:
            user_service.update_upload(upload.upload_id, status="processing")
            
            # Process file
            documents = file_processor.process_file(content, filename, file_type)
            
            if not documents:
                user_service.update_upload(
                    upload.upload_id,
                    status="failed",
                    error="No content could be extracted from file"
                )
                return
            
            # Index documents in user's collection
            total_chunks = 0
            user_index = page_index.get_user_index(user.user_id)
            
            for doc in documents:
                chunks = user_index.add_page(
                    page_id=doc.doc_id,
                    url=f"file://{filename}",
                    title=f"{filename} - {doc.doc_type}",
                    content=doc.content,
                    metadata={
                        "upload_id": upload.upload_id,
                        "source": doc.source,
                        "doc_type": doc.doc_type,
                        "page_number": doc.page_number,
                        "row_number": doc.row_number,
                        **(doc.metadata or {})
                    }
                )
                total_chunks += chunks
            
            # Invalidate user's RAG cache (new data added)
            if user.user_id in rag_engines:
                rag_engines[user.user_id].invalidate_cache(user.user_id)
            
            # Update upload record
            user_service.update_upload(
                upload.upload_id,
                status="completed",
                pages_indexed=total_chunks,
                completed_at=datetime.now().isoformat()
            )
            
            logger.info(f"Upload completed: {upload.upload_id} ({total_chunks} chunks indexed)")
            
        except Exception as e:
            logger.error(f"Upload failed: {e}")
            user_service.update_upload(
                upload.upload_id,
                status="failed",
                error=str(e)
            )
    
    background_tasks.add_task(process_upload)
    
    return {
        "upload_id": upload.upload_id,
        "filename": filename,
        "file_type": file_type,
        "status": "processing",
        "message": "File upload started. Check /uploads/{upload_id} for status."
    }


@app.get("/uploads")
async def list_uploads(user: User = Depends(get_current_user)):
    """List user's uploads"""
    uploads = user_service.get_user_uploads(user.user_id)
    return {
        "uploads": [u.to_dict() for u in uploads],
        "count": len(uploads)
    }


@app.get("/uploads/{upload_id}")
async def get_upload_status(upload_id: str, user: User = Depends(get_current_user)):
    """Get upload status"""
    upload = user_service.get_upload(upload_id)
    if not upload or upload.user_id != user.user_id:
        raise HTTPException(status_code=404, detail="Upload not found")
    return upload.to_dict()


# ============================================================================
# CRAWLER ENDPOINTS (Per-User)
# ============================================================================

@app.post("/crawl")
async def create_and_start_crawl(
    request: CreateCrawlJobRequest,
    background_tasks: BackgroundTasks,
    user: User = Depends(get_current_user)
):
    """Create and start a web crawl job"""
    # Validate URLs
    for url in request.start_urls:
        if not url.startswith(('http://', 'https://')):
            raise HTTPException(status_code=400, detail=f"Invalid URL: {url}")
    
    config = CrawlConfig(
        job_id="",
        name=request.name,
        start_urls=request.start_urls,
        max_pages=request.max_pages,
        max_depth=request.max_depth,
        allowed_domains=request.allowed_domains,
        url_patterns=request.url_patterns,
        exclude_patterns=request.exclude_patterns,
        delay_seconds=request.delay_seconds
    )
    
    job_id = crawler_service.create_job(config)
    
    # Create upload record for tracking
    upload = user_service.create_upload(
        user_id=user.user_id,
        filename=f"crawl_{job_id}",
        file_type="crawl"
    )
    
    # Get user's index
    user_index = page_index.get_user_index(user.user_id)
    
    # Start crawl in background
    async def run_crawl():
        try:
            user_service.update_upload(upload.upload_id, status="processing")
            await crawler_service.start_crawl(job_id, user_index)
            
            # Wait for completion
            while True:
                status = crawler_service.get_status(job_id)
                if status.status in ["completed", "failed", "cancelled"]:
                    break
                await asyncio.sleep(1)
            
            # Invalidate user's RAG cache (new data added)
            if user.user_id in rag_engines:
                rag_engines[user.user_id].invalidate_cache(user.user_id)
            
            # Update upload record
            final_status = crawler_service.get_status(job_id)
            user_service.update_upload(
                upload.upload_id,
                status=final_status.status,
                pages_indexed=final_status.pages_crawled,
                completed_at=final_status.completed_at
            )
            
        except Exception as e:
            logger.error(f"Crawl failed: {e}")
            user_service.update_upload(upload.upload_id, status="failed", error=str(e))
    
    background_tasks.add_task(run_crawl)
    
    return {
        "job_id": job_id,
        "upload_id": upload.upload_id,
        "status": "started",
        "message": "Crawl started in background"
    }


@app.get("/crawl/{job_id}")
async def get_crawl_status(job_id: str, user: User = Depends(get_current_user)):
    """Get crawl job status"""
    job = crawler_service.get_job(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    status = crawler_service.get_status(job_id)
    return {
        "job": job.to_dict(),
        "status": status.to_dict() if status else None
    }


@app.post("/crawl/{job_id}/cancel")
async def cancel_crawl(job_id: str, user: User = Depends(get_current_user)):
    """Cancel a running crawl"""
    if crawler_service.cancel_crawl(job_id):
        return {"job_id": job_id, "message": "Crawl cancelled"}
    raise HTTPException(status_code=400, detail="Could not cancel crawl")


# ============================================================================
# RAG ENDPOINTS (Per-User with Caching and Guardrails)
# ============================================================================

@app.post("/query", response_model=RAGQueryResponse)
async def rag_query(request: RAGQueryRequest, user: User = Depends(get_current_user)):
    """
    Query RAG using user's indexed data.
    
    Features:
    - Per-user caching (exact and similar match)
    - Guardrails to prevent hallucination
    - Source attribution
    - Confidence scoring
    """
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not configured")
    
    # Get user's RAG engine (with cache)
    rag_engine = get_user_rag_engine(user.user_id)
    
    # Query with user_id for proper caching
    response = rag_engine.query(
        user_query=request.query,
        user_id=user.user_id,
        n_results=request.n_results,
        skip_cache=request.skip_cache
    )
    
    # Track usage (only for non-cached queries)
    if not response.cache_hit:
        user_service.increment_query_count(user.user_id)
    
    return RAGQueryResponse(
        query=response.query,
        answer=response.answer,
        confidence=response.confidence,
        grounded=response.grounded,
        sources=[s.to_dict() for s in response.sources],
        reasoning=response.reasoning,
        retrieved_count=response.retrieved_count,
        tokens_used=response.tokens_used,
        latency_ms=response.latency_ms,
        cache_hit=response.cache_hit,
        cache_hit_type=response.cache_hit_type,
        guardrail_triggered=response.guardrail_triggered,
        guardrail_reason=response.guardrail_reason
    )


@app.post("/search")
async def search_index(request: SearchRequest, user: User = Depends(get_current_user)):
    """Search user's index without LLM (no caching, no cost)"""
    user_index = page_index.get_user_index(user.user_id)
    
    results = user_index.search(
        query=request.query,
        n_results=request.n_results
    )
    
    return {
        "query": request.query,
        "results": [r.to_dict() for r in results],
        "count": len(results)
    }


# ============================================================================
# CACHE MANAGEMENT ENDPOINTS
# ============================================================================

@app.get("/cache/stats")
async def get_cache_stats(user: User = Depends(get_current_user)):
    """Get user's cache statistics"""
    if user.user_id in rag_engines:
        return rag_engines[user.user_id].get_cache_stats()
    return {
        "message": "No cache initialized yet. Make a query first.",
        "cache_enabled": True
    }


@app.post("/cache/clear")
async def clear_cache(user: User = Depends(get_current_user)):
    """Clear user's RAG cache"""
    if user.user_id in rag_engines:
        rag_engines[user.user_id].invalidate_cache(user.user_id)
        return {"message": "Cache cleared"}
    return {"message": "No cache to clear"}


# ============================================================================
# PUBLIC API ENDPOINTS (For JavaScript Embed)
# ============================================================================

@app.post("/api/v1/chat")
async def public_chat_endpoint(
    request: RAGQueryRequest,
    x_api_key: str = Header(..., alias="X-API-Key")
):
    """
    Public chat endpoint for JavaScript embed widget.
    Validates API key and routes to user's RAG.
    """
    # Validate API key
    user = user_service.validate_api_key(x_api_key)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid API key")
    
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account inactive")
    
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=500, detail="Service unavailable")
    
    # Get user's index stats
    user_index = page_index.get_user_index(user.user_id)
    stats = user_index.get_stats()
    
    if stats.get("total_chunks", 0) == 0:
        return {
            "query": request.query,
            "answer": "No content has been indexed yet. Please upload documents or run a crawl first.",
            "confidence": 0,
            "grounded": False,
            "sources": [],
            "cache_hit": False,
            "guardrail_triggered": True,
            "guardrail_reason": "No indexed content"
        }
    
    # Get user's RAG engine with cache
    rag_engine = get_user_rag_engine(user.user_id)
    
    # Query with user_id
    response = rag_engine.query(
        user_query=request.query,
        user_id=user.user_id,
        n_results=request.n_results,
        skip_cache=request.skip_cache
    )
    
    # Track usage (only for non-cached)
    if not response.cache_hit:
        user_service.increment_query_count(user.user_id)
    
    return {
        "query": response.query,
        "answer": response.answer,
        "confidence": response.confidence,
        "grounded": response.grounded,
        "sources": [
            {"title": s.title, "url": s.url, "relevance": s.relevance_score}
            for s in response.sources
        ],
        "cache_hit": response.cache_hit,
        "guardrail_triggered": response.guardrail_triggered
    }


# ============================================================================
# INDEX MANAGEMENT ENDPOINTS
# ============================================================================

@app.get("/index/stats")
async def get_user_index_stats(user: User = Depends(get_current_user)):
    """Get user's index statistics"""
    return page_index.get_user_stats(user.user_id)


@app.get("/index/pages")
async def list_user_pages(user: User = Depends(get_current_user), limit: int = 100):
    """List pages in user's index"""
    user_index = page_index.get_user_index(user.user_id)
    pages = user_index.list_pages(limit=limit)
    return {"pages": pages, "total": len(pages)}


@app.post("/index/clear")
async def clear_user_index(user: User = Depends(get_current_user)):
    """Clear all data from user's index (irreversible!)"""
    # Clear index
    if page_index.clear_user_index(user.user_id):
        # Also clear cache
        if user.user_id in rag_engines:
            rag_engines[user.user_id].invalidate_cache(user.user_id)
        return {"message": "Index and cache cleared"}
    raise HTTPException(status_code=500, detail="Failed to clear index")


# ============================================================================
# EMBED CODE GENERATOR
# ============================================================================

@app.get("/embed-code")
async def get_embed_code(user: User = Depends(get_current_user)):
    """Get JavaScript embed code for user's chatbot"""
    
    base_url = os.getenv("BASE_URL", "http://localhost:8000")
    
    # Generate clean embed code
    embed_code = f'''<!-- AI Chat Widget - Add before </body> -->
<script>
(function() {{
  // IMPORTANT: Replace with your actual API key
  var API_KEY = '{user.api_key}';
  var API_URL = '{base_url}/api/v1/chat';
  
  // Styles
  var style = document.createElement('style');
  style.textContent = `
    #ai-chat-toggle {{
      position: fixed; bottom: 20px; right: 20px;
      width: 60px; height: 60px; border-radius: 50%;
      background: linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%);
      cursor: pointer; display: flex; align-items: center; justify-content: center;
      box-shadow: 0 4px 15px rgba(59, 130, 246, 0.4);
      z-index: 99999; border: none; transition: transform 0.2s;
    }}
    #ai-chat-toggle:hover {{ transform: scale(1.05); }}
    #ai-chat-window {{
      display: none; position: fixed; bottom: 90px; right: 20px;
      width: 380px; height: 520px; border-radius: 16px;
      background: #1e293b; box-shadow: 0 10px 40px rgba(0,0,0,0.3);
      z-index: 99999; overflow: hidden; flex-direction: column;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }}
    #ai-chat-header {{
      padding: 16px 20px; background: linear-gradient(135deg, #334155 0%, #1e293b 100%);
      color: white; font-weight: 600; font-size: 15px;
      border-bottom: 1px solid #475569;
    }}
    #ai-chat-messages {{
      flex: 1; overflow-y: auto; padding: 16px;
      display: flex; flex-direction: column; gap: 12px;
    }}
    .ai-msg {{ max-width: 85%; padding: 10px 14px; border-radius: 12px; font-size: 14px; line-height: 1.5; }}
    .ai-msg.user {{ align-self: flex-end; background: #3b82f6; color: white; border-bottom-right-radius: 4px; }}
    .ai-msg.bot {{ align-self: flex-start; background: #334155; color: #e2e8f0; border-bottom-left-radius: 4px; }}
    .ai-msg.loading {{ color: #94a3b8; font-style: italic; }}
    #ai-chat-input-area {{
      padding: 12px; border-top: 1px solid #334155;
      display: flex; gap: 8px; background: #0f172a;
    }}
    #ai-chat-input {{
      flex: 1; padding: 10px 14px; border: 1px solid #475569;
      border-radius: 8px; background: #1e293b; color: white;
      font-size: 14px; outline: none;
    }}
    #ai-chat-input:focus {{ border-color: #3b82f6; }}
    #ai-chat-send {{
      padding: 10px 18px; background: #3b82f6; color: white;
      border: none; border-radius: 8px; cursor: pointer; font-weight: 500;
    }}
    #ai-chat-send:hover {{ background: #2563eb; }}
    #ai-chat-send:disabled {{ background: #475569; cursor: not-allowed; }}
  `;
  document.head.appendChild(style);
  
  // Widget HTML
  var widget = document.createElement('div');
  widget.innerHTML = `
    <button id="ai-chat-toggle">
      <svg width="28" height="28" fill="white" viewBox="0 0 24 24">
        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H6l-2 2V4h16v12z"/>
      </svg>
    </button>
    <div id="ai-chat-window">
      <div id="ai-chat-header">AI Assistant</div>
      <div id="ai-chat-messages"></div>
      <div id="ai-chat-input-area">
        <input id="ai-chat-input" type="text" placeholder="Ask a question..." />
        <button id="ai-chat-send">Send</button>
      </div>
    </div>
  `;
  document.body.appendChild(widget);
  
  // Elements
  var toggle = document.getElementById('ai-chat-toggle');
  var chatWin = document.getElementById('ai-chat-window');
  var messages = document.getElementById('ai-chat-messages');
  var input = document.getElementById('ai-chat-input');
  var sendBtn = document.getElementById('ai-chat-send');
  
  // Toggle window
  toggle.onclick = function() {{
    chatWin.style.display = chatWin.style.display === 'none' ? 'flex' : 'none';
    if (chatWin.style.display === 'flex') input.focus();
  }};
  
  // Add message to chat
  function addMessage(text, isUser) {{
    var div = document.createElement('div');
    div.className = 'ai-msg ' + (isUser ? 'user' : 'bot');
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }}
  
  // Send message
  async function sendMessage() {{
    var query = input.value.trim();
    if (!query) return;
    
    addMessage(query, true);
    input.value = '';
    sendBtn.disabled = true;
    
    var loadingDiv = addMessage('Thinking...', false);
    loadingDiv.classList.add('loading');
    
    try {{
      var res = await fetch(API_URL, {{
        method: 'POST',
        headers: {{ 'Content-Type': 'application/json', 'X-API-Key': API_KEY }},
        body: JSON.stringify({{ query: query }})
      }});
      
      var data = await res.json();
      loadingDiv.remove();
      
      if (res.ok) {{
        addMessage(data.answer, false);
      }} else {{
        addMessage('Error: ' + (data.detail || 'Something went wrong'), false);
      }}
    }} catch (e) {{
      loadingDiv.remove();
      addMessage('Error: Could not connect to server', false);
    }}
    
    sendBtn.disabled = false;
    input.focus();
  }}
  
  sendBtn.onclick = sendMessage;
  input.onkeypress = function(e) {{ if (e.key === 'Enter') sendMessage(); }};
}})();
</script>'''
    
    return {
        "user_id": user.user_id,
        "api_key": user.api_key,
        "api_key_preview": f"{user.api_key[:8]}...{user.api_key[-4:]}",
        "embed_code": embed_code,
        "api_endpoint": f"{base_url}/api/v1/chat",
        "instructions": [
            "1. Copy the embed code above",
            "2. Paste it just before </body> in your HTML",
            "3. The chat widget will appear in the bottom-right corner",
            "4. Make sure you have indexed content first!"
        ]
    }


# ============================================================================
# CHATBOT API ENDPOINTS (Frontend Contract - camelCase)
# ============================================================================

# Product model matching frontend contract
class ProductItem(BaseModel):
    name: str
    price: str
    url: str
    brand: Optional[str] = None
    partNumber: Optional[str] = None
    condition: Optional[str] = None
    warranty: Optional[str] = None

    class Config:
        populate_by_name = True

# Suggestion model matching frontend contract
class SuggestionItem(BaseModel):
    id: str
    text: str
    category: Optional[str] = None

# Chat Request/Response Models (camelCase for frontend)
class StartSessionRequest(BaseModel):
    agentId: str = Field(..., description="Agent/bot ID")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Optional session metadata")

    class Config:
        populate_by_name = True

class StartSessionResponse(BaseModel):
    sessionId: str
    agentId: str
    welcomeMessage: str
    suggestions: List[SuggestionItem]
    createdAt: str
    status: str

    class Config:
        populate_by_name = True

class MessageHistoryItem(BaseModel):
    messageId: str
    role: str
    content: str
    timestamp: str
    products: Optional[List[ProductItem]] = None
    suggestions: Optional[List[SuggestionItem]] = None
    categoryLabel: Optional[str] = None
    categoryUrl: Optional[str] = None

    class Config:
        populate_by_name = True

class SessionHistoryResponse(BaseModel):
    sessionId: str
    agentId: str
    status: str
    createdAt: str
    messageCount: int
    history: List[MessageHistoryItem]

    class Config:
        populate_by_name = True

class SendMessageRequest(BaseModel):
    sessionId: str = Field(..., description="Session ID")
    message: str = Field(..., min_length=1, description="User message")

    class Config:
        populate_by_name = True

class SendMessageResponse(BaseModel):
    messageId: str
    sessionId: str
    response: str
    products: List[ProductItem]
    suggestions: List[SuggestionItem]
    categoryLabel: Optional[str] = None
    categoryUrl: Optional[str] = None
    timestamp: str
    tokensUsed: Optional[int] = None
    latencyMs: Optional[int] = None

    class Config:
        populate_by_name = True

class RegisterAgentRequest(BaseModel):
    agentId: str = Field(..., description="Unique agent ID")
    name: str = Field(default="AI Assistant", description="Agent display name")
    welcomeMessage: Optional[str] = Field(default=None, description="Custom welcome message")
    suggestions: Optional[List[str]] = Field(default=None, description="Default suggestions")
    context: Optional[str] = Field(default="", description="Agent context/instructions")

    class Config:
        populate_by_name = True


# Helper functions to convert response formats
def format_suggestions(suggestions: List[str]) -> List[SuggestionItem]:
    """Convert simple string suggestions to SuggestionItem format"""
    return [
        SuggestionItem(
            id=f"sugg-{i+1}",
            text=s,
            category="General"
        )
        for i, s in enumerate(suggestions or [])
    ]

def format_products(products: List[Dict]) -> List[ProductItem]:
    """Convert product dicts to ProductItem format"""
    return [
        ProductItem(
            name=p.get("name", "Product"),
            price=f"${p.get('price', 0):.2f}" if isinstance(p.get('price'), (int, float)) else str(p.get('price', 'N/A')),
            url=p.get("url", "#"),
            brand=p.get("brand"),
            partNumber=p.get("partNumber") or p.get("part_number"),
            condition=p.get("condition", "New"),
            warranty=p.get("warranty", "1 Year")
        )
        for p in (products or [])
    ]


# Endpoint 1: Start Session
@app.post("/api/chat/session", response_model=StartSessionResponse, tags=["Chat API"])
async def start_chat_session(
    request: StartSessionRequest,
    db: SessionLocal = Depends(get_db_dependency)
):
    """
    Start a new chat session.
    
    - Creates a new session in the database
    - Returns welcome message and default suggestions
    - Session ID is used for subsequent messages
    """
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not configured")
    
    try:
        result = chat_service.start_session(
            db=db,
            agent_id=request.agentId,
            metadata=request.metadata
        )
        
        return StartSessionResponse(
            sessionId=result.session_id,
            agentId=result.agent_id,
            welcomeMessage=result.welcome_message,
            suggestions=format_suggestions(result.suggestions),
            createdAt=result.created_at,
            status=result.status
        )
    except Exception as e:
        logger.error(f"Failed to start session: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to start session: {str(e)}")


# Endpoint 2: Get Session History
@app.get("/api/chat/session/{session_id}", response_model=SessionHistoryResponse, tags=["Chat API"])
async def get_chat_session_history(
    session_id: str,
    limit: int = 100,
    offset: int = 0,
    db: SessionLocal = Depends(get_db_dependency)
):
    """
    Get session history with all messages.
    
    - Returns session info and message history
    - Messages ordered by timestamp (oldest first)
    - Supports pagination with limit/offset
    """
    result = chat_service.get_session_history(
        db=db,
        session_id=session_id,
        limit=limit,
        offset=offset
    )
    
    if not result:
        raise HTTPException(status_code=404, detail=f"Session not found: {session_id}")
    
    # Convert history items to camelCase format
    history_items = []
    for h in result.history:
        history_items.append(MessageHistoryItem(
            messageId=h.get("message_id", ""),
            role=h.get("role", ""),
            content=h.get("content", ""),
            timestamp=h.get("timestamp", ""),
            products=format_products(h.get("products")) if h.get("products") else None,
            suggestions=format_suggestions(h.get("suggestions")) if h.get("suggestions") else None,
            categoryLabel=h.get("category_label"),
            categoryUrl=h.get("category_url")
        ))
    
    return SessionHistoryResponse(
        sessionId=result.session_id,
        agentId=result.agent_id,
        status=result.status,
        createdAt=result.created_at,
        messageCount=result.message_count,
        history=history_items
    )


# Endpoint 3: Send Message
@app.post("/api/chat/message", response_model=SendMessageResponse, tags=["Chat API"])
async def send_chat_message(
    request: SendMessageRequest,
    db: SessionLocal = Depends(get_db_dependency)
):
    """
    Send a message and get AI response.
    
    - Validates session exists and is active
    - Stores user message in database
    - Generates AI response using Claude
    - Detects product intent and includes relevant products
    - Generates follow-up suggestions
    - Returns complete response with metadata
    """
    if not os.getenv("ANTHROPIC_API_KEY"):
        raise HTTPException(status_code=500, detail="ANTHROPIC_API_KEY not configured")
    
    result = chat_service.send_message(
        db=db,
        session_id=request.sessionId,
        message=request.message
    )
    
    if not result:
        raise HTTPException(status_code=404, detail=f"Session not found or closed: {request.sessionId}")
    
    return SendMessageResponse(
        messageId=result.message_id,
        sessionId=result.session_id,
        response=result.response,
        products=format_products(result.products),
        suggestions=format_suggestions(result.suggestions),
        categoryLabel=result.category_label,
        categoryUrl=result.category_url,
        timestamp=result.timestamp,
        tokensUsed=result.tokens_used,
        latencyMs=result.latency_ms
    )


# Additional Chat Endpoints

@app.post("/api/chat/session/{session_id}/close", tags=["Chat API"])
async def close_chat_session(
    session_id: str,
    db: SessionLocal = Depends(get_db_dependency)
):
    """Close a chat session"""
    success = chat_service.close_session(db, session_id)
    if not success:
        raise HTTPException(status_code=404, detail=f"Session not found: {session_id}")
    return {"sessionId": session_id, "status": "closed", "message": "Session closed successfully"}


@app.post("/api/chat/agent/register", tags=["Chat API"])
async def register_chat_agent(request: RegisterAgentRequest):
    """
    Register a chat agent configuration.
    
    - Sets custom welcome message
    - Sets default suggestions
    - Sets agent context/instructions
    """
    chat_service.register_agent(
        agent_id=request.agentId,
        name=request.name,
        welcome_message=request.welcomeMessage,
        suggestions=request.suggestions,
        context=request.context
    )
    
    return {
        "agentId": request.agentId,
        "name": request.name,
        "message": "Agent registered successfully"
    }


@app.get("/api/chat/agent/{agent_id}", tags=["Chat API"])
async def get_chat_agent_config(agent_id: str):
    """Get agent configuration"""
    config = chat_service.get_agent_config(agent_id)
    return {
        "agentId": agent_id,
        **config
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8001)
