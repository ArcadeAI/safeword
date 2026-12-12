from typing import Any

class ModelUsage:
    n_input_tokens: int
    n_cache_tokens: int
    n_output_tokens: int
    cost_usd: float | None
    def __init__(
        self,
        *,
        n_input_tokens: int = ...,
        n_cache_tokens: int = ...,
        n_output_tokens: int = ...,
        cost_usd: float | None = ...,
    ) -> None: ...

class AgentContext:
    n_input_tokens: int | None
    n_cache_tokens: int | None
    n_output_tokens: int | None
    cost_usd: float | None
    model_usage: dict[str, ModelUsage] | None
    metadata: dict[str, Any] | None
    def __init__(
        self, *, metadata: dict[str, Any] | None = ..., **data: Any
    ) -> None: ...
