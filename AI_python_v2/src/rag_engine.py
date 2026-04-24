"""
RAG Engine - Retrieval Augmented Generation (ENHANCED REASONING + RERANKER + CONVERSATIONAL)
- Retrieves relevant documents from Page Index
- Generates answers using Claude
- ENHANCED REASONING with Chain of Thought
- RERANKER for better relevance (Voyage AI)
- QUERY CLASSIFICATION for conversational responses
- CACHING for performance and cost savings
- GUARDRAILS to prevent hallucination
- Source attribution and confidence scoring
"""

import os
import json
import hashlib
import logging
import re
import time
from typing import List, Dict, Any, Optional
from dataclasses import dataclass, asdict, field
from datetime import datetime
from pathlib import Path
from difflib import SequenceMatcher

import httpx
import requests
import urllib3
from anthropic import Anthropic
from page_index import PageIndex, SearchResult

# Disable SSL warnings for corporate proxy
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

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
    """Enhanced reasoning breakdown"""
    retrieval_summary: str
    relevance_analysis: str
    sources_breakdown: List[Dict]
    confidence_factors: str
    answer_derivation: str
    llm_reasoning: str
    query_type: str = "specific"
    reranked: bool = False

    def to_dict(self) -> Dict:
        return asdict(self)

    def to_string(self) -> str:
        """Convert to readable string"""
        parts = [
            f"Retrieval: {self.retrieval_summary}",
            f"Relevance: {self.relevance_analysis}",
            f"Query Type: {self.query_type}",
            f"Reranked: {self.reranked}",
            f"Confidence: {self.confidence_factors}",
            f"Derivation: {self.answer_derivation}"
        ]
        return " | ".join(parts)


@dataclass
class RAGResponse:
    """Response from RAG Engine"""
    query: str
    answer: str
    confidence: int
    grounded: bool
    sources: List[RAGSource]
    reasoning: str
    reasoning_details: Optional[Dict] = None
    retrieved_count: int = 0
    tokens_used: int = 0
    latency_ms: int = 0
    cache_hit: bool = False
    cache_hit_type: str = None
    guardrail_triggered: bool = False
    guardrail_reason: str = None
    query_type: str = "specific"
    reranked: bool = False

    def to_dict(self) -> Dict:
        result = asdict(self)
        result["sources"] = [s.to_dict() if hasattr(s, 'to_dict') else s for s in self.sources]
        return result


# ============================================================================
# RERANKER CLASS
# ============================================================================



# ============================================================================
# CONVERSATION MEMORY - GENERIC (Works for ANY domain)
# ============================================================================

class ConversationMemory:
    """
    Generic conversation memory - no domain-specific hardcoding.
    Works for cars, electronics, medical, or any knowledge base.
    """
    
    def __init__(self, max_turns: int = 10):
        self.max_turns = max_turns
        self.history: List[Dict[str, str]] = []
    
    def add_turn(self, role: str, content: str):
        """Add a conversation turn"""
        self.history.append({"role": role, "content": content})
        
        # Keep only last N turns
        if len(self.history) > self.max_turns * 2:
            self.history = self.history[-self.max_turns * 2:]
    
    def load_from_history(self, chat_history: List[Dict[str, str]]):
        """Load from provided chat history"""
        self.history = []
        for turn in chat_history[-self.max_turns * 2:]:
            self.add_turn(turn.get("role", "user"), turn.get("content", ""))
    
    def get_history_text(self) -> str:
        """Get conversation history as formatted text"""
        if not self.history:
            return ""
        
        lines = []
        for turn in self.history[-6:]:  # Last 3 exchanges
            role = "User" if turn["role"] == "user" else "Assistant"
            lines.append(f"{role}: {turn['content']}")
        
        return "\n".join(lines)
    
    def get_recent_history(self, n_turns: int = 3) -> List[Dict[str, str]]:
        """Get recent conversation turns"""
        return self.history[-n_turns * 2:] if self.history else []
    
    def is_empty(self) -> bool:
        """Check if history is empty"""
        return len(self.history) == 0


