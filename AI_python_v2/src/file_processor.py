"""
File Processor - CSV and PDF Processing (OPTIMIZED)
- Parse CSV files and extract content
- Parse PDF files and extract text
- Chunk content for indexing
- 🚀 BATCH PROCESSING support
- Download from URL capability (for future Sourav integration)
"""

import os
import csv
import json
import logging
import asyncio
import aiohttp
from typing import List, Dict, Any, Optional, BinaryIO, Callable
from dataclasses import dataclass, asdict
from datetime import datetime
from pathlib import Path
from io import StringIO, BytesIO

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@dataclass
class ProcessedDocument:
    """A processed document chunk"""
    doc_id: str
    source: str  # filename
    content: str
    doc_type: str  # csv, pdf, text
    page_number: int = 0
    row_number: int = 0
    metadata: Dict[str, Any] = None
    
    def to_dict(self) -> Dict:
        return asdict(self)


@dataclass 
class ProcessingResult:
    """Result of file processing"""
    success: bool
    documents: List[ProcessedDocument]
    total_documents: int
    processing_time_seconds: float
    error: Optional[str] = None
    
    def to_dict(self) -> Dict:
        return {
            "success": self.success,
            "total_documents": self.total_documents,
            "processing_time_seconds": self.processing_time_seconds,
            "error": self.error
        }


class FileProcessor:
    """Process CSV and PDF files for indexing - OPTIMIZED"""
    
    def __init__(self, chunk_size: int = 1000, chunk_overlap: int = 200):
        self.chunk_size = chunk_size
        self.chunk_overlap = chunk_overlap
    
    def process_file(self, 
                    file_content: bytes,
                    filename: str,
                    file_type: str) -> List[ProcessedDocument]:
        """
        Process a file and return document chunks
        
        Args:
            file_content: Raw file bytes
            filename: Original filename
            file_type: 'csv', 'pdf', or 'txt'
            
        Returns:
            List of ProcessedDocument chunks
        """
        if file_type == 'csv':
            return self._process_csv(file_content, filename)
        elif file_type == 'pdf':
            return self._process_pdf(file_content, filename)
        elif file_type in ['txt', 'text']:
            return self._process_text(file_content, filename)
        else:
            raise ValueError(f"Unsupported file type: {file_type}")
    
    def process_file_with_result(self,
                                  file_content: bytes,
                                  filename: str,
                                  file_type: str) -> ProcessingResult:
        """
        🚀 OPTIMIZED: Process file and return detailed result
        """
        import time
        start_time = time.time()
        
        try:
            documents = self.process_file(file_content, filename, file_type)
            processing_time = time.time() - start_time
            
            return ProcessingResult(
                success=True,
                documents=documents,
                total_documents=len(documents),
                processing_time_seconds=round(processing_time, 2)
            )
        except Exception as e:
            processing_time = time.time() - start_time
            logger.error(f"Error processing {filename}: {e}")
            
            return ProcessingResult(
                success=False,
                documents=[],
                total_documents=0,
                processing_time_seconds=round(processing_time, 2),
                error=str(e)
            )
    
    def _process_csv(self, file_content: bytes, filename: str) -> List[ProcessedDocument]:
        """Process CSV file"""
        documents = []
        
        try:
            # Decode content
            text = file_content.decode('utf-8-sig')  # Handle BOM
            reader = csv.DictReader(StringIO(text))
            
            headers = reader.fieldnames or []
            
            for row_num, row in enumerate(reader, start=1):
                # Create content from row
                content_parts = []
                for header in headers:
                    value = row.get(header, '')
                    if value:
                        content_parts.append(f"{header}: {value}")
                
                content = "\n".join(content_parts)
                
                if content.strip():
                    doc = ProcessedDocument(
                        doc_id=f"{filename}_row_{row_num}",
                        source=filename,
                        content=content,
                        doc_type="csv",
                        row_number=row_num,
                        metadata={
                            "headers": headers,
                            "row_data": dict(row)
                        }
                    )
                    documents.append(doc)
            
            logger.info(f"Processed CSV: {filename} ({len(documents)} rows)")
            
        except Exception as e:
            logger.error(f"Error processing CSV {filename}: {e}")
            raise
        
        return documents
    
    def _process_pdf(self, file_content: bytes, filename: str) -> List[ProcessedDocument]:
        """Process PDF file"""
        documents = []
        
        try:
            # Try PyMuPDF (fitz) first
            try:
                import fitz  # PyMuPDF
                
                pdf_doc = fitz.open(stream=file_content, filetype="pdf")
                
                for page_num in range(len(pdf_doc)):
                    page = pdf_doc[page_num]
                    text = page.get_text()
                    
                    if text.strip():
                        # Chunk the page text if too long
                        chunks = self._chunk_text(text)
                        
                        for chunk_idx, chunk in enumerate(chunks):
                            doc = ProcessedDocument(
                                doc_id=f"{filename}_page_{page_num + 1}_chunk_{chunk_idx}",
                                source=filename,
                                content=chunk,
                                doc_type="pdf",
                                page_number=page_num + 1,
                                metadata={
                                    "total_pages": len(pdf_doc),
                                    "chunk_index": chunk_idx
                                }
                            )
                            documents.append(doc)
                
                pdf_doc.close()
                
            except ImportError:
                # Fallback to pypdf
                try:
                    from pypdf import PdfReader
                    
                    reader = PdfReader(BytesIO(file_content))
                    
                    for page_num, page in enumerate(reader.pages):
                        text = page.extract_text() or ""
                        
                        if text.strip():
                            chunks = self._chunk_text(text)
                            
                            for chunk_idx, chunk in enumerate(chunks):
                                doc = ProcessedDocument(
                                    doc_id=f"{filename}_page_{page_num + 1}_chunk_{chunk_idx}",
                                    source=filename,
                                    content=chunk,
                                    doc_type="pdf",
                                    page_number=page_num + 1,
                                    metadata={
                                        "total_pages": len(reader.pages),
                                        "chunk_index": chunk_idx
                                    }
                                )
                                documents.append(doc)
                                
                except ImportError:
                    raise ImportError("No PDF library available. Install PyMuPDF or pypdf.")
            
            logger.info(f"Processed PDF: {filename} ({len(documents)} chunks)")
            
        except Exception as e:
            logger.error(f"Error processing PDF {filename}: {e}")
            raise
        
        return documents
    
    def _process_text(self, file_content: bytes, filename: str) -> List[ProcessedDocument]:
        """Process plain text file"""
        documents = []
        
        try:
            text = file_content.decode('utf-8')
            chunks = self._chunk_text(text)
            
            for chunk_idx, chunk in enumerate(chunks):
                doc = ProcessedDocument(
                    doc_id=f"{filename}_chunk_{chunk_idx}",
                    source=filename,
                    content=chunk,
                    doc_type="text",
                    metadata={"chunk_index": chunk_idx}
                )
                documents.append(doc)
            
            logger.info(f"Processed text: {filename} ({len(documents)} chunks)")
            
        except Exception as e:
            logger.error(f"Error processing text {filename}: {e}")
            raise
        
        return documents
    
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
                for sep in ['. ', '! ', '? ', '\n\n', '\n', ' ']:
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
    
    def get_file_type(self, filename: str) -> str:
        """Detect file type from filename"""
        ext = filename.lower().split('.')[-1]
        
        if ext == 'csv':
            return 'csv'
        elif ext == 'pdf':
            return 'pdf'
        elif ext in ['txt', 'text', 'md']:
            return 'text'
        else:
            raise ValueError(f"Unsupported file extension: {ext}")
    
    def get_mime_type(self, mime_type: str) -> str:
        """Convert MIME type to file type"""
        mime_map = {
            'text/csv': 'csv',
            'application/pdf': 'pdf',
            'text/plain': 'text',
            'text/markdown': 'text'
        }
        return mime_map.get(mime_type, 'text')


