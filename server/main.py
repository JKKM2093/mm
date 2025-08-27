from __future__ import annotations

from typing import Any, Dict

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import orjson

from .config import ALLOW_ORIGINS, DEBUG, MAX_CONTEXT_CHARS
from .models import TranslateRequest, TranslateResponse, CacheStats
from .cache import TranslationCache, CacheKey
from .gemini_client import translate_with_gemini


app = FastAPI(title="Translator Proxy", version="0.1.0")

app.add_middleware(
	CORSMiddleware,
	allow_origins=[ALLOW_ORIGINS] if ALLOW_ORIGINS else ["*"],
	allow_credentials=True,
	allow_methods=["*"],
	allow_headers=["*"],
)

_cache = TranslationCache(capacity=1000)


@app.get("/healthz")
async def health() -> Dict[str, str]:
	return {"status": "ok"}


@app.get("/cache/stats", response_model=CacheStats)
async def cache_stats() -> Any:
	stats = _cache.stats()
	return stats


@app.post("/cache/clear")
async def cache_clear() -> Dict[str, bool]:
	_cache.clear()
	return {"cleared": True}


def _truncate_context(text: str) -> str:
	if not text:
		return ""
	if len(text) <= MAX_CONTEXT_CHARS:
		return text
	return text[:MAX_CONTEXT_CHARS]


@app.post("/translate", response_model=TranslateResponse)
async def translate(req: TranslateRequest) -> TranslateResponse:
	if not req.snippet.strip():
		raise HTTPException(status_code=400, detail="Snippet is required")

	context_before = _truncate_context(req.context_before or "")
	context_after = _truncate_context(req.context_after or "")

	key = CacheKey.from_values(
		book_id=req.position.book_id,
		page=req.position.page,
		offset_start=req.position.offset_start,
		offset_end=req.position.offset_end,
		target_lang=req.target_lang,
		snippet=req.snippet,
	)

	cached = _cache.get(key)
	if cached is not None:
		return TranslateResponse(
			translation=cached.get("translation", ""),
			source_lang=cached.get("source_lang", "unknown"),
			target_lang=cached.get("target_lang", req.target_lang),
			confidence=cached.get("confidence"),
			position=req.position,
			cache_hit=True,
		)

	position_dict: Dict[str, Any] = {
		"book_id": req.position.book_id,
		"page": req.position.page,
		"offset_start": req.position.offset_start,
		"offset_end": req.position.offset_end,
	}

	try:
		result = await translate_with_gemini(
			snippet=req.snippet,
			context_before=context_before,
			context_after=context_after,
			target_lang=req.target_lang,
			position=position_dict,
		)
	except Exception as e:
		raise HTTPException(status_code=502, detail=f"Translation provider error: {e}")

	translation = str(result.get("translation", "")).strip()
	source_lang = str(result.get("source_lang", "unknown"))
	target_lang = str(result.get("target_lang", req.target_lang))
	confidence = result.get("confidence")

	response = TranslateResponse(
		translation=translation,
		source_lang=source_lang,
		target_lang=target_lang,
		confidence=confidence if isinstance(confidence, (int, float)) else None,
		position=req.position,
		cache_hit=False,
	)

	_cache.set(key, {
		"translation": response.translation,
		"source_lang": response.source_lang,
		"target_lang": response.target_lang,
		"confidence": response.confidence,
	})

	return response


if __name__ == "__main__":
	import uvicorn
	uvicorn.run("server.main:app", host="0.0.0.0", port=8000, reload=True)