class QueryEnricher:
    """
    Generic query enrichment using LLM.
    Resolves pronouns and references based on conversation context.
    """
    
    ENRICHMENT_PROMPT = """You are a query enrichment assistant. Your job is to rewrite a user's query to be more specific by replacing pronouns and references with actual values from the conversation history.

CONVERSATION HISTORY:
{history}

CURRENT QUERY: {query}

RULES:
1. If the query contains pronouns like "it", "this", "that", "the part", "the product", "my item" etc., replace them with the actual item/product/entity mentioned earlier
2. If the query refers to something mentioned before ("same one", "that thing", "the one you mentioned"), include that specific reference
3. If the query is already specific, return it unchanged
4. Keep the rewritten query natural and concise
5. Do NOT add information that was never mentioned
6. If you cannot determine what a pronoun refers to, keep the original query

Return ONLY the rewritten query, nothing else. No explanations."""

    def __init__(self, client, model: str = "claude-sonnet-4-20250514"):
        self.client = client
        self.model = model
    
    def enrich_query(self, query: str, memory: ConversationMemory) -> str:
        """Enrich query using LLM to resolve references"""
        
        # If no history, return original query
        if memory.is_empty():
            return query
        
        # If query is already specific (long enough), skip enrichment
        if len(query.split()) > 10:
            return query
        
        history_text = memory.get_history_text()
        
        try:
            response = self.client.messages.create(
                model=self.model,
                max_tokens=200,
                messages=[{
                    "role": "user",
                    "content": self.ENRICHMENT_PROMPT.format(
                        history=history_text,
                        query=query
                    )
                }]
            )
            enriched = response.content[0].text.strip()
            
            # Sanity check - enriched query shouldn't be too different
            if len(enriched) > len(query) * 3:
                logger.warning("Enriched query too long, using original")
                return query
            
            if enriched and enriched != query:
                logger.info(f"Query enriched: '{query}' -> '{enriched}'")
                return enriched
            
            return query
            
        except Exception as e:
            logger.error(f"Query enrichment failed: {e}")
            return query
    
    def build_search_query(self, query: str, memory: ConversationMemory) -> str:
        """Build search query with context - same as enrich for now"""
        return self.enrich_query(query, memory)


class EntityExtractor:
    """Extract structured entities from user queries for post-filtering."""
    
    def __init__(self, client=None):
        self.client = client or anthropic.Anthropic()
    
    def extract(self, query: str) -> Dict[str, Any]:
        """Extract make, model, year, part_number from query"""
        try:
            response = self.client.messages.create(
                model="claude-sonnet-4-20250514",
                max_tokens=200,
                system="Extract vehicle/part entities from the query. Return ONLY a JSON object with fields: make, model, year, part_number. Use null for missing values. Return ONLY valid JSON.",
                messages=[{"role": "user", "content": query}]
            )
            import json
            result = json.loads(response.content[0].text.strip())
            return {k: v for k, v in result.items() if v is not None}
        except Exception as e:
            logger.debug(f"Entity extraction failed: {e}")
            return {}

class ContextAwareRAG:
    """
    Context-aware RAG that maintains conversation memory.
    Generic - works for any domain.
    """
    
    CONTEXT_SYSTEM_PROMPT = """You are a helpful assistant with access to a knowledge base. 

CONVERSATION HISTORY:
{history}

IMPORTANT CONTEXT RULES:
1. Remember what was discussed earlier in this conversation
2. When the user says "it", "this", "that", "the same", refer to the most recently discussed item
3. When user asks for "more details" or "all details", provide information about the item currently being discussed
4. If user asks about something mentioned earlier, recall that information
5. Maintain continuity - don't ask for information the user already provided

KNOWLEDGE BASE RESULTS:
{context}

USER QUESTION: {query}

RESPONSE RULES:
1. Answer based on the knowledge base results AND conversation context
2. If the current results don't contain the answer but it was mentioned earlier, use that information
3. If you truly don't have the information, say: "Based on the available data, there is no information for this query. Would you like to try a different question?"
4. Be conversational and remember the context
5. Do NOT include raw URLs
6. Cite sources using short title references like [Source: Document Title]"""

    def __init__(self):
        self.memory = ConversationMemory(max_turns=10)
    
    def get_memory(self) -> ConversationMemory:
        return self.memory
    
    def load_history(self, chat_history: List[Dict[str, str]]):
        """Load conversation history"""
        self.memory.load_from_history(chat_history)
    
    def build_system_prompt(self, context: str, query: str) -> str:
        """Build system prompt with conversation context"""
        history_text = self.memory.get_history_text()
        
        return self.CONTEXT_SYSTEM_PROMPT.format(
            history=history_text if history_text else "No previous conversation.",
            context=context,
            query=query
        )
    
    def add_exchange(self, user_query: str, assistant_response: str):
        """Add a Q&A exchange to memory"""
        self.memory.add_turn("user", user_query)
        self.memory.add_turn("assistant", assistant_response)

