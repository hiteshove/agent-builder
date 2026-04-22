"""
Page Index Service - ChromaDB Vector Storage (OPTIMIZED)
- BATCH EMBEDDING for faster processing
- Stores crawled pages with embeddings
- Semantic search for RAG retrieval
- Supports multiple collections (per user/tenant)
- Per-user data isolation
- Prepared for agent-scoped namespace (future)
"""

import os
import json
import logging
from typing import List, Dict, Any, Optional
from dataclasses import dataclass, asdict
from datetime import datetime
import hashlib

import chromadb
from chromadb.config import Settings
from chromadb.utils import embedding_functions

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

import httpx
from openai import OpenAI

# Voyage AI for alternative embeddings
try:
    import voyageai
    VOYAGE_AVAILABLE = True
except ImportError:
    VOYAGE_AVAILABLE = False

class SSLBypassOpenAIEmbedding:
    """Custom OpenAI embedding function with SSL bypass for corporate proxies"""
    
    def __init__(self, api_key: str, model_name: str = "text-embedding-3-small"):
        self.api_key = api_key
        self.model_name = model_name
        self._model_name = model_name
        # Create OpenAI client with SSL verification disabled
        http_client = httpx.Client(verify=False)
        self.client = OpenAI(api_key=api_key, http_client=http_client)
    
    def name(self) -> str:
        """Return the name of the embedding function"""
        return f"SSLBypassOpenAI_{self._model_name}"
    
    def __call__(self, input: List[str]) -> List[List[float]]:
        """Generate embeddings for input texts (used for indexing)"""
        if not input:
            return []
        response = self.client.embeddings.create(model=self.model_name, input=input)
        return [item.embedding for item in response.data]
    
    def embed_query(self, input: List[str]) -> List[List[float]]:
        """Generate embeddings for query (used for searching)"""
        return self.__call__(input)
    
    def embed_documents(self, input: List[str]) -> List[List[float]]:
        """Generate embeddings for documents"""
        return self.__call__(input)


class SSLBypassVoyageEmbedding:
    """Custom Voyage AI embedding function with SSL bypass for corporate proxies"""
    
    def __init__(self, api_key: str, model_name: str = "voyage-2"):
        self.api_key = api_key
        self.model_name = model_name
        self._model_name = model_name
        # Create Voyage client with SSL bypass
        import requests
        session = requests.Session()
        session.verify = False
        self.client = voyageai.Client(api_key=api_key)
        # Monkey-patch the client's session to disable SSL
        if hasattr(self.client, '_session'):
            self.client._session.verify = False
        # Alternative: Set environment variable
        import os
        os.environ['CURL_CA_BUNDLE'] = ''
        os.environ['REQUESTS_CA_BUNDLE'] = ''
        import urllib3
        urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
    
    def name(self) -> str:
        """Return the name of the embedding function"""
        return f"SSLBypassVoyage_{self._model_name}"
    
    def __call__(self, input: List[str]) -> List[List[float]]:
        """Generate embeddings for input texts (used for indexing)"""
        if not input:
            return []
        # Use requests with SSL bypass instead of voyageai client
        import requests
        response = requests.post(
            "https://api.voyageai.com/v1/embeddings",
            headers={
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            },
            json={"input": input, "model": self.model_name},
            verify=False
        )
        response.raise_for_status()
        data = response.json()
        return [item["embedding"] for item in data["data"]]
    
    def embed_query(self, input: List[str]) -> List[List[float]]:
        """Generate embeddings for query (used for searching)"""
        return self.__call__(input)
    
    def embed_documents(self, input: List[str]) -> List[List[float]]:
        """Generate embeddings for documents"""
        return self.__call__(input)