class AsyncFileProcessor:
    """
    Async wrapper for file processing with background jobs
    🚀 OPTIMIZED: True async processing with progress tracking
    """
    
    def __init__(self, processor: FileProcessor = None):
        self.processor = processor or FileProcessor()
        self.jobs: Dict[str, Dict] = {}
    
    async def download_from_url(self, url: str, timeout: int = 60) -> bytes:
        """
        🆕 Download file from URL (for Sourav's S3 signed URLs)
        
        Args:
            url: URL to download from (can be S3 signed URL)
            timeout: Timeout in seconds
            
        Returns:
            File content as bytes
        """
        try:
            async with aiohttp.ClientSession() as session:
                async with session.get(url, timeout=aiohttp.ClientTimeout(total=timeout)) as response:
                    if response.status != 200:
                        raise Exception(f"Download failed with status {response.status}")
                    
                    content = await response.read()
                    logger.info(f"Downloaded {len(content)} bytes from URL")
                    return content
                    
        except asyncio.TimeoutError:
            raise Exception(f"Download timeout after {timeout} seconds")
        except Exception as e:
            logger.error(f"Error downloading from URL: {e}")
            raise
    
    async def process_file_async(self,
                                 file_content: bytes,
                                 filename: str,
                                 file_type: str,
                                 job_id: str,
                                 progress_callback: Callable = None) -> List[ProcessedDocument]:
        """Process file asynchronously"""
        
        self.jobs[job_id] = {
            "status": "running",
            "filename": filename,
            "started_at": datetime.now().isoformat(),
            "progress": 0
        }
        
        try:
            # Run in executor to not block
            loop = asyncio.get_event_loop()
            documents = await loop.run_in_executor(
                None,
                self.processor.process_file,
                file_content,
                filename,
                file_type
            )
            
            self.jobs[job_id]["status"] = "ready"
            self.jobs[job_id]["documents_count"] = len(documents)
            self.jobs[job_id]["completed_at"] = datetime.now().isoformat()
            self.jobs[job_id]["progress"] = 100
            
            return documents
            
        except Exception as e:
            self.jobs[job_id]["status"] = "failed"
            self.jobs[job_id]["error"] = str(e)
            self.jobs[job_id]["completed_at"] = datetime.now().isoformat()
            raise
    
    async def process_from_url_async(self,
                                     download_url: str,
                                     filename: str,
                                     file_type: str,
                                     job_id: str) -> List[ProcessedDocument]:
        """
        🆕 Download and process file from URL
        
        For integration with Sourav's flow:
        - Backend sends download_url (S3 signed URL)
        - AI downloads, processes, indexes
        """
        self.jobs[job_id] = {
            "status": "running",
            "filename": filename,
            "download_url": download_url,
            "started_at": datetime.now().isoformat(),
            "progress": 0,
            "stage": "downloading"
        }
        
        try:
            # Stage 1: Download
            logger.info(f"Downloading file from URL: {filename}")
            file_content = await self.download_from_url(download_url)
            
            self.jobs[job_id]["stage"] = "processing"
            self.jobs[job_id]["progress"] = 30
            self.jobs[job_id]["downloaded_bytes"] = len(file_content)
            
            # Stage 2: Process
            logger.info(f"Processing file: {filename}")
            loop = asyncio.get_event_loop()
            documents = await loop.run_in_executor(
                None,
                self.processor.process_file,
                file_content,
                filename,
                file_type
            )
            
            self.jobs[job_id]["status"] = "ready"
            self.jobs[job_id]["stage"] = "completed"
            self.jobs[job_id]["documents_count"] = len(documents)
            self.jobs[job_id]["completed_at"] = datetime.now().isoformat()
            self.jobs[job_id]["progress"] = 100
            
            logger.info(f"File processed: {filename} ({len(documents)} documents)")
            return documents
            
        except Exception as e:
            self.jobs[job_id]["status"] = "failed"
            self.jobs[job_id]["error"] = str(e)
            self.jobs[job_id]["completed_at"] = datetime.now().isoformat()
            logger.error(f"Error processing from URL: {e}")
            raise
    
    def get_job_status(self, job_id: str) -> Optional[Dict]:
        """Get job status"""
        return self.jobs.get(job_id)
    
    def update_job_progress(self, job_id: str, progress: int, stage: str = None):
        """Update job progress"""
        if job_id in self.jobs:
            self.jobs[job_id]["progress"] = progress
            if stage:
                self.jobs[job_id]["stage"] = stage