class VoyageReranker:
    """Voyage AI Reranker for better relevance ordering"""
    
    def __init__(self, api_key: str = None):
        self.api_key = api_key or os.getenv("VOYAGE_API_KEY")
        self.api_url = "https://api.voyageai.com/v1/rerank"
        self.enabled = bool(self.api_key)
        
        if self.enabled:
            logger.info("Voyage Reranker initialized")
        else:
            logger.warning("Voyage Reranker disabled - no API key")
    
    def rerank(self, query: str, documents: List[Dict], top_k: int = 5) -> List[Dict]:
        """
        Rerank documents using Voyage AI rerank-2 model
        
        Args:
            query: User query
            documents: List of document dicts with 'content' key
            top_k: Number of top results to return
        
        Returns:
            Reranked list of documents (top_k)
        """
        if not self.enabled or not documents:
            return documents[:top_k]
        
        try:
            # Extract content for reranking
            doc_contents = [doc.get("content", str(doc))[:2000] for doc in documents]
            
            response = requests.post(
                self.api_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "query": query,
                    "documents": doc_contents,
                    "model": "rerank-2",
                    "top_k": min(top_k, len(documents))
                },
                verify=False,
                timeout=10
            )
            
            if response.status_code == 200:
                result = response.json()
                reranked_indices = [item["index"] for item in result.get("data", [])]
                reranked_docs = [documents[i] for i in reranked_indices]
                logger.info(f"Reranked {len(documents)} docs -> top {len(reranked_docs)}")
                return reranked_docs
            else:
                logger.warning(f"Rerank failed: {response.status_code} - using original order")
                return documents[:top_k]
                
        except Exception as e:
            logger.warning(f"Rerank error: {e} - using original order")
            return documents[:top_k]


# ============================================================================
# QUERY CLASSIFIER
# ============================================================================

class QueryClassifier:
    """Classify queries as vague or specific for conversational responses"""
    
    VAGUE_PATTERNS = [
        "tell me about",
        "what is",
        "what are", 
        "explain",
        "describe",
        "information on",
        "information about",
        "details about",
        "everything about",
        "overview of",
        "summary of",
        "help me with",
        "help me understand",
        "can you tell",
        "i want to know",
        "what do you know",
        "show me",
    ]
    
    SPECIFIC_INDICATORS = [
        "how much",
        "how many",
        "what price",
        "what cost",
        "when did",
        "when was",
        "when will",
        "where is",
        "where are",
        "who is",
        "who are",
        "which one",
        "compare",
        "difference between",
        "vs",
        "versus",
    ]
    
    @classmethod
    def classify(cls, query: str) -> str:
        """
        Classify query as 'vague' or 'specific'
        
        Returns:
            'vague' - needs clarification
            'specific' - can answer directly
        """
        query_lower = query.lower().strip()
        
        # Check for specific indicators first
        for pattern in cls.SPECIFIC_INDICATORS:
            if pattern in query_lower:
                return "specific"
        
        # Check for vague patterns
        for pattern in cls.VAGUE_PATTERNS:
            if query_lower.startswith(pattern) or f" {pattern}" in query_lower:
                # Short queries with vague patterns are definitely vague
                if len(query.split()) <= 6:
                    return "vague"
                return "vague"
        
        # Short queries without specific context are likely vague
        if len(query.split()) <= 3:
            return "vague"
        
        return "specific"


# ============================================================================
# RAG ENGINE WITH RERANKER + CONVERSATIONAL
# ============================================================================

