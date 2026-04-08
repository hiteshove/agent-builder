"""
User/Tenant Service - Multi-tenant support
- User registration and management
- API key generation and validation
- User-specific data isolation
"""

import os
import json
import uuid
import hashlib
import secrets
import logging
from typing import List, Dict, Any, Optional
from dataclasses import dataclass, asdict, field
from datetime import datetime
from pathlib import Path

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class User:
    """User/Tenant model"""
    user_id: str
    name: str
    email: str
    api_key: str
    api_key_hash: str  # Stored hash for validation
    created_at: str
    is_active: bool = True
    plan: str = "free"  # free, pro, enterprise
    settings: Dict[str, Any] = field(default_factory=dict)
    
    # Usage tracking
    total_uploads: int = 0
    total_queries: int = 0
    total_pages_indexed: int = 0
    
    def to_dict(self) -> Dict:
        return asdict(self)
    
    def to_public_dict(self) -> Dict:
        """Return dict without sensitive data"""
        data = asdict(self)
        del data['api_key_hash']
        # Mask API key
        if len(data['api_key']) > 8:
            data['api_key'] = data['api_key'][:8] + '...' + data['api_key'][-4:]
        return data
    
    @classmethod
    def from_dict(cls, data: Dict) -> 'User':
        return cls(**data)


@dataclass 
class Upload:
    """Upload record"""
    upload_id: str
    user_id: str
    filename: str
    file_type: str  # csv, pdf, crawl
    status: str  # pending, processing, completed, failed
    pages_indexed: int = 0
    created_at: str = ""
    completed_at: Optional[str] = None
    error: Optional[str] = None
    metadata: Dict[str, Any] = field(default_factory=dict)
    
    def to_dict(self) -> Dict:
        return asdict(self)


