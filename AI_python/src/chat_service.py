"""
Chat Service - Orchestrates chat functionality
- Session management
- Message handling
- AI integration
- Product recommendations
"""

import logging
from typing import List, Dict, Any, Optional
from dataclasses import dataclass, asdict
from datetime import datetime

from sqlalchemy.orm import Session

from database import (
    ChatSession, ChatMessage, SessionStatus, MessageRole,
    create_session, get_session, get_session_messages, get_recent_messages,
    create_message, close_session, count_session_messages
)
from ai_service import AIService, ProductSearchService, create_ai_service, create_product_search

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


# ============================================================================
# RESPONSE MODELS
# ============================================================================

@dataclass
class StartSessionResponse:
    """Response for session start"""
    session_id: str
    agent_id: str
    welcome_message: str
    suggestions: List[str]
    created_at: str
    status: str
    
    def to_dict(self) -> Dict:
        return asdict(self)


@dataclass
class SessionHistoryResponse:
    """Response for session history"""
    session_id: str
    agent_id: str
    status: str
    created_at: str
    message_count: int
    history: List[Dict]
    
    def to_dict(self) -> Dict:
        return asdict(self)


@dataclass
class SendMessageResponse:
    """Response for sending a message"""
    message_id: str
    session_id: str
    response: str
    products: List[Dict]
    suggestions: List[str]
    category_label: str
    category_url: str
    timestamp: str
    tokens_used: int
    latency_ms: int
    
    def to_dict(self) -> Dict:
        return asdict(self)


# ============================================================================
# CHAT SERVICE
# ============================================================================