def get_embedding_function():
    """
    Factory function to get embedding provider based on ENV.
    Reads from ROOT .env via environment variables.
    
    ENV Variables:
        EMBEDDING_PROVIDER: 'voyage' or 'openai' (default: 'openai')
        VOYAGE_API_KEY: Voyage AI API key
        OPENAI_API_KEY: OpenAI API key
    """
    provider = os.getenv("EMBEDDING_PROVIDER", "openai").lower()
    
    if provider == "voyage":
        api_key = os.getenv("VOYAGE_API_KEY")
        if not api_key:
            raise ValueError("VOYAGE_API_KEY not set in environment")
        if not VOYAGE_AVAILABLE:
            raise ImportError("voyageai package not installed")
        logger.info(f"Using Voyage AI embeddings (model: voyage-2)")
        return SSLBypassVoyageEmbedding(api_key=api_key, model_name="voyage-2")
    else:
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise ValueError("OPENAI_API_KEY not set in environment")
        logger.info(f"Using OpenAI embeddings (model: text-embedding-3-small)")
        return SSLBypassOpenAIEmbedding(api_key=api_key, model_name="text-embedding-3-small")




@dataclass
class IndexedPage:
    """A page stored in the index"""
    page_id: str
    url: str
    title: str
    content: str
    chunk_index: int = 0
    total_chunks: int = 1
    metadata: Dict[str, Any] = None

    def to_dict(self) -> Dict:
        return asdict(self)


@dataclass
class SearchResult:
    """A search result from the index"""
    page_id: str
    url: str
    title: str
    content: str
    score: float
    metadata: Dict[str, Any]

    def to_dict(self) -> Dict:
        return asdict(self)


