"""
Hybrid Page Index Engine - Intelligent Search with LLM Formatting
- Intent detection (greetings, thanks, gibberish)
- Query classification (vague vs specific)
- Vector search with Claude Sonnet formatting
- Professional, conversational responses
"""

import os
import re
import time
import logging
from typing import List, Dict, Optional, Tuple
from dataclasses import dataclass, asdict

import httpx
from anthropic import Anthropic

from page_index import PageIndex, SearchResult

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ============================================================================
# INTENT DETECTOR
# ============================================================================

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
        r"^[a-z]{1,2}$",  # Single or double letters
        r"^[^a-zA-Z0-9\s]+$",  # Only special chars
        r"^(.)\1{3,}$",  # Repeated chars like "aaaa"
    ]
    
    @classmethod
    def detect(cls, query: str) -> Tuple[str, Optional[str]]:
        """
        Detect intent from query
        
        Returns:
            Tuple of (intent, response)
            intent: 'greeting', 'thanks', 'goodbye', 'gibberish', 'search'
            response: Pre-built response for non-search intents, None for search
        """
        query_clean = query.lower().strip()
        
        # Check greetings
        for pattern in cls.GREETING_PATTERNS:
            if re.match(pattern, query_clean):
                return "greeting", None
        
        # Check thanks
        for pattern in cls.THANKS_PATTERNS:
            if re.match(pattern, query_clean):
                return "thanks", "You're welcome! Let me know if you need help finding any parts."
        
        # Check goodbye
        for pattern in cls.GOODBYE_PATTERNS:
            if re.match(pattern, query_clean):
                return "goodbye", "Goodbye! Feel free to come back anytime you need help with turbocharger parts."
        
        # Check gibberish
        for pattern in cls.GIBBERISH_PATTERNS:
            if re.match(pattern, query_clean):
                return "gibberish", "I didn't quite understand that. Could you please ask about a specific vehicle or part number?"
        
        return "search", None


# ============================================================================
# QUERY CLASSIFIER (Reused from RAG)
# ============================================================================

class QueryClassifier:
    """Classify queries as vague or specific"""
    
    VAGUE_PATTERNS = [
        "tell me about", "what is", "what are", "explain", "describe",
        "information on", "information about", "details about",
        "everything about", "overview of", "summary of", "help me with",
        "help me understand", "can you tell", "i want to know",
        "what do you know", "show me", "list all", "give me"
    ]
    
    SPECIFIC_INDICATORS = [
        "how much", "how many", "what price", "what cost",
        "when did", "when was", "when will", "where is", "where are",
        "who is", "who are", "which one", "compare", "difference between",
        "vs", "versus", "part number", "part #", "pn:", "fits"
    ]
    
    @classmethod
    def classify(cls, query: str) -> str:
        query_lower = query.lower().strip()
        
        # Check for specific indicators first
        for pattern in cls.SPECIFIC_INDICATORS:
            if pattern in query_lower:
                return "specific"
        
        # Check for part number patterns (40-30002, etc)
        if re.search(r'\d{2}-\d{4,5}', query_lower):
            return "specific"
        
        # Check for vague patterns
        for pattern in cls.VAGUE_PATTERNS:
            if query_lower.startswith(pattern) or f" {pattern}" in query_lower:
                return "vague"
        
        # Short queries without specific context are likely vague
        if len(query.split()) <= 3:
            return "vague"
        
        return "specific"


# ============================================================================
# HYBRID PAGE INDEX ENGINE
# ============================================================================

@dataclass
class HybridSearchResponse:
    """Response from Hybrid Page Index"""
    query: str
    answer: str
    results: List[Dict]
    totalResults: int
    latencyMs: int
    intent: str
    queryType: str
    formatted: bool
    agentType: str = "hybrid_page_index"
    
    def to_dict(self) -> Dict:
        return asdict(self)


