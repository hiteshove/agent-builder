"""
RAG Engine - Retrieval Augmented Generation (ENHANCED REASONING)
- Retrieves relevant documents from Page Index
- Generates answers using Claude
- ðŸ†• ENHANCED REASONING with Chain of Thought
- CACHING for performance and cost savings
- GUARDRAILS to prevent hallucination
- Source attribution and confidence scoring
"""

import os
import json
import hashlib
import logging
import re
from typing import List, Dict, Any, Optional
from dataclasses import dataclass, asdict, field
from datetime import datetime
from pathlib import Path
from difflib import SequenceMatcher

import httpx
from anthropic import Anthropic
from page_index import PageIndex, SearchResult

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ============================================================================
# CACHE SYSTEM
# ============================================================================

class RAGCache:
    """Query cache for RAG responses - saves LLM calls"""
    
    def __init__(self, 
                 cache_dir: str = "./rag_cache",
                 ttl_seconds: int = 86400,
                 similarity_threshold: float = 0.85):
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.ttl_seconds = ttl_seconds
        self.similarity_threshold = similarity_threshold
        
        self.cache: Dict[str, Dict] = {}
        self.stats = {
            "total_queries": 0,
            "cache_hits": 0,
            "cache_misses": 0,
            "exact_hits": 0,
            "similar_hits": 0,
            "llm_calls_saved": 0
        }
        
        self._load_cache()
    
    def _load_cache(self):
        """Load cache from disk"""
        cache_file = self.cache_dir / "cache.json"
        if cache_file.exists():
            try:
                with open(cache_file) as f:
                    data = json.load(f)
                self.cache = data.get("cache", {})
                self.stats = data.get("stats", self.stats)
                logger.info(f"Loaded {len(self.cache)} cached queries")
            except Exception as e:
                logger.error(f"Failed to load cache: {e}")
    
    def _save_cache(self):
        """Save cache to disk"""
        cache_file = self.cache_dir / "cache.json"
        try:
            with open(cache_file, "w") as f:
                json.dump({"cache": self.cache, "stats": self.stats}, f)
        except Exception as e:
            logger.error(f"Failed to save cache: {e}")
    
    def _normalize_query(self, query: str) -> str:
        """Normalize query for comparison"""
        words = query.lower().strip().split()
        stop_words = {'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 
                      'being', 'have', 'has', 'had', 'do', 'does', 'did', 'will',
                      'would', 'could', 'should', 'may', 'might', 'must', 'shall',
                      'can', 'need', 'dare', 'ought', 'used', 'to', 'of', 'in',
                      'for', 'on', 'with', 'at', 'by', 'from', 'as', 'into',
                      'through', 'during', 'before', 'after', 'above', 'below',
                      'between', 'under', 'again', 'further', 'then', 'once',
                      'i', 'me', 'my', 'we', 'our', 'you', 'your', 'what', 'which',
                      'who', 'whom', 'this', 'that', 'these', 'those', 'am'}
        words = [w for w in words if w not in stop_words and len(w) > 1]
        return ' '.join(sorted(words))
    
    def _get_hash(self, query: str, user_id: str) -> str:
        """Generate hash for query + user"""
        normalized = self._normalize_query(query)
        key = f"{user_id}:{normalized}"
        return hashlib.md5(key.encode()).hexdigest()
    
    def _check_expiry(self, entry: Dict) -> bool:
        """Check if cache entry is expired"""
        cached_at = datetime.fromisoformat(entry.get("cached_at", "2000-01-01"))
        age = (datetime.now() - cached_at).total_seconds()
        return age < self.ttl_seconds
    
    def get(self, query: str, user_id: str) -> Optional[tuple]:
        """Get cached response"""
        self.stats["total_queries"] += 1
        
        query_hash = self._get_hash(query, user_id)
        if query_hash in self.cache:
            entry = self.cache[query_hash]
            if self._check_expiry(entry):
                self.stats["cache_hits"] += 1
                self.stats["exact_hits"] += 1
                self.stats["llm_calls_saved"] += 1
                logger.info(f"Cache EXACT hit for query")
                return entry["response"], "exact"
        
        normalized_query = self._normalize_query(query)
        for cached_hash, entry in self.cache.items():
            if not self._check_expiry(entry):
                continue
            if entry.get("user_id") != user_id:
                continue
            
            cached_normalized = entry.get("normalized_query", "")
            similarity = SequenceMatcher(None, normalized_query, cached_normalized).ratio()
            
            if similarity >= self.similarity_threshold:
                self.stats["cache_hits"] += 1
                self.stats["similar_hits"] += 1
                self.stats["llm_calls_saved"] += 1
                logger.info(f"Cache SIMILAR hit ({similarity:.2%} similar)")
                return entry["response"], "similar"
        
        self.stats["cache_misses"] += 1
        return None, None
    
    def set(self, query: str, user_id: str, response: Dict):
        """Store response in cache"""
        query_hash = self._get_hash(query, user_id)
        
        self.cache[query_hash] = {
            "query": query,
            "normalized_query": self._normalize_query(query),
            "user_id": user_id,
            "response": response,
            "cached_at": datetime.now().isoformat()
        }
        
        self._save_cache()
    
    def invalidate(self, user_id: str = None, query: str = None):
        """Invalidate cache entries"""
        if query and user_id:
            query_hash = self._get_hash(query, user_id)
            if query_hash in self.cache:
                del self.cache[query_hash]
        elif user_id:
            to_delete = [h for h, e in self.cache.items() if e.get("user_id") == user_id]
            for h in to_delete:
                del self.cache[h]
        else:
            self.cache = {}
        
        self._save_cache()
    
    def get_stats(self) -> Dict:
        """Get cache statistics"""
        hit_rate = 0
        if self.stats["total_queries"] > 0:
            hit_rate = (self.stats["cache_hits"] / self.stats["total_queries"]) * 100
        
        return {
            **self.stats,
            "hit_rate_percent": round(hit_rate, 2),
            "cache_size": len(self.cache),
            "estimated_cost_saved": round(self.stats["llm_calls_saved"] * 0.01, 2)
        }