class PageIndex:
    """ChromaDB-based Page Index for semantic search - OPTIMIZED with batch embedding"""

    def __init__(self,
                 persist_directory: str = "./chroma_db",
                 collection_name: str = "crawled_pages",
                 embedding_model: str = "text-embedding-3-small",
                 chunk_size: int = 1000,
                 chunk_overlap: int = 200,
                 batch_size: int = 100):
        """
        Initialize Page Index

        Args:
            persist_directory: Directory to persist ChromaDB
            collection_name: Name of the collection
            embedding_model: OpenAI embedding model
            chunk_size: Maximum characters per chunk
            chunk_overlap: Overlap between chunks
            batch_size: Number of documents to embed at once (OPTIMIZATION)
        """
        self.persist_directory = persist_directory
        self.collection_name = collection_name
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
        self.batch_size = batch_size

        # Initialize ChromaDB
        self.client = chromadb.PersistentClient(
            path=persist_directory,
            settings=Settings(
                anonymized_telemetry=False,
                allow_reset=True
            )
        )

        # Use embedding provider from ENV
        self.embedding_fn = get_embedding_function()

        # Get or create collection
        self.collection = self.client.get_or_create_collection(
            name=collection_name,
            embedding_function=self.embedding_fn,
            metadata={"description": "Crawled web pages for RAG"}
        )

        logger.info(f"PageIndex initialized: {collection_name} ({self.collection.count()} documents)")

    def _chunk_text(self, text: str) -> List[str]:
        """Split text into overlapping chunks"""
        if len(text) <= self.chunk_size:
            return [text]

        chunks = []
        start = 0

        while start < len(text):
            end = start + self.chunk_size

            # Try to break at sentence boundary
            if end < len(text):
                # Look for sentence ending
                for sep in ['. ', '! ', '? ', '\n\n', '\n']:
                    last_sep = text[start:end].rfind(sep)
                    if last_sep > self.chunk_size // 2:
                        end = start + last_sep + len(sep)
                        break

            chunk = text[start:end].strip()
            if chunk:
                chunks.append(chunk)

            start = end - self.chunk_overlap
            if start >= len(text):
                break

        return chunks

    def add_page(self,
                 page_id: str,
                 url: str,
                 title: str,
                 content: str,
                 metadata: Dict[str, Any] = None) -> int:
        """
        Add a page to the index (single page - for backward compatibility)

        Args:
            page_id: Unique identifier for the page
            url: Page URL
            title: Page title
            content: Page text content
            metadata: Additional metadata

        Returns:
            Number of chunks added
        """
        if not content or not content.strip():
            logger.warning(f"Skipping empty content for {url}")
            return 0

        # Chunk the content
        chunks = self._chunk_text(content)
        total_chunks = len(chunks)

        ids = []
        documents = []
        metadatas = []

        for i, chunk in enumerate(chunks):
            chunk_id = f"{page_id}_chunk_{i}"

            # Prepare metadata
            chunk_metadata = {
                "page_id": page_id,
                "url": url,
                "title": title,
                "chunk_index": i,
                "total_chunks": total_chunks,
                "indexed_at": datetime.now().isoformat(),
                **(metadata or {})
            }

            # ChromaDB requires string values in metadata
            chunk_metadata = {k: str(v) if not isinstance(v, (str, int, float, bool)) else v
                           for k, v in chunk_metadata.items()}

            ids.append(chunk_id)
            documents.append(chunk)
            metadatas.append(chunk_metadata)

        # Add to collection
        self.collection.add(
            ids=ids,
            documents=documents,
            metadatas=metadatas
        )

        logger.info(f"Indexed page: {url} ({total_chunks} chunks)")
        return total_chunks

    def add_pages_batch(self,
                        pages: List[Dict[str, Any]],
                        progress_callback: callable = None) -> Dict[str, Any]:
        """
        OPTIMIZED: Add multiple pages in batches for faster embedding
        
        Args:
            pages: List of page dicts with keys: page_id, url, title, content, metadata
            progress_callback: Optional callback(current, total) for progress updates

        Returns:
            Dict with total_chunks, pages_processed, time_taken
        """
        import time
        start_time = time.time()

        all_ids = []
        all_documents = []
        all_metadatas = []

        total_pages = len(pages)

        # Prepare all chunks first
        for page_idx, page in enumerate(pages):
            page_id = page.get("page_id", "")
            url = page.get("url", "")
            title = page.get("title", "")
            content = page.get("content", "")
            metadata = page.get("metadata", {})

            if not content or not content.strip():
                continue

            # Chunk the content
            chunks = self._chunk_text(content)
            total_chunks = len(chunks)

            for i, chunk in enumerate(chunks):
                chunk_id = f"{page_id}_chunk_{i}"

                chunk_metadata = {
                    "page_id": page_id,
                    "url": url,
                    "title": title,
                    "chunk_index": i,
                    "total_chunks": total_chunks,
                    "indexed_at": datetime.now().isoformat(),
                    **(metadata or {})
                }

                # ChromaDB requires string values in metadata
                chunk_metadata = {k: str(v) if not isinstance(v, (str, int, float, bool)) else v
                               for k, v in chunk_metadata.items()}

                all_ids.append(chunk_id)
                all_documents.append(chunk)
                all_metadatas.append(chunk_metadata)

            # Progress callback
            if progress_callback:
                progress_callback(page_idx + 1, total_pages)

        # BATCH INSERT - Much faster than one by one
        total_chunks = len(all_ids)
        chunks_indexed = 0

        for i in range(0, total_chunks, self.batch_size):
            batch_end = min(i + self.batch_size, total_chunks)

            batch_ids = all_ids[i:batch_end]
            batch_docs = all_documents[i:batch_end]
            batch_metas = all_metadatas[i:batch_end]

            self.collection.add(
                ids=batch_ids,
                documents=batch_docs,
                metadatas=batch_metas
            )

            chunks_indexed += len(batch_ids)
            logger.info(f"Batch indexed: {chunks_indexed}/{total_chunks} chunks")

        time_taken = time.time() - start_time

        result = {
            "total_chunks": total_chunks,
            "pages_processed": total_pages,
            "time_taken_seconds": round(time_taken, 2),
            "chunks_per_second": round(total_chunks / time_taken, 2) if time_taken > 0 else 0
        }

        logger.info(f"Batch indexing complete: {total_chunks} chunks in {time_taken:.2f}s")
        return result

    def search(self,
               query: str,
               n_results: int = 5,
               filter_metadata: Dict[str, Any] = None) -> List[SearchResult]:
        """
        HYBRID SEARCH: Vector + Keyword boosting for better accuracy
        """
        where = filter_metadata if filter_metadata else None
        fetch_k = min(n_results * 3, 20)
        
        results = self.collection.query(
            query_texts=[query],
            n_results=fetch_k,
            where=where,
            include=["documents", "metadatas", "distances"]
        )
        
        query_lower = query.lower()
        query_keywords = [w.strip() for w in query_lower.replace(',', ' ').replace('-', ' ').split() if len(w.strip()) > 2]
        
        search_results = []
        if results["ids"] and results["ids"][0]:
            for i, doc_id in enumerate(results["ids"][0]):
                metadata = results["metadatas"][0][i] if results["metadatas"] else {}
                distance = results["distances"][0][i] if results["distances"] else 0
                content = results["documents"][0][i]
                content_lower = content.lower()
                title_lower = metadata.get("title", "").lower()
                
                vector_score = 1 / (1 + distance)
                keyword_matches = 0
                exact_match_boost = 0
                
                for keyword in query_keywords:
                    if keyword in content_lower:
                        keyword_matches += 1
                    if keyword in title_lower:
                        keyword_matches += 0.5
                    if len(keyword) >= 4:
                        if keyword in content_lower or keyword.replace('-', '') in content_lower.replace('-', ''):
                            exact_match_boost += 0.3
                
                keyword_boost = min(0.5, keyword_matches * 0.1) + exact_match_boost
                hybrid_score = min(1.0, vector_score + keyword_boost)
                
                search_results.append(SearchResult(
                    page_id=metadata.get("page_id", doc_id),
                    url=metadata.get("url", ""),
                    title=metadata.get("title", ""),
                    content=content,
                    score=hybrid_score,
                    metadata=metadata
                ))
        
        search_results.sort(key=lambda x: x.score, reverse=True)
        logger.info(f"Hybrid search: {len(search_results)} candidates, top {n_results} returned")
        return search_results[:n_results]

    def get_page(self, page_id: str) -> Optional[Dict]:
        """Get all chunks for a specific page"""
        results = self.collection.get(
            where={"page_id": page_id},
            include=["documents", "metadatas"]
        )

        if not results["ids"]:
            return None

        # Combine chunks
        chunks = []
        for i, doc_id in enumerate(results["ids"]):
            chunks.append({
                "chunk_id": doc_id,
                "content": results["documents"][i],
                "metadata": results["metadatas"][i]
            })

        # Sort by chunk index
        chunks.sort(key=lambda x: int(x["metadata"].get("chunk_index", 0)))
        
        # Get first chunk's metadata as page metadata
        page_metadata = chunks[0]["metadata"] if chunks else {}

        return {
            "page_id": page_id,
            "url": page_metadata.get("url", ""),
            "title": page_metadata.get("title", ""),
            "chunks": chunks,
            "total_chunks": len(chunks)
        }

    def delete_page(self, page_id: str) -> bool:
        """Delete all chunks for a page"""
        try:
            # Get all chunk IDs for this page
            results = self.collection.get(
                where={"page_id": page_id}
            )

            if results["ids"]:
                self.collection.delete(ids=results["ids"])
                logger.info(f"Deleted page: {page_id} ({len(results['ids'])} chunks)")
                return True
            return False
        except Exception as e:
            logger.error(f"Error deleting page {page_id}: {e}")
            return False

    def delete_by_job(self, job_id: str) -> int:
        """Delete all pages for a crawl job"""
        try:
            results = self.collection.get(
                where={"job_id": job_id}
            )

            if results["ids"]:
                self.collection.delete(ids=results["ids"])
                count = len(results["ids"])
                logger.info(f"Deleted {count} chunks for job: {job_id}")
                return count
            return 0
        except Exception as e:
            logger.error(f"Error deleting job {job_id}: {e}")
            return 0

    def delete_by_upload(self, upload_id: str) -> int:
        """Delete all chunks for an upload"""
        try:
            results = self.collection.get(
                where={"upload_id": upload_id}
            )

            if results["ids"]:
                self.collection.delete(ids=results["ids"])
                count = len(results["ids"])
                logger.info(f"Deleted {count} chunks for upload: {upload_id}")
                return count
            return 0
        except Exception as e:
            logger.error(f"Error deleting upload {upload_id}: {e}")
            return 0

    def get_stats(self) -> Dict[str, Any]:
        """Get index statistics"""
        total_docs = self.collection.count()

        # Get unique pages
        try:
            results = self.collection.get(include=["metadatas"])
            unique_pages = len(set(
                m.get("page_id", "") for m in results["metadatas"]
            )) if results["metadatas"] else 0
            unique_jobs = len(set(
                m.get("job_id", "") for m in results["metadatas"]
            )) if results["metadatas"] else 0
            unique_uploads = len(set(
                m.get("upload_id", "") for m in results["metadatas"]
            )) if results["metadatas"] else 0
        except:
            unique_pages = 0
            unique_jobs = 0
            unique_uploads = 0

        return {
            "collection_name": self.collection_name,
            "total_chunks": total_docs,
            "unique_pages": unique_pages,
            "unique_jobs": unique_jobs,
            "unique_uploads": unique_uploads,
            "persist_directory": self.persist_directory
        }

    def clear(self) -> bool:
        """Clear all documents from the collection"""
        try:
            self.client.delete_collection(self.collection_name)
            self.collection = self.client.get_or_create_collection(
                name=self.collection_name,
                embedding_function=self.embedding_fn,
                metadata={"description": "Crawled web pages for RAG"}
            )
            logger.info("Cleared all documents from index")
            return True
        except Exception as e:
            logger.error(f"Error clearing index: {e}")
            return False

    def list_pages(self, limit: int = 100, job_id: str = None, upload_id: str = None) -> List[Dict]:
        """List indexed pages"""
        where = None
        if job_id:
            where = {"job_id": job_id}
        elif upload_id:
            where = {"upload_id": upload_id}

        try:
            results = self.collection.get(
                where=where,
                limit=limit,
                include=["metadatas"]
            )

            # Group by page_id
            pages = {}
            for metadata in results["metadatas"]:
                page_id = metadata.get("page_id", "")
                if page_id not in pages:
                    pages[page_id] = {
                        "page_id": page_id,
                        "url": metadata.get("url", ""),
                        "title": metadata.get("title", ""),
                        "job_id": metadata.get("job_id", ""),
                        "job_name": metadata.get("job_name", ""),
                        "upload_id": metadata.get("upload_id", ""),
                        "indexed_at": metadata.get("indexed_at", ""),
                        "chunk_count": 0
                    }
                pages[page_id]["chunk_count"] += 1

            return list(pages.values())
        except Exception as e:
            logger.error(f"Error listing pages: {e}")
            return []


