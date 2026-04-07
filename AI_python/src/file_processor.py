"""
File Processor - CSV and PDF Processing
- Parse CSV files and extract content
- Parse PDF files and extract text
- Chunk content for indexing
"""

import os
import csv
import json
import logging
from typing import List, Dict, Any, Optional, BinaryIO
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


class FileProcessor:
    """Process CSV and PDF files for indexing"""
    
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


class AsyncFileProcessor:
    """Async wrapper for file processing with background jobs"""
    
    def __init__(self, processor: FileProcessor = None):
        self.processor = processor or FileProcessor()
        self.jobs: Dict[str, Dict] = {}
    
    async def process_file_async(self,
                                 file_content: bytes,
                                 filename: str,
                                 file_type: str,
                                 job_id: str) -> List[ProcessedDocument]:
        """Process file asynchronously"""
        import asyncio
        
        self.jobs[job_id] = {
            "status": "processing",
            "filename": filename,
            "started_at": datetime.now().isoformat()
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
            
            self.jobs[job_id]["status"] = "completed"
            self.jobs[job_id]["documents_count"] = len(documents)
            self.jobs[job_id]["completed_at"] = datetime.now().isoformat()
            
            return documents
            
        except Exception as e:
            self.jobs[job_id]["status"] = "failed"
            self.jobs[job_id]["error"] = str(e)
            raise
    
    def get_job_status(self, job_id: str) -> Optional[Dict]:
        return self.jobs.get(job_id)


# Factory functions
def create_file_processor(chunk_size: int = 1000) -> FileProcessor:
    return FileProcessor(chunk_size=chunk_size)

def create_async_file_processor() -> AsyncFileProcessor:
    return AsyncFileProcessor()