class UserService:
    """Multi-tenant User Management Service"""
    
    def __init__(self, data_path: str = "./user_data"):
        self.data_path = Path(data_path)
        self.data_path.mkdir(parents=True, exist_ok=True)
        
        self.users: Dict[str, User] = {}
        self.api_keys: Dict[str, str] = {}  # api_key_hash -> user_id
        self.uploads: Dict[str, Upload] = {}
        
        self._load_data()
        logger.info(f"UserService initialized with {len(self.users)} users")
    
    def _load_data(self):
        """Load users from storage"""
        users_file = self.data_path / "users.json"
        if users_file.exists():
            try:
                with open(users_file) as f:
                    data = json.load(f)
                
                for user_data in data.get("users", []):
                    user = User.from_dict(user_data)
                    self.users[user.user_id] = user
                    self.api_keys[user.api_key_hash] = user.user_id
                
                for upload_data in data.get("uploads", []):
                    upload = Upload(**upload_data)
                    self.uploads[upload.upload_id] = upload
                    
            except Exception as e:
                logger.error(f"Failed to load users: {e}")
    
    def _save_data(self):
        """Save users to storage"""
        users_file = self.data_path / "users.json"
        data = {
            "users": [user.to_dict() for user in self.users.values()],
            "uploads": [upload.to_dict() for upload in self.uploads.values()]
        }
        with open(users_file, "w") as f:
            json.dump(data, f, indent=2)
    
    def _generate_api_key(self) -> tuple:
        """Generate API key and hash"""
        # Generate a secure random API key
        api_key = f"sk-{secrets.token_urlsafe(32)}"
        api_key_hash = hashlib.sha256(api_key.encode()).hexdigest()
        return api_key, api_key_hash
    
    def _hash_api_key(self, api_key: str) -> str:
        """Hash an API key"""
        return hashlib.sha256(api_key.encode()).hexdigest()
    
    def create_user(self, name: str, email: str, plan: str = "free") -> User:
        """Create a new user"""
        # Check if email already exists
        for user in self.users.values():
            if user.email.lower() == email.lower():
                raise ValueError(f"User with email {email} already exists")
        
        user_id = str(uuid.uuid4())[:8]
        api_key, api_key_hash = self._generate_api_key()
        
        user = User(
            user_id=user_id,
            name=name,
            email=email,
            api_key=api_key,  # Only returned once at creation
            api_key_hash=api_key_hash,
            created_at=datetime.now().isoformat(),
            plan=plan
        )
        
        # Create user's data directory
        user_dir = self.data_path / user_id
        user_dir.mkdir(parents=True, exist_ok=True)
        (user_dir / "uploads").mkdir(exist_ok=True)
        (user_dir / "crawls").mkdir(exist_ok=True)
        
        self.users[user_id] = user
        self.api_keys[api_key_hash] = user_id
        self._save_data()
        
        logger.info(f"Created user: {user_id} ({email})")
        return user
    
    def get_user(self, user_id: str) -> Optional[User]:
        """Get user by ID"""
        return self.users.get(user_id)
    
    def get_user_by_email(self, email: str) -> Optional[User]:
        """Get user by email"""
        for user in self.users.values():
            if user.email.lower() == email.lower():
                return user
        return None
    
    def validate_api_key(self, api_key: str) -> Optional[User]:
        """Validate API key and return user if valid"""
        api_key_hash = self._hash_api_key(api_key)
        user_id = self.api_keys.get(api_key_hash)
        
        if user_id:
            user = self.users.get(user_id)
            if user and user.is_active:
                return user
        
        return None
    
    def regenerate_api_key(self, user_id: str) -> Optional[str]:
        """Regenerate API key for user"""
        user = self.users.get(user_id)
        if not user:
            return None
        
        # Remove old key mapping
        if user.api_key_hash in self.api_keys:
            del self.api_keys[user.api_key_hash]
        
        # Generate new key
        api_key, api_key_hash = self._generate_api_key()
        user.api_key = api_key
        user.api_key_hash = api_key_hash
        
        self.api_keys[api_key_hash] = user_id
        self._save_data()
        
        logger.info(f"Regenerated API key for user: {user_id}")
        return api_key
    
    def list_users(self) -> List[Dict]:
        """List all users (public info only)"""
        return [user.to_public_dict() for user in self.users.values()]
    
    def delete_user(self, user_id: str) -> bool:
        """Delete a user and their data"""
        user = self.users.get(user_id)
        if not user:
            return False
        
        # Remove API key mapping
        if user.api_key_hash in self.api_keys:
            del self.api_keys[user.api_key_hash]
        
        # Delete user's uploads
        uploads_to_delete = [u for u in self.uploads.values() if u.user_id == user_id]
        for upload in uploads_to_delete:
            del self.uploads[upload.upload_id]
        
        # Delete user directory
        import shutil
        user_dir = self.data_path / user_id
        if user_dir.exists():
            shutil.rmtree(user_dir)
        
        del self.users[user_id]
        self._save_data()
        
        logger.info(f"Deleted user: {user_id}")
        return True
    
    def update_user(self, user_id: str, **kwargs) -> Optional[User]:
        """Update user fields"""
        user = self.users.get(user_id)
        if not user:
            return None
        
        for key, value in kwargs.items():
            if hasattr(user, key) and key not in ['user_id', 'api_key', 'api_key_hash']:
                setattr(user, key, value)
        
        self._save_data()
        return user
    
    def get_user_path(self, user_id: str) -> Path:
        """Get user's data directory path"""
        return self.data_path / user_id
    
    def get_user_uploads_path(self, user_id: str) -> Path:
        """Get user's uploads directory path"""
        return self.data_path / user_id / "uploads"
    
    def get_user_crawls_path(self, user_id: str) -> Path:
        """Get user's crawls directory path"""
        return self.data_path / user_id / "crawls"
    
    # Upload tracking
    def create_upload(self, user_id: str, filename: str, file_type: str) -> Upload:
        """Create an upload record"""
        upload_id = str(uuid.uuid4())[:8]
        
        upload = Upload(
            upload_id=upload_id,
            user_id=user_id,
            filename=filename,
            file_type=file_type,
            status="pending",
            created_at=datetime.now().isoformat()
        )
        
        self.uploads[upload_id] = upload
        
        # Update user stats
        user = self.users.get(user_id)
        if user:
            user.total_uploads += 1
        
        self._save_data()
        return upload
    
    def update_upload(self, upload_id: str, **kwargs) -> Optional[Upload]:
        """Update upload record"""
        upload = self.uploads.get(upload_id)
        if not upload:
            return None
        
        for key, value in kwargs.items():
            if hasattr(upload, key):
                setattr(upload, key, value)
        
        # Update user's pages indexed count
        if 'pages_indexed' in kwargs and 'status' in kwargs and kwargs['status'] == 'completed':
            user = self.users.get(upload.user_id)
            if user:
                user.total_pages_indexed += kwargs['pages_indexed']
        
        self._save_data()
        return upload
    
    def get_upload(self, upload_id: str) -> Optional[Upload]:
        """Get upload by ID"""
        return self.uploads.get(upload_id)
    
    def get_user_uploads(self, user_id: str) -> List[Upload]:
        """Get all uploads for a user"""
        return [u for u in self.uploads.values() if u.user_id == user_id]
    
    def increment_query_count(self, user_id: str):
        """Increment user's query count"""
        user = self.users.get(user_id)
        if user:
            user.total_queries += 1
            self._save_data()


# Factory function
def create_user_service(data_path: str = "./user_data") -> UserService:
    return UserService(data_path)