# Factory function
def create_page_index(persist_directory: str = "./chroma_db",
                     collection_name: str = "crawled_pages",
                     batch_size: int = 100) -> PageIndex:
    return PageIndex(persist_directory, collection_name, batch_size=batch_size)


class MultiTenantPageIndex:
    """
    Multi-tenant Page Index Manager - OPTIMIZED
    - Creates separate collections per user
    - Provides isolated data access
    - Manages user-specific indices
    - BATCH EMBEDDING support
    """

    def __init__(self,
                 persist_directory: str = "./chroma_db",
                 embedding_model: str = "text-embedding-3-small",
                 batch_size: int = 100):
        self.persist_directory = persist_directory
        self.embedding_model = embedding_model
        self.batch_size = batch_size

        # Initialize ChromaDB client
        self.client = chromadb.PersistentClient(
            path=persist_directory,
            settings=Settings(
                anonymized_telemetry=False,
                allow_reset=True
            )
        )

        # Embedding function (shared across collections) - uses ENV provider
        self.embedding_fn = get_embedding_function()

        # Cache of user indices
        self._user_indices: Dict[str, PageIndex] = {}

        logger.info(f"MultiTenantPageIndex initialized at {persist_directory}")

    def _get_collection_name(self, user_id: str) -> str:
        """Generate collection name for user"""
        return f"user_{user_id}_pages"

    def _get_agent_collection_name(self, workspace_id: str, agent_id: str) -> str:
        """Generate collection name for agent (FUTURE USE)"""
        return f"workspace_{workspace_id}_agent_{agent_id}"

    def get_user_index(self, user_id: str) -> PageIndex:
        """Get or create a PageIndex for a specific user"""
        if user_id not in self._user_indices:
            collection_name = self._get_collection_name(user_id)

            # Create a PageIndex for this user
            index = PageIndex(
                persist_directory=self.persist_directory,
                collection_name=collection_name,
                embedding_model=self.embedding_model,
                batch_size=self.batch_size
            )

            self._user_indices[user_id] = index
            logger.info(f"Created index for user: {user_id}")

        return self._user_indices[user_id]

    def add_page(self, user_id: str, page_id: str, url: str, title: str,
                 content: str, metadata: Dict[str, Any] = None) -> int:
        """Add a page to user's index"""
        index = self.get_user_index(user_id)
        return index.add_page(page_id, url, title, content, metadata)

    def add_pages_batch(self, user_id: str, pages: List[Dict[str, Any]],
                        progress_callback: callable = None) -> Dict[str, Any]:
        """OPTIMIZED: Add multiple pages in batches"""
        index = self.get_user_index(user_id)
        return index.add_pages_batch(pages, progress_callback)

    def search(self, user_id: str, query: str, n_results: int = 5,
               filter_metadata: Dict[str, Any] = None) -> List[SearchResult]:
        """Search in user's index"""
        index = self.get_user_index(user_id)
        return index.search(query, n_results, filter_metadata)

    def delete_page(self, user_id: str, page_id: str) -> bool:
        """Delete a page from user's index"""
        index = self.get_user_index(user_id)
        return index.delete_page(page_id)

    def delete_upload(self, user_id: str, upload_id: str) -> int:
        """Delete all chunks for an upload"""
        index = self.get_user_index(user_id)
        return index.delete_by_upload(upload_id)

    def clear_user_index(self, user_id: str) -> bool:
        """Clear all data for a user"""
        index = self.get_user_index(user_id)
        result = index.clear()

        # Remove from cache
        if user_id in self._user_indices:
            del self._user_indices[user_id]

        return result

    def get_user_stats(self, user_id: str) -> Dict[str, Any]:
        """Get index statistics for a user"""
        index = self.get_user_index(user_id)
        return index.get_stats()

    def list_user_pages(self, user_id: str, limit: int = 100, upload_id: str = None) -> List[Dict]:
        """List pages in user's index"""
        index = self.get_user_index(user_id)
        return index.list_pages(limit=limit, upload_id=upload_id)

    def get_all_users_stats(self) -> Dict[str, Any]:
        """Get stats for all users"""
        # List all collections
        collections = self.client.list_collections()

        user_stats = []
        total_chunks = 0

        for col in collections:
            if col.name.startswith("user_") and col.name.endswith("_pages"):
                user_id = col.name[5:-6]  # Extract user_id from "user_XXX_pages"
                count = col.count()
                total_chunks += count
                user_stats.append({
                    "user_id": user_id,
                    "collection": col.name,
                    "chunks": count
                })

        return {
            "total_users": len(user_stats),
            "total_chunks": total_chunks,
            "users": user_stats
        }

    def delete_user_data(self, user_id: str) -> bool:
        """Completely delete a user's collection"""
        collection_name = self._get_collection_name(user_id)

        try:
            self.client.delete_collection(collection_name)

            if user_id in self._user_indices:
                del self._user_indices[user_id]

            logger.info(f"Deleted all data for user: {user_id}")
            return True
        except Exception as e:
            logger.error(f"Error deleting user data: {e}")
            return False