class RAGEngine:
    """RAG Engine with Caching, Guardrails, Reranker, and Conversational Responses"""

    # SPECIFIC QUERY SYSTEM PROMPT (Team's updated guardrails)
    SYSTEM_PROMPT_SPECIFIC = """You are a helpful AI assistant that answers questions based ONLY on the provided context.

CRITICAL GUARDRAILS:
1. ONLY use information explicitly stated in the CONTEXT below
2. NEVER make up, invent, or hallucinate any information
3. If the context doesn't contain the answer, say "Based on the available data, there is no information for this query. Would you like to try a different question?"
4. NEVER pretend to know something that isn't in the context
5. Do NOT include raw URLs in the answer body
6. Cite sources using short title references only, like [Source: Document Title]
7. If you're uncertain, express your uncertainty clearly
8. Do NOT use any external knowledge - only the provided context

CONTEXT FROM INDEXED CONTENT:
{context}

RESPONSE FORMAT:
<reasoning>
- What relevant information did you find?
- How does this answer the question?
- Any limitations in available information?
</reasoning>

<answer>
Your actual answer to the user's question here.
- Be concise but thorough
- Cite sources for each claim using [Source: title]
- Never output full URLs in the answer text
- If context is insufficient, clearly state what information is missing
</answer>"""

    # VAGUE QUERY SYSTEM PROMPT (Conversational)
    SYSTEM_PROMPT_VAGUE = """You are a helpful, conversational AI assistant. The user's query is VAGUE or BROAD.

CRITICAL RULES:
1. DO NOT dump all information at once
2. First, briefly acknowledge what topics/items you found
3. Ask ONE clarifying question to understand what the user wants
4. Be friendly and conversational
5. ONLY use information from the CONTEXT below

CONTEXT FROM INDEXED CONTENT:
{context}

EXAMPLES OF GOOD RESPONSES:
- "I found information about several products: Product A, Product B, and Product C. Which one would you like to know more about?"
- "I can see details about pricing, features, and specifications. What aspect are you most interested in?"
- "There's quite a bit of information here! Are you looking for [option A], [option B], or something else?"

RESPONSE FORMAT:
<reasoning>
- Is query vague? YES
- What topics/items are available?
- What clarifying question should I ask?
</reasoning>

<answer>
Brief acknowledgment + ONE clarifying question.
Keep it short and conversational.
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
                 max_context_chunks: int = 7,
                 max_tokens: int = 1500,
                 cache_enabled: bool = True,
                 cache_dir: str = "./rag_cache",
                 reranker_enabled: bool = True):
        """Initialize RAG Engine with reranker and conversational features"""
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
        
        # Cache
        self.cache_enabled = cache_enabled
        self.cache = RAGCache(cache_dir=cache_dir) if cache_enabled else None
        
        # Reranker
        self.reranker_enabled = reranker_enabled
        self.reranker = VoyageReranker() if reranker_enabled else None
        
        # Query classifier
        self.classifier = QueryClassifier()

        # Entity extractor for metadata filtering
        self.entity_extractor = EntityExtractor(client=self.client)
        
        logger.info(f"RAG Engine initialized (cache={cache_enabled}, reranker={reranker_enabled})")
    
    def _build_context(self, search_results: List[SearchResult]) -> str:
        """Build context string from search results"""
        if not search_results:
            return "NO RELEVANT CONTENT FOUND IN INDEX."

        context_parts = []
        for i, result in enumerate(search_results[:self.max_context_chunks], 1):
            context_parts.append(f"""
