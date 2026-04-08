"""
AI Service - Claude Integration for Chat
- Prompt templates
- Context management
- Product intent detection
- Suggestion generation
"""

import os
import re
import json
import logging
from typing import List, Dict, Any, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime

from anthropic import Anthropic

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class AIResponse:
    """AI response with metadata"""
    content: str
    products: List[Dict] = None
    suggestions: List[str] = None
    category_label: str = None
    category_url: str = None
    tokens_used: int = 0
    latency_ms: int = 0
    intent_detected: str = None


class AIService:
    """AI Service using Claude for chat responses"""
    
    # System prompt template
    SYSTEM_PROMPT = """You are a helpful AI assistant for a business. Your role is to:
1. Answer customer questions helpfully and accurately
2. Recommend products when relevant
3. Guide customers to the right categories
4. Be friendly, professional, and concise

IMPORTANT GUIDELINES:
- If asked about products, provide helpful recommendations
- If you don't know something specific, acknowledge it politely
- Keep responses concise but informative (2-4 sentences typically)
- Always be helpful and solution-oriented

{agent_context}

Current conversation context will be provided. Respond naturally to the user's latest message."""

    PRODUCT_INTENT_KEYWORDS = [
        'buy', 'purchase', 'looking for', 'need', 'want', 'price', 'cost',
        'recommend', 'suggestion', 'best', 'product', 'item', 'order',
        'available', 'stock', 'shipping', 'delivery', 'discount', 'sale',
        'compare', 'difference', 'which one', 'alternative'
    ]

    SUGGESTION_PROMPT = """Based on this conversation, generate 2-3 short follow-up questions or actions the user might want to take next. 
Return as a JSON array of strings. Example: ["Tell me more about pricing", "Show similar products", "How do I order?"]
Keep each suggestion under 40 characters.

Conversation:
{conversation}

User's last message: {last_message}

Return ONLY the JSON array, nothing else."""

    def __init__(self, api_key: str = None, model: str = "claude-sonnet-4-20250514"):
        self.api_key = api_key or os.getenv("ANTHROPIC_API_KEY")
        self.model = model
        self.client = Anthropic(api_key=self.api_key)
        logger.info(f"AI Service initialized with model: {model}")
    
    def detect_product_intent(self, message: str) -> Tuple[bool, str]:
        """Detect if user is asking about products"""
        message_lower = message.lower()
        
        for keyword in self.PRODUCT_INTENT_KEYWORDS:
            if keyword in message_lower:
                return True, keyword
        
        return False, None
    
    def build_context(self, history: List[Dict], max_messages: int = 10) -> List[Dict]:
        """Build conversation context for Claude"""
        # Take recent messages
        recent = history[-max_messages:] if len(history) > max_messages else history
        
        messages = []
        for msg in recent:
            role = "user" if msg.get("role") == "user" else "assistant"
            content = msg.get("content", "")
            if content:
                messages.append({"role": role, "content": content})
        
        return messages
    
    def generate_response(
        self,
        user_message: str,
        history: List[Dict] = None,
        agent_context: str = "",
        products: List[Dict] = None
    ) -> AIResponse:
        """Generate AI response using Claude"""
        import time
        start_time = time.time()
        
        try:
            # Build system prompt
            system = self.SYSTEM_PROMPT.format(agent_context=agent_context)
            
            # Add product context if available
            if products:
                product_info = "\n\nRELEVANT PRODUCTS:\n"
                for p in products[:5]:  # Limit to 5 products
                    product_info += f"- {p.get('name', 'Product')}: {p.get('description', '')} (${p.get('price', 'N/A')})\n"
                system += product_info
            
            # Build messages
            messages = []
            if history:
                messages = self.build_context(history)
            
            # Add current user message
            messages.append({"role": "user", "content": user_message})
            
            # Call Claude
            response = self.client.messages.create(
                model=self.model,
                max_tokens=500,
                system=system,
                messages=messages
            )
            
            content = response.content[0].text
            tokens_used = response.usage.input_tokens + response.usage.output_tokens
            latency_ms = int((time.time() - start_time) * 1000)
            
            # Detect intent
            has_product_intent, intent_keyword = self.detect_product_intent(user_message)
            
            return AIResponse(
                content=content,
                tokens_used=tokens_used,
                latency_ms=latency_ms,
                intent_detected=intent_keyword if has_product_intent else None
            )
            
        except Exception as e:
            logger.error(f"AI generation error: {e}")
            return AIResponse(
                content="I apologize, but I'm having trouble processing your request. Please try again.",
                latency_ms=int((time.time() - start_time) * 1000)
            )
    
    def generate_suggestions(
        self,
        user_message: str,
        bot_response: str,
        history: List[Dict] = None
    ) -> List[str]:
        """Generate follow-up suggestions"""
        try:
            # Build conversation summary
            conversation = ""
            if history:
                for msg in history[-4:]:
                    role = "User" if msg.get("role") == "user" else "Assistant"
                    conversation += f"{role}: {msg.get('content', '')[:100]}\n"
            
            conversation += f"User: {user_message}\nAssistant: {bot_response[:200]}"
            
            prompt = self.SUGGESTION_PROMPT.format(
                conversation=conversation,
                last_message=user_message
            )
            
            response = self.client.messages.create(
                model=self.model,
                max_tokens=150,
                messages=[{"role": "user", "content": prompt}]
            )
            
            # Parse JSON response
            text = response.content[0].text.strip()
            
            # Try to extract JSON array
            if text.startswith('['):
                suggestions = json.loads(text)
                return suggestions[:3]  # Max 3 suggestions
            
            # Fallback: extract from text
            return self._extract_suggestions_fallback(text)
            
        except Exception as e:
            logger.error(f"Suggestion generation error: {e}")
            return ["Tell me more", "What else can you help with?"]
    
    def _extract_suggestions_fallback(self, text: str) -> List[str]:
        """Fallback method to extract suggestions"""
        # Try to find quoted strings
        matches = re.findall(r'"([^"]+)"', text)
        if matches:
            return matches[:3]
        
        # Default suggestions
        return ["Tell me more", "Show me options", "How can I proceed?"]


class ProductSearchService:
    """Service for searching products (mock implementation)"""
    
    def __init__(self, product_catalog: List[Dict] = None):
        # Mock product catalog - in production, this would connect to a real DB
        self.products = product_catalog or [
            {"id": "1", "name": "Widget Pro", "description": "Professional widget", "price": 99.99, "category": "Widgets"},
            {"id": "2", "name": "Gadget Basic", "description": "Entry-level gadget", "price": 49.99, "category": "Gadgets"},
            {"id": "3", "name": "Tool Master", "description": "Multi-purpose tool", "price": 149.99, "category": "Tools"},
        ]
    
    def search(self, query: str, limit: int = 5) -> List[Dict]:
        """Search products by query"""
        query_lower = query.lower()
        results = []
        
        for product in self.products:
            name = product.get("name", "").lower()
            description = product.get("description", "").lower()
            category = product.get("category", "").lower()
            
            if query_lower in name or query_lower in description or query_lower in category:
                results.append(product)
        
        return results[:limit]
    
    def get_by_category(self, category: str, limit: int = 5) -> List[Dict]:
        """Get products by category"""
        return [p for p in self.products if p.get("category", "").lower() == category.lower()][:limit]
    
    def set_catalog(self, products: List[Dict]):
        """Update product catalog"""
        self.products = products


# Factory functions
def create_ai_service(api_key: str = None) -> AIService:
    return AIService(api_key)

def create_product_search(catalog: List[Dict] = None) -> ProductSearchService:
    return ProductSearchService(catalog)