class ChatService:
    """Main chat service orchestrating all components"""
    
    # Default welcome messages by agent type
    DEFAULT_WELCOME_MESSAGES = {
        "default": "Hello! How can I help you today?",
        "sales": "Welcome! I'm here to help you find the perfect product. What are you looking for?",
        "support": "Hi there! I'm your support assistant. How can I help you today?",
        "general": "Hello! Feel free to ask me anything. How can I assist you?"
    }
    
    DEFAULT_SUGGESTIONS = [
        "What products do you offer?",
        "Tell me about pricing",
        "I need help with something"
    ]
    
    def __init__(
        self,
        ai_service: AIService = None,
        product_service: ProductSearchService = None
    ):
        self.ai_service = ai_service or create_ai_service()
        self.product_service = product_service or create_product_search()
        
        # Agent configurations (can be loaded from DB in production)
        self.agent_configs: Dict[str, Dict] = {}
        
        logger.info("ChatService initialized")
    
    def register_agent(
        self,
        agent_id: str,
        name: str = "AI Assistant",
        welcome_message: str = None,
        suggestions: List[str] = None,
        context: str = "",
        product_catalog: List[Dict] = None
    ):
        """Register an agent configuration"""
        self.agent_configs[agent_id] = {
            "name": name,
            "welcome_message": welcome_message or self.DEFAULT_WELCOME_MESSAGES["default"],
            "suggestions": suggestions or self.DEFAULT_SUGGESTIONS,
            "context": context,
            "product_catalog": product_catalog
        }
        logger.info(f"Registered agent: {agent_id}")
    
    def get_agent_config(self, agent_id: str) -> Dict:
        """Get agent configuration"""
        return self.agent_configs.get(agent_id, {
            "name": "AI Assistant",
            "welcome_message": self.DEFAULT_WELCOME_MESSAGES["default"],
            "suggestions": self.DEFAULT_SUGGESTIONS,
            "context": "",
            "product_catalog": None
        })
    
    # ========================================================================
    # ENDPOINT 1: Start Session
    # ========================================================================
    
    def start_session(
        self,
        db: Session,
        agent_id: str,
        metadata: Dict = None
    ) -> StartSessionResponse:
        """
        Start a new chat session
        
        Args:
            db: Database session
            agent_id: ID of the agent/bot
            metadata: Optional session metadata
            
        Returns:
            StartSessionResponse with session info
        """
        # Get agent config
        config = self.get_agent_config(agent_id)
        welcome_message = config.get("welcome_message", self.DEFAULT_WELCOME_MESSAGES["default"])
        suggestions = config.get("suggestions", self.DEFAULT_SUGGESTIONS)
        
        # Create session in database
        session = create_session(
            db=db,
            agent_id=agent_id,
            welcome_message=welcome_message,
            metadata=metadata
        )
        
        # Store welcome message as first bot message
        create_message(
            db=db,
            session_id=session.session_id,
            role=MessageRole.BOT,
            content=welcome_message,
            suggestions=suggestions
        )
        
        logger.info(f"Started session: {session.session_id} for agent: {agent_id}")
        
        return StartSessionResponse(
            session_id=session.session_id,
            agent_id=agent_id,
            welcome_message=welcome_message,
            suggestions=suggestions,
            created_at=session.created_at.isoformat(),
            status=session.status.value
        )
    
    # ========================================================================
    # ENDPOINT 2: Get Session History
    # ========================================================================
    
    def get_session_history(
        self,
        db: Session,
        session_id: str,
        limit: int = 100,
        offset: int = 0
    ) -> Optional[SessionHistoryResponse]:
        """
        Get session history with all messages
        
        Args:
            db: Database session
            session_id: Session ID to fetch
            limit: Max messages to return
            offset: Pagination offset
            
        Returns:
            SessionHistoryResponse or None if not found
        """
        # Get session
        session = get_session(db, session_id)
        if not session:
            return None
        
        # Get messages
        messages = get_session_messages(db, session_id, limit=limit, offset=offset)
        message_count = count_session_messages(db, session_id)
        
        # Format history
        history = []
        for msg in messages:
            history.append({
                "message_id": msg.message_id,
                "role": msg.role.value,
                "content": msg.content,
                "timestamp": msg.timestamp.isoformat() if msg.timestamp else None,
                "products": msg.products,
                "suggestions": msg.suggestions,
                "category_label": msg.category_label,
                "category_url": msg.category_url
            })
        
        return SessionHistoryResponse(
            session_id=session.session_id,
            agent_id=session.agent_id,
            status=session.status.value,
            created_at=session.created_at.isoformat(),
            message_count=message_count,
            history=history
        )
    
    # ========================================================================
    # ENDPOINT 3: Send Message
    # ========================================================================
    
    def send_message(
        self,
        db: Session,
        session_id: str,
        message: str
    ) -> Optional[SendMessageResponse]:
        """
        Send a message and get AI response
        
        Args:
            db: Database session
            session_id: Session ID
            message: User's message
            
        Returns:
            SendMessageResponse or None if session not found
        """
        # Validate session exists
        session = get_session(db, session_id)
        if not session:
            return None
        
        if session.status == SessionStatus.CLOSED:
            logger.warning(f"Attempted to send message to closed session: {session_id}")
            return None
        
        # Store user message
        user_msg = create_message(
            db=db,
            session_id=session_id,
            role=MessageRole.USER,
            content=message
        )
        
        # Get conversation history for context
        history = get_recent_messages(db, session_id, limit=10)
        history_dicts = [{"role": m.role.value, "content": m.content} for m in history]
        
        # Get agent config
        config = self.get_agent_config(session.agent_id)
        agent_context = config.get("context", "")
        
        # Check for product intent
        has_product_intent, intent_keyword = self.ai_service.detect_product_intent(message)
        
        # Search products if intent detected
        products = []
        category_label = None
        category_url = None
        
        if has_product_intent:
            # Search products
            products = self.product_service.search(message, limit=3)
            
            if products:
                category_label = products[0].get("category", "Products")
                category_url = f"/products?search={intent_keyword}" if intent_keyword else "/products"
        
        # Generate AI response
        ai_response = self.ai_service.generate_response(
            user_message=message,
            history=history_dicts[:-1],  # Exclude the just-added user message
            agent_context=agent_context,
            products=products if has_product_intent else None
        )
        
        # Generate suggestions
        suggestions = self.ai_service.generate_suggestions(
            user_message=message,
            bot_response=ai_response.content,
            history=history_dicts
        )
        
        # Store bot response
        bot_msg = create_message(
            db=db,
            session_id=session_id,
            role=MessageRole.BOT,
            content=ai_response.content,
            products=products if products else None,
            suggestions=suggestions,
            category_label=category_label,
            category_url=category_url,
            tokens_used=ai_response.tokens_used,
            latency_ms=ai_response.latency_ms
        )
        
        logger.info(f"Message processed: {session_id} | Tokens: {ai_response.tokens_used} | Latency: {ai_response.latency_ms}ms")
        
        return SendMessageResponse(
            message_id=bot_msg.message_id,
            session_id=session_id,
            response=ai_response.content,
            products=products if products else [],
            suggestions=suggestions,
            category_label=category_label,
            category_url=category_url,
            timestamp=bot_msg.timestamp.isoformat(),
            tokens_used=ai_response.tokens_used,
            latency_ms=ai_response.latency_ms
        )
    
    # ========================================================================
    # ADDITIONAL METHODS
    # ========================================================================
    
    def close_session(self, db: Session, session_id: str) -> bool:
        """Close a chat session"""
        session = close_session(db, session_id)
        return session is not None
    
    def set_product_catalog(self, products: List[Dict]):
        """Update the product catalog"""
        self.product_service.set_catalog(products)


# Factory function
def create_chat_service(
    ai_service: AIService = None,
    product_service: ProductSearchService = None
) -> ChatService:
    return ChatService(ai_service, product_service)