# ============================================================================
# DATA CLASSES
# ============================================================================

@dataclass
class RAGSource:
    """A source used in RAG response"""
    url: str
    title: str
    content_snippet: str
    relevance_score: float
    upload_id: str = ""
    doc_type: str = ""
    
    def to_dict(self) -> Dict:
        return asdict(self)


@dataclass
class ReasoningDetails:
    """ðŸ†• Enhanced reasoning breakdown"""
    retrieval_summary: str  # What was retrieved
    relevance_analysis: str  # How relevant the sources are
    sources_breakdown: List[Dict]  # Details about each source
    confidence_factors: str  # What affects confidence
    answer_derivation: str  # How answer was generated
    llm_reasoning: str  # Chain of thought from LLM
    
    def to_dict(self) -> Dict:
        return asdict(self)
    
    def to_string(self) -> str:
        """Convert to readable string"""
        parts = [
            f"ðŸ“¥ Retrieval: {self.retrieval_summary}",
            f"ðŸ“Š Relevance: {self.relevance_analysis}",
            f"ðŸŽ¯ Confidence: {self.confidence_factors}",
            f"ðŸ’¡ Derivation: {self.answer_derivation}",
            f"ðŸ§  LLM Reasoning: {self.llm_reasoning}"
        ]
        return " | ".join(parts)


@dataclass
class RAGResponse:
    """Response from RAG Engine"""
    query: str
    answer: str
    confidence: int  # 0-100
    grounded: bool  # Is answer grounded in sources?
    sources: List[RAGSource]
    reasoning: str  # Simple string for backward compatibility
    reasoning_details: Optional[Dict] = None  # ðŸ†• Enhanced reasoning
    retrieved_count: int = 0
    tokens_used: int = 0
    latency_ms: int = 0
    cache_hit: bool = False
    cache_hit_type: str = None
    guardrail_triggered: bool = False
    guardrail_reason: str = None
    
    def to_dict(self) -> Dict:
        result = asdict(self)
        result["sources"] = [s.to_dict() if hasattr(s, 'to_dict') else s for s in self.sources]
        return result