class HybridPageIndexEngine:
    """
    Hybrid Page Index with LLM formatting
    - Detects intent (greetings, thanks, etc.)
    - Classifies query (vague vs specific)
    - Searches vector store
    - Formats results with Claude Sonnet
    """
    
    SYSTEM_PROMPT_GREETING = """You are a helpful assistant for an auto parts catalog, specifically for turbocharger parts.
The user just greeted you. Respond with a friendly, professional greeting and offer to help them find parts.
Keep it short (1-2 sentences). Mention you can help with:
- Finding parts by vehicle (make, model, year)
- Looking up specific part numbers
- Answering questions about turbocharger compatibility"""

    SYSTEM_PROMPT_VAGUE = """You are a helpful assistant for an auto parts catalog.
The user's query is vague or broad. Based on the search results below, briefly acknowledge what you found and ask ONE clarifying question.

SEARCH RESULTS:
{context}

RULES:
1. DO NOT list all the data
2. Summarize what categories/types of info you found
3. Ask ONE specific clarifying question
4. Keep response to 2-3 sentences
5. Be friendly and helpful"""

    SYSTEM_PROMPT_SPECIFIC = """You are a helpful assistant for an auto parts catalog.
Based on the search results, provide a clear, formatted answer to the user's question.

SEARCH RESULTS:
{context}

RULES:
1. Answer the question directly
2. Format the information clearly (part numbers, compatibility, etc.)
3. If multiple parts match, list them clearly
4. Include relevant details (years, engine, notes)
5. If no relevant results, say so politely
6. Keep response concise but complete"""

    SYSTEM_PROMPT_NO_RESULTS = """You are a helpful assistant for an auto parts catalog.
The search found no relevant results for the user's query. Politely let them know and suggest:
1. Try different search terms
2. Check spelling of part numbers
3. Try searching by vehicle make/model instead

Keep it brief and helpful."""

    def __init__(self,
                 page_index: PageIndex,
                 api_key: str = None,
                 model: str = "claude-sonnet-4-20250514",
                 max_tokens: int = 500):
        """Initialize Hybrid Page Index Engine"""
        self.page_index = page_index
        
        # SSL bypass for corporate proxy
        http_client = httpx.Client(verify=False)
        self.client = Anthropic(
            api_key=api_key or os.getenv("ANTHROPIC_API_KEY"),
            http_client=http_client
        )
        self.model = model
        self.max_tokens = max_tokens
        
        self.intent_detector = IntentDetector()
        self.query_classifier = QueryClassifier()
        
        logger.info(f"HybridPageIndexEngine initialized (model={model})")
    
    def _build_context(self, results: List[SearchResult]) -> str:
        """Build context string from search results"""
        if not results:
            return "NO RESULTS FOUND"
        
        context_parts = []
        for i, r in enumerate(results[:5], 1):
            context_parts.append(f"""
Result {i}:
- Title: {r.title}
- Content: {r.content[:500]}
- Relevance: {r.score:.1%}
""")
        return "\n".join(context_parts)
    
    def _format_results_for_response(self, results: List[SearchResult]) -> List[Dict]:
        """Format search results for API response"""
        formatted = []
        for r in results:
            formatted.append({
                "url": r.url or "",
                "title": r.title or "",
                "contentSnippet": r.content[:300] + "..." if len(r.content) > 300 else r.content,
                "relevanceScore": round(r.score, 4),
                "docType": r.metadata.get("doc_type", "unknown") if r.metadata else "unknown"
            })
        return formatted
    
    def _call_llm(self, system_prompt: str, user_query: str) -> str:
        """Call Claude for formatting"""
        try:
            response = self.client.messages.create(
                model=self.model,
                max_tokens=self.max_tokens,
                system=system_prompt,
                messages=[{"role": "user", "content": user_query}]
            )
            return response.content[0].text.strip()
        except Exception as e:
            logger.error(f"LLM error: {e}")
            return None
    
    def search(self,
               query: str,
               n_results: int = 5) -> HybridSearchResponse:
        """
        Hybrid search with intent detection and LLM formatting
        """
        start_time = time.time()
        
        # Step 1: Detect intent
        intent, static_response = self.intent_detector.detect(query)
        logger.info(f"Intent detected: {intent}")
        
        # Handle non-search intents
        if intent == "greeting":
            # Use LLM for greeting
            answer = self._call_llm(self.SYSTEM_PROMPT_GREETING, query)
            if not answer:
                answer = "Hello! I can help you find turbocharger parts. What vehicle or part number are you looking for?"
            
            return HybridSearchResponse(
                query=query,
                answer=answer,
                results=[],
                totalResults=0,
                latencyMs=int((time.time() - start_time) * 1000),
                intent=intent,
                queryType="n/a",
                formatted=True
            )
        
        if static_response:
            # Thanks, goodbye, gibberish - return static response
            return HybridSearchResponse(
                query=query,
                answer=static_response,
                results=[],
                totalResults=0,
                latencyMs=int((time.time() - start_time) * 1000),
                intent=intent,
                queryType="n/a",
                formatted=False
            )
        
        # Step 2: Classify query
        query_type = self.query_classifier.classify(query)
        logger.info(f"Query classified as: {query_type}")
        
        # Step 3: Perform vector search
        search_results = self.page_index.search(
            query=query,
            n_results=n_results
        )
        logger.info(f"Search returned {len(search_results)} results")
        
        # Step 4: Format with LLM
        if not search_results:
            answer = self._call_llm(self.SYSTEM_PROMPT_NO_RESULTS, query)
            if not answer:
                answer = "Based on the available data, there is no information for your query. Would you like to try a different question?"
        else:
            context = self._build_context(search_results)
            
            if query_type == "vague":
                system_prompt = self.SYSTEM_PROMPT_VAGUE.format(context=context)
            else:
                system_prompt = self.SYSTEM_PROMPT_SPECIFIC.format(context=context)
            
            answer = self._call_llm(system_prompt, query)
            
            if not answer:
                # Fallback if LLM fails
                answer = f"I found {len(search_results)} results. Here's what I found:"
        
        latency_ms = int((time.time() - start_time) * 1000)
        logger.info(f"Hybrid search completed in {latency_ms}ms (intent={intent}, type={query_type})")
        
        return HybridSearchResponse(
            query=query,
            answer=answer,
            results=self._format_results_for_response(search_results),
            totalResults=len(search_results),
            latencyMs=latency_ms,
            intent=intent,
            queryType=query_type,
            formatted=True
        )


# Factory function
def create_hybrid_engine(page_index: PageIndex,
                         api_key: str = None,
                         model: str = "claude-sonnet-4-20250514") -> HybridPageIndexEngine:
    return HybridPageIndexEngine(page_index, api_key, model)
