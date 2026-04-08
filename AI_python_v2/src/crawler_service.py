"""
Crawler Service - Asynchronous Web Crawler
- Configurable crawl settings
- Background async execution
- Extracts text content and metadata
- Outputs to Page Index
"""

import os
import re
import json
import asyncio
import hashlib
import logging
from typing import List, Dict, Any, Optional, Set
from dataclasses import dataclass, field, asdict
from datetime import datetime
from urllib.parse import urljoin, urlparse
from pathlib import Path
import aiohttp
from bs4 import BeautifulSoup
import uuid

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class CrawlConfig:
    """Configuration for a crawl job"""
    job_id: str
    name: str
    start_urls: List[str]
    max_pages: int = 50
    max_depth: int = 3
    allowed_domains: List[str] = field(default_factory=list)
    url_patterns: List[str] = field(default_factory=list)  # regex patterns to include
    exclude_patterns: List[str] = field(default_factory=list)  # regex patterns to exclude
    respect_robots: bool = True
    delay_seconds: float = 1.0
    timeout_seconds: int = 30
    user_agent: str = "LDTurbo-Crawler/1.0"
    extract_links: bool = True
    created_at: str = field(default_factory=lambda: datetime.now().isoformat())
    
    def to_dict(self) -> Dict:
        return asdict(self)
    
    @classmethod
    def from_dict(cls, data: Dict) -> 'CrawlConfig':
        return cls(**data)


@dataclass
class CrawledPage:
    """A single crawled page"""
    url: str
    title: str
    content: str  # Clean text content
    html: str  # Raw HTML (truncated)
    metadata: Dict[str, Any]
    links: List[str]
    crawled_at: str
    depth: int
    content_hash: str
    word_count: int
    
    def to_dict(self) -> Dict:
        return asdict(self)


@dataclass
class CrawlStatus:
    """Status of a crawl job"""
    job_id: str
    status: str  # pending, running, completed, failed, cancelled
    pages_crawled: int = 0
    pages_total: int = 0
    current_url: str = ""
    errors: List[str] = field(default_factory=list)
    started_at: Optional[str] = None
    completed_at: Optional[str] = None
    
    def to_dict(self) -> Dict:
        return asdict(self)


