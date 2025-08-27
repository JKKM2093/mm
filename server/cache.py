from __future__ import annotations

import hashlib
from dataclasses import dataclass
from typing import Any, Dict, Optional, Tuple

from cachetools import LRUCache


@dataclass
class CacheKey:
	book_id: str
	page: int | None
	offset_start: int | None
	offset_end: int | None
	target_lang: str
	snippet_hash: str

	@staticmethod
	def from_values(book_id: str, page: int | None, offset_start: int | None, offset_end: int | None, target_lang: str, snippet: str) -> "CacheKey":
		snippet_hash = hashlib.sha256(snippet.encode("utf-8")).hexdigest()[:16]
		return CacheKey(book_id, page, offset_start, offset_end, target_lang, snippet_hash)


def build_key_tuple(key: CacheKey) -> Tuple[Any, ...]:
	return (key.book_id, key.page, key.offset_start, key.offset_end, key.target_lang, key.snippet_hash)


class TranslationCache:
	def __init__(self, capacity: int = 1000) -> None:
		self._cache: LRUCache = LRUCache(maxsize=capacity)
		self._hits: int = 0
		self._misses: int = 0

	@property
	def capacity(self) -> int:
		return self._cache.maxsize

	def get(self, key: CacheKey) -> Optional[Dict[str, Any]]:
		key_tuple = build_key_tuple(key)
		if key_tuple in self._cache:
			self._hits += 1
			return self._cache[key_tuple]
		self._misses += 1
		return None

	def set(self, key: CacheKey, value: Dict[str, Any]) -> None:
		key_tuple = build_key_tuple(key)
		self._cache[key_tuple] = value

	def clear(self) -> None:
		self._cache.clear()
		self._hits = 0
		self._misses = 0

	def stats(self) -> Dict[str, int]:
		return {
			"size": len(self._cache),
			"capacity": self._cache.maxsize,
			"hits": self._hits,
			"misses": self._misses,
		}