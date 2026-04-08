"""
Database Module - SQLite with SQLAlchemy
- chat_sessions table
- chat_messages table
- Migration support
"""

import os
import uuid
import logging
from datetime import datetime
from typing import List, Optional, Dict, Any
from enum import Enum

from sqlalchemy import create_engine, Column, String, Text, DateTime, Enum as SQLEnum, ForeignKey, Index, JSON
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker, relationship, Session
from sqlalchemy.dialects.sqlite import JSON as SQLiteJSON

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Database URL - SQLite for development
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./chat.db")

# Create engine
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {},
    echo=False
)

# Session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()


# ============================================================================
# ENUMS
# ============================================================================

class SessionStatus(str, Enum):
    ACTIVE = "active"
    CLOSED = "closed"


class MessageRole(str, Enum):
    USER = "user"
    BOT = "bot"


# ============================================================================
# MODELS
# ============================================================================

class ChatSession(Base):
    """Chat session model"""
    __tablename__ = "chat_sessions"
    
    session_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    agent_id = Column(String(36), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    status = Column(SQLEnum(SessionStatus), default=SessionStatus.ACTIVE)
    welcome_message = Column(Text, nullable=True)
    session_session_metadata = Column(JSON, nullable=True)  # Store additional session config
    
    # Relationship to messages
    messages = relationship("ChatMessage", back_populates="session", cascade="all, delete-orphan")
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "session_id": self.session_id,
            "agent_id": self.agent_id,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
            "status": self.status.value if self.status else None,
            "welcome_message": self.welcome_message,
            "session_metadata": self.session_metadata
        }


class ChatMessage(Base):
    """Chat message model"""
    __tablename__ = "chat_messages"
    
    message_id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    session_id = Column(String(36), ForeignKey("chat_sessions.session_id", ondelete="CASCADE"), nullable=False)
    role = Column(SQLEnum(MessageRole), nullable=False)
    content = Column(Text, nullable=False)  # User message or bot response
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Optional fields for rich responses
    products = Column(JSON, nullable=True)  # Product recommendations
    suggestions = Column(JSON, nullable=True)  # Follow-up suggestions
    category_label = Column(String(255), nullable=True)
    category_url = Column(String(500), nullable=True)
    
    # Additional metadata
    tokens_used = Column(String(50), nullable=True)
    latency_ms = Column(String(50), nullable=True)
    
    # Relationship to session
    session = relationship("ChatSession", back_populates="messages")
    
    # Index for fast lookups
    __table_args__ = (
        Index("idx_session_timestamp", "session_id", "timestamp"),
    )
    
    def to_dict(self) -> Dict[str, Any]:
        return {
            "message_id": self.message_id,
            "session_id": self.session_id,
            "role": self.role.value if self.role else None,
            "content": self.content,
            "timestamp": self.timestamp.isoformat() if self.timestamp else None,
            "products": self.products,
            "suggestions": self.suggestions,
            "category_label": self.category_label,
            "category_url": self.category_url
        }


# ============================================================================
# DATABASE OPERATIONS
# ============================================================================

def init_db():
    """Initialize database and create tables"""
    Base.metadata.create_all(bind=engine)
    logger.info("Database initialized")


def get_db() -> Session:
    """Get database session"""
    db = SessionLocal()
    try:
        return db
    except Exception:
        db.close()
        raise


def get_db_dependency():
    """FastAPI dependency for database session"""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


# ============================================================================
# CRUD OPERATIONS - SESSIONS
# ============================================================================

def create_session(
    db: Session,
    agent_id: str,
    welcome_message: str = None,
    metadata: Dict = None
) -> ChatSession:
    """Create a new chat session"""
    session = ChatSession(
        session_id=str(uuid.uuid4()),
        agent_id=agent_id,
        welcome_message=welcome_message,
        session_metadata=metadata
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    logger.info(f"Created session: {session.session_id}")
    return session


def get_session(db: Session, session_id: str) -> Optional[ChatSession]:
    """Get session by ID"""
    return db.query(ChatSession).filter(ChatSession.session_id == session_id).first()


def get_sessions_by_agent(db: Session, agent_id: str, limit: int = 50) -> List[ChatSession]:
    """Get all sessions for an agent"""
    return db.query(ChatSession)\
        .filter(ChatSession.agent_id == agent_id)\
        .order_by(ChatSession.created_at.desc())\
        .limit(limit)\
        .all()


def update_session_status(db: Session, session_id: str, status: SessionStatus) -> Optional[ChatSession]:
    """Update session status"""
    session = get_session(db, session_id)
    if session:
        session.status = status
        session.updated_at = datetime.utcnow()
        db.commit()
        db.refresh(session)
    return session


def close_session(db: Session, session_id: str) -> Optional[ChatSession]:
    """Close a session"""
    return update_session_status(db, session_id, SessionStatus.CLOSED)


def delete_session(db: Session, session_id: str) -> bool:
    """Delete a session and all its messages"""
    session = get_session(db, session_id)
    if session:
        db.delete(session)
        db.commit()
        return True
    return False


# ============================================================================
# CRUD OPERATIONS - MESSAGES
# ============================================================================

def create_message(
    db: Session,
    session_id: str,
    role: MessageRole,
    content: str,
    products: List[Dict] = None,
    suggestions: List[str] = None,
    category_label: str = None,
    category_url: str = None,
    tokens_used: int = None,
    latency_ms: int = None
) -> ChatMessage:
    """Create a new message"""
    message = ChatMessage(
        message_id=str(uuid.uuid4()),
        session_id=session_id,
        role=role,
        content=content,
        products=products,
        suggestions=suggestions,
        category_label=category_label,
        category_url=category_url,
        tokens_used=str(tokens_used) if tokens_used else None,
        latency_ms=str(latency_ms) if latency_ms else None
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


def get_message(db: Session, message_id: str) -> Optional[ChatMessage]:
    """Get message by ID"""
    return db.query(ChatMessage).filter(ChatMessage.message_id == message_id).first()


def get_session_messages(
    db: Session,
    session_id: str,
    limit: int = 100,
    offset: int = 0
) -> List[ChatMessage]:
    """Get all messages for a session, ordered by timestamp"""
    return db.query(ChatMessage)\
        .filter(ChatMessage.session_id == session_id)\
        .order_by(ChatMessage.timestamp.asc())\
        .offset(offset)\
        .limit(limit)\
        .all()


def get_recent_messages(
    db: Session,
    session_id: str,
    limit: int = 10
) -> List[ChatMessage]:
    """Get recent messages for context (most recent first, then reverse)"""
    messages = db.query(ChatMessage)\
        .filter(ChatMessage.session_id == session_id)\
        .order_by(ChatMessage.timestamp.desc())\
        .limit(limit)\
        .all()
    return list(reversed(messages))


def count_session_messages(db: Session, session_id: str) -> int:
    """Count messages in a session"""
    return db.query(ChatMessage).filter(ChatMessage.session_id == session_id).count()


# ============================================================================
# MIGRATION SCRIPT
# ============================================================================

def run_migrations():
    """Run database migrations (create tables if not exist)"""
    init_db()
    logger.info("Migrations completed")


if __name__ == "__main__":
    # Run migrations when executed directly
    run_migrations()
    print("Database initialized successfully!")