# ============================================================================
# RAG ENGINE WITH ENHANCED REASONING
# ============================================================================

class RAGEngine:
    """RAG Engine with Caching, Guardrails, and Enhanced Reasoning"""
    
    # ðŸ†• ENHANCED SYSTEM PROMPT with Chain of Thought
    SYSTEM_PROMPT = """You are a helpful AI assistant that answers questions based ONLY on the provided context.

CRITICAL GUARDRAILS - YOU MUST FOLLOW:
1. ONLY use information explicitly stated in the CONTEXT below
2. NEVER make up, invent, or hallucinate any information
3. If the context doesn't contain the answer, say "I don't have enough information to answer this question based on the indexed content."
4. NEVER pretend to know something that isn't in the context
5. Do NOT include raw URLs in the answer body
6. Cite sources using short title references only, like [Source: Document Title]
7. If you're uncertain, express your uncertainty clearly
8. Do NOT use any external knowledge - only the provided context

CONTEXT FROM INDEXED CONTENT:
{context}

RESPONSE FORMAT:
You MUST respond in the following format with both sections:

<reasoning>
Explain your thought process here:
- What relevant information did you find in the context?
- How does this information answer the user's question?
- What sources are you using and why?
- Any limitations or gaps in the available information?
</reasoning>

<answer>
Your actual answer to the user's question here.
- Be concise but thorough
- Cite sources for each claim using [Source: title]
- Never output full URLs in the answer text
- If context is insufficient, clearly state what information is missing
</answer>"""

    GUARDRAIL_PHRASES = [
        "i don't have enough information",
        "the context doesn't contain",
        "not mentioned in the indexed content",
        "cannot find information about",
        "no relevant information",
        "unclear from the provided context",
        "not enough data to answer",
        "i cannot determine",
        "the indexed content doesn't include"
    ]

    def __init__(self, 
                 page_index: PageIndex,
                 api_key: str = None,
                 model: str = "claude-sonnet-4-20250514",
                 max_context_chunks: int = 10,
                 max_tokens: int = 1500,  # Increased for reasoning
                 cache_enabled: bool = True,
                 cache_dir: str = "./rag_cache"):
        """Initialize RAG Engine with cache"""
        self.page_index = page_index
        # SSL bypass for corporate proxy
        http_client = httpx.Client(verify=False)
        self.client = Anthropic(
            api_key=api_key or os.getenv("ANTHROPIC_API_KEY"),
            http_client=http_client
        )
        self.model = model
        self.max_context_chunks = max_context_chunks
        self.max_tokens = max_tokens
        
        self.cache_enabled = cache_enabled
        self.cache = RAGCache(cache_dir=cache_dir) if cache_enabled else None
        
        logger.info(f"RAG Engine initialized with ENHANCED REASONING (cache={'enabled' if cache_enabled else 'disabled'})")
    
    def _build_context(self, search_results: List[SearchResult]) -> str:
        """Build context string from search results"""
        if not search_results:
            return "NO RELEVANT CONTENT FOUND IN INDEX."
        
        context_parts = []
        for i, result in enumerate(search_results[:self.max_context_chunks], 1):
            context_parts.append(f"""
--- SOURCE {i} ---
Title: {result.title}
URL: {result.url}
Relevance Score: {result.score:.2%}
Content: {result.content}
---""")
        
        return "\n".join(context_parts)
    
    def _parse_llm_response(self, raw_response: str) -> tuple:
        """
        ðŸ†• Parse LLM response to extract reasoning and answer
        Returns: (answer, llm_reasoning)
        """
        # Try to extract reasoning section
        reasoning_match = re.search(r'<reasoning>(.*?)</reasoning>', raw_response, re.DOTALL)
        llm_reasoning = reasoning_match.group(1).strip() if reasoning_match else ""
        
        # Try to extract answer section
        answer_match = re.search(r'<answer>(.*?)</answer>', raw_response, re.DOTALL)
        if answer_match:
            answer = answer_match.group(1).strip()
        else:
            # Fallback: if no tags, use the whole response as answer
            # Remove reasoning tags if present
            answer = re.sub(r'<reasoning>.*?</reasoning>', '', raw_response, flags=re.DOTALL).strip()
            if not answer:
                answer = raw_response.strip()
        
        return answer, llm_reasoning
    
    def _build_enhanced_reasoning(self, 
                                   search_results: List[SearchResult],
                                   llm_reasoning: str,
                                   answer: str,
                                   confidence: int,
                                   guardrail_triggered: bool) -> ReasoningDetails:
        """
        ðŸ†• Build comprehensive reasoning details (Option B + C)
        """
        # Retrieval Summary
        retrieval_summary = f"Retrieved {len(search_results)} chunks"
        if search_results:
            unique_sources = len(set(r.title for r in search_results))
            retrieval_summary += f" from {unique_sources} unique source(s)"
            doc_types = set(r.metadata.get("doc_type", "unknown") for r in search_results)
            retrieval_summary += f" (types: {', '.join(doc_types)})"
        
        # Relevance Analysis
        if search_results:
            scores = [r.score for r in search_results]
            avg_score = sum(scores) / len(scores)
            max_score = max(scores)
            min_score = min(scores)
            
            quality = "Excellent" if avg_score > 0.7 else "Good" if avg_score > 0.5 else "Moderate" if avg_score > 0.3 else "Low"
            relevance_analysis = f"{quality} match quality. Average: {avg_score:.1%}, Range: {min_score:.1%} - {max_score:.1%}"
        else:
            relevance_analysis = "No relevant sources found"
        
        # Sources Breakdown
        sources_breakdown = []
        for i, r in enumerate(search_results[:5], 1):  # Top 5
            sources_breakdown.append({
                "rank": i,
                "title": r.title[:50] + "..." if len(r.title) > 50 else r.title,
                "relevance": f"{r.score:.1%}",
                "type": r.metadata.get("doc_type", "unknown"),
                "preview": r.content[:100] + "..." if len(r.content) > 100 else r.content
            })
        
        # Confidence Factors
        confidence_factors = []
        if confidence >= 80:
            confidence_factors.append("High relevance scores")
        elif confidence >= 60:
            confidence_factors.append("Moderate relevance scores")
        else:
            confidence_factors.append("Lower relevance scores")
        
        if len(search_results) >= 3:
            confidence_factors.append("Multiple supporting sources")
        elif len(search_results) == 1:
            confidence_factors.append("Single source (limited corroboration)")
        
        if guardrail_triggered:
            confidence_factors.append("âš ï¸ Guardrail triggered - possible information gap")
        
        confidence_factors_str = "; ".join(confidence_factors)
        
        # Answer Derivation
        if guardrail_triggered:
            answer_derivation = "Answer indicates insufficient information in indexed content"
        elif len(search_results) >= 3:
            answer_derivation = "Answer synthesized from multiple corroborating sources"
        elif len(search_results) == 1:
            answer_derivation = "Answer derived from single source"
        else:
            answer_derivation = "No sources available for answer generation"
        
        # LLM Reasoning (from Chain of Thought)
        if not llm_reasoning:
            llm_reasoning = "LLM did not provide explicit reasoning"
        
        return ReasoningDetails(
            retrieval_summary=retrieval_summary,
            relevance_analysis=relevance_analysis,
            sources_breakdown=sources_breakdown,
            confidence_factors=confidence_factors_str,
            answer_derivation=answer_derivation,
            llm_reasoning=llm_reasoning
        )
    
    def _calculate_confidence(self, search_results: List[SearchResult], answer: str) -> int:
        """Calculate confidence score"""
        if not search_results:
            return 0
        
        avg_score = sum(r.score for r in search_results) / len(search_results)
        confidence = int(avg_score * 100)
        
        if len(search_results) >= 3:
            confidence = min(100, confidence + 10)
        elif len(search_results) == 1:
            confidence = max(0, confidence - 10)
        
        if any(phrase in answer.lower() for phrase in self.GUARDRAIL_PHRASES):
            confidence = min(confidence, 30)
        
        return max(0, min(100, confidence))
    
    def _check_guardrails(self, answer: str, search_results: List[SearchResult]) -> tuple:
        """Check if guardrails were triggered"""
        if not search_results:
            return True, "No relevant content found in index"
        
        if any(phrase in answer.lower() for phrase in self.GUARDRAIL_PHRASES):
            return True, "Insufficient information in indexed content"
        
        if len(answer.strip()) < 20 and "error" in answer.lower():
            return True, "Answer generation issue"
        
        return False, None
    
    def query(self, 
              user_query: str,
              user_id: str = "default",
              n_results: int = 5,
              skip_cache: bool = False) -> RAGResponse:
        """
        Process a RAG query with caching, guardrails, and ENHANCED REASONING
        """
        import time
        start_time = time.time()
        
        # Step 1: Check cache
        if self.cache_enabled and not skip_cache:
            cached_response, hit_type = self.cache.get(user_query, user_id)
            if cached_response:
                cached_response["cache_hit"] = True
                cached_response["cache_hit_type"] = hit_type
                cached_response["latency_ms"] = int((time.time() - start_time) * 1000)
                
                sources = [RAGSource(**s) if isinstance(s, dict) else s 
                          for s in cached_response.get("sources", [])]
                
                return RAGResponse(
                    query=cached_response.get("query", user_query),
                    answer=cached_response.get("answer", ""),
                    confidence=cached_response.get("confidence", 0),
                    grounded=cached_response.get("grounded", True),
                    sources=sources,
                    reasoning=cached_response.get("reasoning", ""),
                    reasoning_details=cached_response.get("reasoning_details"),
                    retrieved_count=cached_response.get("retrieved_count", 0),
                    tokens_used=cached_response.get("tokens_used", 0),
                    latency_ms=cached_response["latency_ms"],
                    cache_hit=True,
                    cache_hit_type=hit_type,
                    guardrail_triggered=cached_response.get("guardrail_triggered", False),
                    guardrail_reason=cached_response.get("guardrail_reason")
                )
        
        # Step 2: Retrieve relevant documents
        search_results = self.page_index.search(
            query=user_query,
            n_results=n_results
        )
        
        logger.info(f"Retrieved {len(search_results)} documents")
        
        # Step 3: Handle no results (guardrail)
        if not search_results:
            empty_reasoning = ReasoningDetails(
                retrieval_summary="No documents matched the query",
                relevance_analysis="N/A - no results",
                sources_breakdown=[],
                confidence_factors="No sources available",
                answer_derivation="Cannot generate answer without sources",
                llm_reasoning="Query did not match any indexed content"
            )
            
            response = RAGResponse(
                query=user_query,
                answer="I couldn't find any relevant information in your indexed content to answer this question. Please ensure you have uploaded documents or crawled pages that contain information related to your query.",
                confidence=0,
                grounded=False,
                sources=[],
                reasoning=empty_reasoning.to_string(),
                reasoning_details=empty_reasoning.to_dict(),
                retrieved_count=0,
                latency_ms=int((time.time() - start_time) * 1000),
                guardrail_triggered=True,
                guardrail_reason="No relevant content found"
            )
            return response
        
        # Step 4: Build context
        context = self._build_context(search_results)
        
        # Step 5: Generate answer with Claude (with Chain of Thought)
        try:
            llm_response = self.client.messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                system=self.SYSTEM_PROMPT.format(context=context),
                messages=[{"role": "user", "content": user_query}]
            )
            
            raw_response = llm_response.content[0].text
            tokens_used = llm_response.usage.input_tokens + llm_response.usage.output_tokens
            
            # ðŸ†• Parse response to extract answer and reasoning
            answer, llm_reasoning = self._parse_llm_response(raw_response)
            
        except Exception as e:
            logger.error(f"LLM error: {e}")
            error_reasoning = ReasoningDetails(
                retrieval_summary=f"Retrieved {len(search_results)} chunks",
                relevance_analysis="N/A - LLM error",
                sources_breakdown=[],
                confidence_factors="LLM call failed",
                answer_derivation="Error during answer generation",
                llm_reasoning=f"Error: {str(e)}"
            )
            
            return RAGResponse(
                query=user_query,
                answer=f"Error generating answer: {str(e)}",
                confidence=0,
                grounded=False,
                sources=[],
                reasoning=error_reasoning.to_string(),
                reasoning_details=error_reasoning.to_dict(),
                retrieved_count=len(search_results),
                latency_ms=int((time.time() - start_time) * 1000),
                guardrail_triggered=True,
                guardrail_reason="LLM error"
            )
        
        # Step 6: Check guardrails
        guardrail_triggered, guardrail_reason = self._check_guardrails(answer, search_results)
        
        # Step 7: Build sources
        sources = [
            RAGSource(
                url=r.url,
                title=r.title,
                content_snippet=r.content[:200] + "..." if len(r.content) > 200 else r.content,
                relevance_score=r.score,
                upload_id=r.metadata.get("upload_id", ""),
                doc_type=r.metadata.get("doc_type", "")
            )
            for r in search_results
        ]
        
        # Step 8: Calculate confidence
        confidence = self._calculate_confidence(search_results, answer)
        
        # Step 9: ðŸ†• Build ENHANCED reasoning (Option B + C)
        reasoning_details = self._build_enhanced_reasoning(
            search_results=search_results,
            llm_reasoning=llm_reasoning,
            answer=answer,
            confidence=confidence,
            guardrail_triggered=guardrail_triggered
        )
        
        # Simple reasoning string for backward compatibility
        simple_reasoning = reasoning_details.to_string()
        
        latency_ms = int((time.time() - start_time) * 1000)
        
        # Step 10: Create response
        response = RAGResponse(
            query=user_query,
            answer=answer,
            confidence=confidence,
            grounded=not guardrail_triggered,
            sources=sources,
            reasoning=simple_reasoning,
            reasoning_details=reasoning_details.to_dict(),
            retrieved_count=len(search_results),
            tokens_used=tokens_used,
            latency_ms=latency_ms,
            cache_hit=False,
            cache_hit_type=None,
            guardrail_triggered=guardrail_triggered,
            guardrail_reason=guardrail_reason
        )
        
        # Step 11: Store in cache
        if self.cache_enabled:
            self.cache.set(user_query, user_id, response.to_dict())
        
        logger.info(f"âœ… Query processed with enhanced reasoning in {latency_ms}ms")
        
        return response
    
    def get_cache_stats(self) -> Dict:
        """Get cache statistics"""
        if self.cache:
            return self.cache.get_stats()
        return {"cache_enabled": False}
    
    def invalidate_cache(self, user_id: str = None):
        """Invalidate cache for user"""
        if self.cache:
            self.cache.invalidate(user_id=user_id)


