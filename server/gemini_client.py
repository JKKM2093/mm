from __future__ import annotations

import orjson
import httpx
from typing import Any, Dict

from .config import GEMINI_API_KEY, GEMINI_MODEL, REQUEST_TIMEOUT_SECONDS


GEMINI_ENDPOINT = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"


def _build_prompt(snippet: str, context_before: str, context_after: str, target_lang: str, position: Dict[str, Any]) -> str:
	return (
		"You are a professional translation engine. Translate the provided snippet accurately and concisely.\n"
		"- Detect the source language automatically.\n"
		"- Use the contextual hints only to disambiguate meaning.\n"
		"- Do not include the original text in the output.\n"
		"- Return ONLY valid compact JSON with keys: translation, source_lang, target_lang, confidence, position.\n\n"
		f"snippet: " + orjson.dumps(snippet).decode("utf-8") + "\n"
		f"context_before: " + orjson.dumps(context_before).decode("utf-8") + "\n"
		f"context_after: " + orjson.dumps(context_after).decode("utf-8") + "\n"
		f"target_lang: {target_lang}\n"
		"position (echo back exactly): " + orjson.dumps(position).decode("utf-8") + "\n"
	)


async def translate_with_gemini(snippet: str, context_before: str, context_after: str, target_lang: str, position: Dict[str, Any]) -> Dict[str, Any]:
	if not GEMINI_API_KEY:
		raise RuntimeError("GEMINI_API_KEY is not set")

	prompt = _build_prompt(snippet, context_before, context_after, target_lang, position)

	headers = {
		"Content-Type": "application/json",
		"x-goog-api-key": GEMINI_API_KEY,
	}

	payload = {
		"contents": [
			{
				"role": "user",
				"parts": [{"text": prompt}],
			}
		],
		"generationConfig": {
			"response_mime_type": "application/json",
		},
	}

	async with httpx.AsyncClient(timeout=REQUEST_TIMEOUT_SECONDS) as client:
		resp = await client.post(GEMINI_ENDPOINT, headers=headers, json=payload)
		resp.raise_for_status()
		data = resp.json()

		candidates = data.get("candidates", [])
		if not candidates:
			raise RuntimeError("No candidates returned by Gemini")

		text = candidates[0].get("content", {}).get("parts", [{}])[0].get("text", "{}")
		try:
			parsed = orjson.loads(text)
		except Exception:
			# Fallback: try to parse JSON substring
			start = text.find("{")
			end = text.rfind("}")
			if start != -1 and end != -1 and end > start:
				parsed = orjson.loads(text[start : end + 1])
			else:
				raise

		return parsed