# Factory function for multi-tenant
def create_multi_tenant_index(persist_directory: str = "./chroma_db",
                              batch_size: int = 100) -> MultiTenantPageIndex:
    return MultiTenantPageIndex(persist_directory, batch_size=batch_size)

# ============================================================================
# HYBRID PAGE INDEX - Intent Detection + LLM Formatting
# ============================================================================

import re
import httpx
from anthropic import Anthropic


class IntentDetector:
    """Detect user intent to handle non-search queries"""
    
    GREETING_PATTERNS = [
        r"^hi$", r"^hello$", r"^hey$", r"^hii+$", r"^helo$",
        r"^good\s*(morning|afternoon|evening|day)$",
        r"^howdy$", r"^greetings$", r"^sup$", r"^yo$"
    ]
    
    THANKS_PATTERNS = [
        r"^thanks?$", r"^thank\s*you$", r"^thx$", r"^ty$",
        r"^thanks?\s*(a lot|so much|very much)?$",
        r"^appreciate\s*it$", r"^cheers$"
    ]
    
    GOODBYE_PATTERNS = [
        r"^bye$", r"^goodbye$", r"^see\s*ya$", r"^later$",
        r"^take\s*care$", r"^cya$"
    ]
    
    GIBBERISH_PATTERNS = [
        r"^[a-z]{1,2}$",
        r"^[^a-zA-Z0-9\s]+$",
        r"^(.)\1{3,}$",
    ]
    
    @classmethod
    def detect(cls, query: str) -> tuple:
        """Detect intent from query. Returns (intent, static_response)"""
        query_clean = query.lower().strip()
        
        for pattern in cls.GREETING_PATTERNS:
            if re.match(pattern, query_clean):
                return "greeting", None
        
        for pattern in cls.THANKS_PATTERNS:
            if re.match(pattern, query_clean):
                return "thanks", "You're welcome! Let me know if you need help finding anything else."
        
        for pattern in cls.GOODBYE_PATTERNS:
            if re.match(pattern, query_clean):
                return "goodbye", "Goodbye! Feel free to come back anytime."
        
        for pattern in cls.GIBBERISH_PATTERNS:
            if re.match(pattern, query_clean):
                return "gibberish", "I didn't quite understand that. Could you please rephrase your question?"
        
        return "search", None


