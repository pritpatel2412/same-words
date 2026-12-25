import json
import time
from collections.abc import Callable
from functools import cached_property
from hashlib import sha256
from pathlib import Path
from typing import Any

from httpx import RequestError
from sarvamai import SarvamAI
from sarvamai.core.api_error import ApiError

from pipeline.config import DATA, read_setting, write_atomic

REQUEST_OPTIONS = {"max_retries": 3}


class ServiceError(RuntimeError):
    pass


class PaidCalls:
    def __init__(self, cache: Path = DATA / "cache") -> None:
        self.cache = cache
        self.last_started = 0.0

    @cached_property
    def client(self) -> SarvamAI:
        key = read_setting("SARVAM_API_KEY")
        if not key:
            raise ServiceError("Set SARVAM_API_KEY in the project .env file.")
        return SarvamAI(api_subscription_key=key, timeout=90)

    def cached(
        self,
        service: str,
        parameters: dict[str, Any],
        call: Callable[[SarvamAI], dict[str, Any]],
    ) -> dict[str, Any]:
        return self.cached_request(service, parameters, lambda: call(self.client))

    def cached_request(
        self,
        service: str,
        parameters: dict[str, Any],
        call: Callable[[], dict[str, Any]],
    ) -> dict[str, Any]:
        encoded = json.dumps(parameters, ensure_ascii=False, sort_keys=True).encode("utf-8")
        path = self.cache / service / f"{sha256(encoded).hexdigest()}.json"
        if path.is_file():
            return json.loads(path.read_bytes())

        time.sleep(max(0, 0.4 - (time.monotonic() - self.last_started)))
        self.last_started = time.monotonic()
        try:
            result = call()
        except ApiError as exc:
            raise ServiceError(f"Sarvam {service} returned HTTP {exc.status_code}.") from None
        except RequestError as exc:
            raise ServiceError(f"Sarvam {service} request failed ({type(exc).__name__}).") from None
        write_atomic(path, json.dumps(result, ensure_ascii=False).encode("utf-8"))
        return result