class CrawlerService:
    """Asynchronous Web Crawler Service"""
    
    def __init__(self, storage_path: str = "./crawled_data"):
        self.storage_path = Path(storage_path)
        self.storage_path.mkdir(parents=True, exist_ok=True)
        self.jobs: Dict[str, CrawlConfig] = {}
        self.statuses: Dict[str, CrawlStatus] = {}
        self.active_tasks: Dict[str, asyncio.Task] = {}
        self._load_jobs()
    
    def _load_jobs(self):
        """Load existing jobs from storage"""
        jobs_file = self.storage_path / "jobs.json"
        if jobs_file.exists():
            try:
                with open(jobs_file) as f:
                    data = json.load(f)
                for job_data in data.get("jobs", []):
                    job = CrawlConfig.from_dict(job_data)
                    self.jobs[job.job_id] = job
                for status_data in data.get("statuses", []):
                    status = CrawlStatus(**status_data)
                    self.statuses[status.job_id] = status
                logger.info(f"Loaded {len(self.jobs)} existing crawl jobs")
            except Exception as e:
                logger.error(f"Failed to load jobs: {e}")
    
    def _save_jobs(self):
        """Save jobs to storage"""
        jobs_file = self.storage_path / "jobs.json"
        data = {
            "jobs": [job.to_dict() for job in self.jobs.values()],
            "statuses": [status.to_dict() for status in self.statuses.values()]
        }
        with open(jobs_file, "w") as f:
            json.dump(data, f, indent=2)
    
    def create_job(self, config: CrawlConfig) -> str:
        """Create a new crawl job"""
        if not config.job_id:
            config.job_id = str(uuid.uuid4())[:8]
        
        # Auto-detect allowed domains from start URLs if not specified
        if not config.allowed_domains:
            config.allowed_domains = list(set(
                urlparse(url).netloc for url in config.start_urls
            ))
        
        self.jobs[config.job_id] = config
        self.statuses[config.job_id] = CrawlStatus(
            job_id=config.job_id,
            status="pending",
            pages_total=config.max_pages
        )
        self._save_jobs()
        logger.info(f"Created crawl job: {config.job_id} - {config.name}")
        return config.job_id
    
    def get_job(self, job_id: str) -> Optional[CrawlConfig]:
        """Get job configuration"""
        return self.jobs.get(job_id)
    
    def get_status(self, job_id: str) -> Optional[CrawlStatus]:
        """Get job status"""
        return self.statuses.get(job_id)
    
    def list_jobs(self) -> List[Dict]:
        """List all jobs with their status"""
        result = []
        for job_id, job in self.jobs.items():
            status = self.statuses.get(job_id)
            result.append({
                "job": job.to_dict(),
                "status": status.to_dict() if status else None
            })
        return result
    
    async def start_crawl(self, job_id: str, page_index=None) -> bool:
        """Start a crawl job asynchronously"""
        if job_id not in self.jobs:
            logger.error(f"Job not found: {job_id}")
            return False
        
        if job_id in self.active_tasks:
            logger.warning(f"Job already running: {job_id}")
            return False
        
        config = self.jobs[job_id]
        status = self.statuses[job_id]
        status.status = "running"
        status.started_at = datetime.now().isoformat()
        self._save_jobs()
        
        # Start crawl in background
        task = asyncio.create_task(self._run_crawl(config, status, page_index))
        self.active_tasks[job_id] = task
        
        return True
    
    def cancel_crawl(self, job_id: str) -> bool:
        """Cancel a running crawl job"""
        if job_id in self.active_tasks:
            self.active_tasks[job_id].cancel()
            del self.active_tasks[job_id]
            if job_id in self.statuses:
                self.statuses[job_id].status = "cancelled"
                self._save_jobs()
            return True
        return False
    
    async def _run_crawl(self, config: CrawlConfig, status: CrawlStatus, page_index=None):
        """Execute the crawl"""
        visited: Set[str] = set()
        queue: List[tuple] = [(url, 0) for url in config.start_urls]  # (url, depth)
        pages_crawled = 0
        
        # Create job-specific storage
        job_dir = self.storage_path / config.job_id
        job_dir.mkdir(parents=True, exist_ok=True)
        
        async with aiohttp.ClientSession(
            timeout=aiohttp.ClientTimeout(total=config.timeout_seconds),
            headers={"User-Agent": config.user_agent}
        ) as session:
            
            while queue and pages_crawled < config.max_pages:
                url, depth = queue.pop(0)
                
                # Skip if already visited or exceeds depth
                if url in visited or depth > config.max_depth:
                    continue
                
                # Check domain restrictions
                if not self._is_allowed_url(url, config):
                    continue
                
                visited.add(url)
                status.current_url = url
                
                try:
                    # Fetch page
                    page = await self._fetch_page(session, url, depth)
                    if page:
                        pages_crawled += 1
                        status.pages_crawled = pages_crawled
                        
                        # Save page
                        page_file = job_dir / f"page_{pages_crawled}.json"
                        with open(page_file, "w") as f:
                            json.dump(page.to_dict(), f, indent=2)
                        
                        # Add to page index if provided
                        if page_index:
                            try:
                                page_index.add_page(
                                    page_id=f"{config.job_id}_{pages_crawled}",
                                    url=page.url,
                                    title=page.title,
                                    content=page.content,
                                    metadata={
                                        "job_id": config.job_id,
                                        "job_name": config.name,
                                        "crawled_at": page.crawled_at,
                                        "depth": page.depth,
                                        "word_count": page.word_count,
                                        **page.metadata
                                    }
                                )
                            except Exception as e:
                                logger.error(f"Failed to index page: {e}")
                        
                        # Add discovered links to queue
                        if config.extract_links and depth < config.max_depth:
                            for link in page.links:
                                if link not in visited:
                                    queue.append((link, depth + 1))
                        
                        logger.info(f"[{pages_crawled}/{config.max_pages}] Crawled: {url}")
                    
                    # Respect delay
                    await asyncio.sleep(config.delay_seconds)
                    
                except asyncio.CancelledError:
                    logger.info(f"Crawl cancelled: {config.job_id}")
                    status.status = "cancelled"
                    break
                except Exception as e:
                    error_msg = f"Error crawling {url}: {str(e)}"
                    logger.error(error_msg)
                    status.errors.append(error_msg)
        
        # Mark as completed
        if status.status != "cancelled":
            status.status = "completed"
        status.completed_at = datetime.now().isoformat()
        status.current_url = ""
        self._save_jobs()
        
        # Remove from active tasks
        if config.job_id in self.active_tasks:
            del self.active_tasks[config.job_id]
        
        logger.info(f"Crawl completed: {config.job_id} - {pages_crawled} pages")
    
    async def _fetch_page(self, session: aiohttp.ClientSession, url: str, depth: int) -> Optional[CrawledPage]:
        """Fetch and parse a single page"""
        try:
            async with session.get(url) as response:
                if response.status != 200:
                    return None
                
                content_type = response.headers.get("content-type", "")
                if "text/html" not in content_type:
                    return None
                
                html = await response.text()
                soup = BeautifulSoup(html, "html.parser")
                
                # Remove script, style, nav, footer elements
                for tag in soup(["script", "style", "nav", "footer", "header", "aside", "noscript"]):
                    tag.decompose()
                
                # Extract title
                title = ""
                if soup.title:
                    title = soup.title.string or ""
                elif soup.h1:
                    title = soup.h1.get_text(strip=True)
                
                # Extract main content
                main_content = soup.find("main") or soup.find("article") or soup.find("body")
                if main_content:
                    text = main_content.get_text(separator=" ", strip=True)
                else:
                    text = soup.get_text(separator=" ", strip=True)
                
                # Clean up text
                text = re.sub(r'\s+', ' ', text).strip()
                
                # Extract links
                links = []
                for a in soup.find_all("a", href=True):
                    href = a["href"]
                    absolute_url = urljoin(url, href)
                    if absolute_url.startswith("http"):
                        links.append(absolute_url)
                
                # Extract metadata
                metadata = {
                    "description": "",
                    "keywords": "",
                    "author": ""
                }
                for meta in soup.find_all("meta"):
                    name = meta.get("name", "").lower()
                    content = meta.get("content", "")
                    if name in metadata:
                        metadata[name] = content
                
                # Calculate content hash
                content_hash = hashlib.md5(text.encode()).hexdigest()
                
                return CrawledPage(
                    url=url,
                    title=title,
                    content=text,
                    html=html[:5000],  # Truncate HTML
                    metadata=metadata,
                    links=links[:100],  # Limit links
                    crawled_at=datetime.now().isoformat(),
                    depth=depth,
                    content_hash=content_hash,
                    word_count=len(text.split())
                )
                
        except Exception as e:
            logger.error(f"Error fetching {url}: {e}")
            return None
    
    def _is_allowed_url(self, url: str, config: CrawlConfig) -> bool:
        """Check if URL is allowed by config"""
        parsed = urlparse(url)
        
        # Check domain
        if config.allowed_domains:
            if parsed.netloc not in config.allowed_domains:
                return False
        
        # Check exclude patterns
        for pattern in config.exclude_patterns:
            if re.search(pattern, url):
                return False
        
        # Check include patterns (if specified)
        if config.url_patterns:
            matched = False
            for pattern in config.url_patterns:
                if re.search(pattern, url):
                    matched = True
                    break
            if not matched:
                return False
        
        return True
    
    def get_crawled_pages(self, job_id: str) -> List[Dict]:
        """Get all crawled pages for a job"""
        job_dir = self.storage_path / job_id
        if not job_dir.exists():
            return []
        
        pages = []
        for page_file in sorted(job_dir.glob("page_*.json")):
            with open(page_file) as f:
                pages.append(json.load(f))
        
        return pages
    
    def delete_job(self, job_id: str) -> bool:
        """Delete a job and its data"""
        if job_id in self.active_tasks:
            self.cancel_crawl(job_id)
        
        if job_id in self.jobs:
            del self.jobs[job_id]
        if job_id in self.statuses:
            del self.statuses[job_id]
        
        # Delete crawled data
        job_dir = self.storage_path / job_id
        if job_dir.exists():
            import shutil
            shutil.rmtree(job_dir)
        
        self._save_jobs()
        return True


# Factory function
def create_crawler_service(storage_path: str = "./crawled_data") -> CrawlerService:
    return CrawlerService(storage_path)