class PageIndexQueryClassifier:
    """Classify queries as vague or specific"""
    
    VAGUE_PATTERNS = [
        "tell me about", "what is", "what are", "explain", "describe",
        "information on", "information about", "details about",
        "everything about", "overview of", "summary of", "help me with",
        "show me", "list all", "give me"
    ]
    
    SPECIFIC_INDICATORS = [
        "how much", "how many", "what price", "what cost",
        "when did", "when was", "where is", "who is",
        "which one", "compare", "difference between",
        "part number", "part #", "pn:", "fits"
    ]
    
    @classmethod
    def classify(cls, query: str) -> str:
        query_lower = query.lower().strip()
        
        for pattern in cls.SPECIFIC_INDICATORS:
            if pattern in query_lower:
                return "specific"
        
        if re.search(r'\d{2}-\d{4,5}', query_lower):
            return "specific"
        
        for pattern in cls.VAGUE_PATTERNS:
            if query_lower.startswith(pattern) or f" {pattern}" in query_lower:
                return "vague"
        
        if len(query.split()) <= 3:
            return "vague"
        
        return "specific"


class HybridPageIndex:
    """Hybrid Page Index with LLM formatting"""
    
    PROMPT_GREETING = """You are a helpful assistant. The user just greeted you.
Respond with a friendly, short greeting (1-2 sentences) and offer to help them find information."""

    PROMPT_VAGUE = """You are a helpful assistant. Based on the search results below, briefly acknowledge what you found and ask ONE clarifying question.

SEARCH RESULTS:
{context}

RULES:
1. DO NOT list all the data
2. Summarize what types of info you found
3. Ask ONE clarifying question
4. Keep response to 2-3 sentences"""

    PROMPT_SPECIFIC = """You are a helpful assistant. Based on the search results, provide a clear answer.

SEARCH RESULTS:
{context}

RULES:
1. Answer directly and clearly
2. Format information nicely
3. If multiple results, list them clearly
4. Keep response concise"""

    PROMPT_NO_RESULTS = """You are a helpful assistant. The search found no results.
Politely let the user know and suggest they try different search terms. Keep it brief (1-2 sentences)."""

    def __init__(self, page_index: PageIndex, api_key: str = None, model: str = "claude-sonnet-4-20250514"):
        self.page_index = page_index
        self.model = model
        http_client = httpx.Client(verify=False)
        self.client = Anthropic(
            api_key=api_key or os.getenv("ANTHROPIC_API_KEY"),
            http_client=http_client
        )
        logger.info("HybridPageIndex initialized")
    
    def _build_context(self, results: List[SearchResult]) -> str:
        if not results:
            return "NO RESULTS"
        parts = []
        for i, r in enumerate(results[:5], 1):
            parts.append(f"Result {i}: {r.title}\n{r.content[:400]}")
        return "\n\n".join(parts)
    
    def _call_llm(self, system_prompt: str, user_query: str) -> str:
        try:
            response = self.client.messages.create(
                model=self.model,
                max_tokens=500,
                system=system_prompt,
                messages=[{"role": "user", "content": user_query}]
            )
            return response.content[0].text.strip()
        except Exception as e:
            logger.error(f"LLM error: {e}")
            return None
    
    def hybrid_search(self, query: str, n_results: int = 5) -> dict:
        """Hybrid search with intent detection and LLM formatting"""
        import time
        start_time = time.time()
        
        # Step 1: Detect intent
        intent, static_response = IntentDetector.detect(query)
        logger.info(f"Intent: {intent}")
        
        if intent == "greeting":
            answer = self._call_llm(self.PROMPT_GREETING, query)
            if not answer:
                answer = "Hello! How can I help you today?"
            return {
                "query": query,
                "answer": answer,
                "results": [],
                "totalResults": 0,
                "latencyMs": int((time.time() - start_time) * 1000),
                "intent": intent,
                "queryType": "n/a",
                "formatted": True
            }
        
        if static_response:
            return {
                "query": query,
                "answer": static_response,
                "results": [],
                "totalResults": 0,
                "latencyMs": int((time.time() - start_time) * 1000),
                "intent": intent,
                "queryType": "n/a",
                "formatted": False
            }
        
        # Step 2: Classify query
        query_type = PageIndexQueryClassifier.classify(query)
        logger.info(f"Query type: {query_type}")
        
        # Step 3: Vector search
        search_results = self.page_index.search(query=query, n_results=n_results)
        logger.info(f"Search returned {len(search_results)} results")
        
        # Step 4: Format with LLM
        if not search_results:
            answer = self._call_llm(self.PROMPT_NO_RESULTS, query)
            if not answer:
                answer = "Based on the available data, there is no information for your query. Would you like to try a different question?"
        else:
            context = self._build_context(search_results)
            if query_type == "vague":
                prompt = self.PROMPT_VAGUE.format(context=context)
            else:
                prompt = self.PROMPT_SPECIFIC.format(context=context)
            answer = self._call_llm(prompt, query)
            if not answer:
                answer = f"I found {len(search_results)} results for your query."
        
        # Format results
        formatted_results = []
        for r in search_results:
            formatted_results.append({
                "url": r.url or "",
                "title": r.title or "",
                "contentSnippet": r.content[:300] + "..." if len(r.content) > 300 else r.content,
                "relevanceScore": round(r.score, 4),
                "docType": r.metadata.get("doc_type", "unknown") if r.metadata else "unknown"
            })
        
        latency_ms = int((time.time() - start_time) * 1000)
        logger.info(f"Hybrid search completed in {latency_ms}ms")
        
        return {
            "query": query,
            "answer": answer,
            "results": formatted_results,
            "totalResults": len(search_results),
            "latencyMs": latency_ms,
            "intent": intent,
            "queryType": query_type,
            "formatted": True
        }


def create_hybrid_page_index(page_index: PageIndex, api_key: str = None) -> HybridPageIndex:
    """Factory function for HybridPageIndex"""
    return HybridPageIndex(page_index, api_key)