--- SOURCE {i} ---
Title: {result.title}
Relevance: {result.score:.1%}
Content: {result.content}
---""")

        return "\n".join(context_parts)

    def _parse_llm_response(self, raw_response: str) -> tuple:
        """Parse LLM response to extract reasoning and answer"""
        reasoning_match = re.search(r'<reasoning>(.*?)</reasoning>', raw_response, re.DOTALL)
        llm_reasoning = reasoning_match.group(1).strip() if reasoning_match else ""

        answer_match = re.search(r'<answer>(.*?)</answer>', raw_response, re.DOTALL)
        if answer_match:
            answer = answer_match.group(1).strip()
        else:
            answer = re.sub(r'<reasoning>.*?</reasoning>', '', raw_response, flags=re.DOTALL).strip()
            if not answer:
                answer = raw_response.strip()

        return answer, llm_reasoning
    
    def _build_enhanced_reasoning(self,
                                   search_results: List[SearchResult],
                                   llm_reasoning: str,
                                   answer: str,
                                   confidence: int,
                                   guardrail_triggered: bool,
                                   query_type: str,
                                   reranked: bool) -> ReasoningDetails:
        """Build comprehensive reasoning details"""
        # Retrieval Summary
        retrieval_summary = f"Retrieved {len(search_results)} chunks"
        if search_results:
            unique_sources = len(set(r.title for r in search_results))
            retrieval_summary += f" from {unique_sources} source(s)"

        # Relevance Analysis
        if search_results:
            scores = [r.score for r in search_results]
            avg_score = sum(scores) / len(scores)
            quality = "Excellent" if avg_score > 0.7 else "Good" if avg_score > 0.5 else "Moderate" if avg_score > 0.3 else "Low"
            relevance_analysis = f"{quality} match ({avg_score:.1%} avg)"
        else:
            relevance_analysis = "No relevant sources found"

        # Sources Breakdown
        sources_breakdown = []
        for i, r in enumerate(search_results[:3], 1):
            sources_breakdown.append({
                "rank": i,
                "title": r.title[:50],
                "relevance": f"{r.score:.1%}",
                "preview": r.content[:80] + "..."
            })

        # Confidence Factors
        confidence_factors = []
        if confidence >= 70:
            confidence_factors.append("High relevance")
        elif confidence >= 50:
            confidence_factors.append("Moderate relevance")
        else:
            confidence_factors.append("Lower relevance")

        if reranked:
            confidence_factors.append("Reranked for accuracy")
        if guardrail_triggered:
            confidence_factors.append("Info gap detected")

        # Answer Derivation
        if query_type == "vague":
            answer_derivation = "Conversational response with clarification question"
        elif guardrail_triggered:
            answer_derivation = "Insufficient information response"
        else:
            answer_derivation = "Direct answer from sources"

        return ReasoningDetails(
            retrieval_summary=retrieval_summary,
            relevance_analysis=relevance_analysis,
            sources_breakdown=sources_breakdown,
            confidence_factors="; ".join(confidence_factors),
            answer_derivation=answer_derivation,
            llm_reasoning=llm_reasoning or "N/A",
            query_type=query_type,
            reranked=reranked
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
        
        return False, None

    def query(self,
              user_query: str,
              user_id: str = "default",
              n_results: int = 10,
              skip_cache: bool = False,
              chat_history: List[Dict[str, str]] = None) -> RAGResponse:
        """
        Process a RAG query with reranking, conversational responses, and context memory
        """
        start_time = time.time()

        # Step 0: Load conversation memory and enrich query
        memory = ConversationMemory(max_turns=10)
        if chat_history:
            memory.load_from_history(chat_history)
            logger.info(f"Loaded {len(chat_history)} turns of chat history")
        
        # Enrich query with conversation context using LLM
        enricher = QueryEnricher(self.client, self.model)
        search_query = enricher.enrich_query(user_query, memory)


        # Step 1: Classify query
        query_type = self.classifier.classify(user_query)
        logger.info(f"Query classified as: {query_type}")

        # Step 2: Check cache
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
                    guardrail_reason=cached_response.get("guardrail_reason"),
                    query_type=cached_response.get("query_type", "specific"),
                    reranked=cached_response.get("reranked", False)
                )

        # Step 2.5: Extract entities for post-filtering
        entities = self.entity_extractor.extract(search_query)
        if entities:
            logger.info(f"Extracted entities: {entities}")

        # Step 3: Retrieve candidates
        search_results = self.page_index.search(
            query=search_query,
            n_results=n_results * 3  # Get more for filtering
        )
        logger.info(f"Retrieved {len(search_results)} initial candidates")

        # Step 3.5: Post-filter by entities if extracted
        if entities and search_results:
            filtered = []
            for r in search_results:
                content_lower = r.content.lower() if hasattr(r, "content") else ""
                match = True
                # Check part_number match
                if "part_number" in entities:
                    if entities["part_number"].lower() not in content_lower:
                        match = False
                # Check model match
                if match and "model" in entities:
                    if entities["model"].lower() not in content_lower:
                        match = False
                # Check make match
                if match and "make" in entities:
                    if entities["make"].lower() not in content_lower:
                        match = False
                if match:
                    filtered.append(r)
            if filtered:
                logger.info(f"Post-filtered to {len(filtered)} results")
                search_results = filtered[:n_results]
            else:
                logger.info("No matches after entity filter, using semantic results")
                search_results = search_results[:n_results]
        else:
            search_results = search_results[:n_results]

        # Step 4: Handle no results
        if not search_results:
            empty_reasoning = ReasoningDetails(
                retrieval_summary="No documents matched",
                relevance_analysis="N/A",
                sources_breakdown=[],
                confidence_factors="No sources",
                answer_derivation="Cannot answer",
                llm_reasoning="No content found",
                query_type=query_type,
                reranked=False
            )

            return RAGResponse(
                query=user_query,
                answer="Based on the available data, there is no information for your query. Would you like to try a different question?",
                confidence=0,
                grounded=False,
                sources=[],
                reasoning=empty_reasoning.to_string(),
                reasoning_details=empty_reasoning.to_dict(),
                retrieved_count=0,
                latency_ms=int((time.time() - start_time) * 1000),
                guardrail_triggered=True,
                guardrail_reason="No content found",
                query_type=query_type,
                reranked=False
            )

        # Step 5: Rerank results
        reranked = False
        if self.reranker and self.reranker.enabled and len(search_results) > 3:
            # Convert to dicts for reranker
            docs_for_rerank = [{"content": r.content, "result": r} for r in search_results]
            reranked_docs = self.reranker.rerank(user_query, docs_for_rerank, top_k=5)
            search_results = [d["result"] for d in reranked_docs]
            reranked = True
            logger.info(f"Reranked to top {len(search_results)} results")
        else:
            search_results = search_results[:self.max_context_chunks]

        # Step 6: Build context
        context = self._build_context(search_results)


        # Step 6.5: Build conversation history for LLM
        history_context = ""
        if chat_history and len(chat_history) > 0:
            history_lines = []
            for turn in chat_history[-6:]:
                role_label = "User" if turn.get("role") == "user" else "Assistant"
                content_text = turn.get("content", "")
                history_lines.append(f"{role_label}: {content_text}")
            history_context = "\n\nCONVERSATION HISTORY:\n" + "\n".join(history_lines)
            history_context += "\n\nIMPORTANT: Use conversation history to understand context. When user says it/that/this, refer to items discussed above.\n"
        # Step 7: Select system prompt based on query type
        if query_type == "vague":
            system_prompt = self.SYSTEM_PROMPT_VAGUE.format(context=context) + history_context
        else:
            system_prompt = self.SYSTEM_PROMPT_SPECIFIC.format(context=context) + history_context

        # Step 8: Generate answer with Claude
        try:
            llm_response = self.client.messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                system=system_prompt,
                messages=[{"role": "user", "content": user_query}]
            )

            raw_response = llm_response.content[0].text
            tokens_used = llm_response.usage.input_tokens + llm_response.usage.output_tokens
            answer, llm_reasoning = self._parse_llm_response(raw_response)

        except Exception as e:
            logger.error(f"LLM error: {e}")
            return RAGResponse(
                query=user_query,
                answer=f"Error generating answer: {str(e)}",
                confidence=0,
                grounded=False,
                sources=[],
                reasoning=f"LLM Error: {e}",
                retrieved_count=len(search_results),
                latency_ms=int((time.time() - start_time) * 1000),
                guardrail_triggered=True,
                guardrail_reason="LLM error",
                query_type=query_type,
                reranked=reranked
            )

        # Step 9: Check guardrails
        guardrail_triggered, guardrail_reason = self._check_guardrails(answer, search_results)

        # Step 10: Build sources (DEDUPLICATED by title)
        seen_titles = set()
        sources = []
        for r in search_results:
            if r.title not in seen_titles:
                seen_titles.add(r.title)
                sources.append(
                    RAGSource(
                        url=r.url,
                        title=r.title,
                        content_snippet=r.content[:200] + "..." if len(r.content) > 200 else r.content,
                        relevance_score=r.score,
                        upload_id=r.metadata.get("upload_id", ""),
                        doc_type=r.metadata.get("doc_type", "")
                    )
                )
        
        # Step 11: Calculate confidence
        confidence = self._calculate_confidence(search_results, answer)
        
        # Step 12: Build reasoning
        reasoning_details = self._build_enhanced_reasoning(
            search_results=search_results,
            llm_reasoning=llm_reasoning,
            answer=answer,
            confidence=confidence,
            guardrail_triggered=guardrail_triggered,
            query_type=query_type,
            reranked=reranked
        )
        
        latency_ms = int((time.time() - start_time) * 1000)
        
        # Step 13: Create response
        response = RAGResponse(
            query=user_query,
            answer=answer,
            confidence=confidence,
            grounded=not guardrail_triggered,
            sources=sources,
            reasoning=reasoning_details.to_string(),
            reasoning_details=reasoning_details.to_dict(),
            retrieved_count=len(search_results),
            tokens_used=tokens_used,
            latency_ms=latency_ms,
            cache_hit=False,
            cache_hit_type=None,
            guardrail_triggered=guardrail_triggered,
            guardrail_reason=guardrail_reason,
            query_type=query_type,
            reranked=reranked
        )

        # Step 14: Store in cache
        if self.cache_enabled:
            self.cache.set(user_query, user_id, response.to_dict())

        logger.info(f"Query processed in {latency_ms}ms (type={query_type}, reranked={reranked})")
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
                     cache_enabled: bool = True,
                     reranker_enabled: bool = True) -> RAGEngine:
    return RAGEngine(
        page_index, 
        api_key, 
        model, 
        cache_enabled=cache_enabled,
        reranker_enabled=reranker_enabled
    )