class BatchFileProcessor:
    """
    🚀 OPTIMIZED: Process multiple files in batch
    For handling multiple file uploads efficiently
    """
    
    def __init__(self, processor: FileProcessor = None):
        self.processor = processor or FileProcessor()
    
    def process_files_batch(self,
                           files: List[Dict[str, Any]],
                           progress_callback: Callable = None) -> Dict[str, Any]:
        """
        Process multiple files and return combined documents
        
        Args:
            files: List of dicts with keys: content, filename, file_type
            progress_callback: Optional callback(current, total)
            
        Returns:
            Dict with all_documents, total_documents, processing_time
        """
        import time
        start_time = time.time()
        
        all_documents = []
        errors = []
        
        total_files = len(files)
        
        for idx, file_info in enumerate(files):
            try:
                docs = self.processor.process_file(
                    file_info["content"],
                    file_info["filename"],
                    file_info["file_type"]
                )
                all_documents.extend(docs)
                
            except Exception as e:
                errors.append({
                    "filename": file_info.get("filename", "unknown"),
                    "error": str(e)
                })
            
            if progress_callback:
                progress_callback(idx + 1, total_files)
        
        processing_time = time.time() - start_time
        
        return {
            "all_documents": all_documents,
            "total_documents": len(all_documents),
            "files_processed": total_files - len(errors),
            "files_failed": len(errors),
            "errors": errors,
            "processing_time_seconds": round(processing_time, 2)
        }


# Factory functions
def create_file_processor(chunk_size: int = 1000) -> FileProcessor:
    return FileProcessor(chunk_size=chunk_size)

def create_async_file_processor() -> AsyncFileProcessor:
    return AsyncFileProcessor()

def create_batch_file_processor() -> BatchFileProcessor:
    return BatchFileProcessor()