class ConversationalRAG:
    """RAG with conversation history"""
    
    def __init__(self, rag_engine: RAGEngine):
        self.rag_engine = rag_engine
        self.conversations: Dict[str, List[Dict]] = {}
    
    def chat(self, session_id: str, user_message: str, user_id: str = "default") -> RAGResponse:
        """Chat with history context"""
        if session_id not in self.conversations:
            self.conversations[session_id] = []
        
        history = self.conversations[session_id]
        
        if history:
            recent = history[-3:]
            context = " | ".join([f"{m['role']}: {m['content'][:100]}" for m in recent])
            enhanced_query = f"[Previous context: {context}] Current question: {user_message}"
        else:
            enhanced_query = user_message
        
        response = self.rag_engine.query(enhanced_query, user_id)
        
        history.append({"role": "user", "content": user_message})
        history.append({"role": "assistant", "content": response.answer})
        self.conversations[session_id] = history[-10:]
        
        return response
    
    def clear_history(self, session_id: str):
        if session_id in self.conversations:
            del self.conversations[session_id]
    
    def get_history(self, session_id: str) -> List[Dict]:
        return self.conversations.get(session_id, [])


# Factory function
def create_rag_engine(page_index: PageIndex,
                     api_key: str = None,
                     model: str = "claude-sonnet-4-20250514",
                     cache_enabled: bool = True) -> RAGEngine:
    return RAGEngine(page_index, api_key, model, cache_enabled=cache_enabled)