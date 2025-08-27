import os
from typing import Optional

from dotenv import load_dotenv

# Load environment variables from a .env file if present
load_dotenv()


def get_env_bool(name: str, default: bool = False) -> bool:
	value = os.getenv(name)
	if value is None:
		return default
	return value.lower() in {"1", "true", "yes", "on"}


GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-1.5-flash-latest")
MAX_CONTEXT_CHARS: int = int(os.getenv("MAX_CONTEXT_CHARS", "500"))
REQUEST_TIMEOUT_SECONDS: float = float(os.getenv("REQUEST_TIMEOUT_SECONDS", "20"))
ALLOW_ORIGINS: Optional[str] = os.getenv("ALLOW_ORIGINS", "*")
DEBUG: bool = get_env_bool("DEBUG", False)