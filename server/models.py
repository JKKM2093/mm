from typing import Optional
from pydantic import BaseModel, Field


class Position(BaseModel):
	book_id: str = Field(description="Opaque book identifier")
	page: Optional[int] = Field(default=None, description="Page number if applicable (1-indexed)")
	offset_start: Optional[int] = Field(default=None, description="Start offset of selection in page/chunk")
	offset_end: Optional[int] = Field(default=None, description="End offset of selection in page/chunk")


class TranslateRequest(BaseModel):
	snippet: str = Field(min_length=1, description="Selected text to translate")
	context_before: Optional[str] = Field(default="", description="Up to 1-2 sentences before the selection")
	context_after: Optional[str] = Field(default="", description="Up to 1-2 sentences after the selection")
	target_lang: str = Field(description="Target language code or name")
	position: Position


class TranslateResponse(BaseModel):
	translation: str
	source_lang: str
	target_lang: str
	confidence: Optional[float] = None
	position: Position
	cache_hit: bool = False


class CacheStats(BaseModel):
	size: int
	capacity: int
	hits: int
	misses: int